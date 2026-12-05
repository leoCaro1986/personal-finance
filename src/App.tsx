import { useCallback, useMemo, useState } from "react";

import { currentMonthKey, formatMonthLabel } from "./lib/date";
import { BackupPanel } from "./features/backup/BackupPanel";
import { CategoriesPanel } from "./features/categories/CategoriesPanel";
import { useCategories } from "./features/categories/useCategories";
import { MemberFilter } from "./features/members/MemberFilter";
import { MembersPanel } from "./features/members/MembersPanel";
import { useMembers } from "./features/members/useMembers";
import { MovementForm } from "./features/movements/MovementForm";
import { MovementList } from "./features/movements/MovementList";
import { MonthNavigator } from "./features/movements/MonthNavigator";
import { MonthlyTrendChart } from "./features/movements/MonthlyTrendChart";
import { SummaryCards } from "./features/movements/SummaryCards";
import { buildMonthlyTotals } from "./features/movements/monthlyTotals";
import { useMovements } from "./features/movements/useMovements";
import { CategoryBreakdownCard } from "./features/reports/CategoryBreakdownCard";
import { YearSummaryCard } from "./features/reports/YearSummaryCard";
import { SavingsGoalsPanel } from "./features/savings/SavingsGoalsPanel";
import { useSavingsGoals } from "./features/savings/useSavingsGoals";
import {
  SettingsProvider,
  useSettings,
} from "./features/settings/SettingsContext";
import { ResetDataPanel } from "./features/settings/ResetDataPanel";
import { SettingsPanel } from "./features/settings/SettingsPanel";
import type { NewMovementInput } from "./types/movement";
import "./App.css";

type TabId =
  | "movements"
  | "summary"
  | "goals"
  | "categories"
  | "family"
  | "settings";

const TABS: Array<{ id: TabId; label: string }> = [
  { id: "movements", label: "Movimientos" },
  { id: "summary", label: "Resumen" },
  { id: "goals", label: "Metas" },
  { id: "categories", label: "Categorías" },
  { id: "family", label: "Familia" },
  { id: "settings", label: "Ajustes" },
];

