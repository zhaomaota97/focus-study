import { generateText } from 'ai';
import { designModel, DESIGN_SYSTEM, knownBlock } from '@/lib/ai';

export const runtime = 'nodejs';
export const maxDuration = 60;

/** 第一步：为概念产出“学习闭环”教学设计方案 JSON。失败时返回 null。 */
export async function POST(req: Request) {
  const { label, known } = (await req.json()) as {
    label: string;
    known?: string[];
  };
  if (!label) return Response.json({ design: null });

  try {
    const { text } = await generateText({
      model: designModel(),
      system: DESIGN_SYSTEM,
      prompt: `概念：「${label}」${knownBlock(known)}

注意：若学习者已掌握某些前置，预测题与讲解应建立在其上，不要再考察或从零解释它们。`,
      temperature: 0.4,
    });
    const m = text.match(/\{[\s\S]*\}/);
    const design = JSON.parse(m ? m[0] : text);
    return Response.json({ design });
  } catch {
    return Response.json({ design: null });
  }
}
