const CURRENCY = "ARS";

const currencyFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCents(cents: number): string {
  return currencyFormatter.format(cents / 100);
}
