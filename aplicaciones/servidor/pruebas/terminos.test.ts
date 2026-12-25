// RF-TAL-34, por las rutas del servidor (R21, T25 a T28): qué términos rigen, en
// los catálogos públicos; si la persona o el negocio ya los aceptó, sin caché;
// aceptarlos; y lo que lee quien postula o publica sin haberlos aceptado.
//
// Las versiones se siembran aquí, en un país inventado: las de verdad llegan con
// los textos del abogado (decisión 8 del plan). Ese día postular y publicar
// llaman al freno (T101 y T102); aquí lo llama un disparador que solo existe en
// la base de esta prueba.
import {
  CLAVE_DE_OTRO_NEGOCIO,
  ENCABEZADO_DE_LA_CUENTA,
  ENCABEZADO_DEL_NEGOCIO,
} from "@coddvisor/identidad/contratos/pestana";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador, negocioEnPeru } from "./apoyo.ts";
import {
  avisoVisible,
  type Escenario,
  entrar,
  escenarioEnPGlite,
  integrante,
  negocio,
  type Persona,
  personaConPerfil,
  postular,
  problema,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

type Parte = "persona" | "negocio";
const RUTA: Record<Parte, string> = {
  persona: "/api/talento/terminos",
  negocio: "/api/talento/negocio/terminos",
};

/** Carga una versión de los términos, como lo hará su migración. */
const cargar = (parte: Parte, pais: string, numero: number, desde: string, deFondo = true) =>
  e.dueno(
    `insert into empleo.terminos_version (id, parte, pais_codigo, numero, vigente_desde, es_de_fondo, huella)
       values (nucleo.uuid_nuevo(), $1, $2, $3, now() + $4::interval, $5, repeat('a', 64))`,
    [parte, pais, numero, desde, deFondo],
  );

/** Un negocio con su empresa en ese país inventado: solo acepta los términos del país donde tiene empresa. */
async function negocioEn(pais: string) {
  const g = await negocio(e);
  await e.dueno("update nucleo.empresa set pais_codigo = $2 where tenant_id = $1", [
    g.negocioId,
    pais,
  ]);
  return g;
}

const aceptar = (
  quien: Persona,
  parte: Parte,
  pais: string,
  numero: number,
  opId: string = crypto.randomUUID(),
) =>
  quien.n.pedir(`${RUTA[parte]}/aceptar`, {
    method: "POST",
    body: JSON.stringify({ opId, pais, numero }),
  });
const leer = (quien: Persona, parte: Parte, pais: string) =>
  quien.n.pedir(`${RUTA[parte]}?pais=${pais}`);

interface Rige {
  parte: Parte;
  pais: string;
  numero: number;
  vigenteDesde: string;
}
const loQueRige = async (pais: string): Promise<Rige[]> => {
  const r = await new Navegador(e.app).pedir("/api/talento/publico/catalogos");
  expect(r.status).toBe(200);
  expect(r.headers.get("cache-control")).toMatch(/^public/);
  const { terminos } = (await r.json()) as { terminos: Rige[] };
  return terminos.filter((t) => t.pais === pais);
};

describe("RF-TAL-34: qué términos rigen, sin cuenta", () => {
  it("RF-TAL-34: los catálogos públicos dicen la versión que rige en cada parte y país, y no la futura", async () => {
    expect(await loQueRige("ZA")).toEqual([]);
    await cargar("persona", "ZA", 1, "-30 days");
    await cargar("persona", "ZA", 2, "-2 days", false);
    await cargar("persona", "ZA", 3, "9 days");
    await cargar("negocio", "ZA", 1, "-5 days");
    const rige = await loQueRige("ZA");
    expect(rige.map(({ parte, numero }) => ({ parte, numero }))).toEqual([
      { parte: "negocio", numero: 1 },
      { parte: "persona", numero: 2 },
    ]);
    for (const r of rige) expect(r.vigenteDesde).toBe(new Date(r.vigenteDesde).toISOString());
    // Una retirada no rige: el catálogo dice la misma que acepta la puerta.
    await e.dueno(
      "update empleo.terminos_version set estado = 'inactivo' where pais_codigo = 'ZA' and parte = 'persona' and numero = 2",
    );
    expect((await loQueRige("ZA")).find((r) => r.parte === "persona")?.numero).toBe(1);
    expect((await aceptar(await entrar(e), "persona", "ZA", 1)).status).toBe(200);
  });
});

describe("RF-TAL-34: la persona lee si está al día y acepta", () => {
  it("RF-TAL-34: la lectura es privada, sin caché, y cambia al aceptar", async () => {
    const p = await entrar(e);
    const sinVersion = await leer(p, "persona", "ZB");
    expect(sinVersion.status).toBe(200);
    expect(await sinVersion.json()).toEqual({ vigente: null, alDia: false });

    await cargar("persona", "ZB", 1, "-1 day");
    const antes = await leer(p, "persona", "ZB");
    expect(antes.headers.get("cache-control")).toBe("private, no-store");
    expect(await antes.json()).toEqual({
      vigente: { numero: 1, vigenteDesde: expect.any(String) },
      alDia: false,
    });

    const r = await aceptar(p, "persona", "ZB", 1);
    expect(r.status, await r.clone().text()).toBe(200);
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    const aceptada = (await r.json()) as { id: string; numero: number; aceptadoEn: string };
    expect(aceptada).toEqual({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      numero: 1,
      aceptadoEn: new Date(aceptada.aceptadoEn).toISOString(),
    });
    expect(((await (await leer(p, "persona", "ZB")).json()) as { alDia: boolean }).alDia).toBe(
      true,
    );
    // Lo de una persona no dice nada de otra.
    const otra = await leer(await entrar(e), "persona", "ZB");
    expect(((await otra.json()) as { alDia: boolean }).alDia).toBe(false);
  });

  it("RF-TAL-34: el mismo op_id dos veces responde lo mismo y deja una aceptación", async () => {
    await cargar("persona", "ZC", 1, "-1 day");
    const p = await entrar(e);
    const op = crypto.randomUUID();
    const una = await (await aceptar(p, "persona", "ZC", 1, op)).json();
    const otra = await aceptar(p, "persona", "ZC", 1, op);
    expect(otra.status).toBe(200);
    expect(await otra.json()).toEqual(una);
    const [f] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.terminos_aceptados where cuenta_id = $1",
      [p.cuenta],
    );
    expect(f?.n).toBe(1);
    const conOtro = await aceptar(p, "persona", "ZC", 2, op);
    expect(conOtro.status).toBe(409);
    expect((await problema(conOtro)).clave).toBe("talento.errores.pedido_repetido");
  });

  it("RF-TAL-34: una versión que ya no rige responde 409 con la que rige, y sin ninguna, 503", async () => {
    await cargar("persona", "ZD", 1, "-9 days");
    await cargar("persona", "ZD", 2, "-1 day");
    const p = await entrar(e);
    const vieja = await aceptar(p, "persona", "ZD", 1);
    expect(vieja.status).toBe(409);
    expect(await problema(vieja)).toMatchObject({
      clave: "talento.errores.terminos_cambiaron",
      detalle: ["2"],
    });
    const ninguna = await aceptar(p, "persona", "ZX", 1);
    expect(ninguna.status).toBe(503);
    expect((await problema(ninguna)).clave).toBe("talento.errores.terminos_no_disponibles");
  });

  it("RF-TAL-34: un cuerpo o un país sin su forma responde 400", async () => {
    const p = await entrar(e);
    for (const parte of ["persona", "negocio"] as const) {
      for (const cuerpo of [
        {},
        { opId: "x", pais: "ZB", numero: 1 },
        { opId: crypto.randomUUID(), pais: "zb", numero: 1 },
        { opId: crypto.randomUUID(), pais: "ZB", numero: 0 },
        { opId: crypto.randomUUID(), pais: "ZB", numero: 1.5 },
        { opId: crypto.randomUUID(), pais: "ZB" },
      ]) {
        const r = await p.n.pedir(`${RUTA[parte]}/aceptar`, {
          method: "POST",
          body: JSON.stringify(cuerpo),
        });
        expect(r.status, JSON.stringify(cuerpo)).toBe(400);
        expect((await problema(r)).clave).toBe("talento.errores.datos_invalidos");
      }
      expect((await leer(p, parte, "peru")).status).toBe(400);
      expect((await p.n.pedir(RUTA[parte])).status).toBe(400);
    }
  });
});

