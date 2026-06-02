'use client';

import { useEffect, useRef, useState } from 'react';
import { useGraph, selectCurrent } from '@/store/useGraph';
import { streamPost } from '@/lib/stream';
import { extractCode } from '@/lib/extractCode';

// 递归诊断的最大深度（根=0），超过则不再继续下钻
const MAX_DIAG_DEPTH = 3;

export interface Diag {
  nodeId: string;
  targetLabel: string;
  prereqs: { label: string; why: string }[];
  marks: (boolean | null)[];
}

/**
 * 教学引擎 Hook：封装递归前置诊断、可视化生成、导航与自动触发。
 * 桌面端与移动端共用，页面只负责布局与导航壳。
 */
export function useTeaching() {
  const current = useGraph(selectCurrent);

  const [busy, setBusy] = useState(false);
  const [vizGen, setVizGen] = useState<{
    id: string | null;
    chars: number;
    phase: 'design' | 'build' | null;
  }>({ id: null, chars: 0, phase: null });
  // 当前节点就地对话中，正在流式生成的助手回复（id 为对应节点）
  const [chatGen, setChatGen] = useState<{ id: string | null; text: string }>({
    id: null,
    text: '',
  });
  const [diag, setDiag] = useState<Diag | null>(null);
  const [diagQueue, setDiagQueue] = useState<string[]>([]);
  const [diagnosing, setDiagnosing] = useState(false);
  const startedRef = useRef<Set<string>>(new Set());
  const autoVizRef = useRef<Set<string>>(new Set());

  const nodeById = (id: string) =>
    selectCurrent(useGraph.getState())?.nodes[id];

  const knownLabels = (excludeId?: string): string[] => {
    const s = selectCurrent(useGraph.getState());
    if (!s) return [];
    return Object.values(s.nodes)
      .filter((n) => n.status === 'known' && n.id !== excludeId)
      .map((n) => n.label)
      .slice(0, 40);
  };

  const norm = (l: string) => l.trim().toLowerCase();

  // ---------- 递归诊断引擎（队列驱动，DFS：先钻“不懂”的前置） ----------
  const fetchPrereqs = async (id: string) => {
    try {
      const r = await fetch('/api/prereqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: nodeById(id)?.label, known: knownLabels(id) }),
      });
      return ((await r.json()).prereqs || []) as { label: string; why: string }[];
    } catch {
      return [];
    }
  };

  const runNext = async (queue: string[]) => {
    if (queue.length === 0) {
      finishDiagnosis();
      return;
    }
    const [id, ...rest] = queue;
    setDiagQueue(rest);
    useGraph.getState().select(id);
    setBusy(true);
    const prereqs = await fetchPrereqs(id);
    setBusy(false);
    if (prereqs.length) {
      setDiag({
        nodeId: id,
        targetLabel: nodeById(id)?.label ?? '',
        prereqs,
        marks: prereqs.map(() => null),
      });
    } else {
      runNext(rest);
    }
  };

  const startDiagnosis = (id: string) => {
    if (busy) return;
    setDiagnosing(true);
    setDiag(null);
    runNext([id]);
  };

  const applyDiagnostic = () => {
    if (!diag) return;
    const { nodeId, prereqs, marks } = diag;
    const childDepthOK = (nodeById(nodeId)?.depth ?? 0) + 1 < MAX_DIAG_DEPTH;
    const toRecurse: string[] = [];
    prereqs.forEach((p, i) => {
      const map = selectCurrent(useGraph.getState())?.nodes ?? {};
      const ex = Object.values(map).find(
        (n) => n.id !== nodeId && norm(n.label) === norm(p.label),
      );
      if (ex) {
        useGraph.getState().linkParent(ex.id, nodeId);
      } else {
        const cid = useGraph.getState().addChild(nodeId, p.label);
        if (marks[i]) useGraph.getState().setStatus(cid, 'known');
        else if (childDepthOK) toRecurse.push(cid);
      }
    });
    setDiag(null);
    runNext([...toRecurse, ...diagQueue]);
  };

  const finishDiagnosis = () => {
    setDiagnosing(false);
    setDiagQueue([]);
    setDiag(null);
    const s = selectCurrent(useGraph.getState());
    if (!s) return;
    const unknownLeaves = Object.values(s.nodes).filter(
      (n) => n.status === 'unknown' && n.children.length === 0,
    );
    if (unknownLeaves.length) {
      const target = unknownLeaves.sort((a, b) => b.depth - a.depth)[0];
      useGraph.getState().select(target.id);
      useGraph.getState().pushChat(target.id, {
        role: 'assistant',
        content: `摸底完成！我已把你的薄弱点梳理成知识树。我们从最基础的「${target.label}」开始，逐步学到「${s.topic}」。`,
      });
    } else {
      useGraph.getState().select(s.rootId);
      useGraph.getState().pushChat(s.rootId, {
        role: 'assistant',
        content: `你的前置基础都没问题！直接开始学「${s.topic}」吧。`,
      });
    }
  };

  const cancelDiagnosis = () => {
    setDiag(null);
    setDiagQueue([]);
    setDiagnosing(false);
  };

  const setDiagMark = (i: number, known: boolean) =>
    setDiag((d) =>
      d ? { ...d, marks: d.marks.map((m, j) => (j === i ? known : m)) } : d,
    );

  // 生成可视化讲解（教学设计 → 组件）。定义在 effect 之前，供自动触发使用。
  const doVisualize = async (id: string, fixError?: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const known = knownLabels(id);
      let design: unknown = undefined;
      if (!fixError) {
        setVizGen({ id, chars: 0, phase: 'design' });
        try {
          const dr = await fetch('/api/design', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ label: nodeById(id)?.label, known }),
          });
          design = (await dr.json()).design ?? undefined;
          const intu = (design as { intuition?: string } | undefined)?.intuition;
          if (intu) useGraph.getState().setExplanation(id, intu);
        } catch {
          design = undefined;
        }
      }
      setVizGen({ id, chars: 0, phase: 'build' });
      const prevSource = nodeById(id)?.vizSource ?? '';
      const full = await streamPost(
        '/api/visualize',
        {
          label: nodeById(id)?.label,
          design,
          known,
          error: fixError,
          prevSource: fixError ? prevSource : undefined,
        },
        (acc) => setVizGen({ id, chars: acc.length, phase: 'build' }),
      );
      useGraph.getState().setViz(id, extractCode(full));
    } catch {
      // 静默失败
    } finally {
      setVizGen({ id: null, chars: 0, phase: null });
      setBusy(false);
    }
  };

  // 「下一节点」：跳到下一个未掌握的概念（最深的薄弱叶子优先）
  const goNext = () => {
    const s = selectCurrent(useGraph.getState());
    if (!s) return;
    const unknown = Object.values(s.nodes).filter((n) => n.status !== 'known');
    if (unknown.length === 0) {
      useGraph.getState().select(s.rootId);
      return;
    }
    const leaves = unknown.filter((n) => n.children.length === 0);
    const pool = leaves.length ? leaves : unknown;
    const target = pool.sort((a, b) => b.depth - a.depth)[0];
    useGraph.getState().select(target.id);
  };

  // 点讲解里不懂的名词 → 成为前置叶节点（合并去重），并导航过去
  const onTermUnknown = (parentId: string, term: string) => {
    const map = selectCurrent(useGraph.getState())?.nodes ?? {};
    const ex = Object.values(map).find((n) => norm(n.label) === norm(term));
    if (ex) {
      if (ex.id !== parentId) useGraph.getState().linkParent(ex.id, parentId);
      useGraph.getState().select(ex.id);
    } else {
      const cid = useGraph.getState().addChild(parentId, term);
      useGraph.getState().select(cid);
    }
  };

  // 学习中就地提问：不新建节点、不跳转，在当前这一屏插入一轮问答（流式）。
  const askInline = async (text: string) => {
    const cur = selectCurrent(useGraph.getState());
    const a = cur?.activeId;
    const q = text.trim();
    if (!a || !q || chatGen.id) return;
    const node = cur.nodes[a];
    const known = knownLabels(a);
    // 先把用户这句记入对话，再据完整历史向模型提问
    const history = [
      ...node.chat.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user' as const, content: q },
    ];
    useGraph.getState().pushChat(a, { role: 'user', content: q });
    setChatGen({ id: a, text: '' });
    try {
      const full = await streamPost(
        '/api/chat',
        {
          label: node.label,
          messages: history,
          known,
          context: (node.explanation ?? '').replace(/\[\[|\]\]/g, ''),
        },
        (acc) => setChatGen({ id: a, text: acc }),
      );
      useGraph
        .getState()
        .pushChat(a, { role: 'assistant', content: full.trim() || '（无回应）' });
    } catch {
      useGraph
        .getState()
        .pushChat(a, { role: 'assistant', content: '（回答失败，请稍后重试）' });
    } finally {
      setChatGen({ id: null, text: '' });
    }
  };

  // 进入新会话即自动开始诊断（ref 防 StrictMode 双触发）
  useEffect(() => {
    if (!current) return;
    const root = current.nodes[current.rootId];
    if (
      root &&
      root.children.length === 0 &&
      root.chat.length === 0 &&
      !startedRef.current.has(current.id)
    ) {
      startedRef.current.add(current.id);
      startDiagnosis(current.rootId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  // 选中未掌握且无可视化的概念时，自动生成讲解
  useEffect(() => {
    const cur = selectCurrent(useGraph.getState());
    const a = cur?.activeId ? cur.nodes[cur.activeId] : null;
    if (
      a &&
      a.status !== 'known' &&
      !a.vizSource &&
      !diagnosing &&
      !busy &&
      !autoVizRef.current.has(a.id)
    ) {
      autoVizRef.current.add(a.id);
      doVisualize(a.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.activeId, diagnosing, busy]);

  const active = current?.activeId ? current.nodes[current.activeId] : null;
  const teacherNote =
    [...(active?.chat ?? [])].reverse().find((m) => m.role === 'assistant')
      ?.content ?? null;

  // 是否还有“下一个”可学的概念（除当前节点外仍存在未掌握节点）
  const hasNext =
    !!current &&
    Object.values(current.nodes).some(
      (n) => n.status !== 'known' && n.id !== current.activeId,
    );

  return {
    current,
    active,
    teacherNote,
    hasNext,
    busy,
    vizGen,
    chatGen,
    diag,
    diagnosing,
    startDiagnosis,
    applyDiagnostic,
    cancelDiagnosis,
    setDiagMark,
    doVisualize,
    goNext,
    onTermUnknown,
    askInline,
  };
}
