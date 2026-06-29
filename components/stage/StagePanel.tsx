'use client';

import { Sparkles, Loader2, ArrowRight, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SandpackViz } from '@/components/preview/SandpackViz';
import type { GraphNode } from '@/lib/types';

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
  /** AI 导师最近一条消息（保留以兼容调用方，当前不展示） */
  teacherNote: string | null;
  /** 概念讲解文字（含 [[术语]]），作为课程第一屏注入沙箱 */
  explanation: string;
  /** 点击讲解里的术语 → 新建学习节点 */
  onTermUnknown: (term: string) => void;
  // 可视化
  source: string;
  streaming: boolean;
  streamedChars: number;
  phase: 'design' | 'build' | null;
  /** 是否还有下一个可学概念（控制「下一节点」按钮显隐） */
  hasNext: boolean;
  // 动作
  onVisualize: () => void;
  onUnderstood: () => void;
  onNext: () => void;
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
  explanation,
  onTermUnknown,
  source,
  streaming,
  streamedChars,
  phase,
  hasNext,
  onVisualize,
  onUnderstood,
  onNext,
  onRegenerate,
  onFix,
  onToggleMark,
  onApplyDiagnostic,
  onCancelDiagnostic,
}: StagePanelProps) {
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
      {/* 顶部：概念标题 + 进度 + 重新生成（图标，仅学习阶段有可视化时） */}
      <div className="px-5 py-2.5 border-b border-gray-200 shrink-0 flex items-center gap-2">
        <h2 className="font-serif text-lg text-gray-900 truncate min-w-0">
          {node.label}
        </h2>
        {progress && progress.total > 1 && (
          <span className="text-xs text-gray-400 tabular-nums shrink-0">
            {progress.learned}/{progress.total}
          </span>
        )}
        {!showDiag && source && !streaming && (
          <button
            onClick={onRegenerate}
            title="重新生成一版全新的可视化"
            className="ml-auto shrink-0 p-1.5 rounded-md text-gray-400 hover:text-indigo-600 hover:bg-gray-100 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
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
          {/* 课程：讲解作为第一屏由 SDK 注入，内部逐屏滚动、就地插入对话屏 */}
          <div className="flex-1 min-h-0">
            {source || streaming ? (
              <SandpackViz
                source={source}
                streaming={streaming}
                streamedChars={streamedChars}
                phase={phase}
                concept={node.label}
                explanation={explanation}
                onUnderstood={onUnderstood}
                onTerm={onTermUnknown}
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

          {/* 仅在还有下一个概念时，底部显示「下一节点」 */}
          {hasNext && (
            <div className="shrink-0 border-t border-gray-200 bg-white px-3 py-2 flex justify-end">
              <button
                onClick={onNext}
                title="去学下一个概念"
                className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500 transition-colors"
              >
                下一节点
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
