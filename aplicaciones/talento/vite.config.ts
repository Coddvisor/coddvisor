// La web de Coddvisor Talento. En desarrollo, /api va al servidor local
// («pnpm --filter @coddvisor/servidor arrancar», en el puerto 8787); en
// producción los dos viven en el mismo origen, detrás de la puerta.
import { readFileSync } from "node:fs";
import { IDIOMA, texto } from "@coddvisor/textos";
import { texto as delCv } from "@coddvisor/textos/cv";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { marcaDePrivacidad, paginasLegales } from "./paginas-legales/complemento.ts";

/** El idioma y el nombre de la página salen del catálogo, ya en el HTML que llega. */
export const delCatalogo: Plugin = {
  name: "coddvisor-del-catalogo",
  transformIndexHtml: (html) =>
    html
      .replaceAll("%IDIOMA%", IDIOMA)
      .replaceAll("%NOMBRE%", texto("talento.marco.nombre"))
      .replaceAll("%NOMBRE_DEL_CV%", delCv("talento.cv.pestana")),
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

/**
 * El logo de los correos (RF-TAL-55). Un correo no lee SVG y pide la imagen por su dirección:
 * por eso sale con nombre fijo, el que escribe el servidor (correo-del-codigo.ts). Ninguna
 * pantalla lo baja.
 */
const logoDelCorreo: Plugin = {
  name: "coddvisor-logo-del-correo",
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "logo-correo.png",
      source: readFileSync(
        new URL(
          "../../marca/logo/png/coddvisor-logotipo-horizontal-fondo-oscuro.png",
          import.meta.url,
        ),
      ),
    });
  },
};

/**
 * El programa que pone lo elegido en «Apariencia» antes de pintar (RF-TAL-43): sin él, quien eligió oscuro vería la
 * página clara un instante. Va suelto, no como módulo, porque un módulo espera a que la página termine de leerse; y en
 * su archivo, porque la puerta no deja correr programas escritos en el HTML. Vite no empaqueta un programa suelto: aquí
 * se emite con su huella y se escribe en su lugar.
 */
export function antesDePintar(): Plugin {
  const MARCA = "<!-- antes de pintar -->";
  const origen = "src/antes-de-pintar.js";
  return {
    name: "coddvisor-antes-de-pintar",
    buildStart() {
      // En desarrollo no hace falta: Vite sirve el archivo tal cual.
      if (this.environment?.mode === "dev") return;
      this.emitFile({
        type: "asset",
        name: "antes-de-pintar.js",
        source: readFileSync(new URL(origen, import.meta.url), "utf8"),
      });
    },
    transformIndexHtml: {
      order: "post",
      handler(html, { bundle }) {
        if (!html.includes(MARCA)) throw new Error(`Falta «${MARCA}» en la página`);
        const emitido = Object.values(bundle ?? {}).find(
          (a) => a.type === "asset" && a.names.includes("antes-de-pintar.js"),
        );
        if (bundle && !emitido) throw new Error(`No se emitió ${origen}`);
        const direccion = emitido ? emitido.fileName : origen;
        return html.replace(MARCA, `<script src="/${direccion}"></script>`);
      },
    },
  };
}

/**
 * Los textos de la caja del sistema no bajan con Talento, que no los muestra (RF-TAL-27): el catálogo los trae porque
 * lo comparte con el servidor. Lo vigilan peso.e2e.ts y textos-de-la-web.test.ts.
 */
const sinLosTextosDeLaCaja: Plugin = {
  name: "coddvisor-sin-los-textos-de-la-caja",
  enforce: "pre",
  load: (id) => (id.split("?")[0]?.endsWith("/catalogo/es-PE/tesoreria.json") ? "{}" : null),
};

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    delCatalogo,
    sinLosTextosDeLaCaja,
    imagenParaCompartir,
    logoDelCorreo,
    antesDePintar(),
    // /privacidad/ y /terminos/, desde el registro y los documentos (RF-TAL-34).
    paginasLegales(),
    marcaDePrivacidad(),
  ],
  publicDir: false,
  server: { proxy: { "/api": "http://localhost:8787" } },
  // Ningún archivo va metido como data: dentro del programa: el Worker sirve las
  // páginas con «img-src 'self'» y el navegador los bloquearía (la web saldría
  // sin logos).
  build: {
    outDir: "dist",
    emptyOutDir: true,
    assetsInlineLimit: 0,
    // Armar una receta de ui-recetas (tv) no hace nada más: la que ninguna pantalla usa no baja al celular
    // (RF-TAL-27, EX-20). Sin esto se quedan todas, unos 6 KiB.
    rolldownOptions: { treeshake: { manualPureFunctions: ["tv"] } },
  },
});
