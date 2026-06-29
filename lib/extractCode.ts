/**
 * 从模型回复里抽取 React 组件源码：
 * 优先取 ```jsx/tsx/js/react 代码块，否则在出现 export default 时退而取全文。
 */
export function extractCode(text: string): string {
  const fence = text.match(
    /```(?:jsx|tsx|js|javascript|react)?\s*\n([\s\S]*?)```/i,
  );
  if (fence) return fence[1].trim();
  if (text.includes('export default')) return text.trim();
  // 兜底：未闭合的代码块（流式中途）——去掉起始围栏
  const open = text.match(/```(?:jsx|tsx|js|javascript|react)?\s*\n([\s\S]*)$/i);
  if (open) return open[1].trim();
  return text.trim();
}
