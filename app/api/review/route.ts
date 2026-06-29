import { streamText } from 'ai';
import { reviewModel, REVIEW_SYSTEM, knownBlock } from '@/lib/ai';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  const { concept, content, challenge, known } = await req.json();
  const knownCtx = knownBlock(known);

  const doubt =
    typeof challenge === 'string' && challenge.trim()
      ? challenge.trim()
      : '（学习者未具体说明，只是怀疑上面的内容可能有误。请你自行以最严格的标准全面复核。）';

  const prompt = `【概念】${concept}

【待审核的教学内容】
${content && String(content).trim() ? content : '（无文字讲解，仅有交互演示）'}

【学习者的质疑】
${doubt}${knownCtx}

请按系统要求严格复核并诚实作答。`;

  const result = streamText({
    model: reviewModel(),
    system: REVIEW_SYSTEM,
    prompt,
    temperature: 0.2,
  });

  return result.toTextStreamResponse();
}
