import { useCallback, useEffect, useState } from "react";

import {
  createSavingsGoal,
  deleteSavingsGoal,
  listSavingsGoals,
} from "../../lib/api";
import type {
  NewSavingsGoalInput,
  SavingsGoal,
} from "../../types/savingsGoal";

interface SavingsGoalsState {
  goals: SavingsGoal[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addGoal: (input: NewSavingsGoalInput) => Promise<void>;
  removeGoal: (id: number) => Promise<void>;
}

export function useSavingsGoals(): SavingsGoalsState {
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setGoals(await listSavingsGoals());
      setError(null);
    } catch (cause) {
      console.error(cause);
      setError("No pudimos cargar las metas de ahorro.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addGoal = useCallback(
    async (input: NewSavingsGoalInput) => {
      await createSavingsGoal(input);
      await refresh();
    },
    [refresh],
  );

  const removeGoal = useCallback(
    async (id: number) => {
      await deleteSavingsGoal(id);
      await refresh();
    },
    [refresh],
  );

  return { goals, isLoading, error, refresh, addGoal, removeGoal };
}
