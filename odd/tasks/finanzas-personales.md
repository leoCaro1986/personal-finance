# Finanzas App — Personal & Family Finance Desktop App

Objective: a double-click Windows desktop app for personal and family finances (income, expenses, savings),
with historical analytics for decision making and a highly customizable UI. Delivered incrementally.
Branch: main. Delivery strategy: ask-on-risk. Test runners: `cargo test` (Rust) and `vitest` (frontend).

## Specs

- S1 — Opens with a double click. User: "solo tenga que dar doble click para abrirla".
- S2 — UI is intuitive, attractive, simple, and highly customizable. User: "una interfaz intuitiva, llamativa y sencilla, bastante personalizable".
- S3 — Stores historical data locally. User: "que pueda almacenar data historica".
- S4 — Covers personal and family finances. User: "llevar mis finanzas personales y familiares".
- S5 — Records income, expenses, and savings. User: "ingresar: ingresos, gastos, ahorros".
- S6 — Provides historical reporting to support decisions. User: "me pueda entregar historicos para una mejor toma de deciciones".
- S7 — Granular, incremental delivery. User: "es hacerla granular y poco a poco hasta llegar al objetivo".
- S8 — Distributable by sharing one .exe. User: "si un familiar o conocido quiere algo similar yo solo le comparta el .exe y listo quedó con su programa de finanzas".
- S9 — Responsive layout that adapts to narrow windows. User: "debemos trabajar responsive".
- S10 — Annual history: when a new year starts the working view may reset, but the previous year's data must remain available and exportable. User: "al llegar el 1 de enero la app puede reiniciar pero la data del año anterior deberia de poderse extraer".

Assumption A1 — Target platform is Windows 10/11 (WebView2 ships with the OS).
Assumption A2 — Data is local-only; no server or cloud sync in the first milestones.

Q1 — RESOLVED: "proteccion" was a user typo; no protection requirement at this stage.
Q2 — RESOLVED: non-destructive. Nothing is deleted or zeroed; the app adds an annual accounting summary and
Excel-friendly exports for the previous year. Savings goals keep their progress across year changes.

## Tasks

- T1 — Scaffold Tauri 2 + React/TS app. [DONE, inline] Evidence: create-tauri-app, npm install, `npm run build` OK,
  `cargo check` OK (tauri 2.13.0, tauri-build 2.8.0).
- T2 — SQLite persistence: movements schema (type, amount, category, date, note) + insert/list/delete.
  [DONE, inline] Evidence: 10 Rust tests pass (money parsing + CRUD on in-memory SQLite); `npm run build` OK;
  `cargo test` OK.
- T3 — Customization: dark/light theme and configurable currency, persisted in the database.
  [DONE, inline] Evidence: 16 Rust tests (settings defaults, roundtrip, validation); 11 frontend tests; build green.
  Installer rebuilt with the feature.
- T4 — Movements UI: form, list, running balance.
- T5 — Savings goals: create/delete goals, link saving movements to a goal, track progress.
  [DONE, inline] Evidence: 13 Rust tests (goal CRUD, linked savings, unlink on delete, legacy-DB migration),
  11 frontend tests, build green.
- T6 — Historical charts: month filter + 6-month grouped bar chart (income/expense/saving).
  [DONE, inline] Evidence: 3 new vitest tests for monthly aggregation; 11 frontend tests green; build green.
  Percentage month-over-month deltas remain optional follow-up.
- T7 — Family profiles: family members, movement attribution and a member filter.
  [DONE, inline] Evidence: members table + `member_id` migration, 21 Rust tests (CRUD, unlink on delete,
  backup roundtrip with members), 11 frontend tests, build green. Per-member goals remain a follow-up.
- T9 — Backup and restore: export every table to a JSON file and restore it atomically.
  [DONE, inline] Evidence: 18 Rust tests (snapshot/restore roundtrip, version rejection); 11 frontend tests;
  build green; installer 2.27 MiB.
