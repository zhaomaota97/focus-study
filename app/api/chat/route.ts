import { streamText, type CoreMessage } from 'ai';
import { chatModel, knownBlock } from '@/lib/ai';

export const runtime = 'nodejs';
export const maxDuration = 120;

export async function POST(req: Request) {
  const { label, messages, known } = (await req.json()) as {
    label: string;
    messages: CoreMessage[];
    known?: string[];
  };

  const result = streamText({
    model: chatModel(),
    system: `你是“智能导师”，正在讲解概念「${label}」。用简洁清晰的中文解答学生的追问，可用 Markdown。如果适合用可视化演示，请提示学生点击「生成可视化」按钮。${knownBlock(known)}`,
    messages,
    temperature: 0.4,
  });

  return result.toTextStreamResponse();
}
