import { describe, expect, it } from "vitest";

import { amountInputToCents, formatAmountInput } from "./money";

describe("formatAmountInput", () => {
  it("groups thousands with dots", () => {
    expect(formatAmountInput("1250")).toBe("1.250");
    expect(formatAmountInput("1250000")).toBe("1.250.000");
  });

  it("keeps a comma for decimals and caps them at two", () => {
    expect(formatAmountInput("1250,5")).toBe("1.250,5");
    expect(formatAmountInput("1250,50")).toBe("1.250,50");
    expect(formatAmountInput("1250,509")).toBe("1.250,50");
  });

  it("starts decimals at zero when the integer part is empty", () => {
    expect(formatAmountInput(",5")).toBe("0,5");
  });

  it("strips leading zeros and ignores non numeric characters", () => {
    expect(formatAmountInput("007")).toBe("7");
    expect(formatAmountInput("$ 1.250,50")).toBe("1.250,50");
  });

  it("is idempotent", () => {
    expect(formatAmountInput("1.250,50")).toBe("1.250,50");
  });

  it("returns an empty string for empty input", () => {
    expect(formatAmountInput("")).toBe("");
  });
});

describe("amountInputToCents", () => {
  it("converts formatted values into integer cents", () => {
    expect(amountInputToCents("1.250,50")).toBe(125_050);
    expect(amountInputToCents("1.250")).toBe(125_000);
    expect(amountInputToCents("0,5")).toBe(50);
    expect(amountInputToCents("12.345,6")).toBe(1_234_560);
  });

  it("returns zero for empty or invalid input", () => {
    expect(amountInputToCents("")).toBe(0);
    expect(amountInputToCents(",")).toBe(0);
  });
});
