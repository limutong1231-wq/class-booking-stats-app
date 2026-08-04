import Link from "next/link";
import { BarChart3, ChevronRight, Cloud, Dumbbell, Sparkles, Upload, UsersRound } from "lucide-react";
import { getHomeStatus } from "@/features/home/server";

export const dynamic = "force-dynamic";

const entries = [
  { href: "/upload", title: "上传课程截图", description: "上传、识别并人工确认", icon: Upload, primary: true },
  { href: "/classes", title: "查看课程记录", description: "浏览已保存课程和学员", icon: Dumbbell, primary: false },
  { href: "/members", title: "进入会员中心", description: "查看会员签到与历史课程", icon: UsersRound, primary: false },
  { href: "/statistics", title: "查看统计数据", description: "查看真实月度 Dashboard", icon: BarChart3, primary: false },
];

export default async function HomePage() {
  const { visionProvider: provider, supabaseConnected } = await getHomeStatus();

  return <div className="mx-auto max-w-2xl">
    <header className="mb-8 pt-3"><div className="mb-5 inline-flex rounded-2xl bg-lime/10 p-3 text-lime"><Sparkles size={24}/></div><p className="text-sm text-lime">AI 团课教练助手</p><h1 className="mt-2 text-4xl font-bold tracking-tight">今天，从一张截图开始</h1><p className="mt-3 max-w-lg text-sm leading-6 text-zinc-400">快速录入课程、核对出勤，并随时查看会员课次。</p></header>
    <section className="mb-6 grid grid-cols-2 gap-3" aria-label="系统状态">
      <StatusCard icon={Sparkles} label="识别模式" value={provider === "mock" ? "Mock 模式" : "OpenAI 模式"} ok/>
      <StatusCard icon={Cloud} label="数据服务" value={supabaseConnected ? "Supabase 已连接" : "Supabase 未连接"} ok={supabaseConnected}/>
    </section>
    <section className="space-y-3">{entries.map(({ href, title, description, icon: Icon, primary }) => <Link href={href} key={href} className={`card flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:border-white/20 ${primary ? "border-lime/25 bg-lime/[.06]" : ""}`}><span className={`rounded-xl p-3 ${primary ? "bg-lime text-black" : "bg-white/5 text-zinc-300"}`}><Icon size={21}/></span><span className="min-w-0 flex-1"><strong className="block">{title}</strong><span className="mt-1 block text-xs text-zinc-500">{description}</span></span><ChevronRight className="text-zinc-600" size={18}/></Link>)}</section>
  </div>;
}

function StatusCard({ icon: Icon, label, value, ok }: { icon: typeof Cloud; label: string; value: string; ok: boolean }) {
  return <div className="card p-3.5"><div className="flex items-center gap-2 text-xs text-zinc-500"><Icon size={14}/>{label}</div><div className="mt-2 flex items-center gap-2 text-sm font-medium"><span className={`h-2 w-2 rounded-full ${ok ? "bg-lime" : "bg-red-400"}`}/>{value}</div></div>;
}
