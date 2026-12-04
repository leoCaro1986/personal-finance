import { describe, expect, it } from "vitest";

import type { Movement } from "../../types/movement";
import { buildMonthlyTotals } from "./monthlyTotals";

function movement(overrides: Partial<Movement>): Movement {
  return {
    id: 1,
    kind: "income",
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

describe("buildMonthlyTotals", () => {
  it("groups amounts by month and kind", () => {
    const totals = buildMonthlyTotals(
      [
        movement({ kind: "income", amount_cents: 1_000, occurred_on: "2026-12-05" }),
        movement({ kind: "expense", amount_cents: 500, occurred_on: "2026-12-10" }),
        movement({ kind: "saving", amount_cents: 200, occurred_on: "2026-11-20" }),
      ],
      "2026-12",
      3,
    );

    expect(totals).toEqual([
      { month: "2026-10", income: 0, expense: 0, saving: 0 },
      { month: "2026-11", income: 0, expense: 0, saving: 200 },
      { month: "2026-12", income: 1_000, expense: 500, saving: 0 },
    ]);
  });

  it("fills months without movements with zeros", () => {
    const totals = buildMonthlyTotals([], "2026-12", 2);
    expect(totals).toEqual([
      { month: "2026-11", income: 0, expense: 0, saving: 0 },
      { month: "2026-12", income: 0, expense: 0, saving: 0 },
    ]);
  });

  it("ignores movements outside the window", () => {
    const totals = buildMonthlyTotals(
      [movement({ amount_cents: 9_999, occurred_on: "2026-09-30" })],
      "2026-12",
      2,
    );
    expect(totals.every((item) => item.income === 0)).toBe(true);
  });
});
