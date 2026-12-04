import { useState, type FormEvent } from "react";

import { MoneyInput } from "../../components/MoneyInput";
import { todayIsoDate } from "../../lib/date";
import { amountInputToCents } from "../../lib/money";
import type { MovementKind, NewMovementInput } from "../../types/movement";
import { movementKindLabels } from "./movementMeta";

const kinds: MovementKind[] = ["income", "expense", "saving"];

const categorySuggestions = [
  "Sueldo",
  "Freelance",
  "Supermercado",
  "Transporte",
  "Vivienda",
  "Servicios",
  "Salud",
  "Ocio",
  "Educación",
  "Ahorro",
];

interface MovementFormProps {
  onSubmit: (input: NewMovementInput) => Promise<void>;
}

export function MovementForm({ onSubmit }: MovementFormProps) {
  const [kind, setKind] = useState<MovementKind>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [occurredOn, setOccurredOn] = useState(todayIsoDate);
  const [note, setNote] = useState("");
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
      });
      setAmount("");
      setCategory("");
      setNote("");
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
        <input
          className="field__input"
          list="category-suggestions"
          placeholder="Ej. Supermercado"
          autoComplete="off"
          value={category}
          onChange={(event) => setCategory(event.currentTarget.value)}
        />
        <datalist id="category-suggestions">
          {categorySuggestions.map((suggestion) => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>
      </label>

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
