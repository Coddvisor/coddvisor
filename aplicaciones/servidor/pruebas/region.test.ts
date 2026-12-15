// RNF-SEG-01, R9 T42: el despliegue de Talento se niega si el
// proyecto de Supabase no está en São Paulo (sa-east-1). Los datos de las
// personas viven en una sola región, y esa región no se elige al publicar:
// la dice el proyecto real, que se le pregunta a Supabase, y tiene que
// coincidir con lo que dice la variable del entorno y con la lista de regiones
// permitidas. Si no se puede preguntar, tampoco se publica.
//
// Aquí no hay red: «pedir» es un doble que contesta lo que cada caso necesita
// y anota a quién le preguntaron.
import { describe, expect, it } from "vitest";
import {
  comprobarLaRegion,
  REGIONES_DE_LOS_DATOS,
  regionDelProyecto,
  revisarLaRegion,
} from "../src/despliegue/region.ts";

const PROYECTO = "abcdefghijklmnopqrst";
const TOKEN = "sbp_token-de-prueba-que-nunca-debe-salir-en-un-mensaje";

/** Si cada pregunta a Supabase llevó un límite de tiempo. */
const conLimite: boolean[] = [];

type Respuesta = { ok: boolean; status: number; json: () => Promise<unknown> };

function doble(respuesta: Respuesta | Error) {
  const llamadas: { url: string; autorizacion: string | undefined }[] = [];
  const pedir = async (
    url: string,
    init: { headers: Record<string, string>; signal?: AbortSignal },
  ) => {
    conLimite.push(init.signal instanceof AbortSignal);
    llamadas.push({ url, autorizacion: init.headers.Authorization });
    if (respuesta instanceof Error) throw respuesta;
    return respuesta;
  };
  return { llamadas, pedir };
}

const conRegion = (region: unknown): Respuesta => ({
  ok: true,
  status: 200,
  json: async () => ({ id: PROYECTO, region }),
});

const entorno = (cambios: Record<string, string | undefined> = {}) => ({
  TALENTO_SUPABASE_PROYECTO: PROYECTO,
  TALENTO_REGION: "sa-east-1",
  SUPABASE_ACCESS_TOKEN: TOKEN,
  ...cambios,
});

describe("RNF-SEG-01: las regiones donde pueden vivir los datos", () => {
  it("RNF-SEG-01: la lista es São Paulo y nada más", () => {
    expect([...REGIONES_DE_LOS_DATOS]).toEqual(["sa-east-1"]);
  });

  it("RNF-SEG-01: la región declarada y la real tienen que ser la misma, y de la lista", () => {
    expect(revisarLaRegion({ declarada: "sa-east-1", real: "sa-east-1" })).toBe("sa-east-1");
  });

  it("RNF-SEG-01: un proyecto en otra región se niega, y el mensaje dice cuál es y que no se publicó", () => {
    expect(() => revisarLaRegion({ declarada: "sa-east-1", real: "us-east-1" })).toThrow(
      /us-east-1[\s\S]*sa-east-1|sa-east-1[\s\S]*us-east-1/,
    );
    expect(() => revisarLaRegion({ declarada: "sa-east-1", real: "us-east-1" })).toThrow(
      /no se publica/i,
    );
  });

  it("RNF-SEG-01: si las dos coinciden pero no están en la lista, también se niega", () => {
    expect(() => revisarLaRegion({ declarada: "us-east-1", real: "us-east-1" })).toThrow(
      /sa-east-1/,
    );
  });

  it("RNF-SEG-01: la región es exacta: ni mayúsculas ni espacios la arreglan", () => {
    expect(() => revisarLaRegion({ declarada: "SA-EAST-1", real: "sa-east-1" })).toThrow();
    expect(() => revisarLaRegion({ declarada: "sa-east-1 ", real: "sa-east-1" })).toThrow();
  });

  it("RNF-SEG-01: sin región declarada se niega y dice qué variable falta", () => {
    expect(() => revisarLaRegion({ declarada: "", real: "sa-east-1" })).toThrow(/TALENTO_REGION/);
  });
});

