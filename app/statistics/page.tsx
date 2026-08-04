import { getMonthlyStatistics, getStatisticsMonthNavigation } from "@/features/statistics/server";
import { StatisticsDashboard, StatisticsErrorState } from "@/components/statistics-dashboard";

export const dynamic = "force-dynamic";

export default async function StatisticsPage({ searchParams }: { searchParams: Promise<{ month?: string | string[] }> }) {
  const params = await searchParams;
  const requestedMonth = typeof params.month === "string" ? params.month : null;
  const navigation = getStatisticsMonthNavigation(requestedMonth);

  try {
    const statistics = await getMonthlyStatistics(navigation.current);
    return <StatisticsDashboard data={statistics} nextMonth={navigation.next} previousMonth={navigation.previous} />;
  } catch (error) {
    console.error("Failed to load monthly statistics", error);
    return <StatisticsErrorState message="暂时无法读取 Supabase 中的真实统计数据，请稍后重试。" />;
  }
}
