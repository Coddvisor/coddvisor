// Lo que halló la revisión adversaria de R46 en la ficha del negocio (RF-TAL-54): un RUC que resulta ser de una
// persona, contactos y nombres disfrazados con signos que no se ven, y lo que se guarda después de olvidar.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import { cambiosDe, enElAviso, guardar, leerCambio, miFicha, resolver } from "./ficha.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  type Negocio,
  negocioNuevo,
  rucConsultado,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
});
afterAll(async () => {
  await db.close();
});
const FRASE = "Soy Rosa Quispe y atiendo yo misma.";
const nuevo = (nombre = "Bodega Uno") =>
  negocioNuevo(db, { nombre, ruc: `ruc-${crypto.randomUUID()}`, direccion: "D" });
const fraseGuardada = async (g: Negocio) =>
  (
    await db.query<{ frase: string | null }>(
      "select frase from empleo.ficha_del_negocio where tenant_id = $1",
      [g.negocio],
    )
  ).rows[0]?.frase ?? null;

describe("RF-TAL-54: la ficha, contra quien la fuerza", () => {
  it("RF-TAL-04: corregir el RUC de empresa a persona no deja la frase guardada", async () => {
    const g = await nuevo();
    await rucConsultado(db, g, false);
    assert.isNull(await guardar(db, g, { frase: FRASE }));
    const ruc = (await miFicha(db, g)).identificadorTributario;
    await enNegocio(db, g, () =>
      db.query("select empleo.corregir_identificador_tributario($1, $2, $3)", [
        crypto.randomUUID(),
        ruc,
        `ruc-${crypto.randomUUID()}`,
      ]),
    );
    await rucConsultado(db, g, true);
    assert.isTrue((await miFicha(db, g)).esDePersona);
    assert.isNull(await fraseGuardada(g));
  });
  it("RF-TAL-04: si la consulta ya dice persona natural, el nombre nuevo no sale en el aviso", async () => {
    const g = await nuevo();
    const aviso = await avisoVisible(db, g, t);
    await rucConsultado(db, g, true);
    assert.isNull(await guardar(db, g, { nombre: "Rosa Quispe Mamani" }));
    assert.isEmpty(await cambiosDe(db, g));
    assert.notStrictEqual((await enElAviso(db, aviso)).nombre, "Rosa Quispe Mamani");
  });
  it("RF-TAL-04: si el RUC resulta ser de una persona, la frase que esperaba se cancela y no se aprueba", async () => {
    const g = await nuevo();
    const aviso = await avisoVisible(db, g, t);
    assert.isNull(await guardar(db, g, { frase: FRASE }));
    const id = (await miFicha(db, g)).enEspera?.id as string;
    const { version } = await leerCambio(db, t, id);
    await rucConsultado(db, g, true);
    assert.isNull((await miFicha(db, g)).enEspera, "ya no hay qué leer");
    assert.strictEqual(await resolver(db, t, id, version), "CV054");
    assert.deepStrictEqual(
      [await fraseGuardada(g), (await enElAviso(db, aviso)).frase],
      [null, null],
    );
  });
  for (const [que, frase] of [
    ["cifras arábigas", "Llame al ٩٨٧٦٥٤٣٢١"],
    ["cifras devanagari", "Llame al ९८७६५४३२१"],
    ["dominio con espacio de ancho cero", "Vea tornillo\u200b.pe"],
    ["dominio con ancho cero tras el punto", "Vea tornillo.\u200bpe"],
    ["www partido", "Vea www\u200b.tornillo\u200b.pe"],
    ["guion blando", "Vea tornillo.p\u00ade"],
  ] as const)
    it(`RF-TAL-54: contacto escondido, ${que}`, async () => {
      assert.strictEqual(await guardar(db, await nuevo(), { frase }), "CV400");
    });
  for (const [que, nombre] of [
    ["etiquetas U+E0020", "\u{E0020}\u{E0041}"],
    ["U+1D173", "\u{1D173}"],
    ["selector U+E0100", "\u{E0100}"],
    ["U+FFF9", "\uFFF9"],
  ] as const)
    it(`RF-TAL-54: nombre que no se ve, ${que}`, async () => {
      assert.strictEqual(await guardar(db, await nuevo(), { nombre }), "CV400");
    });
  for (const [que, nombre] of [
    ["tabulación adentro", "Bodega\tUno"],
    ["salto adentro", "Bodega\nUno"],
    ["espacio al final", "Bodega Uno "],
  ] as const)
    it(`RF-TAL-54: cambiar solo el giro no manda el nombre a la cola: ${que}`, async () => {
      const g = await nuevo(nombre);
      await avisoVisible(db, g, t);
      assert.isNull(await guardar(db, g, { giro: "bodega" }));
      assert.isEmpty(await cambiosDe(db, g));
    });
  for (const [que, c] of [
    ["U+2028", "\u2028"],
    ["U+0085", "\u0085"],
    ["\\v", "\v"],
    ["\\f", "\f"],
    ["U+202E", "\u202e"],
  ] as const)
    it(`RF-TAL-54: el nombre queda en una línea, sin ${que}`, async () => {
      const g = await nuevo();
      await guardar(db, g, { nombre: `Bodega${c}Dos` });
      assert.notInclude((await miFicha(db, g)).nombre, c);
    });
  it("RF-TAL-16: después de borrar la dirección no se vuelve a guardar una frase", async () => {
    const g = await nuevo();
    await avisoVisible(db, g, t);
    await enPersona(db, g.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    await enNegocio(db, g, () => db.query("select identidad.olvidar_locales(gen_random_uuid())"));
    assert.strictEqual(await guardar(db, g, { frase: FRASE }), "CV400");
    // Volver a pedirlo tampoco la limpia: ya no queda un local por olvidar.
    await enNegocio(db, g, () => db.query("select identidad.olvidar_locales(gen_random_uuid())"));
    assert.isEmpty((await cambiosDe(db, g)).filter((c) => c.frase !== null));
  });

  it("RF-TAL-54: guardar la ficha no reescribe los avisos que ya vencieron", async () => {
    const g = await nuevo("Bodega Rosa");
    const aLaVista = await avisoVisible(db, g, t);
    const vencido = await avisoVisible(db, g, t);
    await db.query(
      "update empleo.aviso_publicado set vence_en = now() - interval '2 years', publicado_en = now() - interval '3 years', vaciado_en = now() where id = $1",
      [vencido],
    );
    const version = async (id: string) =>
      (
        await db.query<{ v: number }>(
          "select version as v from empleo.aviso_publicado where id = $1",
          [id],
        )
      ).rows[0]?.v;
    const antes = [await version(aLaVista), await version(vencido)];
    assert.isNull(await guardar(db, g, { giro: "bodega", desdeAnio: 2014 }));
    assert.isAbove((await version(aLaVista)) as number, antes[0] as number);
    assert.strictEqual(await version(vencido), antes[1], "el vencido y ya vaciado se reescribió");
  });
});
