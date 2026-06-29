'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PanelLeftOpen, Home, Trash2, Clock } from 'lucide-react';
import { useGraph } from '@/store/useGraph';
import { useTeaching } from '@/lib/useTeaching';
import { GraphCanvas } from '@/components/graph/GraphCanvas';
import { HomeSearch } from '@/components/home/HomeSearch';

// 右侧主区含 Sandpack，依赖浏览器环境，禁用 SSR。
const StagePanel = dynamic(
  () => import('@/components/stage/StagePanel').then((m) => m.StagePanel),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-sm text-gray-400">
        加载中…
      </div>
    ),
  },
);

function fmtDate(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString('zh-CN', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function Home2() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // 窄屏（手机）自动跳到移动端路由
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      router.replace('/m');
    }
  }, [router]);

  const store = useGraph();
  const t = useTeaching();

  const [treeOpen, setTreeOpen] = useState(false);
  const [recentOpen, setRecentOpen] = useState(false);

  // 摸底阶段自动展开知识树，便于观察生长过程
  useEffect(() => {
    if (t.diagnosing) setTreeOpen(true);
  }, [t.diagnosing]);

  // ---------- 等待持久化状态注水，避免 SSR/hydration 不一致 ----------
  if (!mounted) return <div className="h-screen w-screen bg-gray-50" />;

  // ---------- 首页（无当前会话）：居中输入 + 右上最近 ----------
  if (!t.current) {
    return (
      <div
        className="fixed inset-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 50% 32%, rgba(47,62,90,0.08), transparent 60%), #f7f4ec',
        }}
      >
        {/* 右上角：最近学习按钮 */}
        {store.sessions.length > 0 && (
          <button
            onClick={() => setRecentOpen(true)}
            className="absolute top-6 right-6 z-30 flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors px-3 py-1.5 rounded-full bg-white/70 border border-[#e7e1d4]"
          >
            <Clock className="w-4 h-4" />
            最近学习
          </button>
        )}

        {/* 居中输入 */}
        <div className="h-full flex flex-col items-center justify-center px-4">
          <HomeSearch
            onSubmit={(topic) => {
              store.newSession(topic);
              setTreeOpen(true);
            }}
          />
        </div>

        {/* 最近学习弹层（独立顶层，避免层叠问题） */}
        {recentOpen && (
          <div
            className="fixed inset-0 z-[100] bg-black/10"
            onClick={() => setRecentOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute top-16 right-6 w-72 max-h-[70vh] overflow-y-auto bg-white border border-[#e7e1d4] rounded-2xl shadow-[0_8px_30px_rgba(60,50,35,0.18)] p-2"
            >
              {store.sessions.map((s) => (
                <div
                  key={s.id}
                  className="group flex items-center gap-2 rounded-xl px-2.5 py-2 hover:bg-[#efe9dc]/70 transition-colors"
                >
                  <button
                    onClick={() => {
                      store.loadSession(s.id);
                      setTreeOpen(true);
                      setRecentOpen(false);
                    }}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="text-[13px] text-gray-800 truncate font-medium">
                      {s.topic}
                    </div>
                    <div className="text-[10px] text-gray-400">
                      {Object.keys(s.nodes).length} 概念 · {fmtDate(s.createdAt)}
                    </div>
                  </button>
                  <button
                    onClick={() => store.deleteSession(s.id)}
                    title="删除"
                    className="text-gray-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------- 主应用（有当前会话） ----------
  const { current, active, diag, diagnosing, vizGen, teacherNote } = t;
  const { nodes, rootId, activeId } = current;

  return (
    <main className="flex h-screen w-screen overflow-hidden bg-cream">
      {/* 左：概念树画布（推开式抽屉） */}
      {treeOpen ? (
        <div className="flex-1 min-w-0 border-r border-gray-200">
          <GraphCanvas
            nodes={nodes}
            rootId={rootId}
            activeId={activeId}
            onSelect={store.select}
            onCollapse={() => setTreeOpen(false)}
            onHome={store.goHome}
          />
        </div>
      ) : (
        <div className="w-12 shrink-0 border-r border-gray-200 bg-white flex flex-col items-center py-3 gap-3">
          <button
            onClick={store.goHome}
            title="返回首页 / 新主题"
            className="p-1.5 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
          >
            <Home className="w-5 h-5" />
          </button>
          <button
            onClick={() => setTreeOpen(true)}
            title="展开知识图谱"
            className="p-1.5 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
          >
            <PanelLeftOpen className="w-5 h-5" />
          </button>
          <div
            className="text-[11px] text-gray-400 tracking-wide select-none"
            style={{ writingMode: 'vertical-rl' }}
          >
            {current.topic} · {Object.keys(nodes).length} 个概念
          </div>
        </div>
      )}

      {/* 右：单一主区（讲解 ↔ 可视化 按阶段切换） */}
      <div className="flex-1 min-w-0 border-l border-gray-200">
        <StagePanel
          node={active}
          diag={active && diag && diag.nodeId === active.id ? diag : null}
          diagnosing={diagnosing}
          progress={
            diagnosing
              ? null
              : {
                  learned: Object.values(nodes).filter(
                    (n) => n.status === 'known',
                  ).length,
                  total: Object.keys(nodes).length,
                }
          }
          teacherNote={teacherNote}
          explanation={active?.explanation ?? ''}
          onTermUnknown={(term) => active && t.onTermUnknown(active.id, term)}
          source={active?.vizSource ?? ''}
          streaming={!!active && vizGen.id === active.id}
          streamedChars={vizGen.chars}
          phase={active && vizGen.id === active.id ? vizGen.phase : null}
          hasNext={t.hasNext}
          onVisualize={() => active && t.doVisualize(active.id)}
          onUnderstood={() => active && useGraph.getState().markKnown(active.id)}
          onNext={t.goNext}
          onRegenerate={() => active && t.doVisualize(active.id)}
          onFix={(err) => active && t.doVisualize(active.id, err)}
          onToggleMark={t.setDiagMark}
          onApplyDiagnostic={t.applyDiagnostic}
          onCancelDiagnostic={t.cancelDiagnosis}
        />
      </div>
    </main>
  );
}
