import Link from "next/link";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Dumbbell,
  MapPin,
  Percent,
  TrendingUp,
  UserRound,
  UsersRound,
  XCircle,
} from "lucide-react";
import type { MonthlyStatistics, StatisticsRankingItem } from "@/types";

export function StatisticsDashboard({
  data,
  previousMonth,
  nextMonth,
}: {
  data: MonthlyStatistics;
  previousMonth: string;
  nextMonth: string;
}) {
  const { summary } = data;

  return (
    <div className="space-y-6">
      <section className="card overflow-hidden">
        <div className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between md:p-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-lime">Monthly overview</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">统计中心</h1>
            <p className="mt-1 text-sm text-zinc-500">{data.month_label} · 实时读取已保存课程</p>
          </div>
          <div className="flex items-center gap-2">
            <MonthLink href={`/statistics?month=${previousMonth}`} label="上一个月"><ArrowLeft size={16} /></MonthLink>
            <form action="/statistics" className="flex min-w-0 flex-1 gap-2 md:w-auto md:flex-none">
              <label className="sr-only" htmlFor="statistics-month">选择月份</label>
              <input className="field h-10 min-w-0 md:w-40" defaultValue={data.month} id="statistics-month" name="month" type="month" />
              <button className="btn-primary h-10 !px-3 text-sm" type="submit">查看</button>
            </form>
            <MonthLink href={`/statistics?month=${nextMonth}`} label="下一个月"><ArrowRight size={16} /></MonthLink>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5" aria-label="月度统计摘要">
        <MetricCard icon={Dumbbell} label="本月课程" value={`${summary.class_count}`} unit="节" />
        <MetricCard accent icon={CheckCircle2} label="签到人次" value={`${summary.checked_in_count}`} unit="人次" />
        <MetricCard icon={TrendingUp} label="平均到课" value={formatDecimal(summary.average_checked_in)} unit="人/节" />
        <MetricCard icon={UsersRound} label="活跃会员" value={`${summary.active_member_count}`} unit="人" />
        <MetricCard icon={Percent} label="签到率" value={formatPercent(summary.attendance_rate)} wide />
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-end justify-between border-b border-white/5 px-4 py-4 md:px-5">
          <div>
            <h2 className="text-lg font-semibold">最近 10 节课程</h2>
            <p className="mt-1 text-xs text-zinc-500">按课程时间倒序</p>
          </div>
          <div className="text-right">
            <p className="flex items-center justify-end gap-1 text-xs text-zinc-500"><XCircle size={13} />未签到</p>
            <strong className="mt-1 block text-xl text-zinc-200">{summary.not_checked_in_count}<span className="ml-1 text-xs font-normal text-zinc-500">人次</span></strong>
          </div>
        </div>
        {data.recent_classes.length ? (
          <div className="divide-y divide-white/5">
            {data.recent_classes.map((classItem) => (
              <Link className="group grid gap-3 px-4 py-4 transition hover:bg-white/[.025] md:grid-cols-[10rem_minmax(0,1fr)_10rem_8rem_5rem] md:items-center md:px-5" href={`/classes/${classItem.id}`} key={classItem.id}>
                <div className="flex items-center gap-2 text-sm text-zinc-400"><CalendarDays className="shrink-0 text-zinc-600" size={15} />{formatClassTime(classItem.class_time)}</div>
                <div className="min-w-0"><p className="truncate font-semibold group-hover:text-lime">{classItem.course_name || "未命名课程"}</p></div>
                <div className="flex min-w-0 items-center gap-2 text-sm text-zinc-500"><MapPin className="shrink-0" size={14} /><span className="truncate">{classItem.store_name || "未标注门店"}</span></div>
                <div className="flex min-w-0 items-center gap-2 text-sm text-zinc-500"><UserRound className="shrink-0" size={14} /><span className="truncate">{classItem.coach_name || "未标注教练"}</span></div>
                <div className="flex items-center justify-between md:justify-end"><span className="text-xs text-zinc-600 md:hidden">签到人数</span><strong className="text-lime">{classItem.checked_in_count}<span className="ml-1 text-xs font-normal text-zinc-500">人</span></strong></div>
              </Link>
            ))}
          </div>
        ) : <EmptyState message="这个月还没有已保存课程" />}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <RankingCard title="教练课程排行榜" subtitle="本月授课节数" items={data.coach_ranking} unit="节" />
        <RankingCard title="热门课程排行榜" subtitle="本月课程出现次数" items={data.course_ranking} unit="节" />
        <RankingCard title="会员出勤排行榜" subtitle="本月已签到次数" items={data.member_ranking} unit="次" />
      </section>
    </div>
  );
}

