import { useSettings } from "../settings/SettingsContext";
import { formatMonthLabel, formatMonthShort } from "../../lib/date";
import { formatCents } from "../../lib/money";
import type { MonthlyTotal } from "./monthlyTotals";

const SERIES = [
  { key: "income", label: "Ingresos" },
  { key: "expense", label: "Gastos" },
  { key: "saving", label: "Ahorros" },
] as const;

const WIDTH = 640;
const HEIGHT = 240;
const TOP = 16;
const BOTTOM = 30;
const SIDE = 10;
const CHART_WIDTH = WIDTH - SIDE * 2;
const CHART_HEIGHT = HEIGHT - TOP - BOTTOM;
const BAR_GAP = 2;

interface MonthlyTrendChartProps {
  series: MonthlyTotal[];
  selectedMonth: string;
}

export function MonthlyTrendChart({
  series,
  selectedMonth,
}: MonthlyTrendChartProps) {
  const { settings } = useSettings();
  const groupWidth = CHART_WIDTH / Math.max(series.length, 1);
  const barWidth = Math.max(6, (groupWidth - 24) / 3);
  const maxValue = Math.max(
    1,
    ...series.flatMap((item) => [item.income, item.expense, item.saving]),
  );

  return (
    <div className="chart">
      <div className="chart-legend">
        {SERIES.map((entry) => (
          <span key={entry.key} className="chart-legend__item">
            <span className={`chart-legend__dot chart-legend__dot--${entry.key}`} />
            {entry.label}
          </span>
        ))}
      </div>

      <svg
        className="chart__svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label="Evolución mensual de ingresos, gastos y ahorros"
      >
        {[0.25, 0.5, 0.75].map((ratio) => (
          <line
            key={ratio}
            className="chart-grid"
            x1={SIDE}
            x2={WIDTH - SIDE}
            y1={TOP + CHART_HEIGHT * ratio}
            y2={TOP + CHART_HEIGHT * ratio}
          />
        ))}

        {series.map((item, index) => {
          const groupX = SIDE + index * groupWidth;
          const centerX = groupX + groupWidth / 2;
          const isSelected = item.month === selectedMonth;
          const barsWidth = barWidth * 3 + BAR_GAP * 2;

          return (
            <g key={item.month}>
              {isSelected ? (
                <rect
                  className="chart-highlight"
                  x={groupX + 2}
                  y={TOP}
                  width={groupWidth - 4}
                  height={CHART_HEIGHT}
                  rx={8}
                />
              ) : null}

              {SERIES.map((entry, seriesIndex) => {
                const value = item[entry.key];
                const barHeight = (value / maxValue) * CHART_HEIGHT;
                const x =
                  centerX - barsWidth / 2 + seriesIndex * (barWidth + BAR_GAP);
                const y = TOP + CHART_HEIGHT - barHeight;

                return (
                  <rect
                    key={entry.key}
                    className={`chart-bar chart-bar--${entry.key}`}
                    x={x}
                    y={y}
                    width={barWidth}
                    height={Math.max(barHeight, value > 0 ? 2 : 0)}
                    rx={2}
                  >
                    <title>
                      {`${formatMonthLabel(item.month)} · ${entry.label}: ${formatCents(value, settings.currency)}`}
                    </title>
                  </rect>
                );
              })}

              <text
                className="chart-label"
                x={centerX}
                y={HEIGHT - 10}
                textAnchor="middle"
              >
                {formatMonthShort(item.month)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
