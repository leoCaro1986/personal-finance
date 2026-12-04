import { invoke } from "@tauri-apps/api/core";

import type { Movement, NewMovementInput } from "../types/movement";

export function listMovements(): Promise<Movement[]> {
  return invoke<Movement[]>("list_movements");
}

export function createMovement(input: NewMovementInput): Promise<Movement> {
  return invoke<Movement>("create_movement", { input });
}

export function deleteMovement(id: number): Promise<boolean> {
  return invoke<boolean>("delete_movement", { id });
}
