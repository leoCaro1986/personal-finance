// Demo-only adapter used to render screenshots without touching real data.
// It is activated by Vite's `MOCK=1` alias and is never used by the app at
// runtime.
import type { BackupSummary } from "../types/backup";
import type { Category, NewCategoryInput } from "../types/category";
import type { Member, NewMemberInput } from "../types/member";
import type { Movement, NewMovementInput } from "../types/movement";
import type { ResetSummary } from "../types/reset";
import type { NewSavingsGoalInput, SavingsGoal } from "../types/savingsGoal";
import type { AppSettings } from "../types/settings";

const settings: AppSettings = { theme: "dark", currency: "ARS" };

let categories: Category[] = [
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
].map((name, index) => ({
  id: index + 1,
  name,
  created_at: "2025-01-01 00:00:00",
}));

let members: Member[] = [
  { id: 1, name: "Ana", created_at: "2025-01-01 00:00:00" },
  { id: 2, name: "Leo", created_at: "2025-01-01 00:00:00" },
  { id: 3, name: "Sofi", created_at: "2025-01-01 00:00:00" },
];

let goals: SavingsGoal[] = [
  {
    id: 1,
    name: "Vacaciones",
    target_cents: 800_000,
    saved_cents: 350_000,
    created_at: "2025-02-01 00:00:00",
  },
  {
    id: 2,
    name: "Fondo de emergencia",
    target_cents: 1_500_000,
    saved_cents: 500_000,
    created_at: "2025-02-01 00:00:00",
  },
];

let movements: Movement[] = [
  m(1, "income", 950_000, "Sueldo", "2026-12-01", "Sueldo de diciembre", null, 1),
  m(2, "saving", 150_000, "Ahorro", "2026-12-04", "Vacaciones", 1, 1),
  m(3, "expense", 185_000, "Supermercado", "2026-12-02", "Compra semanal", null, 1),
  m(4, "expense", 42_000, "Transporte", "2026-12-03", "SUBE", null, 2),
  m(5, "expense", 68_000, "Servicios", "2026-12-04", "Luz e internet", null, 1),
  m(6, "income", 320_000, "Freelance", "2026-12-05", "Proyecto web", null, 2),
  m(7, "expense", 95_000, "Ocio", "2026-12-06", "Salida", null, 3),
  m(8, "income", 950_000, "Sueldo", "2026-11-01", "Sueldo de noviembre", null, 1),
  m(9, "expense", 210_000, "Supermercado", "2026-11-08", "Compras del mes", null, 1),
  m(10, "saving", 120_000, "Ahorro", "2026-11-15", "Fondo de emergencia", 2, 2),
  m(11, "expense", 150_000, "Vivienda", "2026-11-05", "Alquiler", null, 1),
  m(12, "expense", 88_000, "Servicios", "2026-10-09", "Gas y agua", null, 1),
  m(13, "income", 900_000, "Sueldo", "2026-10-01", "Sueldo de octubre", null, 1),
  m(14, "expense", 64_000, "Salud", "2026-10-18", "Consulta", null, 3),
  m(15, "saving", 100_000, "Ahorro", "2026-09-12", "Vacaciones", 1, 1),
  m(16, "expense", 175_000, "Supermercado", "2026-09-20", "Compras", null, 2),
  m(17, "income", 880_000, "Sueldo", "2026-08-01", "Sueldo de agosto", null, 1),
  m(18, "expense", 130_000, "Ocio", "2026-08-22", "Escapada", null, 1),
  m(19, "income", 300_000, "Freelance", "2026-07-10", "Landing page", null, 2),
  m(20, "expense", 160_000, "Transporte", "2026-06-14", "Service del auto", null, 1),
  m(21, "income", 870_000, "Sueldo", "2025-12-01", "Sueldo de diciembre 2025", null, 1),
  m(22, "expense", 200_000, "Supermercado", "2025-12-20", "Fiestas", null, 1),
];

