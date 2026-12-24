// La parte del navegador: la página vive en web/ y se arma en dist/web. El
// manifiesto dice qué archivos baja cada versión del formulario, para pesarlas
// (medir/web.mjs).
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: "web",
  plugins: [react()],
  build: { outDir: "../dist/web", emptyOutDir: true, manifest: true },
  // El catálogo de textos se lee de paquetes/textos, fuera de esta carpeta.
  server: { fs: { allow: ["../.."] } },
});
