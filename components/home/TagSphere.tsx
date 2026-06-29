'use client';

import { useEffect, useRef, type PointerEvent } from 'react';

interface TagSphereProps {
  terms: string[];
  onPick: (term: string) => void;
  size?: number;
}

const SIZE_POOL = [13, 14, 15, 16];
// 慢速 idle 角速度（rad/帧）。Y 为绕竖轴的主旋转
const BASE_X = 0.0002;
const BASE_Y = 0.0007;
const SENS = 0.006; // 拖拽灵敏度（rad/px）
const VMAX = 0.06; // 角速度上限

const clampV = (v: number) => Math.max(-VMAX, Math.min(VMAX, v));

/**
 * 3D 球形词云：像地球仪一样可触摸拨动。
 * 默认缓慢自转；用户拖拽（搓球）则快速旋转，松手后带惯性滑行、衰减回慢速。
 * 单击词条 = 开始学习（拖拽时不触发）。
 */
export function TagSphere({ terms, onPick, size = 440 }: TagSphereProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hovered = useRef(-1);

  const ang = useRef({ x: 0.5, y: 0 }); // 当前旋转角
  const vel = useRef({ x: BASE_X, y: BASE_Y }); // 角速度
  const drag = useRef({ on: false, lastX: 0, lastY: 0, moved: false });

  useEffect(() => {
    const N = terms.length;
    const R = size / 2 - 30;
    const cx = size / 2;
    const cy = size / 2;

    const pts = terms.map((_, i) => {
      const phi = Math.acos(-1 + (2 * i + 1) / N);
      const theta = Math.sqrt(N * Math.PI) * phi;
      return {
        x: Math.cos(theta) * Math.sin(phi),
        y: Math.sin(theta) * Math.sin(phi),
        z: Math.cos(phi),
      };
    });

    let raf = 0;
    const frame = () => {
      if (!drag.current.on) {
        ang.current.x += vel.current.x;
        ang.current.y += vel.current.y;
        // 动量衰减回慢速 idle
        vel.current.x += (BASE_X - vel.current.x) * 0.04;
        vel.current.y += (BASE_Y - vel.current.y) * 0.04;
      }
      const sinX = Math.sin(ang.current.x);
      const cosX = Math.cos(ang.current.x);
      const sinY = Math.sin(ang.current.y);
      const cosY = Math.cos(ang.current.y);

      for (let i = 0; i < pts.length; i++) {
        const el = itemRefs.current[i];
        if (!el) continue;
        const { x, y, z } = pts[i];
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;
        const y2 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;

        const px = cx + x1 * R;
        const py = cy + y2 * R;
        const depth = (z2 + 1) / 2;
        const isHov = hovered.current === i;
        const scale = (0.55 + depth * 0.7) * (isHov ? 1.3 : 1);
        const r = Math.round(154 + (47 - 154) * depth);
        const g = Math.round(170 + (62 - 170) * depth);
        const b = Math.round(198 + (90 - 198) * depth);
        el.style.transform = `translate(-50%, -50%) translate(${px}px, ${py}px) scale(${scale})`;
        el.style.opacity = String(isHov ? 1 : 0.4 + depth * 0.6);
        el.style.filter = isHov ? 'none' : `blur(${(1 - depth) * 1.1}px)`;
        el.style.color = isHov ? '#2f3e5a' : `rgb(${r},${g},${b})`;
        el.style.zIndex = String(isHov ? 999 : Math.round(depth * 100));
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [terms, size]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    drag.current = {
      on: true,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current.on) return;
    const dx = e.clientX - drag.current.lastX;
    const dy = e.clientY - drag.current.lastY;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.current.moved = true;
    ang.current.y += dx * SENS;
    ang.current.x += -dy * SENS;
    vel.current = { x: clampV(-dy * SENS), y: clampV(dx * SENS) };
    drag.current.lastX = e.clientX;
    drag.current.lastY = e.clientY;
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    drag.current.on = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      className="relative mx-auto cursor-grab active:cursor-grabbing"
      style={{ width: size, height: size, touchAction: 'none' }}
    >
      {/* 极淡的背景光晕 */}
      <div
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(47,62,90,0.07), transparent 68%)',
        }}
      />
      {terms.map((t, i) => (
        <button
          key={t}
          ref={(el) => {
            itemRefs.current[i] = el;
          }}
          onClick={() => {
            if (!drag.current.moved) onPick(t);
          }}
          onMouseEnter={() => {
            hovered.current = i;
          }}
          onMouseLeave={() => {
            hovered.current = -1;
          }}
          className="absolute left-0 top-0 whitespace-nowrap font-medium rounded-full px-2.5 py-1 transition-[background,box-shadow] duration-150 hover:bg-white hover:shadow-md cursor-pointer"
          style={{
            opacity: 0,
            fontSize: SIZE_POOL[(i * 3) % SIZE_POOL.length],
            willChange: 'transform, opacity, filter',
          }}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
