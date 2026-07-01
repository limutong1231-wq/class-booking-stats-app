import { StatsDashboard } from "@/components/stats-dashboard";

export default function StatsPage() {
  return <div><header className="mb-6"><p className="text-sm text-lime">出勤洞察</p><h1 className="mt-1 text-3xl font-bold">上课统计</h1><p className="mt-2 text-sm text-zinc-500">仅统计已签到用户。</p></header><StatsDashboard/></div>;
}
