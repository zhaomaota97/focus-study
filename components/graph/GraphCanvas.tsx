'use client';

import {
  useMemo,
  useRef,
  useState,
  useCallback,
  useEffect,
  useLayoutEffect,
} from 'react';
import { PanelLeftClose, Home } from 'lucide-react';
import type { GraphNode } from '@/lib/types';

const NODE_W = 160;
const NODE_H = 44;
const GAP_X = 30; // 兄弟节点横向间距
const GAP_Y = 74; // 层级纵向间距

interface Layout {
  pos: Record<string, { x: number; y: number }>;
  w: number;
  h: number;
}

function computeLayout(
  nodes: Record<string, GraphNode>,
  rootId: string,
  collapsed: Set<string>,
): Layout {
  const pos: Record<string, { x: number; y: number }> = {};
  if (!nodes[rootId]) return { pos, w: 0, h: 0 };

  const hidden = (id: string) =>
    !nodes[id]?.children?.length || collapsed.has(id);

  // 自上而下：深度决定 y，兄弟沿 x 排布。x 为节点左边缘，y 为节点纵向中心。
  const calcWidth = (id: string): number => {
    if (hidden(id)) return NODE_W + GAP_X;
    return nodes[id].children.reduce((s, c) => s + calcWidth(c), 0);
  };

  const assign = (id: string, xStart: number, y: number): number => {
    const n = nodes[id];
    if (hidden(id)) {
      pos[id] = { x: xStart + GAP_X / 2, y };
      return xStart + NODE_W + GAP_X;
    }
    let curX = xStart;
    for (const c of n.children) curX = assign(c, curX, y + NODE_H + GAP_Y);
    const first = pos[n.children[0]].x;
    const last = pos[n.children[n.children.length - 1]].x;
    pos[id] = { x: (first + last) / 2, y };
    return xStart + calcWidth(id);
  };

  assign(rootId, 40, 100);
  let w = 0;
  let h = 0;
  for (const id in pos) {
    w = Math.max(w, pos[id].x + NODE_W + 100);
    h = Math.max(h, pos[id].y + NODE_H + 100);
  }
  return { pos, w, h };
}

interface GraphCanvasProps {
  nodes: Record<string, GraphNode>;
  rootId: string;
  activeId: string | null;
  onSelect: (id: string) => void;
  onCollapse?: () => void;
  onHome?: () => void;
}

