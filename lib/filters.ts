export function getDateRange(month?: string | null, quarter?: string | null) {
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [year, m] = month.split("-").map(Number);
    return { start: chinaMonthBoundary(year, m), end: chinaMonthBoundary(year, m + 1) };
  }
  if (quarter && /^\d{4}-Q[1-4]$/.test(quarter)) {
    const [yearText, qText] = quarter.split("-Q");
    const startMonth = (Number(qText) - 1) * 3;
    return { start: chinaMonthBoundary(Number(yearText), startMonth + 1), end: chinaMonthBoundary(Number(yearText), startMonth + 4) };
  }
  return null;
}

// Business periods follow Asia/Shanghai calendar boundaries, not UTC boundaries.
function chinaMonthBoundary(year: number, oneBasedMonth: number) {
  const normalized = new Date(Date.UTC(year, oneBasedMonth - 1, 1));
  const y = normalized.getUTCFullYear();
  const m = String(normalized.getUTCMonth() + 1).padStart(2, "0");
  return new Date(`${y}-${m}-01T00:00:00+08:00`).toISOString();
}
