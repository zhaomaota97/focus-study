import { generateText } from 'ai';
import { prereqModel, PREREQ_SYSTEM, knownBlock } from '@/lib/ai';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface Prereq {
  label: string;
  why: string;
}

function parsePrereqs(text: string): Prereq[] {
  try {
    const m = text.match(/\{[\s\S]*\}/);
    const data = JSON.parse(m ? m[0] : text);
    return (data.prereqs || [])
      .map((p: unknown) => {
        if (typeof p === 'string') return { label: p, why: '' };
        const o = p as { label?: string; why?: string };
        return o?.label ? { label: o.label, why: o.why || '' } : null;
      })
      .filter(Boolean)
      .slice(0, 4) as Prereq[];
  } catch {
    return [];
  }
}

/** 前置诊断：返回理解目标所需、且未掌握的关键前置概念。 */
export async function POST(req: Request) {
  const { label, known } = (await req.json()) as {
    label: string;
    known?: string[];
  };
  if (!label) return Response.json({ prereqs: [] });

  let prereqs: Prereq[] = [];
  try {
    const first = await generateText({
      model: prereqModel(),
      system: PREREQ_SYSTEM,
      prompt: `目标概念：「${label}」${knownBlock(known)}`,
      temperature: 0.3,
    });
    prereqs = parsePrereqs(first.text);

    // 弱模型偶尔偷懒返回空：对非原子概念强制重试一次
    if (prereqs.length === 0) {
      const retry = await generateText({
        model: prereqModel(),
        system: PREREQ_SYSTEM,
        prompt: `目标概念：「${label}」${knownBlock(known)}

上一次你没有给出前置概念。除非「${label}」是最基础的原子概念，否则必须给出至少 2 个关键前置。请重新输出 JSON。`,
        temperature: 0.5,
      });
      prereqs = parsePrereqs(retry.text);
    }
  } catch {
    prereqs = [];
  }
  return Response.json({ prereqs });
}
