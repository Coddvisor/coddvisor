// La web de Coddvisor Talento. En desarrollo, /api va al servidor local
// («pnpm --filter @coddvisor/servidor arrancar», en el puerto 8787); en
// producción los dos viven en el mismo origen, detrás de la puerta.
import { readFileSync } from "node:fs";
import { IDIOMA, texto } from "@coddvisor/textos";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** El idioma y el nombre de la página salen del catálogo, ya en el HTML que llega. */
const delCatalogo: Plugin = {
  name: "coddvisor-del-catalogo",
  transformIndexHtml: (html) =>
    html.replaceAll("%IDIOMA%", IDIOMA).replaceAll("%NOMBRE%", texto("talento.marco.nombre")),
};

/**
 * La imagen de la marca que un chat muestra con el enlace de un aviso
 * (RF-TAL-31). Sale con nombre fijo: el servidor la nombra en la cabecera.
 */
const imagenParaCompartir: Plugin = {
  name: "coddvisor-imagen-para-compartir",
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "compartir.png",
      source: readFileSync(
        new URL("../../marca/logo/redes/coddvisor-vista-previa-enlace.png", import.meta.url),
      ),
    });
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), delCatalogo, imagenParaCompartir],
  publicDir: false,
  server: { proxy: { "/api": "http://localhost:8787" } },
  // Ningún archivo va metido como data: dentro del programa: el Worker sirve las
  // páginas con «img-src 'self'» y el navegador los bloquearía (la web saldría
  // sin logos).
  build: { outDir: "dist", emptyOutDir: true, assetsInlineLimit: 0 },
});
