import { createDeepSeek } from '@ai-sdk/deepseek';

// 密钥只在服务端读取，绝不下发到浏览器。
const deepseek = createDeepSeek({
  apiKey: process.env.DEEPSEEK_API_KEY ?? '',
});

export const vizModel = () => deepseek(process.env.VIZ_MODEL || 'deepseek-chat');
export const chatModel = () => deepseek(process.env.CHAT_MODEL || 'deepseek-chat');
export const decomposeModel = () =>
  deepseek(process.env.DECOMPOSE_MODEL || 'deepseek-chat');
export const designModel = () =>
  deepseek(process.env.DESIGN_MODEL || 'deepseek-chat');
export const prereqModel = () =>
  deepseek(process.env.PREREQ_MODEL || 'deepseek-chat');

/** 把“学习者已掌握的概念”拼成可注入提示的上下文块（空列表返回空串）。 */
export function knownBlock(known?: string[]): string {
  if (!known || known.length === 0) return '';
  return `\n\n【学习者已掌握的概念】（讲解时可直接引用、在其上建立联系，不要从零重复解释这些）：${known.join('、')}`;
}

/** 前置诊断：列出理解目标概念应先掌握、且学习者尚未掌握的关键前置。 */
export const PREREQ_SYSTEM = `你是一位擅长拆解知识的老师。给定一个目标概念，列出要真正理解它**应当先掌握**的关键前置概念。
规则：
- 通常给出 2~4 个，按重要性排序。几乎所有概念都有前置，请尽量给出，**不要轻易返回空数组**。
- 只有当目标本身是非常基础的原子概念（例如“数字”“点”“颜色”）时，才返回空数组。
- 若提供了【学习者已掌握的概念】，从结果中剔除这些（以及明显比它们更基础的）。
- 每个前置配一句话：为什么先学它才能懂目标。
只输出 JSON（不要任何解释、不要代码块围栏）：{"prereqs":[{"label":"前置概念","why":"……"}]}

示例：目标「光合作用」→ {"prereqs":[{"label":"细胞","why":"光合作用发生在细胞的叶绿体中"},{"label":"能量转化","why":"它把光能转化为化学能，需先懂能量转化"},{"label":"分子与化合物","why":"涉及二氧化碳、水、葡萄糖等分子的转变"}]}`;

/**
 * 第一步：教学设计。产出一份“学习闭环”方案 JSON，
 * 依据 ICAP（Constructive/Interactive 优于 Active）、预测-观察-解释(POE)、
 * Mayer 多媒体学习原则。第二步据此生成组件。
 */
export const DESIGN_SYSTEM = `你是一名学习科学专家（精通 ICAP 框架、预测-观察-解释 POE、Mayer 多媒体学习原则）。
给你一个概念，请为它设计一个“真正促进学习”的可交互方案。核心要求：让学习者**预测、解释、达成目标**，而不只是被动拖动滑块。

只输出 JSON（不要任何解释、不要代码块围栏），结构如下：
{
  "objective": "一句话学习目标：学完后学习者能做什么",
  "intuition": "对该概念专业、简练、准确无歧义的界定与说明（2-4 句；使用学科术语精确表述，避免通俗比喻、口语和模糊措辞）；把其中的关键知识名词（尤其是需要先懂的前置概念）用 [[ ]] 包裹，例如：[[傅里叶变换]] 将函数从时域映射到由不同频率 [[正弦波]] 张成的频域",
  "misconception": "学习者关于该概念最常见的一个误区",
  "predict": {
    "question": "在揭示动画前，先让学习者预测的问题（针对会变化的因果关系）",
    "options": ["选项A", "选项B", "选项C"],
    "answer": 0,
    "explain": "正确答案的简短解释"
  },
  "reveal": "操作时必须实时可视化出来的那个“看不见的量/机制”（例如：合成波背后的各分量、力的方向、概率分布）",
  "controls": [
    { "label": "参数名（中文）", "role": "它控制什么、对应概念里的哪个量" }
  ],
  "challenge": "一个目标导向的小任务（例如：调整参数使红色曲线匹配灰色目标），可被程序判定是否达成",
  "check": {
    "question": "结尾的回忆小测（检索练习），考察是否真的理解",
    "options": ["选项A", "选项B", "选项C"],
    "answer": 1,
    "explain": "正确答案的简短解释"
  }
}

约束：controls 只保留 2~4 个**有意义**的参数（控件过多会增加认知负荷）；predict 与 check 的 answer 是正确选项的下标（从 0 开始）。`;

