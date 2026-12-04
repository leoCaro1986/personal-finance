const formatters = new Map<string, Intl.NumberFormat>();

function currencyFormatter(currency: string): Intl.NumberFormat {
  let formatter = formatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    formatters.set(currency, formatter);
  }
  return formatter;
}

/** Renders integer cents as a currency string, e.g. 125050 -> "$ 1.250,50". */
export function formatCents(cents: number, currency = "ARS"): string {
  return currencyFormatter(currency).format(cents / 100);
}

/**
 * Formats a partially typed amount: thousands separated by dots and a comma
 * for decimals, capped at two decimals. Keeps "." and "," in the expected
 * Spanish (Argentina) positions as the user types.
 */
export function formatAmountInput(raw: string): string {
  const cleaned = raw.replace(/[^\d,]/g, "");
  const hasComma = cleaned.includes(",");
  const [integerRaw, ...decimalParts] = cleaned.split(",");

  const integerDigits = integerRaw.replace(/^0+(?=\d)/, "");
  const grouped = integerDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  if (!hasComma) {
    return grouped;
  }

  const decimals = decimalParts.join("").slice(0, 2);
  return `${grouped === "" ? "0" : grouped},${decimals}`;
}

/** Converts a formatted input value ("1.250,50") into integer cents (125050). */
export function amountInputToCents(value: string): number {
  const cleaned = value.replace(/\./g, "").replace(/[^\d,]/g, "");
  if (cleaned === "") {
    return 0;
  }

  const [integerPart = "", decimalPart = ""] = cleaned.split(",");
  const integer = integerPart === "" ? 0 : Number(integerPart);
  const decimals =
    decimalPart === "" ? 0 : Number(decimalPart.padEnd(2, "0").slice(0, 2));

  if (!Number.isFinite(integer) || !Number.isFinite(decimals)) {
    return 0;
  }

  return integer * 100 + decimals;
}
