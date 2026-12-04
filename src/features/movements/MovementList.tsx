import { useSettings } from "../settings/SettingsContext";
import { formatDate } from "../../lib/date";
import { formatCents } from "../../lib/money";
import type { Member } from "../../types/member";
import type { Movement } from "../../types/movement";
import { movementKindLabels, movementKindSigns } from "./movementMeta";

interface MovementListProps {
  movements: Movement[];
  members: Member[];
  onDelete: (id: number) => Promise<void>;
  emptyMessage?: string;
}

export function MovementList({
  movements,
  members,
  onDelete,
  emptyMessage = "Todavía no hay movimientos. Cargá el primero con el formulario.",
}: MovementListProps) {
  const { settings } = useSettings();
  const memberNames = new Map(members.map((member) => [member.id, member.name]));

  if (movements.length === 0) {
    return <p className="empty-state">{emptyMessage}</p>;
  }

  return (
    <ul className="movement-list">
      {movements.map((movement) => {
        const memberName =
          movement.member_id !== null
            ? memberNames.get(movement.member_id)
            : undefined;

        return (
          <li key={movement.id} className="movement-item">
            <span className={`kind-badge kind-badge--${movement.kind}`}>
              {movementKindLabels[movement.kind]}
            </span>

            <div className="movement-item__body">
              <p className="movement-item__category">{movement.category}</p>
              <p className="movement-item__meta">
                {formatDate(movement.occurred_on)}
                {memberName ? ` · ${memberName}` : ""}
                {movement.note ? ` · ${movement.note}` : ""}
              </p>
            </div>

            <span
              className={`movement-item__amount movement-item__amount--${movement.kind}`}
            >
              {movementKindSigns[movement.kind]}{" "}
              {formatCents(movement.amount_cents, settings.currency)}
            </span>

            <button
              className="icon-button"
              type="button"
              aria-label={`Eliminar ${movement.category}`}
              onClick={() => {
                void onDelete(movement.id);
              }}
            >
              ×
            </button>
          </li>
        );
      })}
    </ul>
  );
}
