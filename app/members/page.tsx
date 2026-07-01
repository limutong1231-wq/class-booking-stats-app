import Link from "next/link";
import { ChevronRight, Search, UserRound, UsersRound } from "lucide-react";
import { getMemberList } from "@/features/members/server";

export const dynamic = "force-dynamic";

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const members = await getMemberList(q);

  return <div className="mx-auto max-w-2xl">
    <header className="mb-6"><p className="text-sm text-lime">Member Center</p><h1 className="mt-1 text-3xl font-bold">会员中心</h1><p className="mt-2 text-sm text-zinc-500">查看每位会员的本月与历史签到记录。</p></header>
    <form className="card mb-5 flex gap-2 p-3" action="/members" method="get"><label className="relative flex-1"><Search className="absolute left-3 top-3 text-zinc-600" size={16}/><input className="field pl-9" name="q" defaultValue={q} placeholder="搜索会员姓名"/></label><button className="btn-primary px-4" type="submit">搜索</button></form>
    <section className="space-y-3">{members.length === 0 ? <div className="card p-10 text-center"><UsersRound className="mx-auto text-zinc-700" size={28}/><p className="mt-3 text-sm text-zinc-500">{q ? "没有匹配的会员" : "暂无已签到会员"}</p></div> : members.map((member) => <Link className="card flex items-center gap-3 p-4 transition hover:border-white/20" href={`/members/${encodeURIComponent(member.username)}`} key={member.username}><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lime/10 text-lime"><UserRound size={20}/></span><span className="min-w-0 flex-1"><strong className="block truncate">{member.username}</strong><span className="mt-1 block text-xs text-zinc-500">累计签到 {member.total_check_ins} 次</span></span><span className="text-right"><strong className="block text-xl text-lime">{member.month_check_ins}</strong><span className="text-[11px] text-zinc-500">本月课次</span></span><ChevronRight className="text-zinc-600" size={18}/></Link>)}</section>
  </div>;
}
