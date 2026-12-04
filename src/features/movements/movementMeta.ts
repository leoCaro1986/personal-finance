import type { MovementKind } from "../../types/movement";

export const movementKindLabels: Record<MovementKind, string> = {
  income: "Ingreso",
  expense: "Gasto",
  saving: "Ahorro",
};

export const movementKindSigns: Record<MovementKind, string> = {
  income: "+",
  expense: "-",
  saving: "-",
};
