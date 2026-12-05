import { invoke } from "@tauri-apps/api/core";

import type { BackupSummary } from "../types/backup";
import type { Category, NewCategoryInput } from "../types/category";
import type { Member, NewMemberInput } from "../types/member";
import type { Movement, NewMovementInput } from "../types/movement";
import type { ResetSummary } from "../types/reset";
import type { NewSavingsGoalInput, SavingsGoal } from "../types/savingsGoal";
import type { AppSettings } from "../types/settings";

export function listMovements(): Promise<Movement[]> {
  return invoke<Movement[]>("list_movements");
}

export function createMovement(input: NewMovementInput): Promise<Movement> {
  return invoke<Movement>("create_movement", { input });
}

export function deleteMovement(id: number): Promise<boolean> {
  return invoke<boolean>("delete_movement", { id });
}

export function listCategories(): Promise<Category[]> {
  return invoke<Category[]>("list_categories");
}

export function createCategory(input: NewCategoryInput): Promise<Category> {
  return invoke<Category>("create_category", { input });
}

export function deleteCategory(id: number): Promise<boolean> {
  return invoke<boolean>("delete_category", { id });
}

export function listMembers(): Promise<Member[]> {
  return invoke<Member[]>("list_members");
}

export function createMember(input: NewMemberInput): Promise<Member> {
  return invoke<Member>("create_member", { input });
}

export function deleteMember(id: number): Promise<boolean> {
  return invoke<boolean>("delete_member", { id });
}

export function listSavingsGoals(): Promise<SavingsGoal[]> {
  return invoke<SavingsGoal[]>("list_savings_goals");
}

export function createSavingsGoal(
  input: NewSavingsGoalInput,
): Promise<SavingsGoal> {
  return invoke<SavingsGoal>("create_savings_goal", { input });
}

export function deleteSavingsGoal(id: number): Promise<boolean> {
  return invoke<boolean>("delete_savings_goal", { id });
}

export function getSettings(): Promise<AppSettings> {
  return invoke<AppSettings>("get_settings");
}

export function updateSettings(input: AppSettings): Promise<AppSettings> {
  return invoke<AppSettings>("update_settings", { input });
}

export function exportBackup(path: string): Promise<BackupSummary> {
  return invoke<BackupSummary>("export_backup", { path });
}

export function exportYearCsv(year: string, path: string): Promise<number> {
  return invoke<number>("export_year_csv", { year, path });
}

export function resetData(): Promise<ResetSummary> {
  return invoke<ResetSummary>("reset_data");
}

export function importBackup(path: string): Promise<BackupSummary> {
  return invoke<BackupSummary>("import_backup", { path });
}
