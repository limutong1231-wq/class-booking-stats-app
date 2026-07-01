import type { Metadata } from "next";
import "./globals.css";
import { Nav } from "@/components/nav";

export const metadata: Metadata = { title: "团课统计", description: "从约课截图快速统计上课次数" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body><Nav/><main className="mx-auto min-h-screen max-w-5xl px-4 pb-24 pt-8 md:pb-10">{children}</main></body></html>;
}
