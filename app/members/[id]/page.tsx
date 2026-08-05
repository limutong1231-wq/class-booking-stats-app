import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, MapPin, UserRound, XCircle } from "lucide-react";
import { getMemberDetail } from "@/features/members/server";
import type { MemberAttendanceHistory, MemberAttendanceStatusFilter } from "@/types";

export const dynamic = "force-dynamic";

type SearchParams = { status?: string | string[]; page?: string | string[] };

export default async function MemberDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> }) {
  const id = (await params).id;
  const query = await searchParams;
  let member;
  try {
    member = await getMemberDetail(id, { status: scalar(query.status), page: scalar(query.page) });
  } catch (error) {
    console.error("Failed to load member detail", error);
    return <DetailErrorState />;
  }
  if (!member) notFound();

  return <div className="space-y-6">
    <Link href="/members" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-white"><ArrowLeft size={16}/>返回会员列表</Link>
    <header className="card p-5"><div className="flex items-center gap-4"><span className="flex h-14 w-14 items-center justify-center rounded-full bg-lime/10 text-lime"><UserRound size={26}/></span><div className="min-w-0"><p className="text-xs text-lime">会员详情 · 稳定身份</p><h1 className="mt-1 truncate text-3xl font-bold">{member.username}</h1><p className="mt-1 text-xs text-zinc-600">首次 {formatDateTime(member.first_seen_at)} · 最近 {formatDateTime(member.last_seen_at)}</p>{member.aliases.length ? <p className="mt-2 truncate text-xs text-zinc-500">别名：{member.aliases.join(" · ")}</p> : null}</div></div></header>

    <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6" aria-label="会员统计摘要">
      <Kpi label="累计课程" value={member.total_classes} unit="节"/><Kpi accent label="累计签到" value={member.total_check_ins} unit="次"/><Kpi label="未签到" value={member.total_not_checked_in} unit="次"/><Kpi label="签到率" value={formatPercent(member.attendance_rate)}/><Kpi label="本月签到" value={member.month_check_ins} unit="次"/><Kpi label="近 30 天" value={member.last_30_days_check_ins} unit="次"/>
    </section>

    <section className="card overflow-hidden"><div className="border-b border-white/5 px-4 py-4"><h2 className="font-semibold">近 12 个月出勤趋势</h2><p className="mt-1 text-xs text-zinc-500">自然月 · Asia/Shanghai</p></div><div className="grid grid-cols-6 gap-2 p-4 md:grid-cols-12">{member.trend.map((item) => { const height = Math.max(4, item.checked_in_count * 16); return <div className="min-w-0 text-center" key={item.month} title={`${item.month} 参与${item.total_classes}节，签到${item.checked_in_count}次，未签到${item.not_checked_in_count}次`}><div className="flex h-24 items-end justify-center rounded-lg bg-black/20 p-1"><div className="w-full rounded bg-lime/75" style={{ height: `${Math.min(88, height)}px` }}/></div><p className="mt-2 truncate text-[10px] text-zinc-600">{item.month_label}</p><strong className="text-xs">{item.checked_in_count}</strong></div>; })}</div><div className="border-t border-white/5 px-4 py-3 text-xs text-zinc-500">近 90 天签到 <strong className="text-zinc-200">{member.last_90_days_check_ins}</strong> 次</div></section>

    <section className="space-y-3"><div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="font-semibold">课程历史</h2><p className="mt-1 text-xs text-zinc-500">共 {member.history_total} 条当前筛选记录</p></div><div className="flex rounded-xl bg-white/5 p-1">{STATUS_OPTIONS.map(([value, label]) => <Link className={`rounded-lg px-3 py-2 text-xs ${member.status === value ? "bg-lime text-black" : "text-zinc-500 hover:text-white"}`} href={`/members/${member.id}?status=${value}&page=1`} key={value}>{label}</Link>)}</div></div>
      <div className="card overflow-hidden">{member.attendance_history.length ? <div className="divide-y divide-white/5">{member.attendance_history.map((item) => <HistoryRow item={item} key={item.attendance_id}/>)}</div> : <div className="p-12 text-center text-sm text-zinc-500">当前筛选下暂无课程记录</div>}</div>
      <HistoryPagination id={member.id} status={member.status} current={member.history_page} total={member.history_total_pages}/>
    </section>
  </div>;
}

const STATUS_OPTIONS: Array<[MemberAttendanceStatusFilter, string]> = [["all", "全部"], ["checked_in", "已签到"], ["not_checked_in", "未签到"]];

function Kpi({ label, value, unit, accent = false }: { label: string; value: number | string; unit?: string; accent?: boolean }) { return <div className="card min-w-0 p-3"><p className="truncate text-[11px] text-zinc-500">{label}</p><p className={`mt-2 truncate text-2xl font-bold ${accent ? "text-lime" : ""}`}>{value}{unit ? <span className="ml-1 text-[10px] font-normal text-zinc-600">{unit}</span> : null}</p></div>; }
function HistoryRow({ item }: { item: MemberAttendanceHistory }) { return <Link href={`/classes/${item.class_id}`} className="grid gap-3 px-4 py-4 transition hover:bg-white/[.025] md:grid-cols-[9rem_minmax(0,1fr)_10rem_8rem_6rem] md:items-center"><span className="flex items-center gap-2 text-xs text-zinc-500"><CalendarDays size={14}/>{formatDateTime(item.class_time)}</span><strong className="min-w-0 truncate text-sm">{item.course_name}</strong><span className="flex min-w-0 items-center gap-1 truncate text-xs text-zinc-600"><MapPin size={13}/>{item.store_name || "未填写门店"}</span><span className="min-w-0 truncate text-xs text-zinc-600">{item.coach_name || "未填写教练"}</span><span className={`flex items-center gap-1 text-xs ${item.checked_in ? "text-lime" : "text-orange-300"}`}>{item.checked_in ? <CheckCircle2 size={14}/> : <XCircle size={14}/>} {item.checked_in ? "已签到" : "未签到"}</span></Link>; }
function HistoryPagination({ id, status, current, total }: { id: string; status: MemberAttendanceStatusFilter; current: number; total: number }) { if (total <= 1) return null; return <nav aria-label="课程历史分页" className="flex items-center justify-center gap-3"><HistoryPageLink disabled={current <= 1} href={`/members/${id}?status=${status}&page=${current - 1}`}><ArrowLeft size={15}/>上一页</HistoryPageLink><span className="text-xs text-zinc-500">{current} / {total}</span><HistoryPageLink disabled={current >= total} href={`/members/${id}?status=${status}&page=${current + 1}`}>下一页<ArrowRight size={15}/></HistoryPageLink></nav>; }
function HistoryPageLink({ href, disabled, children }: { href: string; disabled: boolean; children: React.ReactNode }) { return disabled ? <span className="btn-ghost gap-1 opacity-40">{children}</span> : <Link className="btn-ghost gap-1" href={href}>{children}</Link>; }
function DetailErrorState() { return <div className="card mx-auto max-w-xl p-10 text-center"><XCircle className="mx-auto text-red-400" size={30}/><h1 className="mt-4 text-xl font-semibold">会员详情加载失败</h1><p className="mt-2 text-sm text-zinc-500">暂时无法读取 Supabase 课程历史。</p><Link className="btn-primary mt-5" href="/members">返回会员列表</Link></div>; }
function scalar(value?: string | string[]) { return typeof value === "string" ? value : undefined; }
function formatPercent(value: number) { return new Intl.NumberFormat("zh-CN", { style: "percent", maximumFractionDigits: 1 }).format(value); }
function formatDateTime(value: string) { return new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value)); }
