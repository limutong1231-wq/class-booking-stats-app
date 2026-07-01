import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, CheckCircle2, Clock3, MapPin, UserRound } from "lucide-react";
import { getMemberDetail } from "@/features/members/server";
import type { MemberAttendanceHistory } from "@/types";

export const dynamic = "force-dynamic";

export default async function MemberDetailPage({ params }: { params: Promise<{ username: string }> }) {
  const rawUsername = (await params).username;
  const username = safeDecode(rawUsername);
  const member = await getMemberDetail(username).catch(() => null);
  if (!member) notFound();

  return <div className="mx-auto max-w-2xl">
    <Link href="/members" className="mb-5 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-white"><ArrowLeft size={16}/>返回会员列表</Link>
    <header className="card mb-6 p-5"><div className="flex items-center gap-4"><span className="flex h-14 w-14 items-center justify-center rounded-full bg-lime/10 text-lime"><UserRound size={26}/></span><div className="min-w-0"><p className="text-xs text-lime">会员详情</p><h1 className="mt-1 truncate text-3xl font-bold">{member.username}</h1></div></div><div className="mt-5 grid grid-cols-2 gap-3"><Stat label="本月签到" value={member.month_check_ins}/><Stat label="历史签到" value={member.total_check_ins}/></div></header>

    <section className="mb-6"><div className="mb-3 flex items-center gap-2"><Clock3 className="text-lime" size={18}/><h2 className="font-semibold">最近课程</h2></div><div className="grid gap-3 sm:grid-cols-2">{member.recent_classes.map((item) => <Link href={`/classes/${item.class_id}`} className="card p-4 transition hover:border-white/20" key={item.class_id}><strong className="block truncate text-sm">{item.course_name}</strong><p className="mt-2 flex items-center gap-2 text-xs text-zinc-500"><CalendarDays size={13}/>{formatTime(item.class_time)}</p><p className="mt-1 flex items-center gap-2 truncate text-xs text-zinc-600"><MapPin size={13}/>{item.store_name || "未填写门店"}</p></Link>)}</div></section>

    <section><div className="mb-3 flex items-center gap-2"><CheckCircle2 className="text-lime" size={18}/><h2 className="font-semibold">历史签到</h2></div><div className="card divide-y divide-white/5">{member.attendance_history.map((item, index) => <HistoryRow item={item} key={`${item.class_id}-${index}`}/>)}</div></section>
  </div>;
}

function Stat({ label, value }: { label: string; value: number }) { return <div className="rounded-xl bg-black/20 p-3"><p className="text-xs text-zinc-500">{label}</p><p className="mt-1 text-2xl font-bold text-lime">{value}<span className="ml-1 text-xs font-normal text-zinc-500">次</span></p></div>; }
function HistoryRow({ item }: { item: MemberAttendanceHistory }) { return <Link href={`/classes/${item.class_id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-white/[.02]"><CheckCircle2 className="shrink-0 text-lime" size={17}/><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{item.course_name}</strong><span className="mt-1 block text-xs text-zinc-600">{item.store_name || "未填写门店"} · {item.coach_name || "未填写教练"}</span></span><span className="shrink-0 text-right text-xs text-zinc-500">{formatTime(item.class_time)}</span></Link>; }
function formatTime(value: string) { return new Date(value).toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }); }
function safeDecode(value: string) { try { return decodeURIComponent(value); } catch { return value; } }
