// La web del sistema. En desarrollo, /api va al servidor del sistema local
// («pnpm --filter @coddvisor/servidor arrancar-sistema», en el puerto 8787); en
// producción los dos viven en el mismo origen, detrás del repartidor.
import { IDIOMA, texto } from "@coddvisor/textos/web";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** El idioma y el nombre de la página salen del catálogo, ya en el HTML que llega. */
const delCatalogo: Plugin = {
  name: "coddvisor-del-catalogo",
  transformIndexHtml: (html) =>
    html.replaceAll("%IDIOMA%", IDIOMA).replaceAll("%NOMBRE%", texto("entrada.marco.nombre")),
};

/**
 * El ensayo («vite build --mode ensayo»): la misma web, más la pantalla de
 * ensayo. Se arma en otra carpeta, que no se publica (pruebas/ensayo.test.ts).
 */
const delEnsayo: Plugin = {
  name: "coddvisor-del-ensayo",
  transformIndexHtml: {
    order: "pre",
    handler: (html) => html.replace("/src/main.tsx", "/pruebas-e2e/ensayo/main.tsx"),
  },
};

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), delCatalogo, mode === "ensayo" && delEnsayo],
  // Un solo archivo, que va suelto y tal cual: antes-de-pintar.js.
  publicDir: "publico",
  server: { proxy: { "/api": "http://localhost:8787" } },
  // Ningún archivo va metido como data: dentro del programa: la página se sirve
  // con «img-src 'self'» y el navegador los bloquearía (saldría sin logos).
  build: {
    outDir: mode === "ensayo" ? "dist-ensayo" : "dist",
    emptyOutDir: true,
    assetsInlineLimit: 0,
    // Armar una receta de ui-recetas (tv) no hace nada más: la que ninguna
    // pantalla usa no baja al navegador (EX-20).
    rolldownOptions: { treeshake: { manualPureFunctions: ["tv"] } },
  },
}));
