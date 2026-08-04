import { statisticsService } from "@/services/statistics.service";

export const getMonthlyStatistics = (month?: string | null) =>
  statisticsService.getMonthlyStatistics(month);

export const getStatisticsMonthNavigation = (month?: string | null) => {
  const current = statisticsService.resolveMonth(month);
  return {
    current,
    previous: statisticsService.shiftMonth(current, -1),
    next: statisticsService.shiftMonth(current, 1),
  };
};
