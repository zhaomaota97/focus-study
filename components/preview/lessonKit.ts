/**
 * 预制的「课程屏幕框架」源码，作为 /lesson-kit.js 注入 Sandpack。
 * AI 生成的 /App.js 通过 `import { Lesson, Screen } from './lesson-kit'` 引用它，
 * 把各阶段声明成「屏」，获得：
 *  - 竖向连成一条线、逐屏推进（「继续 ↓」由框架提供）
 *  - 第一屏自动注入「概念讲解」（来自宿主的 /lesson-data.js，术语可点 → 新建节点）
 *  - 在用户当前所在的那一屏「就地插入一屏对话」
 * 对话/术语都不在沙箱里生成代码：框架把事件 postMessage 给宿主，宿主负责调用接口/建节点。
 *  - fs-ask / fs-ask-chunk / fs-ask-done：就地提问
 *  - fs-term：点击讲解里的术语
 *  - fs-mastered：完成屏「我懂了」（由生成代码触发）
 */
export const LESSON_KIT = String.raw`
import React, { useState, useRef, useEffect } from 'react';
import { INTRO, CONCEPT } from './lesson-data';

let _uid = 0;
const uid = () => 'q' + (++_uid) + '_' + Math.floor(performance.now());

export function Screen({ children, className = '' }) {
  return (
    <section className={'min-h-screen w-full px-5 py-8 flex flex-col justify-center ' + className}>
      <div className="w-full max-w-2xl mx-auto">{children}</div>
    </section>
  );
}

function parseTerms(text) {
  const parts = [];
  const re = /\[\[(.+?)\]\]/g;
  let last = 0;
  let m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push({ t: text.slice(last, m.index), term: false });
    parts.push({ t: m[1], term: true });
    last = re.lastIndex;
  }
  if (last < text.length) parts.push({ t: text.slice(last), term: false });
  return parts;
}

function IntroScreen({ text }) {
  const askTerm = (term) => {
    try { window.parent.postMessage({ type: 'fs-term', term }, '*'); } catch (e) {}
  };
  const parts = parseTerms(text);
  return (
    <section className="min-h-screen w-full px-5 py-8 flex flex-col justify-center">
      <div className="w-full max-w-2xl mx-auto">
        <div className="text-xs font-medium text-indigo-600 mb-3">概念讲解</div>
        <p className="text-[1.35rem] leading-relaxed text-gray-900 font-serif">
          {parts.map((p, i) =>
            p.term ? (
              <button
                key={i}
                onClick={() => askTerm(p.t)}
                className="underline decoration-dotted decoration-indigo-400 underline-offset-4 text-indigo-700 hover:text-indigo-500 font-medium"
              >
                {p.t}
              </button>
            ) : (
              <span key={i}>{p.t}</span>
            )
          )}
        </p>
        {parts.some((p) => p.term) && (
          <div className="text-xs text-gray-400 mt-4">点下划线的词，不懂可加为新的学习节点</div>
        )}
      </div>
    </section>
  );
}

function ChatScreen({ id, entries }) {
  return (
    <section id={id} className="min-h-screen w-full bg-gray-50 border-t-4 border-indigo-100 px-5 py-8 flex flex-col">
      <div className="w-full max-w-2xl mx-auto flex flex-col gap-3">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-medium text-indigo-600">💬 就这一屏的追问</span>
          <span className="text-xs text-gray-400">不影响学习进度</span>
        </div>
        {entries.map((e, i) => (
          <div key={i} className="flex flex-col gap-2">
            <div className="self-end max-w-[85%] rounded-2xl rounded-br-sm bg-indigo-600 text-white px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap">{e.q}</div>
            <div className="self-start max-w-[90%] rounded-2xl rounded-bl-sm bg-white border border-gray-200 text-gray-800 px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap">{e.a ? e.a : '正在思考…'}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Lesson({ concept = '', children }) {
  const declared = React.Children.toArray(children);
  const intro = (INTRO || '').trim();
  const items = intro ? [<IntroScreen key="intro" text={intro} />, ...declared] : declared;
  const conceptName = concept || CONCEPT || '';

  const [unlocked, setUnlocked] = useState(1);
  const [inserts, setInserts] = useState({});
  const [text, setText] = useState('');
  const [pending, setPending] = useState(false);
  const [scrollTo, setScrollTo] = useState(null);
  const sectionsRef = useRef([]);
  const currentRef = useRef(0);

  useEffect(() => {
    function onMsg(ev) {
      const d = (ev && ev.data) || {};
      if (d.type !== 'fs-ask-chunk' && d.type !== 'fs-ask-done') return;
      setInserts((prev) => {
        const next = {};
        for (const k in prev) next[k] = prev[k].map((it) => (it.id === d.id ? { ...it, a: d.text } : it));
        return next;
      });
      if (d.type === 'fs-ask-done') setPending(false);
    }
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) {
          const idx = Number(e.target.getAttribute('data-si'));
          if (!Number.isNaN(idx)) currentRef.current = idx;
        }
      }),
      { threshold: 0.5 }
    );
    sectionsRef.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [unlocked, inserts]);

  useEffect(() => {
    if (!scrollTo) return;
    const t = setTimeout(() => {
      const el = document.getElementById(scrollTo);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setScrollTo(null);
    }, 60);
    return () => clearTimeout(t);
  }, [scrollTo]);

  const ask = () => {
    const q = text.trim();
    if (!q || pending) return;
    setText('');
    setPending(true);
    const after = currentRef.current;
    const id = uid();
    let context = '';
    const el = sectionsRef.current[after];
    if (el && el.innerText) context = el.innerText.slice(0, 800);
    setInserts((prev) => ({ ...prev, [after]: [...(prev[after] || []), { id, q, a: '' }] }));
    try {
      window.parent.postMessage({ type: 'fs-ask', id, text: q, context, concept: conceptName }, '*');
    } catch (e) {}
    setScrollTo('lesson-chat-' + after);
  };

  const next = () => {
    setUnlocked((u) => {
      const nu = Math.min(u + 1, items.length);
      setScrollTo('lesson-screen-' + (nu - 1));
      return nu;
    });
  };

  const rows = [];
  for (let i = 0; i < items.length && i < unlocked; i++) {
    rows.push(
      <div key={'s' + i} id={'lesson-screen-' + i} data-si={i} ref={(el) => (sectionsRef.current[i] = el)}>
        {items[i]}
      </div>
    );
    if (inserts[i]) rows.push(<ChatScreen key={'c' + i} id={'lesson-chat-' + i} entries={inserts[i]} />);
  }

  const canContinue = unlocked < items.length;

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <div className="pb-28">{rows}</div>

      {canContinue && (
        <div className="flex justify-center pb-28 -mt-10">
          <button onClick={next} className="px-6 py-2.5 rounded-full bg-indigo-600 text-white text-sm font-medium shadow-sm hover:bg-indigo-500 transition-colors">
            继续 ↓
          </button>
        </div>
      )}

      <div className="fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur border-t border-gray-200 px-3 py-2">
        <div className="max-w-2xl mx-auto flex items-center gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') ask(); }}
            placeholder="提问 / 质疑这一屏：AI 导师就地解答，有错直说、没错不附和"
            className="flex-1 min-w-0 rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm outline-none focus:border-indigo-300"
          />
          <button
            onClick={ask}
            disabled={!text.trim() || pending}
            className="shrink-0 px-4 py-2 rounded-full bg-indigo-600 text-white text-sm hover:bg-indigo-500 disabled:bg-gray-200 disabled:text-gray-400 transition-colors"
          >
            {pending ? '回答中' : '发送'}
          </button>
        </div>
      </div>
    </div>
  );
}
`;
