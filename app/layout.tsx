import type { Metadata } from "next";
import Script from "next/script";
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
      {/* HTTP(非安全上下文)下补齐 crypto.subtle，Sandpack 依赖它算哈希。
          beforeInteractive 会被 Next 自动提升到 <head> 并在水合前执行。 */}
      <Script src="/crypto-polyfill.js" strategy="beforeInteractive" />
      <body className="antialiased">
        <CapacitorBack />
        {children}
      </body>
    </html>
  );
}