- T10 — Annual history: year summary card with a 12-month table, yearly totals and CSV export for Excel.
  [DONE, inline] Evidence: 23 Rust tests (CSV builder, year filter, BOM/headers); 11 frontend tests; build
  green. No data is deleted or reset.
- T11 — Navigation shell: top tabs (Movimientos, Resumen, Metas, Familia, Ajustes) with the entry form
  first on the home tab and period controls only where relevant.
  [DONE, inline] Evidence: 11 frontend tests and build green; screenshot regenerated with demo data.
- T12 — Category breakdown: group by normalized category for month or year, with a kind switch
  (expenses by default), percentages, bars, Top 8 and "Otras".
  [DONE, inline] Evidence: 5 new vitest tests (grouping, filters, year prefix, overflow, empty); 16 frontend
  tests green; build green.
- T13 — Category catalog: `categories` table seeded once with defaults, CRUD commands, a Categorías tab, and
  a catalog selector in the movement form (free text fallback only if the catalog is empty). Backup includes
  categories.
  [DONE, inline] Evidence: 28 Rust tests (seed-once, duplicate rejection, CRUD, backup roundtrip); 16 frontend
  tests; build green. Merging historical free-text synonyms remains a follow-up.
- T14 — Start fresh: reset command that wipes movements, goals, members and categories in one transaction,
  reseeds the default categories and keeps settings; exposed in Ajustes behind a native confirmation.
  [DONE, inline] Evidence: 29 Rust tests (reset preserves settings, reseeds categories, clears linked data);
  16 frontend tests; build green; installer 2.29 MiB.
- T8 — Packaging: NSIS installer, WebView2 mode, optional portable data folder.
  [PARTIAL, inline] NSIS installer built: `src-tauri/target/release/bundle/nsis/Finanzas_0.1.0_x64-setup.exe`
  (2.20 MiB). WebView2 uses the Windows 10/11 bundled runtime by default. Portable data folder still pending.
  The installer is unsigned, so Windows SmartScreen may warn on other machines.

## Log

- L1 — USER (verbatim): "Quiero hacer una aplicación de escritorio que solo tenga que dar doble click para abrirla con una interfaz intuitiva, llamativa y sencilla, bastante personalizable y que pueda almacenar data historica, la idea es empezar a llevar mis finanzas personales y familiares que me permita ingresar: ingresos, gastos, ahorros, y que este me pueda entregar historicos para una mejor toma de deciciones, la idea no es hacerla todo de una, es que lo hagamos paso a paso para que no te satures, entonces es hacerla granular y poco a poco hasta llegar al objetivo"
- L2 — USER (verbatim): "Si acepto tu sugerencia pero siempre revisa herramientas de actuales, la idea es que si un familiar o conocido quiere algo similar yo solo le comparta el .exe y listo quedó con su programa de finanzas"
- L3 — USER (verbatim): "proteccion" / "Dale, crealo ahí"
- L4 — Decision: stack Tauri 2 + React + TypeScript + SQLite. Toolchain verified on machine: Node 24.13.1,
  npm 11.8.0, Rust 1.94.1, VS 2022 + Windows SDK 10.0.26100, MSVC linker OK. Distribution verified against
  current Tauri docs: NSIS installer; WebView2 is part of Windows 10 (Apr 2018+) and Windows 11;
  `offlineInstaller` available for offline/legacy machines.
- L5 — Scaffolded at `C:\Users\leocv\Documents\finanzas-app`. `npm run build` and `cargo check` pass.
  Git initialized; baseline commit `34614fe`.
- L6 — Engram mirror PENDING: project `finanzas-app` is not yet backed by known context (`unknown_project`).
  Local document is the source of truth until the project is registered in Engram.