let nextMovementId = 23;
let nextMemberId = 4;
let nextGoalId = 3;
let nextCategoryId = 11;

function m(
  id: number,
  kind: Movement["kind"],
  amount_cents: number,
  category: string,
  occurred_on: string,
  note: string,
  goal_id: number | null,
  member_id: number | null,
): Movement {
  return {
    id,
    kind,
    amount_cents,
    category,
    occurred_on,
    note,
    goal_id,
    member_id,
    created_at: `${occurred_on} 00:00:00`,
  };
}

function delay<T>(value: T): Promise<T> {
  return Promise.resolve(value);
}

export function listMovements(): Promise<Movement[]> {
  return delay([...movements]);
}

export function createMovement(input: NewMovementInput): Promise<Movement> {
  const created: Movement = {
    id: nextMovementId++,
    kind: input.kind,
    amount_cents: input.amount_cents,
    category: input.category,
    occurred_on: input.occurred_on,
    note: input.note,
    goal_id: input.goal_id ?? null,
    member_id: input.member_id ?? null,
    created_at: `${input.occurred_on} 00:00:00`,
  };
  movements = [created, ...movements];
  return delay(created);
}

export function deleteMovement(id: number): Promise<boolean> {
  movements = movements.filter((movement) => movement.id !== id);
  return delay(true);
}

export function listCategories(): Promise<Category[]> {
  return delay([...categories]);
}

export function createCategory(input: NewCategoryInput): Promise<Category> {
  const created: Category = {
    id: nextCategoryId++,
    name: input.name.trim(),
    created_at: "2026-12-04 00:00:00",
  };
  categories = [...categories, created];
  return delay(created);
}

export function deleteCategory(id: number): Promise<boolean> {
  categories = categories.filter((category) => category.id !== id);
  return delay(true);
}

export function listMembers(): Promise<Member[]> {
  return delay([...members]);
}

export function createMember(input: NewMemberInput): Promise<Member> {
  const created: Member = {
    id: nextMemberId++,
    name: input.name.trim(),
    created_at: "2026-12-04 00:00:00",
  };
  members = [...members, created];
  return delay(created);
}

export function deleteMember(id: number): Promise<boolean> {
  members = members.filter((member) => member.id !== id);
  movements = movements.map((movement) =>
    movement.member_id === id ? { ...movement, member_id: null } : movement,
  );
  return delay(true);
}

export function listSavingsGoals(): Promise<SavingsGoal[]> {
  return delay([...goals]);
}

export function createSavingsGoal(
  input: NewSavingsGoalInput,
): Promise<SavingsGoal> {
  const created: SavingsGoal = {
    id: nextGoalId++,
    name: input.name.trim(),
    target_cents: input.target_cents,
    saved_cents: 0,
    created_at: "2026-12-04 00:00:00",
  };
  goals = [...goals, created];
  return delay(created);
}

export function deleteSavingsGoal(id: number): Promise<boolean> {
  goals = goals.filter((goal) => goal.id !== id);
  return delay(true);
}

export function getSettings(): Promise<AppSettings> {
  return delay({ ...settings });
}

export function updateSettings(input: AppSettings): Promise<AppSettings> {
  Object.assign(settings, input);
  return delay({ ...settings });
}

export function exportBackup(_path: string): Promise<BackupSummary> {
  return delay({
    categories: categories.length,
    members: members.length,
    goals: goals.length,
    movements: movements.length,
  });
}

export function importBackup(_path: string): Promise<BackupSummary> {
  return delay({
    categories: categories.length,
    members: members.length,
    goals: goals.length,
    movements: movements.length,
  });
}

export function exportYearCsv(_year: string, _path: string): Promise<number> {
  return delay(movements.length);
}

export function resetData(): Promise<ResetSummary> {
  const summary: ResetSummary = {
    movements: movements.length,
    goals: goals.length,
    members: members.length,
    categories: categories.length,
  };
  movements = [];
  goals = [];
  members = [];
  categories = [];
  return delay(summary);
}
