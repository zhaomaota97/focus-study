'use client';

import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { GraphNode } from '@/lib/types';

interface TreeOutlineProps {
  nodes: Record<string, GraphNode>;
  rootId: string;
  activeId: string | null;
  onSelect: (id: string) => void;
}

function StatusDot({ status }: { status: GraphNode['status'] }) {
  if (status === 'known')
    return (
      <span className="w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] flex items-center justify-center shrink-0">
        ✓
      </span>
    );
  return (
    <span className="w-4 h-4 flex items-center justify-center shrink-0">
      <span className="w-2.5 h-2.5 rounded-full border-2 border-gray-300" />
    </span>
  );
}

/** 移动端知识树：缩进折叠大纲列表，触控友好 */
export function TreeOutline({
  nodes,
  rootId,
  activeId,
  onSelect,
}: TreeOutlineProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const rows: ReactNode[] = [];
  const seen = new Set<string>();
  const walk = (id: string, depth: number) => {
    const n = nodes[id];
    if (!n || seen.has(id)) return; // DAG：防重复
    seen.add(id);
    const kids = n.children ?? [];
    const hasKids = kids.length > 0;
    const isCollapsed = collapsed.has(id);
    const active = id === activeId;
    rows.push(
      <div
        key={id}
        className={`flex items-center gap-1.5 rounded-lg pr-2 ${active ? 'bg-indigo-50' : 'active:bg-gray-100'}`}
        style={{ paddingLeft: depth * 18 + 4 }}
      >
        {hasKids ? (
          <button
            onClick={() => toggle(id)}
            className="p-1.5 text-gray-400 shrink-0"
            aria-label="展开/折叠"
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        ) : (
          <span className="w-7 shrink-0" />
        )}
        <StatusDot status={n.status} />
        <button
          onClick={() => onSelect(id)}
          className={`flex-1 text-left py-2.5 text-sm truncate ${active ? 'text-indigo-700 font-medium' : 'text-gray-800'}`}
        >
          {n.label}
          {hasKids && isCollapsed && (
            <span className="text-gray-400 text-xs ml-1">({kids.length})</span>
          )}
        </button>
      </div>,
    );
    if (hasKids && !isCollapsed) kids.forEach((c) => walk(c, depth + 1));
  };
  walk(rootId, 0);

  return <div className="h-full overflow-y-auto py-2 px-1">{rows}</div>;
}
