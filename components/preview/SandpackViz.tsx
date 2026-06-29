'use client';

import { useEffect, useRef, useState } from 'react';
import {
  SandpackProvider,
  SandpackLayout,
  SandpackPreview,
  useSandpack,
} from '@codesandbox/sandpack-react';
import { Wrench, Loader2 } from 'lucide-react';
import { streamPost } from '@/lib/stream';
import { LESSON_KIT } from './lessonKit';

// 生成期间的提示语：游戏感 + 跨领域金句 + 冷知识 + 戏谑，穿插轮换，让等待也有收获
const GEN_HINTS = [
  '正在召唤知识精灵 🧚',
  '「我没有特别的天赋，只有强烈的好奇心。」—— 爱因斯坦',
  '正在偷偷翻教科书，别告诉老师…',
  '「我唯一知道的，就是我一无所知。」—— 苏格拉底',
  '冷知识：光一秒可绕地球约七圈半。',
  '「其实地上本没有路，走的人多了，也便成了路。」—— 鲁迅',
  '把难点拆成一个个小怪 👾',
  '「求知若饥，虚心若愚。」—— 乔布斯',
  '知识就是力量，今天有点用力过猛 💪',
  '「那不能杀死我的，使我更强大。」—— 尼采',
  '冷知识：人脑约有 860 亿个神经元。',
  '「凡是过去，皆为序章。」—— 莎士比亚',
  '让冰冷的数字跳起舞 💃',
  '「想象力比知识更重要。」—— 爱因斯坦',
  '这题超纲了，不过 AI 没在怕的 😎',
  '「学而不思则罔，思而不学则殆。」—— 孔子',
  '傅里叶：任何周期信号都能拆成正弦波的叠加。',
  '「我用一生去学习像孩子那样画画。」—— 毕加索',
  '调配理解的化学反应 🧪',
  '「我无法创造的，我就还没真正理解。」—— 费曼',
  '学海无涯，回头是岸（已划掉）。',
  '「千里之行，始于足下。」—— 老子',
  '冷知识：0.999… 在数学上严格等于 1。',
  '「我心里暗暗设想，天堂应该是图书馆的模样。」—— 博尔赫斯',
  '生成可以拨弄的旋钮 🎛',
  '「预测未来最好的方式，就是创造它。」—— 阿兰·凯',
  '据说理解了就不难了——据说。',
  '「我思故我在。」—— 笛卡尔',
  '冷知识：一个细胞里的 DNA 拉直约有 2 米长。',
  '「在隆冬，我终于知道身上有一个不可战胜的夏天。」—— 加缪',
  '给概念上色、打光 🎨',
  '「站在巨人的肩上，才看得更远。」—— 牛顿',
  '头发还在，灵感已到 ✨',
  '「吾生也有涯，而知也无涯。」—— 庄子',
  '蜂巢的六边形：用最少的材料，围出最大的空间。',
  '「简约，是终极的精致。」—— 达·芬奇',
  '给你的 Aha 时刻预热中 💡',
  '「教育是你能用来改变世界的最强武器。」—— 曼德拉',
  '公式正在做最后的挣扎…',
  '「凡不可言说的，应当保持沉默。」—— 维特根斯坦',
  '「给我一个支点，我能撬动地球。」—— 阿基米德',
  '「天空没有留下翅膀的痕迹，但我已飞过。」—— 泰戈尔',
  '绘制思维的电路图 ⚡',
  '正在说服这个概念配合演出…',
  '「知行合一。」—— 王阳明',
  '「能存活的不是最强的，而是最能适应变化的。」—— 达尔文',
  '「我梦见我的画，然后画下我的梦。」—— 梵高',
  '把抽象概念揉成能玩的玩具…',
  '「成功不是终点，失败也非末日，可贵的是继续前行的勇气。」—— 丘吉尔',
  '懂了懂了，其实还没——马上就懂。',
  '「知识就是力量。」—— 培根',
  '为你定制专属关卡…',
  '「世上只有一种英雄主义：看清生活真相后依然热爱它。」—— 罗曼·罗兰',
  '知识不会背叛你，但可能会迟到。',
  '「位我上者，灿烂星空；道德律令，在我心中。」—— 康德',
  '再施一点点魔法 ✨',
  '「一本书，该是劈开内心冰封大海的斧头。」—— 卡夫卡',
  '把枯燥除以二…',
  '「我们都在阴沟里，但仍有人仰望星空。」—— 王尔德',
  '正在校准难度曲线…',
];

function RotatingHint() {
  const [i, setI] = useState(() => Math.floor(Math.random() * GEN_HINTS.length));
  useEffect(() => {
    const id = setInterval(
      () => setI((x) => (x + 1) % GEN_HINTS.length),
      1900,
    );
    return () => clearInterval(id);
  }, []);
  return (
    <span
      key={i}
      className="hint-in text-[15px] text-center max-w-sm leading-relaxed text-gray-700"
    >
      {GEN_HINTS[i]}
    </span>
  );
}

const BOOTSTRAP = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

