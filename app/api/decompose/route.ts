import { generateText } from 'ai';
import { decomposeModel } from '@/lib/ai';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  const { label } = await req.json();
  if (!label) return Response.json({ children: [] });

  let children: string[] = [];
  try {
    const { text } = await generateText({
      model: decomposeModel(),
      prompt: `将「${label}」拆解为 2~4 个更基础的前置概念。只输出 JSON：{"children":["概念A","概念B"]}，不要任何其它文字。`,
      temperature: 0.3,
    });
    const m = text.match(/\{[\s\S]*\}/);
    const data = JSON.parse(m ? m[0] : text);
    children = (data.children || [])
      .map((c: unknown) =>
        typeof c === 'string' ? c : (c as { label?: string })?.label,
      )
      .filter((s: unknown): s is string => typeof s === 'string' && s.length > 0);
  } catch {
    children = [];
  }
  return Response.json({ children });
}
