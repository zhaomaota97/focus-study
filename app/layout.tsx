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
        <CapacitorBack />
        {children}
      </body>
    </html>
  );
}
