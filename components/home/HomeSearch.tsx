'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { TOPICS } from '@/lib/topics';

/**
 * 首屏搜索框：内置打字机占位效果，自动循环打出推荐知识（TOPICS）。
 * 空输入时回车/点探索会采用当前正在展示的推荐词。
 */
export function HomeSearch({ onSubmit }: { onSubmit: (topic: string) => void }) {
  const [value, setValue] = useState('');
  const [typed, setTyped] = useState('');
  const curWord = useRef(TOPICS[0]);

  // 打字机：仅在输入为空时运行
  useEffect(() => {
    if (value) {
      setTyped('');
      return;
    }
    let wi = Math.floor(Math.random() * TOPICS.length);
    let ci = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const word = TOPICS[wi];
      curWord.current = word;
      if (!deleting) {
        ci += 1;
        setTyped(word.slice(0, ci));
        if (ci >= word.length) {
          deleting = true;
          timer = setTimeout(tick, 1300);
          return;
        }
        timer = setTimeout(tick, 110);
      } else {
        ci -= 1;
        setTyped(word.slice(0, ci));
        if (ci <= 0) {
          deleting = false;
          wi = (wi + 1) % TOPICS.length;
          timer = setTimeout(tick, 350);
          return;
        }
        timer = setTimeout(tick, 55);
      }
    };
    timer = setTimeout(tick, 500);
    return () => clearTimeout(timer);
  }, [value]);

  const submit = () => {
    const v = value.trim() || curWord.current.trim();
    if (v) {
      onSubmit(v);
      setValue('');
    }
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') submit();
  };

  return (
    <div className="relative w-full max-w-lg">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKey}
        className="w-full bg-white border border-[#e7e1d4] rounded-2xl pl-5 pr-24 py-4 text-base text-gray-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 transition-all shadow-[0_2px_18px_rgba(60,50,35,0.06)]"
      />
      {!value && (
        <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none text-gray-400 text-base">
          <span>{typed}</span>
          <span className="tw-caret" />
        </div>
      )}
      <button
        onClick={submit}
        className="absolute right-2 top-1/2 -translate-y-1/2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl px-5 py-2.5 text-sm font-medium active:scale-95 transition-all"
      >
        探索
      </button>
    </div>
  );
}
