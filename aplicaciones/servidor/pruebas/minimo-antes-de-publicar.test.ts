// RF-TAL-03 (R40, T12): lo que la pantalla dice del mínimo y lo que decide la base son
// lo mismo. La regla vive dos veces, en empleo.publicar_aviso y en revisarMinimo; esta
// prueba manda las mismas opciones a las dos, con los parámetros que entrega la ruta
// para-publicar. Si alguien cambia una sola, falla aquí.
//
// Cada aviso lleva una opción de 1 al mes de más: así nunca se publica, y la base responde
// con el número de cada opción que queda debajo.
import type { ParaPublicar } from "@coddvisor/empleo/contratos";
import { revisarMinimo } from "@coddvisor/empleo/dominio";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { type Escenario, escenarioEnPGlite, type Negocio, negocio } from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  e = await escenarioEnPGlite(google);
  await e.dueno(
    "update configuracion.derecho set valor = 20 where clave = 'talento.opciones_por_aviso'",
  );
});

interface Opcion {
  sueldo: string;
  unidad: string;
  horasPorSemana: number;
  diasPorSemana: number;
}

/** De las opciones de un aviso (hasta 19), cuáles rechaza la base, por su lugar desde 0. */
async function bajoSegunLaBase(g: Negocio, opciones: readonly Opcion[]): Promise<Set<number>> {
  const id = crypto.randomUUID();
  const guardado = await g.n.pedir("/api/talento/avisos", {
    method: "POST",
    body: JSON.stringify({
      id,
      opId: crypto.randomUUID(),
      establecimientoId: g.localId,
      oficio: "cocina",
      puesto: "Ayudante de cocina",
      tareas: "Picar y lavar.",
      pideExperiencia: false,
      opciones: [
        ...opciones,
        { sueldo: "1", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6 },
      ].map((o) => ({ ...o, personas: 1 })),
    }),
  });
  expect(guardado.status, await guardado.clone().text()).toBe(201);
  const r = await g.n.pedir(`/api/talento/avisos/${id}/publicar`, {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID() }),
  });
  const p = (await r.json()) as { clave: string; detalle?: string[] };
  expect(p.clave).toBe("talento.errores.bajo_el_minimo");
  return new Set((p.detalle ?? []).map((orden) => Number(orden) - 1));
}

/** Un céntimo menos, o la unidad más chica de su moneda. */
function unPocoMenos(monto: string, decimales: number): string {
  const enteros = BigInt(monto.replace(".", "")) - 1n;
  const cifras = enteros.toString().padStart(decimales + 1, "0");
  return decimales === 0 ? cifras : `${cifras.slice(0, -decimales)}.${cifras.slice(-decimales)}`;
}

const JORNADAS: readonly (readonly [number, number])[] = [
  [8, 1],
  [16, 2],
  [12, 3],
  [16, 4],
  [19, 5],
  [20, 5],
  [40, 5],
  [23, 6],
  [24, 6],
  [48, 6],
  [28, 7],
  [56, 7],
];

/** El mínimo justo que dice la pantalla llega en la base, y un poco menos no. */
async function comparar(g: Negocio): Promise<number> {
  const r = await g.n.pedir("/api/talento/para-publicar");
  const minimo = ((await r.json()) as ParaPublicar).grupos[0]?.minimo;
  if (!minimo) throw new Error("la ruta no entregó el mínimo");
  const casos: { opcion: Opcion; llega: boolean }[] = [];
  for (const { codigo: unidad } of minimo.unidades) {
    for (const [horasPorSemana, diasPorSemana] of JORNADAS) {
      const deTanteo = revisarMinimo(minimo, {
        sueldo: "1",
        unidad,
        horasPorSemana,
        diasPorSemana,
      });
      if (!deTanteo) throw new Error(`sin respuesta para ${unidad}`);
      for (const sueldo of [deTanteo.minimo, unPocoMenos(deTanteo.minimo, minimo.decimales)]) {
        const opcion = { sueldo, unidad, horasPorSemana, diasPorSemana };
        casos.push({ opcion, llega: revisarMinimo(minimo, opcion)?.llega ?? false });
      }
    }
  }
  expect(casos.filter((c) => c.llega)).toHaveLength(casos.length / 2);
  for (let i = 0; i < casos.length; i += 19) {
    const lote = casos.slice(i, i + 19);
    const bajo = await bajoSegunLaBase(
      g,
      lote.map((c) => c.opcion),
    );
    for (const [j, { opcion, llega }] of lote.entries())
      expect(!bajo.has(j), JSON.stringify(opcion)).toBe(llega);
  }
  return casos.length;
}

describe("RF-TAL-03: la pantalla y la base dicen lo mismo del mínimo", () => {
  it("RF-TAL-03: con los parámetros del Perú", async () => {
    expect(await comparar(await negocio(e))).toBe(96);
  });

  it("RF-TAL-03: con otro mínimo, otras fracciones, otro umbral y una moneda sin decimales", async () => {
    await e.dueno(
      `insert into nucleo.moneda (codigo, simbolo, decimales) values ('XTS', 'XTS', 0)
       on conflict (codigo) do update set decimales = 0`,
    );
    const ley: [string, string, string, string | null][] = [
      ["laboral.sueldo_minimo.mensual", "importe", "487001", "XTS"],
      ["laboral.sueldo_minimo.por_unidad.semana", "fraccion", "12/53", null],
      ["laboral.sueldo_minimo.por_unidad.dia", "fraccion", "2/53", null],
      ["laboral.sueldo_minimo.por_unidad.hora", "fraccion", "1/173", null],
      ["laboral.sueldo_minimo.completo_desde_horas_al_dia", "entero", "3", null],
      ["laboral.semana_laboral.dias_minimos", "entero", "4", null],
      ["laboral.semana_laboral.dias_maximos", "entero", "5", null],
      ["laboral.descanso_semanal.jornadas_pagadas", "entero", "2", null],
    ];
    // Rige desde ayer en Lima: gana a lo sembrado en cualquier hora del día.
    for (const [clave, tipo, valor, moneda] of ley)
      await e.dueno(
        `insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente)
         values ('PE', $1, current_date - 2, $2, $3, $4, 'de prueba')`,
        [clave, tipo, valor, moneda],
      );
    expect(await comparar(await negocio(e))).toBe(96);
  });
});