- L7 — USER (verbatim): "no te preocupes, fue un error mio, tambien me gustaría colgar en mi github entonces inicializa el git y hagamos commits granulares, según lo que me dices ya puedo hacer las primeras pruebas?"
  Decision: granular work-unit commits adopted; GitHub publishing requested. `gh` CLI not installed and no remote yet.
  Next checkpoint: user validates `npm run tauri dev` before T2.
- L8 — GitHub remote added: origin -> https://github.com/leoCaro1986/personal-finance ; `main` pushed and tracking.
- L9 — USER (verbatim): "Bueno veo un input para ingresar el nombre y una vez lo ingreso me saluda con los logos que mencionas pero no ocurre nada mas, entiendo que apenas estamos empezando, pero para que nos encaminemos me gusta que la interfaz visual quede en español pero a nivel de codigo manejemos variables en ingles, buenas practicas tanto de cleancode como de aplicar buenos patrones en general, creo que me entiendes pero podemos continuar"
- L10 — Conventions: UI copy in Spanish; code identifiers and comments in English. Layering: Rust owns
  persistence and validation (`db`, `money`, `movements`, `commands`); React uses a typed `lib/api` boundary
  and a `features/movements` folder. T2 verified: 10 tests green, TS build green.
- L11 — USER (verbatim): "Perfecto, guarda y al cerrar y abrir se conservan los datos, lo unico que debemos tener en cuenta es que cuando se ingresa un monto el sistema deberia ir poniendo los puntos y las comas para que no se vaya un 0 demás o menos de resto me gusta y podemos continuar"
  Decision: live amount mask (dot thousands, comma decimals, max two decimals). The UI converts the typed
  value to integer cents and Rust receives `amount_cents: i64`, removing separator ambiguity. Frontend test
  runner added (`vitest`, 8 tests); Rust suite 8 tests. Build green.
- L12 — USER (verbatim): "Perfecto, continua"
  Implemented month filter (native month input + prev/next) affecting summary and list, plus a 6-month
  grouped bar chart highlighting the selected month. Aggregation is client-side in `monthlyTotals` (covered
  by 3 vitest tests). Adding a movement switches the filter to that movement's month.
- L13 — USER (verbatim): "Listo, graficas revisadas, algo a tener en cuenta es que debemos trabajar responsive, de resto continua"
  Implemented T5 savings goals: `savings_goals` table, nullable `movements.goal_id` with a safe migration for
  existing databases, goal progress from linked saving movements, and unlink-on-delete so history is kept.
  Responsive pass: minimum window lowered to 640x540, breakpoints at 980px and 640px, stacked grids, wrapped
  header and restructured movement rows. 13 Rust tests and 11 frontend tests green; build green.
- L14 — USER (verbatim): "Continua"
  Chose T8. Set `productName` to "Finanzas" and bundle targets to NSIS. Release build succeeded (4m27s) and
  produced `Finanzas_0.1.0_x64-setup.exe` (2.20 MiB) plus a 6.13 MiB standalone binary. Installer is unsigned;
  SmartScreen may warn for recipients. Regenerate with `npm run tauri build`.
- L15 — USER (verbatim): "Dale, continua"
  Implemented T3: `settings` key-value table, `get_settings`/`update_settings` commands with validation
  (themes dark/light, supported currencies). A React `SettingsProvider` applies the theme to `<html>` and
  exposes the currency to every money formatter. UI copy stays Spanish; identifiers English. Installer rebuilt
  at 2.20 MiB.
- L16 — USER (verbatim): "Dale"
  Chose backups/export. Added the official dialog plugin, a `backup` module (snapshot + atomic restore inside
  one transaction, version guard) and a Respaldo panel with native save/open dialogs. Restoring refreshes
  movements, goals and settings. Installer rebuilt at 2.27 MiB.
