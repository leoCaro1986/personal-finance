import { useCallback, useMemo, useState } from "react";

import { currentMonthKey, formatMonthLabel } from "./lib/date";
import { MovementForm } from "./features/movements/MovementForm";
import { MovementList } from "./features/movements/MovementList";
import { MonthNavigator } from "./features/movements/MonthNavigator";
import { MonthlyTrendChart } from "./features/movements/MonthlyTrendChart";
import { SummaryCards } from "./features/movements/SummaryCards";
import { buildMonthlyTotals } from "./features/movements/monthlyTotals";
import { useMovements } from "./features/movements/useMovements";
import { SavingsGoalsPanel } from "./features/savings/SavingsGoalsPanel";
import { useSavingsGoals } from "./features/savings/useSavingsGoals";
import { BackupPanel } from "./features/backup/BackupPanel";
import {
  SettingsProvider,
  useSettings,
} from "./features/settings/SettingsContext";
import { SettingsPanel } from "./features/settings/SettingsPanel";
import type { NewMovementInput } from "./types/movement";
import "./App.css";

function FinanceApp() {
  const {
    movements,
    isLoading,
    error,
    refresh: refreshMovements,
    addMovement,
    removeMovement,
  } = useMovements();
  const { reload: reloadSettings } = useSettings();
  const {
    goals,
    addGoal,
    removeGoal,
    refresh: refreshGoals,
  } = useSavingsGoals();
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);

  const visibleMovements = useMemo(
    () =>
      movements.filter((movement) =>
        movement.occurred_on.startsWith(selectedMonth),
      ),
    [movements, selectedMonth],
  );

  const monthlySeries = useMemo(
    () => buildMonthlyTotals(movements, selectedMonth, 6),
    [movements, selectedMonth],
  );

  const handleAddMovement = useCallback(
    async (input: NewMovementInput) => {
      await addMovement(input);
      setSelectedMonth(input.occurred_on.slice(0, 7));
      await refreshGoals();
    },
    [addMovement, refreshGoals],
  );

  const handleRestored = useCallback(async () => {
    await Promise.all([refreshMovements(), refreshGoals(), reloadSettings()]);
  }, [refreshMovements, refreshGoals, reloadSettings]);

  return (
    <main className="app">
      <header className="app__header">
        <div>
          <p className="app__eyebrow">Finanzas personales</p>
          <h1 className="app__title">Tu dinero, claro</h1>
        </div>

        <MonthNavigator value={selectedMonth} onChange={setSelectedMonth} />
      </header>

      <SummaryCards movements={visibleMovements} />

      <section className="card">
        <h2 className="card__title">Evolución de los últimos 6 meses</h2>
        <MonthlyTrendChart
          series={monthlySeries}
          selectedMonth={selectedMonth}
        />
      </section>

      <div className="app__grid">
        <section className="card">
          <h2 className="card__title">Nuevo movimiento</h2>
          <MovementForm goals={goals} onSubmit={handleAddMovement} />
        </section>

        <section className="card">
          <h2 className="card__title">
            Movimientos de {formatMonthLabel(selectedMonth)}
          </h2>
          {isLoading ? (
            <p className="empty-state">Cargando movimientos...</p>
          ) : (
            <MovementList
              movements={visibleMovements}
              onDelete={removeMovement}
              emptyMessage={`No hay movimientos en ${formatMonthLabel(
                selectedMonth,
              )}.`}
            />
          )}
          {error ? <p className="form-error">{error}</p> : null}
        </section>
      </div>

      <section className="card">
        <h2 className="card__title">Metas de ahorro</h2>
        <SavingsGoalsPanel
          goals={goals}
          onCreate={addGoal}
          onDelete={removeGoal}
        />
      </section>

      <section className="card">
        <h2 className="card__title">Respaldo</h2>
        <BackupPanel onRestored={handleRestored} />
      </section>

      <section className="card">
        <h2 className="card__title">Ajustes</h2>
        <SettingsPanel />
      </section>
    </main>
  );
}

function App() {
  return (
    <SettingsProvider>
      <FinanceApp />
    </SettingsProvider>
  );
}

export default App;
