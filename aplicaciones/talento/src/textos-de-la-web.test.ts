// RF-TAL-27: la web de Talento no baja los textos de la caja del sistema (vite.config.ts), así que ninguna pantalla
// puede pedirlos. Que no bajan lo prueba peso.e2e.ts. Y los de las pantallas que bajan aparte viven en su propio
// catálogo: quien pide uno lo pide por su entrada, o la clave no aparece.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { existe } from "@coddvisor/textos";
import { expect, it } from "vitest";

const CARPETA = import.meta.dirname;
const CATALOGO = join(CARPETA, "../../../paquetes/textos/catalogo/es-PE");
const codigo = new Map(
  readdirSync(CARPETA, { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/u.test(f) && !/\.test\.tsx?$/u.test(f))
    .map((f) => [f, readFileSync(join(CARPETA, f), "utf8")] as const),
);

it("RF-TAL-27: ninguna pantalla de Talento pide un texto de la caja del sistema", () => {
  const queLosPiden = [...codigo].filter(([, dice]) => dice.includes('"tesoreria.'));
  expect(queLosPiden.map(([f]) => f)).toEqual([]);
});

/** Los archivos que traen `texto` de una entrada que no es la de estos textos, y piden uno de ellos. */
function mal(espacio: string, archivos: Iterable<readonly [string, string]>): string[] {
  const claves = Object.keys(
    JSON.parse(readFileSync(join(CATALOGO, `talento-${espacio}.json`), "utf8")) as object,
  );
  return [...archivos].flatMap(([f, dice]) => {
    if (!/import \{[^}]*\btexto\b[^}]*\} from "@coddvisor\/textos/u.test(dice)) return [];
    if (dice.includes(`from "@coddvisor/textos/${espacio}"`)) return [];
    return claves.filter((c) => dice.includes(`"${c}"`)).map((c) => `${f}: ${c}`);
  });
}

it.each(["cuenta", "negocio"])(
  "RF-TAL-27: un texto de talento-%s.json se pide por su entrada, no por la de toda la web",
  (espacio) => {
    expect(mal(espacio, codigo)).toEqual([]);
  },
);

it("RF-TAL-27: control: pedir por la entrada de la web un texto de Mi cuenta se ve", () => {
  const dice = 'import { texto } from "@coddvisor/textos";\ntexto("talento.cuenta.bajada");';
  expect(mal("cuenta", [["mal.tsx", dice]])).toEqual(["mal.tsx: talento.cuenta.bajada"]);
});

it("RF-TAL-27, EX-19: una frase con fecha está en el catálogo de toda la web, donde la busca el formateador", () => {
  const conFecha = [...codigo.values()].flatMap((dice) =>
    [...dice.matchAll(/\b(?:hoy|ayer|otro):\s*"(talento\.[\w.]+)"/gu)].map((m) => m[1] as string),
  );
  expect(conFecha.length).toBeGreaterThan(20);
  // Las del CV a toques salen de su propia entrada.
  expect(conFecha.filter((c) => !c.startsWith("talento.cv.") && !existe(c))).toEqual([]);
});
