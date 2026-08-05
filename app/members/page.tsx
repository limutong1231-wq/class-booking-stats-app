import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronRight, Search, SlidersHorizontal, UserRound, UsersRound, XCircle } from "lucide-react";
import { getMemberList } from "@/features/members/server";
import type { MemberListQuery, MemberSortKey, SortOrder } from "@/types";

export const dynamic = "force-dynamic";

type SearchParams = { q?: string | string[]; sort?: string | string[]; order?: string | string[]; page?: string | string[] };

export default async function MembersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const raw = await searchParams;
  const query: MemberListQuery = {
    q: scalar(raw.q),
    sort: scalar(raw.sort),
    order: scalar(raw.order),
    page: scalar(raw.page),
  };

  try {
    const result = await getMemberList(query);
    return <div className="space-y-5">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div><p className="text-sm text-lime">Member CRM</p><h1 className="mt-1 text-3xl font-bold">会员中心</h1><p className="mt-2 text-sm text-zinc-500">基于 Supabase 真实出勤记录的会员洞察。</p></div>
        <div className="card flex items-center gap-3 px-4 py-3"><UsersRound className="text-lime" size={20}/><div><strong className="text-2xl">{result.total}</strong><span className="ml-1 text-xs text-zinc-500">位会员</span></div></div>
      </header>

      <form action="/members" className="card grid gap-3 p-3 md:grid-cols-[minmax(15rem,1fr)_12rem_8rem_auto]" method="get">
        <label className="relative"><span className="sr-only">搜索会员名称</span><Search className="absolute left-3 top-3 text-zinc-600" size={16}/><input className="field pl-9" defaultValue={result.query} name="q" placeholder="搜索中文、英文或混合昵称" /></label>
        <label><span className="sr-only">排序字段</span><select className="field" defaultValue={result.sort} name="sort">{SORT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label><span className="sr-only">排序方向</span><select className="field" defaultValue={result.order} name="order"><option value="desc">降序</option><option value="asc">升序</option></select></label>
        <button className="btn-primary gap-2 text-sm" type="submit"><SlidersHorizontal size={15}/>应用</button>
      </form>

      {result.items.length ? <section className="grid gap-3 lg:grid-cols-2" aria-label="会员列表">{result.items.map((member) => <MemberCard member={member} key={member.id}/>)}</section> : <EmptyState query={result.query} />}

      <Pagination base="/members" current={result.page} total={result.total_pages} params={{ q: result.query, sort: result.sort, order: result.order }} />
    </div>;
  } catch (error) {
    console.error("Failed to load member list", error);
    return <ErrorState />;
  }
}

const SORT_OPTIONS: Array<[MemberSortKey, string]> = [["total_checkins", "累计签到"], ["month_checkins", "本月签到"], ["recent_checkin", "最近签到"], ["attendance_rate", "签到率"], ["name", "姓名"]];

function MiniStat({ label, value }: { label: string; value: string | number }) { return <span className="min-w-0"><span className="block truncate text-[10px] text-zinc-600">{label}</span><strong className="mt-1 block truncate text-sm">{value}</strong></span>; }
function MemberCard({ member }: { member: Awaited<ReturnType<typeof getMemberList>>["items"][number] }) {
  const content = <><div className="flex items-start gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lime/10 text-lime"><UserRound size={20}/></span><span className="min-w-0 flex-1"><strong className="block truncate text-lg group-hover:text-lime">{member.username}</strong><span className="mt-1 block truncate text-xs text-zinc-500">最近：{member.latest_class_name} · {formatDate(member.latest_class_time)}</span></span>{member.identity_source === "member" ? <ChevronRight className="mt-2 shrink-0 text-zinc-600" size={18}/> : null}</div><div className="mt-4 grid grid-cols-4 gap-2 border-t border-white/5 pt-3"><MiniStat label="累计签到" value={member.total_check_ins}/><MiniStat label="本月" value={member.month_check_ins}/><MiniStat label="未签到" value={member.total_not_checked_in}/><MiniStat label="签到率" value={formatPercent(member.attendance_rate)}/></div><p className="mt-3 text-xs text-zinc-600">参与 {member.total_classes} 节 · 近 30 天签到 {member.last_30_days_check_ins} 次{member.identity_source === "legacy_name" ? " · 待身份回填" : ""}</p></>;
  return member.identity_source === "member" ? <Link className="card group min-w-0 p-4 transition hover:-translate-y-0.5 hover:border-lime/25" href={`/members/${member.id}`}>{content}</Link> : <div className="card min-w-0 p-4">{content}</div>;
}
function EmptyState({ query }: { query: string }) { return <div className="card p-12 text-center"><UsersRound className="mx-auto text-zinc-700" size={30}/><p className="mt-3 text-sm text-zinc-500">{query ? `没有找到“${query}”` : "暂无会员出勤数据"}</p></div>; }
function ErrorState() { return <div className="card mx-auto max-w-xl p-10 text-center"><XCircle className="mx-auto text-red-400" size={30}/><h1 className="mt-4 text-xl font-semibold">会员数据加载失败</h1><p className="mt-2 text-sm text-zinc-500">暂时无法读取 Supabase 会员出勤记录。</p><Link className="btn-primary mt-5" href="/members">重新加载</Link></div>; }

function Pagination({ base, current, total, params }: { base: string; current: number; total: number; params: { q: string; sort: MemberSortKey; order: SortOrder } }) {
  if (total <= 1) return null;
  return <nav aria-label="会员分页" className="flex items-center justify-center gap-3"><PageLink disabled={current <= 1} href={pageUrl(base, current - 1, params)}><ArrowLeft size={15}/>上一页</PageLink><span className="text-xs text-zinc-500">{current} / {total}</span><PageLink disabled={current >= total} href={pageUrl(base, current + 1, params)}>下一页<ArrowRight size={15}/></PageLink></nav>;
}
function PageLink({ href, disabled, children }: { href: string; disabled: boolean; children: React.ReactNode }) { return disabled ? <span className="btn-ghost gap-1 opacity-40">{children}</span> : <Link className="btn-ghost gap-1" href={href}>{children}</Link>; }
function pageUrl(base: string, page: number, params: { q: string; sort: MemberSortKey; order: SortOrder }) { const query = new URLSearchParams({ sort: params.sort, order: params.order, page: String(page) }); if (params.q) query.set("q", params.q); return `${base}?${query}`; }
function scalar(value?: string | string[]) { return typeof value === "string" ? value : undefined; }
function formatPercent(value: number) { return new Intl.NumberFormat("zh-CN", { style: "percent", maximumFractionDigits: 1 }).format(value); }
function formatDate(value: string) { return new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", month: "numeric", day: "numeric" }).format(new Date(value)); }