- L17 — USER (verbatim): "Continua con esa y me gustaria explorar la posibilidad de un historico, porque lo ideal es que las personas tenagn todo el año para sacar sus estadisticas pero al llegar el 1 de enero la app puede reiniciar pero la data del año anterior deberia de poderse extraer"
  Implemented T7 (members + attribution + filter). Backup version 1 extended with members while staying
  backward compatible. Annual-history design left pending Q2; recommended non-destructive year filter plus
  per-year export. Installer rebuilt at 2.28 MiB.
- L18 — USER (verbatim): "Así es, cuando digo reiniciar no es que se borre algo, incluso como estan las graficas ahorita me parece perfecto pero si me gusta que así como en contabilidad hablamos de año contable podamos tener ese resumen del año anterior o jala un formato que permita ser leido por un excel, pero lo que mencionabas es real y verdadero, si por ejemplo mi meta de ahorro es para mitad del otro año y se reinicia todo entonces muy posiblemente el 1ero de enero perdere esa parte ya ahorrada así que no hay que hacer mucho. por otro lado me gustaria que el readme quede bien documentado de que va la applicación, que hace, como funciona y incluso si puedes tomar control de la parte visual y sacar pantallazos mejor aún"
  Implemented the annual summary + Excel CSV export (non-destructive). README rewritten in English with
  features, architecture, data location, build steps and a demo-data screenshot at `docs/screenshots/`.
  Screenshot generated through a Vite `MOCK=1` alias with in-memory demo data; real data was never used.
- L19 — USER (verbatim): "Perfecto, ahora me parece que estamos dejando mucho scroll y hay funcionalidades que no son el foco como lo son llenar los gastos y ingresos, propongo tener otras pestañas o botones que nos lleven a las otras funcionalidades o me gustaría que me digas que te parece o que otra opción ves viable" / "me gusta tu alternativa"
  Chose top tabs over a sidebar. Restructured the UI into Movimientos (home: month summary + form + list),
  Resumen (chart + annual report + CSV), Metas, Familia and Ajustes (settings + backup). Period controls only
  show on Movimientos/Resumen. Demo screenshot regenerated.
- L20 — USER (verbatim): "De una, me gusta"
  Implemented the category breakdown in the Resumen tab: normalized category grouping, Mes/Año scope,
  Gastos/Ingresos/Ahorros switch (Gastos default), percentages and bars, Top 8 plus "Otras". Pure aggregation
  function covered by 5 vitest tests.
- L21 — USER (verbatim): "Dale continua"
  Chose the category catalog. Seeded defaults once (settings marker), added CRUD + a Categorías tab, switched
  the form to a catalog select, and extended the backup. The release build initially failed because the app
  was running; the process was stopped (data is saved per operation) and the installer rebuilt at 2.29 MiB.
- L22 — USER (verbatim): "No se si sea necesario porque la idea es al final que lo tengamos listo eliminar toda la data que este en base de datos y empezar a usarlo en serio" / "dale"
  Dropped the historical category-merge idea because the plan is to wipe test data before real use. Implemented
  a guarded "Empezar de cero" action instead: transactional wipe of movements/goals/members/categories,
  reseed defaults, keep theme/currency, native confirmation, backup suggested.
- L23 — USER (verbatim): "Podemos pensarlo para proximas evoluciones, quiero que guardes bien cambios, documentación, incluso los pantallazos del readme y todo pusheado en github"
  Per-member goals deferred to a future evolution. Final state verified: working tree clean, HEAD equals
  origin/main, README + screenshot + feature document tracked, 16 frontend and 29 Rust tests green.
- L24 — USER (verbatim): "El readme lo prefiero en español"
  README translated to Spanish using a neutral/professional register; screenshot and structure updated.
- L25 — USER (verbatim): "Documentalo en engram tambien"
  Registered the project with `engram init finanzas-app` (`.engram/config.json`) and saved a full project
  observation (#263, architecture) through the Engram CLI, because the MCP write failed with `unknown_project`.
  Verified readable from both the CLI and the MCP search. Sync artifacts are gitignored.
