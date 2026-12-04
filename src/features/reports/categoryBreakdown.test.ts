import { describe, expect, it } from "vitest";

import type { Movement } from "../../types/movement";
import { buildCategoryBreakdown } from "./categoryBreakdown";

function movement(overrides: Partial<Movement>): Movement {
  return {
    id: 1,
    kind: "expense",
    amount_cents: 100,
    category: "Categoría",
    occurred_on: "2026-12-01",
    note: "",
    goal_id: null,
    member_id: null,
    created_at: "2026-12-01 00:00:00",
    ...overrides,
  };
}

describe("buildCategoryBreakdown", () => {
  it("groups categories case-insensitively and trims them", () => {
    const result = buildCategoryBreakdown(
      [
        movement({ category: "Supermercado", amount_cents: 1_000 }),
        movement({ category: "  supermercado ", amount_cents: 500 }),
        movement({ category: "Ocio", amount_cents: 500 }),
      ],
      { kind: "expense", periodPrefix: "2026-12" },
    );

    expect(result.totalCents).toBe(2_000);
    expect(result.items[0]).toMatchObject({
      category: "Supermercado",
      totalCents: 1_500,
      count: 2,
      percent: 75,
    });
    expect(result.items[1]).toMatchObject({
      category: "Ocio",
      totalCents: 500,
      count: 1,
      percent: 25,
    });
  });

  it("filters by kind and period", () => {
    const result = buildCategoryBreakdown(
      [
        movement({ kind: "expense", occurred_on: "2026-12-01", amount_cents: 1_000 }),
        movement({ kind: "income", occurred_on: "2026-12-02", amount_cents: 9_999 }),
        movement({ kind: "expense", occurred_on: "2026-11-30", amount_cents: 8_888 }),
        movement({ kind: "expense", occurred_on: "2025-12-01", amount_cents: 7_777 }),
      ],
      { kind: "expense", periodPrefix: "2026-12" },
    );

    expect(result.totalCents).toBe(1_000);
    expect(result.items).toHaveLength(1);
  });

  it("supports a yearly prefix", () => {
    const result = buildCategoryBreakdown(
      [
        movement({ occurred_on: "2026-01-05", amount_cents: 1_000 }),
        movement({ occurred_on: "2026-12-05", amount_cents: 2_000 }),
        movement({ occurred_on: "2025-12-05", amount_cents: 5_000 }),
      ],
      { kind: "expense", periodPrefix: "2026" },
    );

    expect(result.totalCents).toBe(3_000);
  });

  it("summarizes the overflow beyond the limit as other", () => {
    const movements = Array.from({ length: 10 }, (_, index) =>
      movement({
        category: `Categoría ${index}`,
        amount_cents: (10 - index) * 100,
      }),
    );

    const result = buildCategoryBreakdown(movements, {
      kind: "expense",
      periodPrefix: "2026",
      limit: 3,
    });

    expect(result.items).toHaveLength(3);
    expect(result.other).not.toBeNull();
    expect(result.other?.count).toBe(7);
  });

  it("returns an empty breakdown when nothing matches", () => {
    const result = buildCategoryBreakdown([], {
      kind: "expense",
      periodPrefix: "2026-12",
    });

    expect(result.totalCents).toBe(0);
    expect(result.items).toHaveLength(0);
    expect(result.other).toBeNull();
  });
});
