export type MovementKind = "income" | "expense" | "saving";

export interface Movement {
  id: number;
  kind: MovementKind;
  amount_cents: number;
  category: string;
  occurred_on: string;
  note: string;
  goal_id: number | null;
  member_id: number | null;
  created_at: string;
}

export interface NewMovementInput {
  kind: MovementKind;
  amount_cents: number;
  category: string;
  occurred_on: string;
  note: string;
  goal_id?: number | null;
  member_id?: number | null;
}
