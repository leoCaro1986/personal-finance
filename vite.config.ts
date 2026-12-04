import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// @ts-expect-error type error without @types/node package
import process from "node:process";
// @ts-expect-error type error without @types/node package
import { resolve as resolvePath } from "node:path";
const host = process.env.TAURI_DEV_HOST;

// `MOCK=1` swaps the Tauri-backed API for in-memory demo data. It is only used
// to render documentation screenshots locally and never ships in the app.
const mockAlias =
  process.env.MOCK === "1"
    ? [
        {
          find: /^.*[\\/]lib[\\/]api$/,
          replacement: resolvePath(process.cwd(), "src/lib/mockApi.ts"),
        },
      ]
    : [];

// https://vite.dev/config/
export default defineConfig(() => ({
  plugins: [react()],

  resolve: {
    alias: mockAlias,
  },

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent Vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // 3. tell Vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },
}));
