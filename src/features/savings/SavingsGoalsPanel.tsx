import { useState, type FormEvent } from "react";

import { MoneyInput } from "../../components/MoneyInput";
import { amountInputToCents, formatCents } from "../../lib/money";
import { useSettings } from "../settings/SettingsContext";
import type {
  NewSavingsGoalInput,
  SavingsGoal,
} from "../../types/savingsGoal";

interface SavingsGoalsPanelProps {
  goals: SavingsGoal[];
  onCreate: (input: NewSavingsGoalInput) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function SavingsGoalsPanel({
  goals,
  onCreate,
  onDelete,
}: SavingsGoalsPanelProps) {
  const { settings } = useSettings();
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const targetCents = amountInputToCents(target);
    if (!name.trim()) {
      setError("Ingresá un nombre para la meta.");
      return;
    }
    if (targetCents <= 0) {
      setError("Ingresá un objetivo mayor a cero.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onCreate({ name, target_cents: targetCents });
      setName("");
      setTarget("");
    } catch (cause) {
      console.error(cause);
      setError("No pudimos crear la meta.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="goals">
      <form className="goal-form" onSubmit={handleSubmit}>
        <input
          className="field__input"
          placeholder="Nombre de la meta"
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <MoneyInput
          value={target}
          onChange={setTarget}
          placeholder="Objetivo"
        />
        <button className="primary-button" type="submit" disabled={isSaving}>
          {isSaving ? "Creando..." : "Crear meta"}
        </button>
      </form>

      {error ? <p className="form-error">{error}</p> : null}

      {goals.length === 0 ? (
        <p className="empty-state">
          Todavía no hay metas. Creá una para ahorrar con un objetivo claro.
        </p>
      ) : (
        <ul className="goal-list">
          {goals.map((goal) => {
            const percent =
              goal.target_cents > 0
                ? Math.min(
                    100,
                    Math.round(
                      (goal.saved_cents / goal.target_cents) * 100,
                    ),
                  )
                : 0;
            const remaining = Math.max(
              0,
              goal.target_cents - goal.saved_cents,
            );

            return (
              <li key={goal.id} className="goal-item">
                <div className="goal-item__header">
                  <p className="goal-item__name">{goal.name}</p>
                  <button
                    className="icon-button"
                    type="button"
                    aria-label={`Eliminar meta ${goal.name}`}
                    onClick={() => {
                      void onDelete(goal.id);
                    }}
                  >
                    ×
                  </button>
                </div>

                <div
                  className="goal-item__progress"
                  role="progressbar"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Progreso de ${goal.name}`}
                >
                  <span
                    className="goal-item__bar"
                    style={{ width: `${percent}%` }}
                  />
                </div>

                <p className="goal-item__meta">
                  {formatCents(goal.saved_cents, settings.currency)} de{" "}
                  {formatCents(goal.target_cents, settings.currency)} ·{" "}
                  {percent}%
                  {remaining > 0
                    ? ` · faltan ${formatCents(remaining, settings.currency)}`
                    : " · completada"}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
