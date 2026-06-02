import { streamText, type CoreMessage } from 'ai';
import { chatModel, knownBlock } from '@/lib/ai';

export const runtime = 'nodejs';
export const maxDuration = 120;

export async function POST(req: Request) {
  const { label, messages, known, context } = (await req.json()) as {
    label: string;
    messages: CoreMessage[];
    known?: string[];
    context?: string;
  };

  const ctx =
    context && context.trim()
      ? `\n\n【当前这一屏给学习者的讲解】：${context.trim()}（学习者的提问大多是针对这屏内容，请紧扣它来回答）`
      : '';

  const result = streamText({
    model: chatModel(),
    system: `你是“AI 导师”，正在讲解概念「${label}」。学习者就当前这一屏的内容向你追问，请用简洁、准确、清晰的中文就地解答（2~5 句为宜，可用 Markdown）。紧扣问题、不跑题、不寒暄。${ctx}${knownBlock(known)}`,
    messages,
    temperature: 0.4,
  });

  return result.toTextStreamResponse();
}
