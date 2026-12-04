/** Today's date in the user's local timezone, formatted as YYYY-MM-DD. */
export function todayIsoDate(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

/** Turns "2026-12-04" into a short Spanish label like "04 dic 2026". */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) {
    return isoDate;
  }
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

/** Current month as YYYY-MM. */
export function currentMonthKey(): string {
  return todayIsoDate().slice(0, 7);
}

/** "2026-12-04" -> "2026-12". */
export function monthKeyOf(isoDate: string): string {
  return isoDate.slice(0, 7);
}

/** Moves a YYYY-MM key by a number of months (negative goes back). */
export function shiftMonth(monthKey: string, delta: number): string {
  const [year, month] = monthKey.split("-").map(Number);
  const shifted = new Date(year, month - 1 + delta, 1);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, "0")}`;
}

/** Ascending list of the last `count` months ending at `endMonth`, inclusive. */
export function lastMonths(endMonth: string, count: number): string[] {
  const months: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    months.push(shiftMonth(endMonth, -offset));
  }
  return months;
}

/** "2026-12" -> "diciembre de 2026". */
export function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return new Intl.DateTimeFormat("es-AR", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
}

/** "2026-12" -> "dic". */
export function formatMonthShort(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return new Intl.DateTimeFormat("es-AR", { month: "short" }).format(
    new Date(year, month - 1, 1),
  );
}
