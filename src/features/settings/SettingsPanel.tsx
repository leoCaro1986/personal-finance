import { useSettings } from "./SettingsContext";
import { CURRENCY_OPTIONS } from "./settingsOptions";

export function SettingsPanel() {
  const { settings, updateSettings } = useSettings();

  return (
    <div className="settings">
      <div className="settings__group">
        <span className="settings__label">Tema</span>
        <div className="kind-selector" role="group" aria-label="Tema">
          <button
            type="button"
            className={`kind-option${settings.theme === "dark" ? " is-active" : ""}`}
            aria-pressed={settings.theme === "dark"}
            onClick={() => void updateSettings({ theme: "dark" })}
          >
            Oscuro
          </button>
          <button
            type="button"
            className={`kind-option${settings.theme === "light" ? " is-active" : ""}`}
            aria-pressed={settings.theme === "light"}
            onClick={() => void updateSettings({ theme: "light" })}
          >
            Claro
          </button>
        </div>
      </div>

      <label className="settings__group">
        <span className="settings__label">Moneda</span>
        <select
          className="field__input"
          value={settings.currency}
          onChange={(event) =>
            void updateSettings({ currency: event.currentTarget.value })
          }
        >
          {CURRENCY_OPTIONS.map((option) => (
            <option key={option.code} value={option.code}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
