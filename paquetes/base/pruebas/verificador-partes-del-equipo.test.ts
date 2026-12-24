// R50 de Talento, T2 (RF-TAL-25): el verificador frena una función que mira a la
// persona del equipo sin preguntar qué parte del panel es, y una que pide una
// parte que se abre sin el código y no está en la lista cerrada. Sin esto, pausar
// un negocio con empleo.revisar_equipo() se abriría solo con Google.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { revisarCatalogo } from "../verificador.ts";
import { baseMigrada, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const faltas = async () =>
  revisarCatalogo(async (sql) => (await db.query(sql)).rows as never[], "talento-comunidad");

/** Las faltas que nombran la función de prueba, con ese cuerpo de plpgsql. */
const faltasDe = (cuerpo: string) =>
  enTransaccion(db, async () => {
    await db.exec(`
      create function empleo.pausar_negocio(p_negocio uuid) returns void
        language plpgsql security definer set search_path = pg_catalog, pg_temp
      as $$ begin ${cuerpo} end $$;
      comment on function empleo.pausar_negocio(uuid) is 'De prueba.';
      select nucleo.preparar_puerta('empleo.pausar_negocio(uuid)');`);
    return (await faltas()).filter((f) => f.startsWith("empleo.pausar_negocio"));
  });

const SIN_PARTE =
  "empleo.pausar_negocio: mira a la persona del equipo y no pregunta qué parte del panel es; la pide con identidad.equipo_puede (RF-TAL-25)";
const SIN_CODIGO =
  "empleo.pausar_negocio: pide una parte que se abre sin el código de la app y no está en ABRE_SIN_EL_CODIGO del verificador; una parte que da accesos o cambia quién entra pide la suya (RF-TAL-25)";

describe("RF-TAL-25: toda función del equipo pregunta su parte", () => {
  it("RF-TAL-25: hoy no hay ninguna falta", async () => {
    assert.deepEqual(await faltas(), []);
  });

  for (const [cual, cuerpo] of [
    ["mira a la persona", "if nucleo.equipo_actual() is null then return; end if;"],
    ["mira el sistema", "if nucleo.equipo_sistema_actual() is null then return; end if;"],
    [
      "pregunta si la cuenta es del equipo",
      "if not identidad.es_del_equipo_en(nucleo.cuenta_actual(), 'talento') then return; end if;",
    ],
    [
      "mira las partes de su rol",
      "if not 'accesos' = any (identidad.mis_partes_del_equipo()) then return; end if;",
    ],
    ["lee la firma", "perform pg_catalog.current_setting('coddvisor.equipo', true);"],
    [
      "solo nombra la pregunta en un comentario",
      "-- identidad.equipo_puede('accesos')\n perform nucleo.equipo_actual(); /* identidad.equipo_puede('accesos') */",
    ],
  ] as const)
    it(`RF-TAL-25: una que ${cual} sin preguntar la parte se señala`, async () => {
      assert.deepEqual(await faltasDe(cuerpo), [SIN_PARTE]);
    });

  for (const [cual, cuerpo] of [
    ["llama a empleo.revisar_equipo()", "perform empleo.revisar_equipo();"],
    ["llama a otra que ya la pide", "perform empleo.cola_del_equipo(10);"],
    ["pide «cola»", "perform identidad.equipo_puede('cola');"],
    ["pide «cifras» con otra forma", "perform identidad . EQUIPO_PUEDE( p_parte => 'cifras' );"],
    ["arma el nombre de la parte", "perform identidad.equipo_puede('co' || 'la');"],
    ["la pide por empleo.equipo_ve", "perform empleo.equipo_ve('cola');"],
  ] as const)
    it(`RF-TAL-25: una que ${cual} fuera de la lista se señala`, async () => {
      assert.deepEqual(await faltasDe(cuerpo), [SIN_CODIGO]);
    });

  it("RF-TAL-25: una que pide una parte que lleva el código no se señala", async () => {
    for (const cuerpo of [
      "if nucleo.equipo_actual() is null or not identidad.equipo_puede('accesos') then return; end if;",
      "perform identidad.equipo_puede('quienes'::text);",
      "perform identidad.revisar_quienes(), nucleo.equipo_actual();",
    ])
      assert.deepEqual(await faltasDe(cuerpo), [], cuerpo);
  });

  it("RF-TAL-25: una de la lista que ya no pide su parte se señala, para quitarla", async () => {
    await enTransaccion(db, async () => {
      await db.exec("drop function empleo.cifras_de_talento");
      assert.include(
        await faltas(),
        "empleo.cifras_de_talento: está en ABRE_SIN_EL_CODIGO del verificador y ya no pide una parte que se abre sin el código; se quita de la lista",
      );
    });
  });
});
