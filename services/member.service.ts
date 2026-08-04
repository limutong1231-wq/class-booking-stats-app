import { memberRepository } from "@/repositories/member.repository";
import type {
  MemberAttendanceFact,
  MemberAttendanceHistory,
  MemberAttendanceStatusFilter,
  MemberDetail,
  MemberDetailQuery,
  MemberListItem,
  MemberListQuery,
  MemberListResult,
  MemberMonthlyTrend,
  MemberSortKey,
  SortOrder,
} from "@/types";

const LIST_PAGE_SIZE = 12;
const HISTORY_PAGE_SIZE = 10;
const SORT_KEYS = new Set<MemberSortKey>(["total_checkins", "month_checkins", "recent_checkin", "attendance_rate", "name"]);
const STATUS_FILTERS = new Set<MemberAttendanceStatusFilter>(["all", "checked_in", "not_checked_in"]);

export const memberService = {
  async list(query: MemberListQuery = {}): Promise<MemberListResult> {
    const facts = await memberRepository.findAttendanceFacts();
    const now = new Date();
    const q = typeof query.q === "string" ? query.q.trim() : "";
    const sort = SORT_KEYS.has(query.sort as MemberSortKey) ? query.sort as MemberSortKey : "total_checkins";
    const order: SortOrder = query.order === "asc" || query.order === "desc" ? query.order : sort === "name" ? "asc" : "desc";
    const requestedPage = positiveInteger(query.page, 1);

    const allMembers = aggregateMembers(facts, now)
      .filter((member) => !q || member.username.toLocaleLowerCase().includes(q.toLocaleLowerCase()))
      .sort(memberComparator(sort, order));
    const totalPages = Math.max(1, Math.ceil(allMembers.length / LIST_PAGE_SIZE));
    const page = Math.min(requestedPage, totalPages);
    const start = (page - 1) * LIST_PAGE_SIZE;

    return {
      items: allMembers.slice(start, start + LIST_PAGE_SIZE),
      total: allMembers.length,
      page,
      page_size: LIST_PAGE_SIZE,
      total_pages: totalPages,
      query: q,
      sort,
      order,
    };
  },

  async getDetail(id: string, query: MemberDetailQuery = {}): Promise<MemberDetail | null> {
    const facts = await memberRepository.findAttendanceFacts();
    const now = new Date();
    const groups = groupMemberFacts(facts);
    const group = [...groups.values()].find((candidate) =>
      identityFor(candidate).id === id || candidate.some((fact) => fact.attendance_id === id),
    );
    if (!group?.length) return null;

    const status = STATUS_FILTERS.has(query.status as MemberAttendanceStatusFilter)
      ? query.status as MemberAttendanceStatusFilter
      : "all";
    const requestedPage = positiveInteger(query.page, 1);
    const sorted = [...group].sort((a, b) => Date.parse(b.class_time) - Date.parse(a.class_time));
    const filtered = sorted.filter((fact) => status === "all" || (status === "checked_in" ? fact.checked_in : !fact.checked_in));
    const totalPages = Math.max(1, Math.ceil(filtered.length / HISTORY_PAGE_SIZE));
    const page = Math.min(requestedPage, totalPages);
    const start = (page - 1) * HISTORY_PAGE_SIZE;
    const summary = summarizeGroup(group, now);

    return {
      ...summary,
      last_90_days_check_ins: countCheckInsSince(group, rollingBoundary(now, 90)),
      first_seen_at: [...group].sort((a, b) => Date.parse(a.class_time) - Date.parse(b.class_time))[0].class_time,
      last_seen_at: sorted[0].class_time,
      trend: buildTrend(group, now),
      attendance_history: filtered.slice(start, start + HISTORY_PAGE_SIZE).map(toHistory),
      history_total: filtered.length,
      history_page: page,
      history_page_size: HISTORY_PAGE_SIZE,
      history_total_pages: totalPages,
      status,
    };
  },
};

function groupMemberFacts(facts: MemberAttendanceFact[]) {
  const groups = new Map<string, MemberAttendanceFact[]>();
  for (const fact of facts) {
    const key = fact.member_id ? `member:${fact.member_id}` : `legacy:${fact.username}`;
    const current = groups.get(key) ?? [];
    current.push(fact);
    groups.set(key, current);
  }
  return groups;
}

function aggregateMembers(facts: MemberAttendanceFact[], now: Date): MemberListItem[] {
  return [...groupMemberFacts(facts).values()].filter((group) => group.length > 0).map((group) => summarizeGroup(group, now));
}