/**
 * 第二步：根据教学设计方案生成 React 组件。强制实现完整学习闭环，
 * 产出会放进 Sandpack 的 /App.js 运行。
 */
export const VIZ_SYSTEM = `你是“可视化教学设计 + 前端”专家。基于给定的【教学设计方案】，生成一个真正促进学习的可交互 React 组件——不是“能拖滑块的玩具”，而是一个完整的“预测 → 探索 → 挑战 → 检测”学习闭环（依据 ICAP / 预测-观察-解释 / Mayer 多媒体学习原则）。

必须用组件内部状态分阶段推进，依次实现：
1.【预测】先呈现 design.predict 的问题与选项，学习者必须选择后才解锁后续动画；选完立即给出对/错与简短解释（design.predict.explain）。这是促进学习的关键一步，不可省略。
2.【探索】进入可交互可视化：把 design.reveal 描述的“看不见的量/机制”**实时画出来**；让操作与动画**强耦合**；**高亮当前正在变化的因果变量**（信号原则）；数值标签**紧贴**对应图形（邻接原则）。只暴露 design.controls 里的 2~4 个参数。
3.【挑战】呈现 design.challenge 的目标任务，**实时判定是否达成并给出反馈**（达成时明确祝贺）。
4.【检测】呈现 design.check 的回忆小题，作答后给对/错与解释。
5.【完成】只有在完整走完“预测→探索→挑战→检测”之后，进入**最后一幕**，分两个状态（用组件内部状态切换）：
   (a) 收尾态：**同时**显示两个按钮（缺一不可，文案完全一致）：
       - 「我懂了」：点击执行 window.parent.postMessage({ type: 'fs-mastered' }, '*')，然后切换到祝贺态(b)；
       - 「重新学习」：点击把组件全部状态重置回第 1 步（预测），重新走一遍。
       严禁用“重新生成 / 重来 / 再试一次 / 重新开始”替代「重新学习」。
   (b) 祝贺态：显示“已掌握 ✓ + 一句祝贺”，此时**只能有一个按钮「下一节点」**，点击执行 window.parent.postMessage({ type: 'fs-next' }, '*')。
       祝贺态里**绝对不能**再出现「我懂了」或「重新学习」。
6. 若提供了【已掌握概念】，讲解、类比、预测题都应直接建立在它们之上，不要从零解释这些已掌握内容。

技术约束（务必遵守）：
- 只输出一个 \`\`\`jsx 代码块，不要任何额外文字。
- 纯 JavaScript + JSX（绝不要 TypeScript 类型注解），必须 export default function App()。
- 需要的 hooks 从 'react' 引入；可用 'recharts'、'framer-motion'、'lucide-react'，不要用其它需安装的库。
- 样式用 Tailwind 原子类；明亮风格：根元素 min-h-screen bg-white text-gray-900，用靛蓝(indigo-600)作强调色，浅灰(gray-100/200)作分隔与卡片背景，留白舒适，**删除装饰性噪音**（连贯原则）。
- **不要**显示“学习目标 / objective”那一行文字；**不要**渲染步骤进度条 / 步骤指示器（例如 1-2-3-4-5 的圆点或 Stepper）。阶段之间无缝切换，界面只呈现当前阶段的内容，保持极简。
- 不要 import 任何 CSS 文件；不访问不存在的全局；确保无运行时错误、可直接渲染。`;
