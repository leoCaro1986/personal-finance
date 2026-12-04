import type { Movement, MovementKind } from "../../types/movement";

export interface CategoryTotal {
  category: string;
  totalCents: number;
  count: number;
  percent: number;
}

export interface CategoryBreakdown {
  totalCents: number;
  items: CategoryTotal[];
  other: { totalCents: number; count: number; percent: number } | null;
}

export interface CategoryBreakdownOptions {
  kind: MovementKind;
  /** "2026-12" for a month, "2026" for a full year. */
  periodPrefix: string;
  limit?: number;
}

/**
 * Groups movements of one kind by category for a period. Categories are
 * normalized (trimmed and case-insensitive) so "Super" and " super " merge.
 * The overflow beyond `limit` is summarized as "other".
 */
export function buildCategoryBreakdown(
  movements: Movement[],
  { kind, periodPrefix, limit = 8 }: CategoryBreakdownOptions,
): CategoryBreakdown {
  const groups = new Map<
    string,
    { category: string; totalCents: number; count: number }
  >();

  for (const movement of movements) {
    if (
      movement.kind !== kind ||
      !movement.occurred_on.startsWith(periodPrefix)
    ) {
      continue;
    }

    const label = movement.category.trim();
    if (label === "") {
      continue;
    }
    const key = label.toLocaleLowerCase("es");
    const existing = groups.get(key);

    if (existing) {
      existing.totalCents += movement.amount_cents;
      existing.count += 1;
    } else {
      groups.set(key, {
        category: label,
        totalCents: movement.amount_cents,
        count: 1,
      });
    }
  }

  const entries = [...groups.values()];
  const totalCents = entries.reduce((sum, entry) => sum + entry.totalCents, 0);

  const sorted = entries.sort(
    (left, right) =>
      right.totalCents - left.totalCents ||
      left.category.localeCompare(right.category, "es"),
  );

  const toTotal = (entry: {
    category: string;
    totalCents: number;
    count: number;
  }): CategoryTotal => ({
    category: entry.category,
    totalCents: entry.totalCents,
    count: entry.count,
    percent:
      totalCents > 0 ? Math.round((entry.totalCents / totalCents) * 100) : 0,
  });

  const visible = sorted.slice(0, limit);
  const rest = sorted.slice(limit);

  const other =
    rest.length > 0
      ? (() => {
          const otherTotal = rest.reduce(
            (sum, entry) => sum + entry.totalCents,
            0,
          );
          const otherCount = rest.reduce(
            (sum, entry) => sum + entry.count,
            0,
          );
          return {
            totalCents: otherTotal,
            count: otherCount,
            percent:
              totalCents > 0
                ? Math.round((otherTotal / totalCents) * 100)
                : 0,
          };
        })()
      : null;

  return { totalCents, items: visible.map(toTotal), other };
}
