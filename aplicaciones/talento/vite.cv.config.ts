// El CV a toques (/cv), armado aparte de la web de Talento (RF-TAL-29, RF-TAL-27; R17, decisión 1). Deja cv.html y lo
// suyo en la misma carpeta, dist/, después de armar la web («construir», en package.json): se publican juntos y la puerta
// sirve cv.html en /cv.
//
// Va en su propio armado y no como otra entrada del de la web porque entonces los dos comparten archivos: la web se
// partía en quince y sumaba unos 3 KiB, y el CV bajaba también los componentes que no usa (medido el 28-dic-2026). Así,
// ninguna otra página baja nada de aquí. Se paga con quien pasa de la web al CV, que baja otra vez React.
//
// En desarrollo no hace falta: «vite» ya sirve cv.html en /cv, con vite.config.ts.
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { marcaDePrivacidad } from "./paginas-legales/complemento.ts";
import { antesDePintar, delCatalogo } from "./vite.config.ts";

export default defineConfig({
  plugins: [react(), tailwindcss(), delCatalogo, antesDePintar(), marcaDePrivacidad()],
  publicDir: false,
  build: {
    outDir: "dist",
    // La web ya está ahí.
    emptyOutDir: false,
    // Igual que la web: la puerta no deja nada metido como data: dentro del programa.
    assetsInlineLimit: 0,
    rolldownOptions: {
      treeshake: { manualPureFunctions: ["tv"] },
      input: { cv: fileURLToPath(new URL("cv.html", import.meta.url)) },
    },
  },
});
