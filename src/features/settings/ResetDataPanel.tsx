import { useState } from "react";
import { confirm } from "@tauri-apps/plugin-dialog";

import { resetData } from "../../lib/api";

interface ResetDataPanelProps {
  onReset: () => Promise<void>;
}

export function ResetDataPanel({ onReset }: ResetDataPanelProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleReset() {
    const accepted = await confirm(
      "Esto borra movimientos, metas, miembros y categorías. No se puede deshacer. ¿Querés empezar de cero?",
      { title: "Empezar de cero", kind: "warning" },
    );
    if (!accepted) {
      return;
    }

    setIsBusy(true);
    setError(null);
    setStatus(null);
    try {
      const summary = await resetData();
      setStatus(
        `Datos borrados: ${summary.movements} movimientos, ${summary.goals} metas y ${summary.members} miembros. Categorías reiniciadas.`,
      );
      await onReset();
    } catch (cause) {
      console.error(cause);
      setError("No pudimos borrar los datos.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="backup">
      <p className="backup__note">
        Antes de empezar de cero, guardá un respaldo. Esta acción no se puede
        deshacer. Se mantienen tu tema y tu moneda.
      </p>

      <div className="backup__actions">
        <button
          className="danger-button"
          type="button"
          disabled={isBusy}
          onClick={() => void handleReset()}
        >
          {isBusy ? "Borrando..." : "Empezar de cero"}
        </button>
      </div>

      {status ? <p className="backup__status">{status}</p> : null}
      {error ? <p className="form-error">{error}</p> : null}
    </div>
  );
}
