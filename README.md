# Finanzas — Personal & Family Finance

A local-first desktop app to track personal and family finances: income, expenses and savings, with
monthly and yearly views, charts, savings goals, family member attribution, and Excel-friendly exports.

![Finanzas dashboard](docs/screenshots/app-dark.png)

> Screenshot rendered with demo data, not real finances.

## Why

Built to be shared as a single installer and used offline: no account, no server, no cloud. All data lives
in a local SQLite database inside your Windows profile.

## Features

- Tabbed navigation keeps daily entry (**Movimientos**) separate from analysis, goals, family and settings.
- Income, expense and saving movements with categories, dates, notes and member attribution.
- Monthly filter with a 6-month trend chart (income / expenses / savings).
- Managed category catalog: the entry form picks from it, and backups include it.
- Category breakdown by month or year, for expenses, income or savings.
- Annual accounting summary: 12-month table, yearly totals and one-click CSV export for Excel.
- Savings goals with progress bars; saving movements can be linked to a goal.
- Family members: attribute movements and filter the whole dashboard by member.
- Dark/light theme and configurable display currency.
- JSON backup and restore (all data in one file, restored atomically).
- Start fresh action that wipes financial data and reseeds the default categories, keeping theme and currency.
- Responsive layout down to a 640px window.

## Tech stack

- Tauri 2 (Rust) using the system WebView2 runtime.
- React 19 + TypeScript + Vite.
- SQLite via `rusqlite` (bundled).
- Vitest for frontend unit tests and `cargo test` for the Rust backend.

## How it works

- The Rust layer owns persistence and validation: `db`, `money`, `movements`, `savings_goals`, `members`,
  `settings`, `reports` and `backup`.
- The React layer talks to Rust through a typed `src/lib/api.ts` boundary.
- Money is stored as integer cents; the UI handles the Spanish (AR) amount mask and formatting.
- The database is created and migrated on startup. Existing databases gain new nullable columns safely.

## Data and privacy

- Database: `%APPDATA%\com.leocv.finanzas\finanzas.db` (per Windows user).
- Nothing leaves the machine. No telemetry.
- Use **Respaldo → Guardar respaldo** to export a JSON snapshot and **Restaurar** to bring it back.
- The JSON backup includes movements, members, goals, categories and settings.
- **Ajustes → Empezar de cero** wipes movements, goals, members and categories. Export a backup first; the
  action cannot be undone. Theme and currency are preserved.

## Getting started

Prerequisites: Node.js 20+, Rust (stable) and the MSVC build tools (Visual Studio Build Tools).

```bash
npm install
npm run tauri dev
```

Run the checks:

```bash
npm test        # frontend (vitest)
cargo test      # inside src-tauri
npm run build   # typecheck + frontend build
```

## Build the Windows installer

```bash
npm run tauri build
```

Output: `src-tauri/target/release/bundle/nsis/Finanzas_0.1.0_x64-setup.exe`.

The installer is a standard NSIS setup. WebView2 is already part of Windows 10 (2018+) and Windows 11, so
there is nothing else to install. The installer is currently unsigned, so SmartScreen may warn; choose
"More info → Run anyway".

## Excel export

The annual summary has an **Exportar año a CSV** button. The CSV is semicolon-separated with a `sep=;` hint,
a UTF-8 BOM and comma decimals, so Excel opens it directly. Columns:
`Fecha;Tipo;Monto;Categoria;Miembro;Nota;Meta`.

## Project structure

```text
src/                  React UI
  features/           movements, savings, members, reports, settings, backup
  lib/                typed API boundary, money and date helpers
  types/              shared TypeScript types
src-tauri/src/        Rust backend
  db.rs               schema, migrations and category seeding
  money.rs            integer-cents validation
  movements.rs        movements domain and repository
  savings_goals.rs    savings goals
  members.rs          family members
  categories.rs       category catalog
  settings.rs         theme and currency
  reports.rs          year CSV export
  backup.rs           JSON snapshot and restore
  reset.rs            start-fresh data reset
docs/screenshots/     documentation screenshots (demo data)
```

## Roadmap

- Per-member savings goals (deferred to a future evolution).
- Year close report with per-category breakdown.
- Optional password / encryption.
- Code signing for the Windows installer.

## License

Personal project. Add a license if you plan to distribute it.