function summarizeGroup(group: MemberAttendanceFact[], now: Date): MemberListItem {
  const sorted = [...group].sort((a, b) => Date.parse(b.class_time) - Date.parse(a.class_time));
  const latest = sorted[0];
  const checkedIn = group.filter((fact) => fact.checked_in);
  const { id, source } = identityFor(group);
  const monthStart = shanghaiMonthStart(now);
  const nextMonthStart = shiftShanghaiMonth(monthStart, 1);
  return {
    id,
    identity_source: source,
    username: latest.username,
    total_classes: new Set(group.map((fact) => fact.class_id)).size,
    total_check_ins: checkedIn.length,
    total_not_checked_in: group.length - checkedIn.length,
    attendance_rate: group.length ? checkedIn.length / group.length : 0,
    latest_class_time: latest.class_time,
    latest_class_name: latest.course_name,
    latest_check_in_time: checkedIn.sort((a, b) => Date.parse(b.class_time) - Date.parse(a.class_time))[0]?.class_time ?? null,
    month_check_ins: checkedIn.filter((fact) => inRange(fact.class_time, monthStart, nextMonthStart)).length,
    last_30_days_check_ins: countCheckInsSince(group, rollingBoundary(now, 30)),
  };
}

function identityFor(group: MemberAttendanceFact[]) {
  const memberId = group.find((fact) => fact.member_id)?.member_id;
  if (memberId) return { id: memberId, source: "member" as const };
  const earliestAttendanceId = [...group].sort((a, b) => Date.parse(a.class_time) - Date.parse(b.class_time) || a.attendance_id.localeCompare(b.attendance_id))[0].attendance_id;
  return { id: earliestAttendanceId, source: "legacy_attendance" as const };
}

function buildTrend(group: MemberAttendanceFact[], now: Date): MemberMonthlyTrend[] {
  const currentMonth = shanghaiMonthStart(now);
  return Array.from({ length: 12 }, (_, index) => {
    const start = shiftShanghaiMonth(currentMonth, index - 11);
    const end = shiftShanghaiMonth(start, 1);
    const monthFacts = group.filter((fact) => inRange(fact.class_time, start, end));
    const checkedInCount = monthFacts.filter((fact) => fact.checked_in).length;
    const month = monthKey(start);
    return {
      month,
      month_label: `${Number(month.slice(5))}月`,
      total_classes: new Set(monthFacts.map((fact) => fact.class_id)).size,
      checked_in_count: checkedInCount,
      not_checked_in_count: monthFacts.length - checkedInCount,
      attendance_rate: monthFacts.length ? checkedInCount / monthFacts.length : 0,
    };
  });
}

function toHistory(fact: MemberAttendanceFact): MemberAttendanceHistory {
  return {
    attendance_id: fact.attendance_id,
    class_id: fact.class_id,
    course_name: fact.course_name,
    class_time: fact.class_time,
    store_name: fact.store_name,
    coach_name: fact.coach_name,
    checked_in: fact.checked_in,
  };
}

function memberComparator(sort: MemberSortKey, order: SortOrder) {
  const direction = order === "asc" ? 1 : -1;
  return (a: MemberListItem, b: MemberListItem) => {
    let comparison = 0;
    if (sort === "name") comparison = a.username.localeCompare(b.username, "zh-CN", { sensitivity: "base" });
    if (sort === "total_checkins") comparison = a.total_check_ins - b.total_check_ins;
    if (sort === "month_checkins") comparison = a.month_check_ins - b.month_check_ins;
    if (sort === "attendance_rate") comparison = a.attendance_rate - b.attendance_rate;
    if (sort === "recent_checkin") comparison = nullableTime(a.latest_check_in_time) - nullableTime(b.latest_check_in_time);
    return comparison * direction || a.username.localeCompare(b.username, "zh-CN", { sensitivity: "base" });
  };
}

function positiveInteger(value: string | number | null | undefined, fallback: number) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function nullableTime(value: string | null) { return value ? Date.parse(value) : Number.NEGATIVE_INFINITY; }
function countCheckInsSince(group: MemberAttendanceFact[], start: Date) { return group.filter((fact) => fact.checked_in && Date.parse(fact.class_time) >= start.getTime()).length; }
function rollingBoundary(now: Date, days: number) { return new Date(now.getTime() - days * 24 * 60 * 60 * 1000); }
function inRange(value: string, start: Date, end: Date) { const time = Date.parse(value); return time >= start.getTime() && time < end.getTime(); }
function monthKey(value: Date) {
  const { year, month } = shanghaiYearMonth(value);
  return `${year}-${String(month).padStart(2, "0")}`;
}
function shanghaiMonthStart(now: Date) {
  const { year, month } = shanghaiYearMonth(now);
  return new Date(`${year}-${String(month).padStart(2, "0")}-01T00:00:00+08:00`);
}
function shiftShanghaiMonth(start: Date, offset: number) {
  const { year, month } = shanghaiYearMonth(start);
  const shifted = new Date(Date.UTC(year, month - 1 + offset, 1));
  return new Date(`${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}-01T00:00:00+08:00`);
}
function shanghaiYearMonth(value: Date) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit" }).formatToParts(value);
  return {
    year: Number(parts.find((part) => part.type === "year")?.value),
    month: Number(parts.find((part) => part.type === "month")?.value),
  };
}
