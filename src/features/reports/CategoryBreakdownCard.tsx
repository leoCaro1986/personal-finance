import { useMemo, useState } from "react";

import { formatCents } from "../../lib/money";
import type { Movement, MovementKind } from "../../types/movement";
import { movementKindLabels } from "../movements/movementMeta";
import { useSettings } from "../settings/SettingsContext";
import { buildCategoryBreakdown } from "./categoryBreakdown";

type Scope = "month" | "year";

const KINDS: MovementKind[] = ["expense", "income", "saving"];

interface CategoryBreakdownCardProps {
  movements: Movement[];
  selectedMonth: string;
  selectedYear: string;
}

export function CategoryBreakdownCard({
  movements,
  selectedMonth,
  selectedYear,
}: CategoryBreakdownCardProps) {
  const { settings } = useSettings();
  const [scope, setScope] = useState<Scope>("month");
  const [kind, setKind] = useState<MovementKind>("expense");

  const periodPrefix = scope === "month" ? selectedMonth : selectedYear;
  const breakdown = useMemo(
    () => buildCategoryBreakdown(movements, { kind, periodPrefix }),
    [movements, kind, periodPrefix],
  );

  const periodLabel =
    scope === "month" ? "del mes seleccionado" : `de ${selectedYear}`;

  return (
    <section className="card">
      <div className="breakdown-header">
        <h2 className="card__title">Desglose por categoría</h2>

        <div className="breakdown-controls">
          <div className="chip-group" role="group" aria-label="Período">
            <button
              type="button"
              className={`chip${scope === "month" ? " is-active" : ""}`}
              aria-pressed={scope === "month"}
              onClick={() => setScope("month")}
            >
              Mes
            </button>
            <button
              type="button"
              className={`chip${scope === "year" ? " is-active" : ""}`}
              aria-pressed={scope === "year"}
              onClick={() => setScope("year")}
            >
              Año
            </button>
          </div>

          <div className="chip-group" role="group" aria-label="Tipo de movimiento">
            {KINDS.map((option) => (
              <button
                key={option}
                type="button"
                className={`chip${kind === option ? " is-active" : ""}`}
                aria-pressed={kind === option}
                onClick={() => setKind(option)}
              >
                {movementKindLabels[option]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {breakdown.totalCents === 0 ? (
        <p className="empty-state">
          No hay {movementKindLabels[kind].toLowerCase()}s {periodLabel}.
        </p>
      ) : (
        <div className="breakdown-list">
          {breakdown.items.map((item) => (
            <div key={item.category} className="breakdown-row">
              <div className="breakdown-row__top">
                <span className="breakdown-row__label">{item.category}</span>
                <span className="breakdown-row__amount">
                  {formatCents(item.totalCents, settings.currency)} ·{" "}
                  {item.percent}%
                </span>
              </div>
              <div className="breakdown-row__bar">
                <span
                  className={`breakdown-row__fill breakdown-row__fill--${kind}`}
                  style={{ width: `${item.percent}%` }}
                />
              </div>
            </div>
          ))}

          {breakdown.other ? (
            <div className="breakdown-row">
              <div className="breakdown-row__top">
                <span className="breakdown-row__label">Otras</span>
                <span className="breakdown-row__amount">
                  {formatCents(breakdown.other.totalCents, settings.currency)} ·{" "}
                  {breakdown.other.percent}%
                </span>
              </div>
              <div className="breakdown-row__bar">
                <span
                  className={`breakdown-row__fill breakdown-row__fill--${kind}`}
                  style={{ width: `${breakdown.other.percent}%` }}
                />
              </div>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
