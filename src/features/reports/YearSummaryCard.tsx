import { useMemo, useState } from "react";
import { save } from "@tauri-apps/plugin-dialog";

import { exportYearCsv } from "../../lib/api";
import { formatMonthShort } from "../../lib/date";
import { formatCents } from "../../lib/money";
import type { Movement } from "../../types/movement";
import { SummaryCards } from "../movements/SummaryCards";
import { buildMonthlyTotals } from "../movements/monthlyTotals";
import { useSettings } from "../settings/SettingsContext";

interface YearSummaryCardProps {
  year: string;
  movements: Movement[];
  onYearChange: (year: string) => void;
}

export function YearSummaryCard({
  year,
  movements,
  onYearChange,
}: YearSummaryCardProps) {
  const { settings } = useSettings();
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const yearMovements = useMemo(
    () => movements.filter((movement) => movement.occurred_on.startsWith(year)),
    [movements, year],
  );

  const monthly = useMemo(
    () => buildMonthlyTotals(movements, `${year}-12`, 12),
    [movements, year],
  );

  async function handleExport() {
    const path = await save({
      title: `Exportar ${year} a CSV`,
      defaultPath: `finanzas-${year}.csv`,
      filters: [{ name: "CSV para Excel", extensions: ["csv"] }],
    });
    if (!path) {
      return;
    }

    setIsBusy(true);
    setError(null);
    setStatus(null);
    try {
      const count = await exportYearCsv(year, path);
      setStatus(`Se exportaron ${count} movimientos de ${year}.`);
    } catch (cause) {
      console.error(cause);
      setError("No pudimos exportar el año.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <section className="card">
      <div className="year-header">
        <h2 className="card__title">Resumen del año {year}</h2>

        <div className="year-actions">
          <div className="year-nav">
            <button
              className="month-nav__button"
              type="button"
              aria-label="Año anterior"
              onClick={() => onYearChange(String(Number(year) - 1))}
            >
              ‹
            </button>
            <span className="year-nav__label">{year}</span>
            <button
              className="month-nav__button"
              type="button"
              aria-label="Año siguiente"
              onClick={() => onYearChange(String(Number(year) + 1))}
            >
              ›
            </button>
          </div>

          <button
            className="secondary-button"
            type="button"
            disabled={isBusy}
            onClick={() => void handleExport()}
          >
            {isBusy ? "Exportando..." : "Exportar año a CSV"}
          </button>
        </div>
      </div>

      <SummaryCards movements={yearMovements} />

      <div className="year-table-wrap">
        <table className="year-table">
          <thead>
            <tr>
              <th>Mes</th>
              <th>Ingresos</th>
              <th>Gastos</th>
              <th>Ahorros</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>
            {monthly.map((item) => {
              const balance = item.income - item.expense - item.saving;
              return (
                <tr key={item.month}>
                  <td>{formatMonthShort(item.month)}</td>
                  <td>{formatCents(item.income, settings.currency)}</td>
                  <td>{formatCents(item.expense, settings.currency)}</td>
                  <td>{formatCents(item.saving, settings.currency)}</td>
                  <td>{formatCents(balance, settings.currency)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {status ? <p className="backup__status">{status}</p> : null}
      {error ? <p className="form-error">{error}</p> : null}
    </section>
  );
}
