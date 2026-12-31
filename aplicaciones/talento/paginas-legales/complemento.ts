// Arma las páginas legales al compilar la web (RF-TAL-34, decisión 2 del plan de
// R21), junto a la hoja de estilos y los logos de la misma compilación. Con el
// registro de documentos vacío no escribe nada. El dibujo es pagina.tsx, que se
// carga con Vite porque Node no lee JSX.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CARPETA_DE_DOCUMENTOS, leerDocumentos } from "@coddvisor/textos/documentos";
import { type Plugin, runnerImport } from "vite";
import { aLaVista } from "./a-la-vista.ts";
import { DIRECCION_DE_PRIVACIDAD, MARCA_DE_PRIVACIDAD } from "./marca.ts";

const marca = (archivo: string) => new URL(`../../../marca/logo/${archivo}`, import.meta.url);

/**
 * Le dice a la web si esta compilación tiene aviso de privacidad, para que su pie lo ofrezca (RF-TAL-66). Va aparte de
 * las páginas porque el CV se arma por su lado y también lo dice.
 */
export function marcaDePrivacidad(carpeta: string = CARPETA_DE_DOCUMENTOS): Plugin {
  return {
    name: "coddvisor-marca-de-privacidad",
    apply: "build",
    transformIndexHtml: () =>
      aLaVista(leerDocumentos(carpeta), "privacidad", new Date()).length === 0
        ? []
        : [
            {
              tag: "meta",
              attrs: { name: MARCA_DE_PRIVACIDAD, content: DIRECCION_DE_PRIVACIDAD },
              injectTo: "head",
            },
          ],
  };
}

export function paginasLegales(carpeta: string = CARPETA_DE_DOCUMENTOS): Plugin {
  return {
    name: "coddvisor-paginas-legales",
    apply: "build",
    enforce: "post",
    async generateBundle(_, bundle) {
      const documentos = leerDocumentos(carpeta);
      if (documentos.length === 0) return;
      const emitir = (name: string) => {
        const id = this.emitFile({ type: "asset", name, source: readFileSync(marca(name)) });
        return `/${this.getFileName(id)}`;
      };
      const estilos = Object.values(bundle).flatMap((a) =>
        a.type === "chunk" && a.isEntry
          ? [...(a.viteMetadata?.importedCss ?? [])].map((f) => `/${f}`)
          : [],
      );
      if (estilos.length === 0) this.error("Las páginas legales se quedaron sin hoja de estilos");
      const { module } = await runnerImport<typeof import("./pagina.tsx")>(
        fileURLToPath(new URL("./pagina.tsx", import.meta.url)),
        { configFile: false, logLevel: "error" },
      );
      for (const p of module.armarPaginasLegales({
        documentos,
        ahora: new Date(),
        estilos,
        logo: emitir("coddvisor-palabra.svg"),
        logoOscuro: emitir("coddvisor-palabra-fondo-oscuro.svg"),
        icono: emitir("favicon.svg"),
      }))
        this.emitFile({ type: "asset", fileName: p.archivo, source: p.html });
    },
  };
}
