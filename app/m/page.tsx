'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { Home, Network, X, Trash2, Clock } from 'lucide-react';
import { useGraph } from '@/store/useGraph';
import { useTeaching } from '@/lib/useTeaching';
import { TreeOutline } from '@/components/m/TreeOutline';
import { HomeSearch } from '@/components/home/HomeSearch';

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

export default function MobilePage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const store = useGraph();
  const t = useTeaching();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [recentOpen, setRecentOpen] = useState(false);

  if (!mounted) return <div className="h-screen w-screen bg-gray-50" />;

  // ---------- 首页 ----------
  if (!t.current) {
    return (
      <div
        className="fixed inset-0 flex flex-col overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 50% 18%, rgba(47,62,90,0.10), transparent 55%), #f7f4ec',
        }}
      >
        {/* 顶栏：仅一个「最近」入口 */}
        <div className="relative z-10 flex justify-end items-center px-5 pt-4 shrink-0 h-12">
          {store.sessions.length > 0 && (
            <button
              onClick={() => setRecentOpen(true)}
              className="flex items-center gap-1.5 text-[13px] text-gray-500 active:text-gray-900 transition-colors"
            >
              <Clock className="w-4 h-4" />
              最近学习
            </button>
          )}
        </div>

        {/* 居中输入 */}
        <div className="flex-1 flex flex-col items-center justify-center px-5">
          <HomeSearch
            onSubmit={(topic) => {
              store.newSession(topic);
              setRecentOpen(false);
            }}
          />
        </div>

        {/* 最近学习：上滑面板 */}
        {recentOpen && (
          <div className="fixed inset-0 z-50">
            <div
              className="absolute inset-0 bg-black/40"
              onClick={() => setRecentOpen(false)}
            />
            <div className="absolute inset-x-0 bottom-0 max-h-[72vh] bg-cream rounded-t-3xl shadow-2xl flex flex-col overflow-hidden">
              <div className="pt-2.5 flex justify-center shrink-0">
                <div className="w-9 h-1 rounded-full bg-gray-300/70" />
              </div>
              <div className="flex items-center justify-between px-5 pt-2 pb-3 shrink-0">
                <span className="font-serif text-lg text-gray-900">最近学习</span>
                <button
                  onClick={() => setRecentOpen(false)}
                  className="p-1.5 -mr-1 rounded-md text-gray-400 active:bg-gray-200/60"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="overflow-y-auto px-4 pb-6 flex flex-col gap-2">
                {store.sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-3 bg-white border border-[#e7e1d4] rounded-2xl px-4 py-3 shadow-[0_1px_2px_rgba(60,50,35,0.04)]"
                  >
                    <button
                      onClick={() => {
                        store.loadSession(s.id);
                        setRecentOpen(false);
                      }}
                      className="flex-1 text-left min-w-0"
                    >
                      <div className="text-[15px] text-gray-900 truncate font-medium">
                        {s.topic}
                      </div>
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        {Object.keys(s.nodes).length} 概念 · {fmtDate(s.createdAt)}
                      </div>
                    </button>
                    <button
                      onClick={() => store.deleteSession(s.id)}
                      className="text-gray-300 active:text-rose-500 p-1.5 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------- 学习 ----------
  const { current, active, diag, diagnosing, vizGen, teacherNote } = t;

  return (
    <main className="flex flex-col h-screen w-screen overflow-hidden bg-cream">
      {/* 顶栏 */}
      <div className="flex items-center gap-2 px-3 h-12 border-b border-gray-200 bg-white shrink-0">
        <button
          onClick={store.goHome}
          className="p-2 -ml-1 rounded-md text-gray-500 active:bg-gray-100"
          title="首页 / 新主题"
        >
          <Home className="w-5 h-5" />
        </button>
        <div className="flex-1 text-sm font-semibold text-gray-800 truncate text-center">
          {current.topic}
        </div>
        <button
          onClick={() => setSheetOpen(true)}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs text-gray-600 bg-gray-100 active:bg-gray-200"
        >
          <Network className="w-4 h-4" />
          图谱
        </button>
      </div>

      {/* 主区：讲解 ↔ 可视化（复用 StagePanel） */}
      <div className="flex-1 min-h-0">
        <StagePanel
          node={active}
          diag={active && diag && diag.nodeId === active.id ? diag : null}
          diagnosing={diagnosing}
          progress={
            diagnosing
              ? null
              : {
                  learned: Object.values(current.nodes).filter(
                    (n) => n.status === 'known',
                  ).length,
                  total: Object.keys(current.nodes).length,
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

      {/* 上滑图谱面板（大纲列表） */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setSheetOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 h-[80vh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="pt-2.5 flex justify-center shrink-0">
              <div className="w-9 h-1 rounded-full bg-gray-300/70" />
            </div>
            <div className="flex items-center justify-between px-5 pt-2 pb-2.5 border-b border-gray-100 shrink-0">
              <span className="font-serif text-lg text-gray-900">知识图谱</span>
              <button
                onClick={() => setSheetOpen(false)}
                className="p-1.5 -mr-1 rounded-md text-gray-400 active:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <TreeOutline
                nodes={current.nodes}
                rootId={current.rootId}
                activeId={current.activeId}
                onSelect={(id) => {
                  store.select(id);
                  setSheetOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
