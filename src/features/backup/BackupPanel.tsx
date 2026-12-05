import { useState } from "react";
import { confirm, open, save } from "@tauri-apps/plugin-dialog";

import { exportBackup, importBackup } from "../../lib/api";
import { todayIsoDate } from "../../lib/date";

interface BackupPanelProps {
  onRestored: () => Promise<void>;
}

const FILE_FILTERS = [{ name: "Respaldo de Finanzas", extensions: ["json"] }];

export function BackupPanel({ onRestored }: BackupPanelProps) {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function handleExport() {
    const path = await save({
      title: "Guardar respaldo",
      defaultPath: `finanzas-${todayIsoDate()}.json`,
      filters: FILE_FILTERS,
    });
    if (!path) {
      return;
    }

    setIsBusy(true);
    setError(null);
    setStatus(null);
    try {
      const summary = await exportBackup(path);
      setStatus(
        `Respaldo guardado: ${summary.movements} movimientos, ${summary.goals} metas, ${summary.members} miembros y ${summary.categories} categorías.`,
      );
    } catch (cause) {
      console.error(cause);
      setError("No pudimos guardar el respaldo.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleRestore() {
    const path = await open({
      title: "Elegir respaldo",
      multiple: false,
      filters: FILE_FILTERS,
    });
    if (!path || Array.isArray(path)) {
      return;
    }

    const accepted = await confirm(
      "Restaurar reemplaza TODOS los datos actuales. ¿Querés continuar?",
      { title: "Restaurar respaldo", kind: "warning" },
    );
    if (!accepted) {
      return;
    }

    setIsBusy(true);
    setError(null);
    setStatus(null);
    try {
      const summary = await importBackup(path);
      setStatus(
        `Respaldo restaurado: ${summary.movements} movimientos, ${summary.goals} metas, ${summary.members} miembros y ${summary.categories} categorías.`,
      );
      await onRestored();
    } catch (cause) {
      console.error(cause);
      setError("No pudimos restaurar el respaldo.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="backup">
      <p className="backup__note">
        El respaldo incluye movimientos, metas y ajustes. Guardalo en un lugar
        seguro.
      </p>

      <div className="backup__actions">
        <button
          className="primary-button"
          type="button"
          disabled={isBusy}
          onClick={() => void handleExport()}
        >
          Guardar respaldo (.json)
        </button>
        <button
          className="secondary-button"
          type="button"
          disabled={isBusy}
          onClick={() => void handleRestore()}
        >
          Restaurar respaldo
        </button>
      </div>

      {status ? <p className="backup__status">{status}</p> : null}
      {error ? <p className="form-error">{error}</p> : null}
    </div>
  );
}