export function StatisticsErrorState({ message }: { message: string }) {
  return <div className="card mx-auto max-w-xl p-8 text-center"><XCircle className="mx-auto text-red-400" size={32} /><h1 className="mt-4 text-xl font-semibold">统计数据加载失败</h1><p className="mt-2 text-sm leading-6 text-zinc-500">{message}</p><Link className="btn-primary mt-5" href="/statistics">重新加载</Link></div>;
}

function MetricCard({ icon: Icon, label, value, unit, accent = false, wide = false }: { icon: typeof Dumbbell; label: string; value: string; unit?: string; accent?: boolean; wide?: boolean }) {
  return <article className={`card min-w-0 p-4 ${wide ? "col-span-2 lg:col-span-1" : ""}`}><div className="flex items-center justify-between"><p className="text-xs text-zinc-500">{label}</p><Icon className={accent ? "text-lime" : "text-zinc-600"} size={16} /></div><p className={`mt-4 truncate text-3xl font-bold tracking-tight ${accent ? "text-lime" : "text-zinc-100"}`}>{value}{unit ? <span className="ml-1 text-xs font-normal text-zinc-500">{unit}</span> : null}</p></article>;
}

function RankingCard({ title, subtitle, items, unit }: { title: string; subtitle: string; items: StatisticsRankingItem[]; unit: string }) {
  const max = items[0]?.count ?? 0;
  return <article className="card overflow-hidden"><div className="border-b border-white/5 px-4 py-4"><h2 className="font-semibold">{title}</h2><p className="mt-1 text-xs text-zinc-500">{subtitle}</p></div>{items.length ? <ol className="divide-y divide-white/5">{items.map((item, index) => <li className="px-4 py-3" key={item.label}><div className="flex items-center gap-3"><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${index === 0 ? "bg-lime text-black" : "bg-white/5 text-zinc-500"}`}>{index + 1}</span><span className="min-w-0 flex-1 truncate text-sm font-medium">{item.label}</span><strong>{item.count}<span className="ml-1 text-xs font-normal text-zinc-500">{unit}</span></strong></div><div className="ml-10 mt-2 h-1 overflow-hidden rounded-full bg-white/5"><div className="h-full rounded-full bg-lime/70" style={{ width: `${max ? Math.max(8, item.count / max * 100) : 0}%` }} /></div></li>)}</ol> : <EmptyState message="本月暂无排行数据" compact />}</article>;
}

function EmptyState({ message, compact = false }: { message: string; compact?: boolean }) {
  return <div className={`text-center text-sm text-zinc-500 ${compact ? "px-4 py-10" : "px-4 py-14"}`}><ArrowDownRight className="mx-auto mb-3 text-zinc-700" size={22} />{message}</div>;
}

function MonthLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return <Link aria-label={label} className="btn-ghost h-10 w-10 shrink-0 !p-0" href={href}>{children}</Link>;
}

function formatDecimal(value: number) { return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 }).format(value); }
function formatPercent(value: number) { return new Intl.NumberFormat("zh-CN", { style: "percent", maximumFractionDigits: 1 }).format(value); }
function formatClassTime(value: string) { return new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value)); }