function FinanceApp() {
  const {
    movements,
    isLoading,
    error,
    refresh: refreshMovements,
    addMovement,
    removeMovement,
  } = useMovements();
  const {
    goals,
    addGoal,
    removeGoal,
    refresh: refreshGoals,
  } = useSavingsGoals();
  const {
    members,
    addMember,
    removeMember,
    refresh: refreshMembers,
  } = useMembers();
  const {
    categories,
    addCategory,
    removeCategory,
    refresh: refreshCategories,
  } = useCategories();
  const { reload: reloadSettings } = useSettings();

  const [activeTab, setActiveTab] = useState<TabId>("movements");
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null);

  const memberMovements = useMemo(
    () =>
      selectedMemberId === null
        ? movements
        : movements.filter(
            (movement) => movement.member_id === selectedMemberId,
          ),
    [movements, selectedMemberId],
  );

  const visibleMovements = useMemo(
    () =>
      memberMovements.filter((movement) =>
        movement.occurred_on.startsWith(selectedMonth),
      ),
    [memberMovements, selectedMonth],
  );

  const monthlySeries = useMemo(
    () => buildMonthlyTotals(memberMovements, selectedMonth, 6),
    [memberMovements, selectedMonth],
  );

  const selectedYear = selectedMonth.slice(0, 4);

  const handleYearChange = useCallback((year: string) => {
    setSelectedMonth(`${year}-01`);
  }, []);

  const handleAddMovement = useCallback(
    async (input: NewMovementInput) => {
      await addMovement(input);
      setSelectedMonth(input.occurred_on.slice(0, 7));
      setSelectedMemberId(input.member_id ?? null);
      await refreshGoals();
    },
    [addMovement, refreshGoals],
  );

  const handleRemoveMember = useCallback(
    async (id: number) => {
      await removeMember(id);
      if (selectedMemberId === id) {
        setSelectedMemberId(null);
      }
      await refreshMovements();
    },
    [removeMember, refreshMovements, selectedMemberId],
  );

  const handleRestored = useCallback(async () => {
    await Promise.all([
      refreshMovements(),
      refreshGoals(),
      refreshMembers(),
      refreshCategories(),
      reloadSettings(),
    ]);
  }, [
    refreshMovements,
    refreshGoals,
    refreshMembers,
    refreshCategories,
    reloadSettings,
  ]);

  const handleReset = useCallback(async () => {
    setSelectedMemberId(null);
    setSelectedMonth(currentMonthKey());
    await handleRestored();
  }, [handleRestored]);

  const showPeriodControls =
    activeTab === "movements" || activeTab === "summary";

  return (
    <main className="app">
      <header className="app__header">
        <div>
          <p className="app__eyebrow">Finanzas personales y familiares</p>
          <h1 className="app__title">Tu dinero, claro</h1>
        </div>

        {showPeriodControls ? (
          <div className="header-controls">
            <MemberFilter
              members={members}
              value={selectedMemberId}
              onChange={setSelectedMemberId}
            />
            <MonthNavigator value={selectedMonth} onChange={setSelectedMonth} />
          </div>
        ) : null}
      </header>

      <nav className="tabs" aria-label="Secciones">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tab${activeTab === tab.id ? " is-active" : ""}`}
            aria-current={activeTab === tab.id ? "page" : undefined}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === "movements" ? (
        <>
          <SummaryCards movements={visibleMovements} />

          <div className="app__grid">
            <section className="card">
              <h2 className="card__title">Nuevo movimiento</h2>
              <MovementForm
                goals={goals}
                members={members}
                categories={categories}
                onSubmit={handleAddMovement}
              />
            </section>

            <section className="card movements-card">
              <h2 className="card__title">
                Movimientos de {formatMonthLabel(selectedMonth)}
              </h2>
              {isLoading ? (
                <p className="empty-state">Cargando movimientos...</p>
              ) : (
                <MovementList
                  movements={visibleMovements}
                  members={members}
                  onDelete={removeMovement}
                  emptyMessage={`No hay movimientos en ${formatMonthLabel(
                    selectedMonth,
                  )}.`}
                />
              )}
              {error ? <p className="form-error">{error}</p> : null}
            </section>
          </div>
        </>
      ) : null}

      {activeTab === "summary" ? (
        <>
          <section className="card">
            <h2 className="card__title">Evolución de los últimos 6 meses</h2>
            <MonthlyTrendChart
              series={monthlySeries}
              selectedMonth={selectedMonth}
            />
          </section>

          <CategoryBreakdownCard
            movements={memberMovements}
            selectedMonth={selectedMonth}
            selectedYear={selectedYear}
          />

          <YearSummaryCard
            year={selectedYear}
            movements={memberMovements}
            onYearChange={handleYearChange}
          />
        </>
      ) : null}

      {activeTab === "goals" ? (
        <section className="card">
          <h2 className="card__title">Metas de ahorro</h2>
          <SavingsGoalsPanel
            goals={goals}
            onCreate={addGoal}
            onDelete={removeGoal}
          />
        </section>
      ) : null}

      {activeTab === "categories" ? (
        <section className="card">
          <h2 className="card__title">Categorías</h2>
          <CategoriesPanel
            categories={categories}
            onCreate={addCategory}
            onDelete={removeCategory}
          />
        </section>
      ) : null}

      {activeTab === "family" ? (
        <section className="card">
          <h2 className="card__title">Miembros de la familia</h2>
          <MembersPanel
            members={members}
            onCreate={addMember}
            onDelete={handleRemoveMember}
          />
        </section>
      ) : null}

      {activeTab === "settings" ? (
        <>
          <section className="card">
            <h2 className="card__title">Ajustes</h2>
            <SettingsPanel />
          </section>

          <section className="card">
            <h2 className="card__title">Respaldo</h2>
            <BackupPanel onRestored={handleRestored} />
          </section>

          <section className="card">
            <h2 className="card__title">Empezar de cero</h2>
            <ResetDataPanel onReset={handleReset} />
          </section>
        </>
      ) : null}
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
