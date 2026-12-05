import { useState, type FormEvent } from "react";

import { MoneyInput } from "../../components/MoneyInput";
import { todayIsoDate } from "../../lib/date";
import { amountInputToCents } from "../../lib/money";
import type { Category } from "../../types/category";
import type { Member } from "../../types/member";
import type { MovementKind, NewMovementInput } from "../../types/movement";
import type { SavingsGoal } from "../../types/savingsGoal";
import { movementKindLabels } from "./movementMeta";

const kinds: MovementKind[] = ["income", "expense", "saving"];

interface MovementFormProps {
  goals: SavingsGoal[];
  members: Member[];
  categories: Category[];
  onSubmit: (input: NewMovementInput) => Promise<void>;
}

export function MovementForm({
  goals,
  members,
  categories,
  onSubmit,
}: MovementFormProps) {
  const [kind, setKind] = useState<MovementKind>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [memberId, setMemberId] = useState("");
  const [occurredOn, setOccurredOn] = useState(todayIsoDate);
  const [note, setNote] = useState("");
  const [goalId, setGoalId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const amountCents = amountInputToCents(amount);
    if (amountCents <= 0) {
      setError("Ingresá un monto mayor a cero.");
      return;
    }
    if (!category.trim()) {
      setError("Ingresá una categoría.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onSubmit({
        kind,
        amount_cents: amountCents,
        category,
        occurred_on: occurredOn,
        note,
        goal_id: kind === "saving" && goalId ? Number(goalId) : null,
        member_id: memberId ? Number(memberId) : null,
      });
      setAmount("");
      setCategory("");
      setNote("");
      setGoalId("");
      setMemberId("");
    } catch (cause) {
      console.error(cause);
      setError("No pudimos guardar el movimiento.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="movement-form" onSubmit={handleSubmit}>
      <div className="kind-selector" role="group" aria-label="Tipo de movimiento">
        {kinds.map((option) => (
          <button
            key={option}
            type="button"
            className={`kind-option kind-option--${option}${
              kind === option ? " is-active" : ""
            }`}
            aria-pressed={kind === option}
            onClick={() => setKind(option)}
          >
            {movementKindLabels[option]}
          </button>
        ))}
      </div>

      <label className="field">
        <span className="field__label">Monto</span>
        <MoneyInput value={amount} onChange={setAmount} />
      </label>

      <label className="field">
        <span className="field__label">Categoría</span>
        {categories.length > 0 ? (
          <select
            className="field__input"
            value={category}
            onChange={(event) => setCategory(event.currentTarget.value)}
          >
            <option value="">Elegí una categoría</option>
            {categories.map((option) => (
              <option key={option.id} value={option.name}>
                {option.name}
              </option>
            ))}
          </select>
        ) : (
          <input
            className="field__input"
            placeholder="Ej. Supermercado"
            autoComplete="off"
            value={category}
            onChange={(event) => setCategory(event.currentTarget.value)}
          />
        )}
      </label>

      <label className="field">
        <span className="field__label">Miembro (opcional)</span>
        <select
          className="field__input"
          value={memberId}
          onChange={(event) => setMemberId(event.currentTarget.value)}
        >
          <option value="">Sin asignar</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
      </label>

      {kind === "saving" ? (
        <label className="field">
          <span className="field__label">Meta (opcional)</span>
          <select
            className="field__input"
            value={goalId}
            onChange={(event) => setGoalId(event.currentTarget.value)}
          >
            <option value="">Sin meta</option>
            {goals.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.name}
              </option>
            ))}
          </select>
          {goals.length === 0 ? (
            <span className="field__hint">
              Creá una meta para asociar este ahorro.
            </span>
          ) : null}
        </label>
      ) : null}

      <label className="field">
        <span className="field__label">Fecha</span>
        <input
          className="field__input"
          type="date"
          value={occurredOn}
          onChange={(event) => setOccurredOn(event.currentTarget.value)}
        />
      </label>

      <label className="field">
        <span className="field__label">Nota (opcional)</span>
        <input
          className="field__input"
          placeholder="Detalle breve"
          autoComplete="off"
          value={note}
          onChange={(event) => setNote(event.currentTarget.value)}
        />
      </label>

      {error ? <p className="form-error">{error}</p> : null}

      <button className="primary-button" type="submit" disabled={isSaving}>
        {isSaving ? "Guardando..." : "Guardar movimiento"}
      </button>
    </form>
  );
}