export function GraphCanvas({
  nodes,
  rootId,
  activeId,
  onSelect,
  onCollapse,
  onHome,
}: GraphCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef({ on: false, x: 0, y: 0, sl: 0, st: 0 });

  // 缩放（滚轮/手势）。scaleRef 与 state 同步，供事件回调读最新值
  const [scale, setScale] = useState(1);
  const scaleRef = useRef(1);
  const zoomTo = useRef<{
    cx: number;
    cy: number;
    contentX: number;
    contentY: number;
  } | null>(null);

  // 折叠集合：默认全部展开，只有手动点折叠开关才收起
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const toggleCollapse = useCallback((id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const { pos, w, h } = useMemo(
    () => computeLayout(nodes, rootId, collapsed),
    [nodes, rootId, collapsed],
  );

  // 选中节点变化时平滑居中，便于在摸底/生长时跟随当前概念
  useEffect(() => {
    const c = containerRef.current;
    if (!activeId || !c || !pos[activeId]) return;
    const p = pos[activeId];
    const s = scaleRef.current;
    c.scrollTo({
      left: Math.max(0, p.x * s - c.clientWidth / 2 + (NODE_W * s) / 2),
      top: Math.max(0, p.y * s - c.clientHeight / 2),
      behavior: 'smooth',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, collapsed]);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.node-card')) return;
    const c = containerRef.current;
    if (!c) return;
    drag.current = {
      on: true,
      x: e.pageX,
      y: e.pageY,
      sl: c.scrollLeft,
      st: c.scrollTop,
    };
    c.classList.add('cursor-grabbing');
  }, []);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!drag.current.on) return;
    const c = containerRef.current;
    if (!c) return;
    c.scrollLeft = drag.current.sl - (e.pageX - drag.current.x);
    c.scrollTop = drag.current.st - (e.pageY - drag.current.y);
  }, []);

  const endDrag = useCallback(() => {
    drag.current.on = false;
    containerRef.current?.classList.remove('cursor-grabbing');
  }, []);

  // 以容器中心为锚点缩放到指定倍率
  const setZoomCentered = useCallback((next: number) => {
    const c = containerRef.current;
    if (!c) return;
    const old = scaleRef.current;
    const clamped = Math.min(2.5, Math.max(0.25, next));
    const cx = c.clientWidth / 2;
    const cy = c.clientHeight / 2;
    zoomTo.current = {
      cx,
      cy,
      contentX: (c.scrollLeft + cx) / old,
      contentY: (c.scrollTop + cy) / old,
    };
    scaleRef.current = clamped;
    setScale(clamped);
  }, []);

  // 滚轮 / 触控板手势缩放（以光标为锚点）。原生 non-passive 监听以便 preventDefault
  useEffect(() => {
    const c = containerRef.current;
    if (!c) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = c.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const old = scaleRef.current;
      const next = Math.min(
        2.5,
        Math.max(0.25, old * (e.deltaY < 0 ? 1.1 : 1 / 1.1)),
      );
      if (next === old) return;
      zoomTo.current = {
        cx,
        cy,
        contentX: (c.scrollLeft + cx) / old,
        contentY: (c.scrollTop + cy) / old,
      };
      scaleRef.current = next;
      setScale(next);
    };
    c.addEventListener('wheel', onWheel, { passive: false });
    return () => c.removeEventListener('wheel', onWheel);
  }, []);

  // 双指捏合缩放（单指平移交给容器原生滚动）
  useEffect(() => {
    const c = containerRef.current;
    if (!c) return;
    let pinch: {
      dist: number;
      scale: number;
      cx: number;
      cy: number;
      contentX: number;
      contentY: number;
    } | null = null;
    const dist = (a: Touch, b: Touch) =>
      Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      const [a, b] = [e.touches[0], e.touches[1]];
      const rect = c.getBoundingClientRect();
      const cx = (a.clientX + b.clientX) / 2 - rect.left;
      const cy = (a.clientY + b.clientY) / 2 - rect.top;
      const old = scaleRef.current;
      pinch = {
        dist: dist(a, b),
        scale: old,
        cx,
        cy,
        contentX: (c.scrollLeft + cx) / old,
        contentY: (c.scrollTop + cy) / old,
      };
    };
    const onMove = (e: TouchEvent) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const d = dist(e.touches[0], e.touches[1]);
      const next = Math.min(
        2.5,
        Math.max(0.25, pinch.scale * (d / pinch.dist)),
      );
      zoomTo.current = {
        cx: pinch.cx,
        cy: pinch.cy,
        contentX: pinch.contentX,
        contentY: pinch.contentY,
      };
      scaleRef.current = next;
      setScale(next);
    };
    const onEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinch = null;
    };
    c.addEventListener('touchstart', onStart, { passive: false });
    c.addEventListener('touchmove', onMove, { passive: false });
    c.addEventListener('touchend', onEnd);
    return () => {
      c.removeEventListener('touchstart', onStart);
      c.removeEventListener('touchmove', onMove);
      c.removeEventListener('touchend', onEnd);
    };
  }, []);

  // 缩放后调整滚动位置，使锚点（光标/中心）保持不动
  useLayoutEffect(() => {
    const z = zoomTo.current;
    const c = containerRef.current;
    if (z && c) {
      c.scrollLeft = z.contentX * scale - z.cx;
      c.scrollTop = z.contentY * scale - z.cy;
      zoomTo.current = null;
    }
  }, [scale]);

  const list = Object.values(nodes);
  const W = Math.max(w, 800);
  const H = Math.max(h, 600);

  return (
    <div className="relative h-full w-full">
      {/* 固定工具条：不随画布滚动 */}
      <div className="absolute top-6 left-6 z-30 flex items-center gap-1 bg-white/90 backdrop-blur border border-gray-200 px-2 py-1.5 rounded-full shadow-sm">
        {onHome && (
          <button
            onClick={onHome}
            title="返回首页 / 新主题"
            className="flex items-center gap-1 px-2 py-1 rounded-full text-xs text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            首页
          </button>
        )}
        {onCollapse && (
          <button
            onClick={onCollapse}
            title="收起知识图谱"
            className="flex items-center gap-1 px-2 py-1 rounded-full text-xs text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
          >
            <PanelLeftClose className="w-3.5 h-3.5" />
            收起
          </button>
        )}
      </div>

      {/* 缩放控制：固定右下角 */}
      <div className="absolute bottom-6 right-6 z-30 flex items-center gap-0.5 bg-white/90 backdrop-blur border border-gray-200 px-1 py-0.5 rounded-full shadow-sm text-gray-600">
        <button
          onClick={() => setZoomCentered(scaleRef.current / 1.2)}
          title="缩小"
          className="w-6 h-6 rounded-full hover:bg-gray-100 flex items-center justify-center text-base leading-none"
        >
          −
        </button>
        <button
          onClick={() => setZoomCentered(1)}
          title="重置缩放"
          className="text-xs px-1 tabular-nums hover:text-gray-900 min-w-[34px]"
        >
          {Math.round(scale * 100)}%
        </button>
        <button
          onClick={() => setZoomCentered(scaleRef.current * 1.2)}
          title="放大"
          className="w-6 h-6 rounded-full hover:bg-gray-100 flex items-center justify-center text-base leading-none"
        >
          +
        </button>
      </div>

      <div
        ref={containerRef}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={endDrag}
        onMouseLeave={endDrag}
        className="h-full w-full overflow-auto cursor-grab select-none bg-cream"
        style={{
          backgroundImage:
            'radial-gradient(rgba(0,0,0,0.06) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      >
        <div style={{ width: W * scale, height: H * scale }}>
          <div
            className="relative origin-top-left"
            style={{
              width: W,
              height: H,
              transform: `scale(${scale})`,
              transformOrigin: '0 0',
            }}
          >
        <svg className="absolute inset-0 pointer-events-none h-full w-full">
          <defs>
            <linearGradient id="edgeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(99,102,241,0.55)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0.14)" />
            </linearGradient>
          </defs>
          {list.flatMap((n) => {
            const c = pos[n.id];
            if (!c) return [];
            const parents = n.parents ?? (n.parentId ? [n.parentId] : []);
            return parents.map((pid) => {
              const p = pos[pid];
              if (!p) return null;
              return (
                <path
                  key={`edge-${pid}-${n.id}`}
                  d={`M ${p.x + NODE_W / 2} ${p.y + NODE_H / 2} C ${p.x + NODE_W / 2} ${p.y + NODE_H / 2 + 34}, ${c.x + NODE_W / 2} ${c.y - NODE_H / 2 - 34}, ${c.x + NODE_W / 2} ${c.y - NODE_H / 2}`}
                  fill="none"
                  stroke="url(#edgeGrad)"
                  strokeWidth={2}
                />
              );
            });
          })}
        </svg>

        {list.map((n) => {
          const c = pos[n.id];
          if (!c) return null;
          const isAct = n.id === activeId;
          const cls =
            n.status === 'known'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
              : isAct
                ? 'bg-indigo-50 border-indigo-400 text-indigo-700 shadow-[0_0_0_3px_rgba(99,102,241,0.12)]'
                : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300';
          return (
            <div
              key={n.id}
              onClick={() => onSelect(n.id)}
              className={`node-card node-pop absolute flex items-center justify-center px-3 py-2 rounded-xl border transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md ${cls}`}
              style={{
                width: NODE_W,
                left: c.x,
                top: c.y,
                transform: 'translateY(-50%)',
              }}
            >
              {n.status === 'known' && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-500 text-white text-[10px] flex items-center justify-center shadow ring-2 ring-gray-50">
                  ✓
                </span>
              )}
              <div className="text-sm font-medium truncate">{n.label}</div>
              {(n.children?.length ?? 0) > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleCollapse(n.id);
                  }}
                  title={collapsed.has(n.id) ? '展开' : '折叠'}
                  className="absolute left-1/2 -translate-x-1/2 -bottom-3 z-10 min-w-[22px] h-5 px-1 rounded-full bg-white border border-gray-300 text-[10px] font-semibold leading-none text-gray-500 flex items-center justify-center shadow-sm hover:border-indigo-400 hover:text-indigo-600 transition-colors"
                >
                  {collapsed.has(n.id) ? `▸${n.children?.length ?? 0}` : '▾'}
                </button>
              )}
            </div>
          );
        })}
          </div>
        </div>
      </div>
    </div>
  );
}
