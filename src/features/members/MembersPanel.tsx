import { useState, type FormEvent } from "react";

import type { Member, NewMemberInput } from "../../types/member";

interface MembersPanelProps {
  members: Member[];
  onCreate: (input: NewMemberInput) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function MembersPanel({
  members,
  onCreate,
  onDelete,
}: MembersPanelProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim()) {
      setError("Ingresá un nombre.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onCreate({ name });
      setName("");
    } catch (cause) {
      console.error(cause);
      setError("No pudimos agregar el miembro.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="members">
      <form className="member-form" onSubmit={handleSubmit}>
        <input
          className="field__input"
          placeholder="Nombre del miembro"
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <button className="primary-button" type="submit" disabled={isSaving}>
          {isSaving ? "Agregando..." : "Agregar miembro"}
        </button>
      </form>

      {error ? <p className="form-error">{error}</p> : null}

      {members.length === 0 ? (
        <p className="empty-state">
          Agregá a las personas de tu familia para atribuir sus movimientos.
        </p>
      ) : (
        <ul className="member-list">
          {members.map((member) => (
            <li key={member.id} className="member-item">
              <span className="member-item__name">{member.name}</span>
              <button
                className="icon-button"
                type="button"
                aria-label={`Eliminar ${member.name}`}
                onClick={() => {
                  void onDelete(member.id);
                }}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
