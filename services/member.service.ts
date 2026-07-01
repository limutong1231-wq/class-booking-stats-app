import { memberRepository } from "@/repositories/member.repository";
import { getDateRange } from "@/lib/filters";
import type { MemberDetail, MemberListItem } from "@/types";

export const memberService = {
  async list(search?: string): Promise<MemberListItem[]> {
    const history = await memberRepository.findCheckedInHistory(search);
    const range = getDateRange(currentShanghaiMonth());
    const start = range ? Date.parse(range.start) : Number.NEGATIVE_INFINITY;
    const end = range ? Date.parse(range.end) : Number.POSITIVE_INFINITY;
    const members = new Map<string, MemberListItem>();
    for (const item of history) {
      const current = members.get(item.username) ?? { username: item.username, month_check_ins: 0, total_check_ins: 0 };
      current.total_check_ins += 1;
      const time = Date.parse(item.class_time);
      if (time >= start && time < end) current.month_check_ins += 1;
      members.set(item.username, current);
    }
    return [...members.values()].sort((a, b) => b.month_check_ins - a.month_check_ins || b.total_check_ins - a.total_check_ins || a.username.localeCompare(b.username, "zh-CN"));
  },

  async getDetail(username: string): Promise<MemberDetail | null> {
    const history = (await memberRepository.findCheckedInHistory(username, true)).sort((a, b) => Date.parse(b.class_time) - Date.parse(a.class_time));
    if (history.length === 0) return null;
    const range = getDateRange(currentShanghaiMonth());
    const monthCheckIns = history.filter((item) => range && Date.parse(item.class_time) >= Date.parse(range.start) && Date.parse(item.class_time) < Date.parse(range.end)).length;
    const attendanceHistory = history.map(({ username: _, ...item }) => item);
    return { username, month_check_ins: monthCheckIns, total_check_ins: attendanceHistory.length, recent_classes: attendanceHistory.slice(0, 5), attendance_history: attendanceHistory };
  },
};

function currentShanghaiMonth() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  return `${year}-${month}`;
}
