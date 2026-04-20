import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/sidebar";

export const metadata: Metadata = {
  title: "InsightAI - AI 用户调研超级助理",
  description: "通过 AI 能力缩短用户调研时间，提高决策效率",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <Sidebar />
        <main className="min-h-screen pl-[240px]">{children}</main>
      </body>
    </html>
  );
}
