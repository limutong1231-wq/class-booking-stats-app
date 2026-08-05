import { notFound } from "next/navigation";
import { memberIdentityService } from "@/services/member-identity.service";

export const dynamic = "force-dynamic";

export default async function MemberIdentityDiagnosticsPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const data = await memberIdentityService.diagnostics();
  const cards = [
    ["Workspace", data.workspace_count], ["会员", data.member_count], ["有效别名", data.alias_count], ["出勤总数", data.attendance_count], ["已关联出勤", data.linked_attendance_count], ["未关联出勤", data.unlinked_attendance_count], ["Legacy fallback", data.legacy_fallback_count], ["冲突", Number(data.dry_run.conflicts ?? 0)],
  ];
  return <div className="space-y-5"><header><p className="text-sm text-lime">Development diagnostics</p><h1 className="mt-1 text-3xl font-bold">会员身份诊断</h1><p className="mt-2 text-sm text-zinc-500">仅开发环境可见；不提供数据修改入口。</p></header><section className="grid grid-cols-2 gap-3 md:grid-cols-4">{cards.map(([label, value]) => <div className="card p-4" key={label}><p className="text-xs text-zinc-500">{label}</p><strong className="mt-2 block text-2xl">{value}</strong></div>)}</section><section className="card p-4"><h2 className="font-semibold">Dry-run / 潜在重复候选</h2><pre className="mt-3 overflow-auto rounded-xl bg-black/30 p-3 text-xs text-zinc-400">{JSON.stringify(data.dry_run, null, 2)}</pre></section><section className="card p-4"><h2 className="font-semibold">最近审计</h2><pre className="mt-3 overflow-auto rounded-xl bg-black/30 p-3 text-xs text-zinc-400">{JSON.stringify(data.latest_audit, null, 2)}</pre></section></div>;
}
