"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Search, UserRound } from "lucide-react";
import type { StatRow, StatsSummary } from "@/types";

type Period = "month" | "quarter";

export function StatsDashboard() {
  const now = new Date();
  const [period, setPeriod] = useState<Period>("month");
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
  const [quarter, setQuarter] = useState(`${now.getFullYear()}-Q${Math.floor(now.getMonth() / 3) + 1}`);
  const [username, setUsername] = useState("");
  const [rows, setRows] = useState<StatRow[]>([]);
  const [summary, setSummary] = useState<StatsSummary>({ total_checked_in: 0, excluded_count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const query = useMemo(() => {
    const params = new URLSearchParams(); params.set(period, period === "month" ? month : quarter);
    if (username.trim()) params.set("username", username.trim()); return params.toString();
  }, [period, month, quarter, username]);

  useEffect(() => { const controller = new AbortController(); setLoading(true); setError("");
    const timer = setTimeout(() => fetch(`/api/stats?${query}`, { signal: controller.signal, cache: "no-store" }).then(async (response) => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "统计加载失败");
      return result;
    }).then((result) => { setRows(result.data ?? []); setSummary(result.summary ?? { total_checked_in: 0, excluded_count: 0 }); }).catch((reason) => {
      if (reason instanceof DOMException && reason.name === "AbortError") return;
      setRows([]); setSummary({ total_checked_in: 0, excluded_count: 0 }); setError(reason instanceof Error ? reason.message : "统计加载失败");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); }), 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);

  return <div className="space-y-5">
    <section className="card grid gap-3 p-4 md:grid-cols-[auto_1fr_1fr_auto]">
      <div className="flex rounded-xl bg-black/20 p-1"><button className={`rounded-lg px-3 py-2 text-sm ${period === "month" ? "bg-white/10 text-white" : "text-zinc-500"}`} onClick={() => setPeriod("month")}>月度</button><button className={`rounded-lg px-3 py-2 text-sm ${period === "quarter" ? "bg-white/10 text-white" : "text-zinc-500"}`} onClick={() => setPeriod("quarter")}>季度</button></div>
      {period === "month" ? <input className="field" type="month" value={month} onChange={(e) => setMonth(e.target.value)}/> : <select className="field" value={quarter} onChange={(e) => setQuarter(e.target.value)}>{quarterOptions(now.getFullYear()).map((q) => <option key={q} value={q}>{q}</option>)}</select>}
      <label className="relative"><Search className="absolute left-3 top-3 text-zinc-600" size={16}/><input className="field pl-9" placeholder="搜索用户名" value={username} onChange={(e) => setUsername(e.target.value)}/></label>
      <a className="btn-primary gap-2 text-sm" href={`/api/export?${query}`}><Download size={16}/>导出 CSV</a>
    </section>
    <div className="grid grid-cols-3 gap-3"><SummaryCard label="上课会员" value={rows.length}/><SummaryCard label="总签到人次" value={summary.total_checked_in} accent/><SummaryCard label="未计入人数" value={summary.excluded_count}/></div>
    <section className="card overflow-hidden"><div className="border-b border-white/5 px-4 py-3"><h2 className="font-semibold">{period === "month" ? "本月会员课次" : "季度会员课次"}</h2></div>
      {loading ? <p className="p-8 text-center text-sm text-zinc-500">统计中…</p> : error ? <p className="p-8 text-center text-sm text-red-400">{error}</p> : !rows.length ? <p className="p-8 text-center text-sm text-zinc-500">当前筛选范围暂无签到记录</p> : rows.map((row, index) => <div className="flex items-center gap-3 border-b border-white/5 px-4 py-3 last:border-0" key={row.username}>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-zinc-500"><UserRound size={15}/><span className="sr-only">{index + 1}</span></span>
        <div className="min-w-0 flex-1"><p className="truncate font-medium">{row.username}</p><p className="text-xs text-zinc-600">最近：{new Date(row.last_class_time).toLocaleDateString("zh-CN")}</p></div><strong className="text-xl">{row.class_count}<span className="ml-1 text-xs font-normal text-zinc-500">节</span></strong>
      </div>)}</section>
  </div>;
}

function SummaryCard({ label, value, accent = false }: { label: string; value: number; accent?: boolean }) { return <div className="card min-w-0 p-3.5 md:p-4"><p className="truncate text-[11px] text-zinc-500 md:text-xs">{label}</p><p className={`mt-1 text-2xl font-bold md:text-3xl ${accent ? "text-lime" : ""}`}>{value}</p></div>; }

function quarterOptions(year: number) { return [year, year - 1].flatMap((y) => [1, 2, 3, 4].map((q) => `${y}-Q${q}`)); }
