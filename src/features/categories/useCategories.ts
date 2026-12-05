import { useCallback, useEffect, useState } from "react";

import {
  createCategory,
  deleteCategory,
  listCategories,
} from "../../lib/api";
import type { Category, NewCategoryInput } from "../../types/category";

interface CategoriesState {
  categories: Category[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addCategory: (input: NewCategoryInput) => Promise<void>;
  removeCategory: (id: number) => Promise<void>;
}

export function useCategories(): CategoriesState {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setCategories(await listCategories());
      setError(null);
    } catch (cause) {
      console.error(cause);
      setError("No pudimos cargar las categorías.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addCategory = useCallback(
    async (input: NewCategoryInput) => {
      await createCategory(input);
      await refresh();
    },
    [refresh],
  );

  const removeCategory = useCallback(
    async (id: number) => {
      await deleteCategory(id);
      await refresh();
    },
    [refresh],
  );

  return { categories, isLoading, error, refresh, addCategory, removeCategory };
}
