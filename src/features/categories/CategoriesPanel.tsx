import { useState, type FormEvent } from "react";

import type { Category, NewCategoryInput } from "../../types/category";

interface CategoriesPanelProps {
  categories: Category[];
  onCreate: (input: NewCategoryInput) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function CategoriesPanel({
  categories,
  onCreate,
  onDelete,
}: CategoriesPanelProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim()) {
      setError("Ingresá un nombre.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onCreate({ name });
      setName("");
    } catch (cause) {
      console.error(cause);
      setError("No pudimos agregar la categoría. ¿Ya existe?");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="categories">
      <form className="category-form" onSubmit={handleSubmit}>
        <input
          className="field__input"
          placeholder="Nueva categoría"
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <button className="primary-button" type="submit" disabled={isSaving}>
          {isSaving ? "Agregando..." : "Agregar categoría"}
        </button>
      </form>

      {error ? <p className="form-error">{error}</p> : null}

      {categories.length === 0 ? (
        <p className="empty-state">
          No hay categorías. Agregá la primera para usarla al cargar movimientos.
        </p>
      ) : (
        <ul className="category-list">
          {categories.map((category) => (
            <li key={category.id} className="category-item">
              <span className="category-item__name">{category.name}</span>
              <button
                className="icon-button"
                type="button"
                aria-label={`Eliminar ${category.name}`}
                onClick={() => {
                  void onDelete(category.id);
                }}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