describe("RF-TAL-34: el negocio acepta una vez, por quien puede publicar", () => {
  it("RF-TAL-34: sin permiso, 403; con él, vale para todo el negocio y nadie más lo vuelve a aceptar", async () => {
    await cargar("negocio", "ZE", 1, "-1 day");
    const g = await negocioEn("ZE");
    const quienVende = await integrante(e, g, "vendedor");
    const encargada = await integrante(e, g, "encargado");
    const negada = await aceptar(quienVende, "negocio", "ZE", 1);
    expect(negada.status).toBe(403);
    expect((await problema(negada)).clave).toBe("identidad.errores.sin_permiso");
    expect((await leer(quienVende, "negocio", "ZE")).status).toBe(403);

    const r = await aceptar(encargada, "negocio", "ZE", 1);
    expect(r.status, await r.clone().text()).toBe(200);
    const aceptada = await r.json();
    const lectura = await leer(g, "negocio", "ZE");
    expect(lectura.headers.get("cache-control")).toBe("private, no-store");
    expect(await lectura.json()).toEqual({
      vigente: { numero: 1, vigenteDesde: expect.any(String) },
      alDia: true,
    });
    // La dueña acepta también: se le responde la misma, y sigue quien la dio.
    expect(await (await aceptar(g, "negocio", "ZE", 1)).json()).toEqual(aceptada);
    const filas = await e.dueno<{ quien: string }>(
      "select creado_por as quien from empleo.terminos_aceptados_por_negocio where tenant_id = $1",
      [g.negocioId],
    );
    expect(filas).toEqual([{ quien: encargada.cuenta }]);
  });

  it("RF-TAL-34: los de un país donde el negocio no tiene empresa no se aceptan", async () => {
    await cargar("negocio", "ZG", 1, "-1 day");
    const r = await aceptar(await negocioEn("ZH"), "negocio", "ZG", 1);
    expect(r.status).toBe(400);
    expect((await problema(r)).clave).toBe("talento.errores.datos_invalidos");
  });

  it("RF-TAL-34, RNF-SEG-01: lo que se acepta mirando un negocio no queda a nombre de otro", async () => {
    await cargar("negocio", "ZI", 1, "-1 day");
    const g = await negocioEn("ZI");
    const desdeSuVentana = (opId: string) =>
      g.n.pedir(`${RUTA.negocio}/aceptar`, {
        method: "POST",
        headers: { [ENCABEZADO_DE_LA_CUENTA]: g.cuenta, [ENCABEZADO_DEL_NEGOCIO]: g.negocioId },
        body: JSON.stringify({ opId, pais: "ZI", numero: 1 }),
      });
    const op = crypto.randomUUID();
    expect((await desdeSuVentana(op)).status).toBe(200);
    // En otra ventana abre su segundo negocio, que queda activo en la sesión.
    const abierto = await g.n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify(negocioEnPeru(rucDePrueba("activo"))),
    });
    expect(abierto.status, await abierto.clone().text()).toBe(201);
    const { negocioId: otro } = (await abierto.json()) as { negocioId: string };
    await e.dueno("update nucleo.empresa set pais_codigo = 'ZI' where tenant_id = $1", [otro]);
    // La primera repite su pedido, o hace uno nuevo: ninguno cae en el otro.
    for (const opId of [op, crypto.randomUUID()]) {
      const r = await desdeSuVentana(opId);
      expect(r.status).toBe(409);
      expect((await problema(r)).clave).toBe(CLAVE_DE_OTRO_NEGOCIO);
    }
    const filas = await e.dueno<{ negocio: string }>(
      "select tenant_id as negocio from empleo.terminos_aceptados_por_negocio where tenant_id = any($1::uuid[])",
      [[g.negocioId, otro]],
    );
    expect(filas).toEqual([{ negocio: g.negocioId }]);
  });

  it("RF-TAL-34: quien no tiene un negocio abierto no lee ni acepta por ninguno", async () => {
    const p = await entrar(e);
    for (const r of [await leer(p, "negocio", "ZE"), await aceptar(p, "negocio", "ZE", 1)]) {
      expect(r.status).toBe(404);
      expect((await problema(r)).clave).toBe("talento.errores.sin_negocio_abierto");
    }
  });
});