const root = createRoot(document.getElementById('root'));
root.render(<App />);
`.trim();

const SANDBOX_DEPS = {
  react: '^18.2.0',
  'react-dom': '^18.2.0',
  recharts: '^2.12.7',
  'framer-motion': '^11.3.19',
  'lucide-react': '^0.408.0',
};

function hash(str: string): string {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = (h * 33) ^ str.charCodeAt(i);
  return (h >>> 0).toString(36);
}

// 监听 Sandpack 的编译/运行错误，回传给宿主用于「一键修复」。
function ErrorListener({ onError }: { onError: (msg: string | null) => void }) {
  const { listen } = useSandpack();
  useEffect(() => {
    const stop = listen((msg) => {
      const m = msg as {
        type?: string;
        action?: string;
        title?: string;
        message?: string;
      };
      if (m.type === 'action' && m.action === 'show-error') {
        onError([m.title, m.message].filter(Boolean).join('\n') || '运行错误');
      }
      if (m.type === 'success') onError(null);
    });
    return () => stop();
  }, [listen, onError]);
  return null;
}

function SandpackInner({
  source,
  intro,
  concept,
  onError,
}: {
  source: string;
  intro: string;
  concept: string;
  onError: (msg: string | null) => void;
}) {
  const lessonData =
    `export const INTRO = ${JSON.stringify(intro || '')};\n` +
    `export const CONCEPT = ${JSON.stringify(concept || '')};\n`;
  return (
    <SandpackProvider
      key={hash(source)}
      template="react"
      theme="light"
      files={{
        '/App.js': source,
        '/index.js': BOOTSTRAP,
        '/lesson-kit.js': LESSON_KIT,
        '/lesson-data.js': lessonData,
        '/styles.css': `body { margin: 0; }`,
      }}
      customSetup={{ dependencies: SANDBOX_DEPS }}
      options={{
        externalResources: ['https://cdn.tailwindcss.com'],
        visibleFiles: ['/App.js'],
        activeFile: '/App.js',
      }}
    >
      <ErrorListener onError={onError} />
      <SandpackLayout style={{ height: '100%', border: 'none', borderRadius: 0 }}>
        <SandpackPreview
          showNavigator={false}
          showOpenInCodeSandbox={false}
          showRefreshButton={false}
          style={{ height: '100%' }}
        />
      </SandpackLayout>
    </SandpackProvider>
  );
}

interface SandpackVizProps {
  source: string;
  streaming: boolean;
  streamedChars: number;
  phase: 'design' | 'build' | null;
  /** 当前概念名，作为课程 SDK 内「就地提问」的上下文 */
  concept: string;
  /** 概念讲解（含 [[术语]]），作为课程第一屏注入沙箱 */
  explanation: string;
  onUnderstood: () => void;
  /** 点击讲解里的术语 → 新建学习节点 */
  onTerm: (term: string) => void;
  onFix: (error: string) => void;
}

export function SandpackViz({
  source,
  streaming,
  streamedChars,
  phase,
  concept,
  explanation,
  onUnderstood,
  onTerm,
  onFix,
}: SandpackVizProps) {
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // 切换节点 / 重新生成时清空旧错误
  useEffect(() => setError(null), [source]);

  // 监听课程 SDK 的 postMessage：
  //  - fs-mastered：「我懂了」→ 标记掌握
  //  - fs-ask：就地提问 → 宿主调 /api/chat，把答案流式回传给沙箱（fs-ask-chunk / fs-ask-done）
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data as
        | {
            type?: string;
            id?: string;
            text?: string;
            context?: string;
            concept?: string;
            term?: string;
          }
        | null;
      if (!d) return;
      if (d.type === 'fs-mastered') {
        onUnderstood();
        return;
      }
      if (d.type === 'fs-term' && d.term) {
        onTerm(d.term);
        return;
      }
      if (d.type === 'fs-ask' && d.id && e.source) {
        const src = e.source as Window;
        const id = d.id;
        const reply = (text: string, done: boolean) => {
          try {
            src.postMessage(
              { type: done ? 'fs-ask-done' : 'fs-ask-chunk', id, text },
              '*',
            );
          } catch {
            /* ignore */
          }
        };
        streamPost(
          '/api/chat',
          {
            label: d.concept || concept,
            messages: [{ role: 'user', content: d.text ?? '' }],
            context: d.context,
          },
          (full) => reply(full, false),
        )
          .then((full) => reply(full.trim() || '（无回应）', true))
          .catch(() => reply('（回答失败，请稍后重试）', true));
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [onUnderstood, onTerm, concept]);

  let bodyEl;
  if (streaming) {
    bodyEl = (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-gray-500 px-6">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
        <RotatingHint />
        <span className="text-xs text-gray-400">
          {phase === 'design'
            ? '设计教学方案 · 第 1 步 / 共 2 步'
            : `编写组件 · ${streamedChars} 字符`}
        </span>
      </div>
    );
  } else if (!source) {
    bodyEl = (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-gray-400">
        <div className="text-5xl">🎨</div>
        <p className="text-sm">正在为你准备可视化讲解…</p>
      </div>
    );
  } else {
    bodyEl = (
      <div className="flex-1 min-h-0 preview-host">
        <SandpackInner
          source={source}
          intro={explanation}
          concept={concept}
          onError={setError}
        />
      </div>
    );
  }

  return (
    <div ref={rootRef} className="flex flex-col h-full bg-white">
      {error && !streaming && (
        <div className="flex items-center gap-2 px-3 py-2 bg-rose-50 border-b border-rose-200 text-xs text-rose-600 shrink-0">
          <span className="flex-1 truncate">运行出错：{error.split('\n')[0]}</span>
          <button
            onClick={() => onFix(error)}
            className="flex items-center gap-1 px-2 py-1 rounded-md bg-rose-100 hover:bg-rose-200 text-rose-700 transition-colors shrink-0"
          >
            <Wrench className="w-3.5 h-3.5" />
            一键修复
          </button>
        </div>
      )}
      {bodyEl}
    </div>
  );
}
