import type { Metadata } from "next";
import "./globals.css";
import { CapacitorBack } from "@/components/CapacitorBack";

export const metadata: Metadata = {
  title: "生成式知识图谱",
  description: "AI 实时生成可交互的 React 可视化讲解",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        {/* HTTP(非安全上下文)下补齐 crypto.subtle，Sandpack 依赖它算哈希。
            作为 <body> 第一个子节点：在沙箱加载前同步执行，且不会像 <html>
            直接子节点那样被浏览器移动而导致水合(hydration)结构不匹配。 */}
        <script src="/crypto-polyfill.js" />
        <CapacitorBack />
        {children}
      </body>
    </html>
  );
}