describe("RF-TAL-34: lo que lee quien postula o publica sin haber aceptado", () => {
  it("RF-TAL-34: el freno responde 409 con su texto y la versión que rige; al aceptar, se puede", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    await cargar("persona", "ZF", 1, "-1 day");
    // Solo en esta base: el freno, llamado donde lo llamará postular.
    await e.dueno(
      `create function empleo.prueba_freno() returns trigger language plpgsql set search_path = pg_catalog, pg_temp
         as $$ begin perform empleo.exigir_terminos('persona', 'ZF'); return new; end $$`,
    );
    await e.dueno(
      "create trigger prueba_freno before insert on empleo.postulacion for each row execute function empleo.prueba_freno()",
    );
    try {
      const frenada = await postular(e, p, aviso);
      expect(frenada.status, await frenada.clone().text()).toBe(409);
      expect(await problema(frenada)).toMatchObject({
        clave: "talento.errores.faltan_terminos",
        detalle: ["1"],
      });
      expect((await aceptar(p, "persona", "ZF", 1)).status).toBe(200);
      const enviada = await postular(e, p, aviso);
      expect(enviada.status, await enviada.clone().text()).toBe(201);
    } finally {
      await e.dueno("drop trigger prueba_freno on empleo.postulacion");
      await e.dueno("drop function empleo.prueba_freno()");
    }
  });
});