describe("RNF-SEG-01: preguntarle a Supabase en qué región está el proyecto", () => {
  it("RNF-SEG-01: pregunta por el proyecto de Talento, con el token, y devuelve su región", async () => {
    const { llamadas, pedir } = doble(conRegion("sa-east-1"));
    expect(await regionDelProyecto({ proyecto: PROYECTO, token: TOKEN, pedir })).toBe("sa-east-1");
    expect(llamadas).toEqual([
      { url: `https://api.supabase.com/v1/projects/${PROYECTO}`, autorizacion: `Bearer ${TOKEN}` },
    ]);
  });

  it("RNF-SEG-01: la pregunta a Supabase lleva un límite de tiempo: si no responde, el flujo no se queda esperando", async () => {
    conLimite.length = 0;
    const { pedir } = doble(conRegion("sa-east-1"));
    await regionDelProyecto({ proyecto: PROYECTO, token: TOKEN, pedir });
    expect(conLimite).toEqual([true]);
  });

  it("RNF-SEG-01: un proyecto que no es una referencia de Supabase no sale a la red", async () => {
    const { llamadas, pedir } = doble(conRegion("sa-east-1"));
    for (const proyecto of [
      "",
      "corto",
      "../otro",
      `${PROYECTO}/secrets`,
      `${PROYECTO}?x=1`,
      "ABCDEFGHIJKLMNOPQRST",
    ]) {
      await expect(regionDelProyecto({ proyecto, token: TOKEN, pedir })).rejects.toThrow(
        /TALENTO_SUPABASE_PROYECTO/,
      );
    }
    expect(llamadas).toEqual([]);
  });

  it("RNF-SEG-01: sin token no pregunta, y dice qué falta sin inventar un valor", async () => {
    const { llamadas, pedir } = doble(conRegion("sa-east-1"));
    await expect(regionDelProyecto({ proyecto: PROYECTO, token: "", pedir })).rejects.toThrow(
      /SUPABASE_ACCESS_TOKEN/,
    );
    expect(llamadas).toEqual([]);
  });

  it("RNF-SEG-01: si Supabase no responde bien, no se puede confirmar y no se publica", async () => {
    const casos: Array<[string, Respuesta | Error]> = [
      ["401", { ok: false, status: 401, json: async () => ({}) }],
      ["404", { ok: false, status: 404, json: async () => ({}) }],
      ["500", { ok: false, status: 500, json: async () => ({}) }],
      ["red caída", new Error(`fetch failed con ${TOKEN}`)],
      ["sin región", conRegion(undefined)],
      ["región vacía", conRegion("")],
      ["región que no es texto", conRegion(42)],
      [
        "cuerpo que no es JSON",
        { ok: true, status: 200, json: async () => Promise.reject(new Error("no es JSON")) },
      ],
    ];
    for (const [nombre, respuesta] of casos) {
      const { pedir } = doble(respuesta);
      const error = await regionDelProyecto({ proyecto: PROYECTO, token: TOKEN, pedir }).catch(
        (e: unknown) => e,
      );
      expect(error, nombre).toBeInstanceOf(Error);
      expect((error as Error).message, nombre).toMatch(/no se pudo confirmar/i);
      expect((error as Error).message, `${nombre}: el token no sale`).not.toContain(TOKEN);
    }
  });
});

describe("RNF-SEG-01: la comprobación entera, como la corre el flujo", () => {
  it("RNF-SEG-01: proyecto en São Paulo y declarado en São Paulo: pasa", async () => {
    const { pedir } = doble(conRegion("sa-east-1"));
    expect(await comprobarLaRegion({ entorno: entorno(), pedir })).toBe("sa-east-1");
  });

  it("RNF-SEG-01: proyecto en Estados Unidos: se niega aunque la variable diga São Paulo", async () => {
    const { pedir } = doble(conRegion("us-east-1"));
    await expect(comprobarLaRegion({ entorno: entorno(), pedir })).rejects.toThrow(
      /no se publica/i,
    );
  });

  it("RNF-SEG-01: la variable en otra región se niega antes de preguntar nada", async () => {
    const { llamadas, pedir } = doble(conRegion("sa-east-1"));
    await expect(
      comprobarLaRegion({ entorno: entorno({ TALENTO_REGION: "us-east-1" }), pedir }),
    ).rejects.toThrow();
    expect(llamadas).toEqual([]);
  });

  it("RNF-SEG-01: si falta una variable, dice cuál y no pregunta", async () => {
    for (const nombre of ["TALENTO_SUPABASE_PROYECTO", "TALENTO_REGION", "SUPABASE_ACCESS_TOKEN"]) {
      const { llamadas, pedir } = doble(conRegion("sa-east-1"));
      await expect(
        comprobarLaRegion({ entorno: entorno({ [nombre]: undefined }), pedir }),
      ).rejects.toThrow(new RegExp(nombre));
      expect(llamadas, nombre).toEqual([]);
    }
  });
});
