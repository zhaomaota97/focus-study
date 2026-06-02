'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Loader2,
  ChevronUp,
  ChevronDown,
  Send,
  ArrowRight,
  Scale,
  X,
  MessageCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SandpackViz } from '@/components/preview/SandpackViz';
import { streamPost } from '@/lib/stream';
import type { GraphNode } from '@/lib/types';

// 把含 [[术语]] 的文字拆成普通文本 + 术语片段
function parseTerms(text: string): { value: string; term: boolean }[] {
  const out: { value: string; term: boolean }[] = [];
  const re = /\[\[(.+?)\]\]/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last)
      out.push({ value: text.slice(last, m.index), term: false });
    out.push({ value: m[1], term: true });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ value: text.slice(last), term: false });
  return out;
}

// 讲解文字：术语渲染为可点下划线词，点击弹“这是什么？”
function TermText({
  text,
  onTermUnknown,
}: {
  text: string;
  onTermUnknown: (term: string) => void;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const parts = parseTerms(text);
  return (
    <span>
      {parts.map((p, i) =>
        p.term ? (
          <span key={i} className="relative inline-block">
            <button
              onClick={() => setOpen(open === i ? null : i)}
              className="underline decoration-dotted decoration-indigo-400 underline-offset-2 text-indigo-700 hover:text-indigo-500 font-medium"
            >
              {p.value}
            </button>
            {open === i && (
              <span className="absolute z-20 left-1/2 -translate-x-1/2 top-full mt-1 whitespace-nowrap rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
                <button
                  onClick={() => {
                    onTermUnknown(p.value);
                    setOpen(null);
                  }}
                  className="text-xs px-2.5 py-1.5 rounded-md bg-indigo-600 text-white hover:bg-indigo-500"
                >
                  这是什么？（我不懂）
                </button>
              </span>
            )}
          </span>
        ) : (
          <span key={i}>{p.value}</span>
        ),
      )}
    </span>
  );
}

interface Diag {
  nodeId: string;
  targetLabel: string;
  prereqs: { label: string; why: string }[];
  marks: (boolean | null)[];
}

interface StagePanelProps {
  node: GraphNode | null;
  diag: Diag | null;
  diagnosing: boolean;
  /** 学习进度：已掌握 / 总概念数（null 表示不显示，如摸底中） */
  progress: { learned: number; total: number } | null;
  /** AI 导师最近一条消息（细条幅展示） */
  teacherNote: string | null;
  /** AI 导师讲解文字（可含 [[术语]]） */
  explanation: string;
  onTermUnknown: (term: string) => void;
  // 可视化
  source: string;
  streaming: boolean;
  streamedChars: number;
  phase: 'design' | 'build' | null;
  /** 是否还有下一个可学概念（控制「下一节点」按钮显隐） */
  hasNext: boolean;
  /** 当前节点正在流式生成的助手回复文本（null 表示当前没有在生成） */
  chatStream: string | null;
  // 动作
  onVisualize: () => void;
  onUnderstood: () => void;
  onNext: () => void;
  /** 就地提问：在当前这一屏插入一轮问答（不新建节点、不跳转） */
  onAsk: (question: string) => void;
  onRegenerate: () => void;
  onFix: (error: string) => void;
  onToggleMark: (index: number, known: boolean) => void;
  onApplyDiagnostic: () => void;
  onCancelDiagnostic: () => void;
}

export function StagePanel({
  node,
  diag,
  diagnosing,
  progress,
  teacherNote,
  explanation,
  onTermUnknown,
  source,
  streaming,
  streamedChars,
  phase,
  hasNext,
  chatStream,
  onVisualize,
  onUnderstood,
  onNext,
  onAsk,
  onRegenerate,
  onFix,
  onToggleMark,
  onApplyDiagnostic,
  onCancelDiagnostic,
}: StagePanelProps) {
  const [noteOpen, setNoteOpen] = useState(true);
  const [askText, setAskText] = useState('');
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [challengeText, setChallengeText] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const chat = node?.chat ?? [];
  const hasDialogue = chat.some((m) => m.role === 'user') || chatStream != null;

  // 仅在“正在追问/流式回答”时，向下滚到插入的对话屏；
  // 返回带有历史对话的节点时不自动跳走（停在可视化那一屏）。
  useEffect(() => {
    if (chatStream != null) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [chatStream]);

  const submitAsk = () => {
    const q = askText.trim();
    if (!q || chatStream != null) return;
    setAskText('');
    onAsk(q);
  };

  const runChallenge = async () => {
    if (reviewing || !node) return;
    setReviewing(true);
    setReviewText('');
    try {
      await streamPost(
        '/api/review',
        {
          concept: node.label,
          content: explanation.replace(/\[\[|\]\]/g, ''),
          challenge: challengeText.trim(),
        },
        (full) => setReviewText(full),
      );
    } catch {
      setReviewText('复核请求失败，请稍后重试。');
    } finally {
      setReviewing(false);
    }
  };
  if (!node) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-gray-400">
        等待探索
      </div>
    );
  }

  const showDiag = diagnosing || !!diag;

  return (
    <div className="flex flex-col h-full bg-white">
      {/* 顶部：概念标题 + 进度 */}
      <div className="px-5 py-3 border-b border-gray-200 shrink-0 flex items-baseline gap-2">
        <h2 className="font-serif text-lg text-gray-900 truncate min-w-0">
          {node.label}
        </h2>
        {progress && progress.total > 1 && (
          <span className="text-xs text-gray-400 tabular-nums shrink-0">
            {progress.learned}/{progress.total}
          </span>
        )}
      </div>

      {/* 主体：诊断阶段 ↔ 可视化阶段 切换 */}
      {showDiag ? (
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {diagnosing && !diag && (
            <div className="m-auto flex flex-col items-center gap-2 text-gray-500">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
              <span className="text-sm">AI 导师正在摸底你的基础…</span>
            </div>
          )}
          {diag && (
            <div className="max-w-xl w-full mx-auto rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 flex flex-col gap-3">
              <div className="font-serif text-[15px] text-gray-900">
                要学「{diag.targetLabel}」，先确认你对这些前置的掌握
              </div>
              <p className="text-xs text-gray-500 -mt-1">
                AI 导师在摸底：「不懂」的会补成子节点、继续向下追问；「我懂」的记为已掌握。
              </p>
              {diag.prereqs.map((p, i) => (
                <div key={i} className="bg-white rounded-xl border border-gray-200 p-3">
                  <div className="text-sm font-medium text-gray-800">{p.label}</div>
                  {p.why && (
                    <div className="text-xs text-gray-500 mt-0.5 mb-2">{p.why}</div>
                  )}
                  <div className="flex gap-2 mt-1">
                    <button
                      onClick={() => onToggleMark(i, true)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        diag.marks[i] === true
                          ? 'bg-emerald-500 text-white border-emerald-500'
                          : 'bg-white text-gray-600 border-gray-200 hover:border-emerald-300'
                      }`}
                    >
                      我懂
                    </button>
                    <button
                      onClick={() => onToggleMark(i, false)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        diag.marks[i] === false
                          ? 'bg-rose-500 text-white border-rose-500'
                          : 'bg-white text-gray-600 border-gray-200 hover:border-rose-300'
                      }`}
                    >
                      不懂
                    </button>
                  </div>
                </div>
              ))}
              <div className="flex gap-2 justify-end items-center">
                <button
                  onClick={onCancelDiagnostic}
                  className="text-xs text-gray-500 hover:text-gray-900 px-3 py-1.5"
                >
                  取消
                </button>
                <Button
                  size="sm"
                  onClick={onApplyDiagnostic}
                  disabled={diag.marks.some((m) => m === null)}
                >
                  确认，继续
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
        <div className="flex-1 overflow-y-auto min-h-0">
          {(explanation || teacherNote) && (
            <div className="px-5 py-2.5 border-b border-gray-200 bg-indigo-50/50 text-sm text-gray-700">
              <div className="flex items-start gap-2">
                <span className="text-indigo-600 font-bold text-xs mt-0.5 shrink-0">
                  AI 导师
                </span>
                <div className="flex-1 leading-relaxed min-w-0">
                  {noteOpen ? (
                    explanation ? (
                      <TermText
                        text={explanation}
                        onTermUnknown={onTermUnknown}
                      />
                    ) : (
                      teacherNote
                    )
                  ) : (
                    <span className="text-gray-400">讲解已收起</span>
                  )}
                </div>
                <button
                  onClick={() => setNoteOpen((o) => !o)}
                  title={noteOpen ? '收起讲解' : '展开讲解'}
                  className="shrink-0 p-0.5 text-gray-400 hover:text-gray-700 transition-colors"
                >
                  {noteOpen ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              </div>
              {noteOpen && explanation.includes('[[') && (
                <div className="text-[11px] text-gray-400 mt-1.5 pl-7">
                  提示：点下划线的词，若不懂可加为新的学习节点
                </div>
              )}
            </div>
          )}
          <div className="h-full">
            {source || streaming ? (
              <SandpackViz
                source={source}
                streaming={streaming}
                streamedChars={streamedChars}
                phase={phase}
                onUnderstood={onUnderstood}
                onNext={onNext}
                onRegenerate={onRegenerate}
                onFix={onFix}
              />
            ) : (
              <div className="h-full flex flex-col items-center justify-center gap-3 text-gray-400">
                <div className="text-5xl">🎨</div>
                <p className="text-sm">正在为你准备可视化讲解…</p>
                <button
                  onClick={onVisualize}
                  className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-500"
                >
                  <Sparkles className="w-3.5 h-3.5" /> 手动生成
                </button>
              </div>
            )}
          </div>

          {/* 追问对话：紧接当前这一屏，向下插入的一整屏 */}
          {hasDialogue && (
            <div className="min-h-full bg-gray-50/80 border-t-4 border-indigo-100 flex flex-col">
              <div className="px-4 py-2.5 border-b border-gray-200 bg-white/70 flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-indigo-500 shrink-0" />
                <span className="text-sm font-medium text-gray-700 shrink-0">
                  就这一屏的追问
                </span>
                <span className="text-[11px] text-gray-400 truncate">
                  AI 导师就地解答，不影响学习进度
                </span>
              </div>
              <div className="flex-1 px-4 py-4 flex flex-col gap-2.5">
                {chat.map((m, i) =>
                  m.role === 'user' ? (
                    <div key={i} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-indigo-600 text-white px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap">
                        {m.content}
                      </div>
                    </div>
                  ) : (
                    <div key={i} className="flex justify-start">
                      <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-white border border-gray-200 text-gray-800 px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap">
                        {m.content}
                      </div>
                    </div>
                  ),
                )}
                {chatStream != null && (
                  <div className="flex justify-start">
                    <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-white border border-gray-200 text-gray-800 px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap">
                      {chatStream ? (
                        chatStream
                      ) : (
                        <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                      )}
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            </div>
          )}
        </div>

        {/* 质疑复核面板（展开时浮在动作条上方） */}
        {challengeOpen && (
          <div className="shrink-0 border-t border-amber-200 bg-amber-50/60 px-4 py-3 max-h-[42vh] overflow-y-auto">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <Scale className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="text-sm font-medium text-amber-800">质疑这段内容</span>
              <span className="text-[11px] text-amber-600/80">
                AI 会以最严格的标准复核：确有错就改，没错也不会附和你
              </span>
              <button
                onClick={() => setChallengeOpen(false)}
                className="ml-auto p-1 text-amber-500 hover:text-amber-700"
                title="收起"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-start gap-2">
              <textarea
                value={challengeText}
                onChange={(e) => setChallengeText(e.target.value)}
                rows={2}
                placeholder="具体说说你觉得哪里不对（也可留空，让 AI 自行全面复核）"
                className="flex-1 resize-none rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-amber-400"
              />
              <Button size="sm" onClick={runChallenge} disabled={reviewing}>
                {reviewing ? <Loader2 className="w-4 h-4 animate-spin" /> : '复核'}
              </Button>
            </div>
            {(reviewText || reviewing) && (
              <div className="mt-2 rounded-lg border border-amber-200 bg-white p-3 text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                {reviewText || '正在严格复核…'}
              </div>
            )}
          </div>
        )}

        {/* 宿主动作条：就地提问 / 质疑内容 / 下一节点 */}
        <div className="shrink-0 border-t border-gray-200 bg-white px-3 py-2 flex items-center gap-2">
          <div className="flex items-center gap-1.5 flex-1 min-w-0 rounded-full border border-gray-200 bg-gray-50 pl-3.5 pr-1 py-1 focus-within:border-indigo-300 transition-colors">
            <input
              value={askText}
              onChange={(e) => setAskText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitAsk();
              }}
              placeholder="对这一屏有疑问？直接问 AI 导师，就地解答"
              className="flex-1 min-w-0 bg-transparent text-sm text-gray-800 placeholder:text-gray-400 outline-none"
            />
            <button
              onClick={submitAsk}
              disabled={!askText.trim() || chatStream != null}
              title="就地提问"
              className="shrink-0 p-1.5 rounded-full text-white bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-200 disabled:text-gray-400 transition-colors"
            >
              {chatStream != null ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <button
            onClick={() => setChallengeOpen((o) => !o)}
            title="觉得讲得不对？让 AI 严格复核"
            className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs border transition-colors ${
              challengeOpen
                ? 'bg-amber-100 border-amber-300 text-amber-700'
                : 'bg-white border-gray-200 text-gray-500 hover:border-amber-300 hover:text-amber-700'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            质疑内容
          </button>

          {hasNext && (
            <button
              onClick={onNext}
              title="去学下一个概念"
              className="shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500 transition-colors"
            >
              下一节点
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        </>
      )}
    </div>
  );
}
