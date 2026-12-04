import { currentMonthKey, shiftMonth } from "../../lib/date";

interface MonthNavigatorProps {
  value: string;
  onChange: (month: string) => void;
}

export function MonthNavigator({ value, onChange }: MonthNavigatorProps) {
  const base = value || currentMonthKey();

  return (
    <div className="month-nav">
      <button
        className="month-nav__button"
        type="button"
        aria-label="Mes anterior"
        onClick={() => onChange(shiftMonth(base, -1))}
      >
        ‹
      </button>

      <input
        className="month-nav__input"
        type="month"
        value={value}
        aria-label="Filtrar por mes"
        onChange={(event) => {
          const next = event.currentTarget.value;
          if (next) {
            onChange(next);
          }
        }}
      />

      <button
        className="month-nav__button"
        type="button"
        aria-label="Mes siguiente"
        onClick={() => onChange(shiftMonth(base, 1))}
      >
        ›
      </button>
    </div>
  );
}
