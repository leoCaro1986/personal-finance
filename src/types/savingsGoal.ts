export interface SavingsGoal {
  id: number;
  name: string;
  target_cents: number;
  saved_cents: number;
  created_at: string;
}

export interface NewSavingsGoalInput {
  name: string;
  target_cents: number;
}
