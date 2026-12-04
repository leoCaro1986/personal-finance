import { useSettings } from "../settings/SettingsContext";
import { formatCents } from "../../lib/money";
import type { Movement } from "../../types/movement";

interface SummaryCardsProps {
  movements: Movement[];
}

interface Totals {
  income: number;
  expense: number;
  saving: number;
}

export function SummaryCards({ movements }: SummaryCardsProps) {
  const { settings } = useSettings();

  const totals = movements.reduce<Totals>(
    (accumulator, movement) => {
      if (movement.kind === "income") {
        accumulator.income += movement.amount_cents;
      } else if (movement.kind === "expense") {
        accumulator.expense += movement.amount_cents;
      } else {
        accumulator.saving += movement.amount_cents;
      }
      return accumulator;
    },
    { income: 0, expense: 0, saving: 0 },
  );

  const balance = totals.income - totals.expense - totals.saving;
  const { currency } = settings;

  return (
    <section className="summary-grid">
      <article className="summary-card summary-card--income">
        <span className="summary-card__label">Ingresos</span>
        <strong className="summary-card__value">
          {formatCents(totals.income, currency)}
        </strong>
      </article>

      <article className="summary-card summary-card--expense">
        <span className="summary-card__label">Gastos</span>
        <strong className="summary-card__value">
          {formatCents(totals.expense, currency)}
        </strong>
      </article>

      <article className="summary-card summary-card--saving">
        <span className="summary-card__label">Ahorros</span>
        <strong className="summary-card__value">
          {formatCents(totals.saving, currency)}
        </strong>
      </article>

      <article className="summary-card summary-card--balance">
        <span className="summary-card__label">Balance</span>
        <strong className="summary-card__value">
          {formatCents(balance, currency)}
        </strong>
      </article>
    </section>
  );
}
