// EX-18 y CLAUDE.md («Idioma y trato», cambio del 11-dic-2026): el botón para entrar con Google lleva el
// logo oficial, y ningún otro lugar usa su logo. En el monorepo nuevo, la «G» es un archivo del catálogo
// (paquetes/ui-web/src/recursos/google-g.svg) que solo importa BotonDeGoogle. Esta revisión recorre todo
// el código de las aplicaciones, los módulos y los paquetes: un archivo más que importe la «G», o que
// dibuje con sus colores, la hace fallar. Las pruebas no cuentan: nombran los colores para revisarlos.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const RAIZ = new URL("../", import.meta.url);
const CARPETAS = ["aplicaciones", "modulos", "paquetes"];
const FUERA = new Set([
  "node_modules",
  "dist",
  ".storybook-construido",
  ".resultados",
  "pruebas",
  "pruebas-e2e",
  "pruebas-navegador",
  "generado",
]);

/** La «G» de Google: su archivo, o uno de sus cuatro colores. */
export const LOGO_DE_GOOGLE = /google-g\.svg|#4285F4|#34A853|#FBBC05|#EA4335/i;

function codigo(carpeta: string): string[] {
  return readdirSync(new URL(`${carpeta}/`, RAIZ), { withFileTypes: true }).flatMap((e) => {
    if (FUERA.has(e.name)) return [];
    const ruta = `${carpeta}/${e.name}`;
    if (e.isDirectory()) return codigo(ruta);
    if (/\.test\.[cm]?[jt]sx?$/.test(e.name)) return [];
    return /\.(?:[cm]?[jt]sx?|css|html)$/.test(e.name) ? [ruta] : [];
  });
}

describe("EX-18: el logo de Google, solo en su botón", () => {
  it("ningún código de las webs, los módulos ni los paquetes usa la «G» de Google salvo BotonDeGoogle", () => {
    const usan = CARPETAS.flatMap(codigo).filter((f) =>
      LOGO_DE_GOOGLE.test(readFileSync(new URL(f, RAIZ), "utf8")),
    );
    expect(usan).toEqual(["paquetes/ui-web/src/BotonDeGoogle.tsx"]);
  });

  it("control: un import de la «G» o uno de sus colores, en cualquier archivo, se ve", () => {
    expect(LOGO_DE_GOOGLE.test('import g from "../recursos/google-g.svg";')).toBe(true);
    expect(LOGO_DE_GOOGLE.test('const azul = "#4285f4";')).toBe(true);
    expect(LOGO_DE_GOOGLE.test('const nuestro = "#1554E0";')).toBe(false);
  });
});

// Lo que dice el botón. Las reglas de marca de Google permiten tres frases: «Iniciar sesión con
// Google», «Registrarse con Google» y «Continuar con Google». Se decidió la última, la misma en
// Talento y en el sistema, porque sirve igual a quien entra por primera vez (14-dic-2026).
const TEXTO_DEL_BOTON = "Continuar con Google";

/** Lo que va entre la etiqueta de apertura y la de cierre de cada BotonDeGoogle de un archivo. */
export function dentroDelBoton(fuente: string): string[] {
  const salida: string[] = [];
  const etiqueta = /<BotonDeGoogle(?=[\s>/])/g;
  for (let abre = etiqueta.exec(fuente); abre; abre = etiqueta.exec(fuente)) {
    // La etiqueta de apertura termina en el primer «>» fuera de llaves que no sea una flecha.
    let i = abre.index + abre[0].length;
    for (let llaves = 0; i < fuente.length; i++) {
      if (fuente[i] === "{") llaves++;
      else if (fuente[i] === "}") llaves--;
      else if (fuente[i] === ">" && llaves === 0 && fuente[i - 1] !== "=") break;
    }
    if (fuente[i - 1] === "/") continue;
    const cierre = fuente.indexOf("</BotonDeGoogle>", i);
    if (cierre === -1)
      throw new Error(`un BotonDeGoogle sin cierre: ${fuente.slice(abre.index, i + 1)}`);
    salida.push(fuente.slice(i + 1, cierre).trim());
    etiqueta.lastIndex = cierre;
  }
  return salida;
}

/** Los textos del catálogo en español del Perú, de todos sus archivos. */
function catalogo(): Record<string, string> {
  const carpeta = new URL("paquetes/textos/catalogo/es-PE/", RAIZ);
  return Object.assign(
    {},
    ...readdirSync(carpeta)
      .filter((nombre) => nombre.endsWith(".json"))
      .map((nombre) => JSON.parse(readFileSync(new URL(nombre, carpeta), "utf8"))),
  );
}

/** La frase que muestra lo de dentro del botón: la de su clave del catálogo, o el texto tal cual. */
function frase(dentro: string, textos: Record<string, string>): string {
  const clave = /^\{texto\(\s*"([^"]+)"\s*\)\}$/.exec(dentro)?.[1];
  if (clave !== undefined) return textos[clave] ?? `la clave ${clave}, que no está en el catálogo`;
  return dentro;
}

describe("EX-18: lo que dice el botón de Google", () => {
  it(`todo BotonDeGoogle dice «${TEXTO_DEL_BOTON}», una de las frases de las reglas de marca de Google`, () => {
    const textos = catalogo();
    const dicen = CARPETAS.flatMap(codigo)
      .filter((f) => f.endsWith(".tsx"))
      .flatMap((f) =>
        dentroDelBoton(readFileSync(new URL(f, RAIZ), "utf8")).map(
          (d) => `${f}: ${frase(d, textos)}`,
        ),
      );
    expect(dicen.length).toBeGreaterThan(0);
    expect(dicen.filter((d) => !d.endsWith(`: ${TEXTO_DEL_BOTON}`))).toEqual([]);
  });

  it("control: lee el texto aunque el botón lleve una función de varias líneas o se cierre solo", () => {
    const fuente = `
      <BotonDeGoogle
        alTocar={async () => {
          setClave(await entrarConGoogle("/invitacion"));
        }}
      >
        {texto("talento.entrar.boton")}
      </BotonDeGoogle>
      <BotonDeGoogle alTocar={() => new Promise(() => {})}>Continuar con Google</BotonDeGoogle>
      <BotonDeGoogle {...args} />`;
    expect(dentroDelBoton(fuente)).toEqual([
      '{texto("talento.entrar.boton")}',
      "Continuar con Google",
    ]);
    expect(frase('{texto("x.y.z")}', { "x.y.z": "Entrar con Google" })).toBe("Entrar con Google");
  });
});
