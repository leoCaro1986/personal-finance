import { useCallback, useEffect, useState } from "react";

import { createMovement, deleteMovement, listMovements } from "../../lib/api";
import type { Movement, NewMovementInput } from "../../types/movement";

interface MovementsState {
  movements: Movement[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addMovement: (input: NewMovementInput) => Promise<void>;
  removeMovement: (id: number) => Promise<void>;
}

export function useMovements(): MovementsState {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const stored = await listMovements();
      setMovements(stored);
      setError(null);
    } catch (cause) {
      console.error(cause);
      setError("No pudimos cargar los movimientos.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addMovement = useCallback(
    async (input: NewMovementInput) => {
      await createMovement(input);
      await refresh();
    },
    [refresh],
  );

  const removeMovement = useCallback(
    async (id: number) => {
      await deleteMovement(id);
      await refresh();
    },
    [refresh],
  );

  return { movements, isLoading, error, refresh, addMovement, removeMovement };
}
