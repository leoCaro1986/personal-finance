import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { getSettings, updateSettings as persistSettings } from "../../lib/api";
import type { AppSettings } from "../../types/settings";

const DEFAULT_SETTINGS: AppSettings = { theme: "dark", currency: "ARS" };

interface SettingsContextValue {
  settings: AppSettings;
  isLoading: boolean;
  reload: () => Promise<void>;
  updateSettings: (changes: Partial<AppSettings>) => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getSettings()
      .then((stored) => {
        if (active) {
          setSettings(stored);
        }
      })
      .catch((cause) => console.error(cause))
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  const reload = useCallback(async () => {
    try {
      setSettings(await getSettings());
    } catch (cause) {
      console.error(cause);
    }
  }, []);

  const updateSettings = useCallback(
    async (changes: Partial<AppSettings>) => {
      const next = { ...settings, ...changes };
      setSettings(next);
      try {
        await persistSettings(next);
      } catch (cause) {
        console.error(cause);
      }
    },
    [settings],
  );

  const value = useMemo(
    () => ({ settings, isLoading, reload, updateSettings }),
    [settings, isLoading, reload, updateSettings],
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext);
  if (!value) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return value;
}
