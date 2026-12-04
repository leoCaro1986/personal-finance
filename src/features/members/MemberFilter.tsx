import type { Member } from "../../types/member";

interface MemberFilterProps {
  members: Member[];
  value: number | null;
  onChange: (value: number | null) => void;
}

export function MemberFilter({ members, value, onChange }: MemberFilterProps) {
  return (
    <select
      className="member-filter"
      aria-label="Filtrar por miembro"
      value={value ?? ""}
      onChange={(event) => {
        const next = event.currentTarget.value;
        onChange(next === "" ? null : Number(next));
      }}
    >
      <option value="">Todos los miembros</option>
      {members.map((member) => (
        <option key={member.id} value={member.id}>
          {member.name}
        </option>
      ))}
    </select>
  );
}
