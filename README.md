# Finanzas — Finanzas personales y familiares

Aplicación de escritorio local-first para llevar las finanzas personales y familiares: ingresos, gastos y
ahorros, con vistas mensuales y anuales, gráficos, metas de ahorro, atribución por miembro y exportaciones
compatibles con Excel.

![Panel de Finanzas](docs/screenshots/app-dark.png)

> Captura generada con datos de demostración, no con finanzas reales.

## Por qué

Pensada para compartirse como un único instalador y usarse sin conexión: sin cuenta, sin servidor, sin nube.
Todos los datos viven en una base SQLite local dentro del perfil de Windows.

## Funcionalidades

- Navegación por pestañas que separa la carga diaria (**Movimientos**) del análisis, metas, familia y ajustes.
- Movimientos de ingreso, gasto y ahorro con categorías, fechas, notas y atribución por miembro.
- Filtro mensual con gráfico de tendencia de 6 meses (ingresos / gastos / ahorros).
- Catálogo de categorías administrable: el formulario elige de la lista y el respaldo lo incluye.
- Desglose por categoría por mes o año, para gastos, ingresos o ahorros.
- Resumen contable anual: tabla de 12 meses, totales del año y exportación CSV para Excel en un clic.
- Metas de ahorro con barras de progreso; los movimientos de ahorro se pueden asociar a una meta.
- Miembros de la familia: atribución de movimientos y filtro de todo el panel por miembro.
- Tema claro/oscuro y moneda de visualización configurable.
- Respaldo y restauración en JSON (toda la data en un archivo, restaurada de forma atómica).
- Acción "Empezar de cero" que borra la data financiera y vuelve a sembrar las categorías por defecto,
  manteniendo el tema y la moneda.
- Diseño responsive hasta una ventana de 640 px.

## Stack

- Tauri 2 (Rust) con el runtime WebView2 del sistema.
- React 19 + TypeScript + Vite.
- SQLite mediante `rusqlite` (bundled).
- Vitest para tests unitarios del frontend y `cargo test` para el backend en Rust.

## Cómo funciona

- La capa Rust es dueña de la persistencia y la validación: `db`, `money`, `movements`, `savings_goals`,
  `members`, `categories`, `settings`, `reports`, `backup` y `reset`.
- La capa React se comunica con Rust mediante un límite tipado en `src/lib/api.ts`.
- El dinero se guarda como centavos enteros; la UI maneja la máscara y el formato de importes en español (AR).
- La base se crea y migra al iniciar. Las bases existentes reciben columnas nuevas anulables de forma segura.

## Datos y privacidad

- Base de datos: `%APPDATA%\com.leocv.finanzas\finanzas.db` (por usuario de Windows).
- Nada sale de la máquina. Sin telemetría.
- Usá **Respaldo → Guardar respaldo** para exportar un snapshot JSON y **Restaurar** para recuperarlo.
- El respaldo JSON incluye movimientos, miembros, metas, categorías y ajustes.
- **Ajustes → Empezar de cero** borra movimientos, metas, miembros y categorías. Exportá un respaldo antes;
  la acción no se puede deshacer. El tema y la moneda se preservan.

## Primeros pasos

Requisitos: Node.js 20+, Rust (stable) y las herramientas de compilación MSVC (Visual Studio Build Tools).

```bash
npm install
npm run tauri dev
```

Ejecutar los checks:

```bash
npm test        # frontend (vitest)
cargo test      # dentro de src-tauri
npm run build   # typecheck + build del frontend
```

## Generar el instalador de Windows

```bash
npm run tauri build
```

Salida: `src-tauri/target/release/bundle/nsis/Finanzas_0.1.0_x64-setup.exe`.

El instalador es un setup NSIS estándar. WebView2 ya forma parte de Windows 10 (2018+) y Windows 11, así que
no hay nada más que instalar. El instalador no está firmado, por lo que SmartScreen puede advertir; elegí
"Más información → Ejecutar de todas formas".

## Exportación para Excel

El resumen anual tiene un botón **Exportar año a CSV**. El CSV usa punto y coma como separador, una pista
`sep=;`, BOM UTF-8 y coma decimal, así Excel lo abre directamente. Columnas:
`Fecha;Tipo;Monto;Categoria;Miembro;Nota;Meta`.

## Estructura del proyecto

```text
src/                  UI en React
  features/           movimientos, ahorros, miembros, categorías, reportes, ajustes, respaldo
  lib/                límite de API tipado, helpers de dinero y fechas
  types/              tipos TypeScript compartidos
src-tauri/src/        Backend en Rust
  db.rs               esquema, migraciones y siembra de categorías
  money.rs            validación de centavos enteros
  movements.rs        dominio y repositorio de movimientos
  savings_goals.rs    metas de ahorro
  members.rs          miembros de la familia
  categories.rs       catálogo de categorías
  settings.rs         tema y moneda
  reports.rs          exportación CSV anual
  backup.rs           snapshot y restauración JSON
  reset.rs            reinicio de datos ("empezar de cero")
docs/screenshots/     capturas de documentación (datos de demostración)
```

## Roadmap

- Metas de ahorro por miembro (diferido a una próxima evolución).
- Reporte de cierre de año con desglose por categoría.
- Contraseña / cifrado opcional.
- Firma de código para el instalador de Windows.

## Licencia

Proyecto personal. Agregá una licencia si pensás distribuirlo.
