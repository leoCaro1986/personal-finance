import { lastMonths } from "../../lib/date";
import type { Movement } from "../../types/movement";

export interface MonthlyTotal {
  month: string;
  income: number;
  expense: number;
  saving: number;
}

/**
 * Aggregates movements into the last `count` months ending at `endMonth`.
 * Months without movements are returned with zeroed totals so the chart keeps
 * a continuous timeline.
 */
export function buildMonthlyTotals(
  movements: Movement[],
  endMonth: string,
  count = 6,
): MonthlyTotal[] {
  const months = lastMonths(endMonth, count);
  const buckets = new Map<string, MonthlyTotal>(
    months.map(
      (month): [string, MonthlyTotal] => [
        month,
        { month, income: 0, expense: 0, saving: 0 },
      ],
    ),
  );

  for (const movement of movements) {
    const bucket = buckets.get(movement.occurred_on.slice(0, 7));
    if (!bucket) {
      continue;
    }

    if (movement.kind === "income") {
      bucket.income += movement.amount_cents;
    } else if (movement.kind === "expense") {
      bucket.expense += movement.amount_cents;
    } else {
      bucket.saving += movement.amount_cents;
    }
  }

  return months.map((month) => buckets.get(month) as MonthlyTotal);
}
