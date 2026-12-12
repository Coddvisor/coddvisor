// El nombre comparable y el nombre listo para guardar se deciden en dos
// lugares: aquí, para la pantalla y el teléfono, y en la base, que es la que
// manda. Esta prueba les da la misma lista a las dos.
import { baseMigrada } from "@coddvisor/base/pruebas";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { nombreComparable, revisarNombre } from "../publico.ts";

let db: Awaited<ReturnType<typeof baseMigrada>>;
beforeAll(async () => {
  db = await baseMigrada();
}, 60_000);
afterAll(async () => {
  await db.close();
});

/** Lo que dice la base de cada nombre, en el mismo orden. */
async function enLaBase(nombres: readonly string[]) {
  const r = await db.query<{ comparable: string; limpio: string }>(
    `select tesoreria.nombre_comparable(n) as comparable, tesoreria.nombre_limpio(n) as limpio
       from jsonb_array_elements_text($1::jsonb) with ordinality as x(n, i) order by i`,
    [JSON.stringify(nombres)],
  );
  return r.rows;
}

/** El nombre listo para guardar según el dominio, o vacío si no sirve. */
function limpio(nombre: string): string {
  const r = revisarNombre([], nombre);
  return r.ok ? r.value : "";
}

describe("RF-CAJ-01: la base y el programa comparan los nombres igual", () => {
  const CASOS = [
    "Yape",
    "yape",
    "YAPE",
    "Yápe",
    "YÁPE",
    "Yápe",
    "Y ape",
    "  yape  ",
    "Ya pe",
    "Ya​pe",
    "﻿Yape⁠",
    "\u{e0020}Yape",
    "Ya\tpe\n",
    "Peña",
    "PEÑA",
    "Pena",
    "Ñandú ÁÉÍÓÚÜ",
    "ñandú áéíóúü",
    "Café",
    "Vale+",
    "Yape 1",
    "Yape 2",
    "Vales de Rosa",
    "İstanbul",
    "STRASSE ẞ",
    "ΟΔΟΣ",
    "οδος",
    "Ёлка",
    "한국",
    "支付宝",
    "💵 Contado",
    "",
    "   ",
    "​",
    "ㅤ",
  ];
  it("RF-CAJ-01: cada nombre de la lista da lo mismo en la base, también con tilde, con ñ y con lo que no se ve", async () => {
    const base = await enLaBase(CASOS);
    for (const [i, nombre] of CASOS.entries()) {
      assert.equal(base[i]?.comparable, nombreComparable(nombre), JSON.stringify(nombre));
      if (nombreComparable(nombre) !== "")
        assert.equal(base[i]?.limpio, limpio(nombre), JSON.stringify(nombre));
    }
    assert.equal(nombreComparable("ΟΔΟΣ"), nombreComparable("οδοσ"));
  });

  it("RF-CAJ-01: los dos coinciden en cada carácter que la base conoce", async () => {
    const r = await db.query<{ n: number; comparable: string; limpio: string }>(
      `select n, tesoreria.nombre_comparable('a' || chr(n) || 'B') as comparable,
              tesoreria.nombre_limpio(chr(n) || 'a' || chr(n)) as limpio
         from generate_series(1, 1114111) n
        where n not between 55296 and 57343 and unicode_assigned(chr(n))`,
    );
    assert.isAbove(r.rows.length, 140_000);
    const distintos = r.rows
      .filter(({ n, comparable, limpio: l }) => {
        const c = String.fromCodePoint(n);
        return comparable !== nombreComparable(`a${c}B`) || l !== limpio(`${c}a${c}`);
      })
      .map(({ n }) => n.toString(16));
    assert.deepEqual(distintos, []);
  }, 120_000);
});
