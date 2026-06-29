/** POST 一个 JSON，读取纯文本流（AI SDK toTextStreamResponse），每次回调累积全文。 */
export async function streamPost(
  url: string,
  body: unknown,
  onDelta: (full: string) => void,
): Promise<string> {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok || !r.body) throw new Error(`请求失败 (${r.status})`);
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let full = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    full += dec.decode(value, { stream: true });
    onDelta(full);
  }
  return full;
}
