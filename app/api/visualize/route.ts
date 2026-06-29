import { streamText } from 'ai';
import { vizModel, VIZ_SYSTEM, knownBlock } from '@/lib/ai';

export const runtime = 'nodejs';
export const maxDuration = 120;

export async function POST(req: Request) {
  const { label, design, known, error, prevSource } = await req.json();
  const knownCtx = knownBlock(known);

  let prompt: string;
  if (error && prevSource) {
    prompt = `下面这个讲解「${label}」的 React 组件运行报错，请修复并返回完整修正后的组件（仍然只输出一个 \`\`\`jsx 代码块，保持原有的“预测→探索→挑战→检测”学习闭环）。

错误信息：
${error}

当前代码：
\`\`\`jsx
${prevSource}
\`\`\``;
  } else if (design) {
    prompt = `【概念】${label}

【教学设计方案 JSON】
${JSON.stringify(design, null, 2).replace(/\[\[|\]\]/g, '')}${knownCtx}

请严格据此生成实现完整学习闭环（预测→探索→挑战→检测）的 React 组件。`;
  } else {
    prompt = `【概念】${label}${knownCtx}

请先自行做教学设计（学习目标、常见误区、一个预测问题、需要实时可视化的“看不见的量”、2~4 个有意义参数、一个目标导向挑战、一个结尾回忆小测），再生成实现“预测→探索→挑战→检测”学习闭环的 React 组件。`;
  }

  const result = streamText({
    model: vizModel(),
    system: VIZ_SYSTEM,
    prompt,
    temperature: 0.4,
  });

  return result.toTextStreamResponse();
}
