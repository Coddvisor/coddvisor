// RF-TAL-06 (R29 de Talento, T10): el equipo compara el nombre que escribió la
// empresa con su RUC y su razón social antes de aprobar su primer aviso.
// Contrato:
// - Hasta que la carga del padrón la mire, aprobar se niega; no publicar, no.
// - Mirada y sin poder leerse, el caso lo dice y se puede aprobar.
// - De una persona natural no sale nada y nada espera.
// - La lista de negocios sigue sin RUC ni razón social.
import { Readable } from "node:stream";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { cargarPadron } from "../src/cargar-padron.ts";
import { entornoDePrueba } from "./apoyo.ts";
import {
  baseDelPadronEnPGlite,
  CONOCIDO,
  haceDias,
  linea,
  rucInventado,
  zipDeLineas,
} from "./padron-apoyo.ts";
import {
  avisoEnviado,
  type Escenario,
  equipo,
  escenarioEnPGlite,
  type Negocio,
  negocio,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario & { s: { pg: PGlite } };

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google, { entorno: { ...entornoDePrueba(), TALENTO_PAIS: "PE" } });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google?.cerrar();
});

/** La carga del día, con la línea de este RUC tal como viene. */
const cargar = (renglon: string) =>
  cargarPadron({
    zip: Readable.from([zipDeLineas([linea([CONOCIDO]), renglon])]),
    fechaDelPadron: haceDias(0),
    base: baseDelPadronEnPGlite(e.s.pg),
    conocidos: [CONOCIDO],
  });
const conNombre = (g: Negocio, nombre: string) =>
  linea([g.ruc ?? ""]).replace("EMPRESA INVENTADA SAC", nombre);

/** Un negocio con su primer aviso esperando al equipo. */
async function enLaCola(familia?: Parameters<typeof negocio>[1]) {
  const g = await negocio(e, familia);
  const { id: aviso, situacion } = await avisoEnviado(g);
  expect(situacion).toBe("en_revision");
  const [caso] = await e.dueno<{ id: string }>(
    "select id from control.revision_del_equipo where aviso_id = $1",
    [aviso],
  );
  return { g, aviso, ruta: `/api/equipo/talento/revisiones/${caso?.id}` };
}

const empresaDe = async (ruta: string) =>
  ((await (await (await equipo(e)).pedir(ruta)).json()) as { empresa: unknown }).empresa;

const resolver = async (ruta: string, cuerpo: object) =>
  (await equipo(e)).pedir(`${ruta}/resolver`, { method: "POST", body: JSON.stringify(cuerpo) });

const situacionDe = async (aviso: string) =>
  (
    await e.dueno<{ s: string }>("select situacion as s from empleo.aviso where id = $1", [aviso])
  )[0]?.s;

describe("RF-TAL-06: el primer aviso de una empresa espera a su razón social", () => {
  it("RF-TAL-06: antes de la mirada, aprobar se niega; después, el caso trae RUC y razón social y se aprueba", async () => {
    const { g, aviso, ruta } = await enLaCola();
    expect(await empresaDe(ruta)).toEqual({
      identificadorTributario: g.ruc,
      razonSocial: null,
      miradaEn: null,
    });

    const antes = await resolver(ruta, { decision: "aprobar" });
    expect(antes.status).toBe(409);
    expect(((await antes.json()) as { clave: string }).clave).toBe(
      "talento.errores.falta_razon_social",
    );
    expect(await situacionDe(aviso)).toBe("en_revision");

    await cargar(conNombre(g, "POLLERÍA INVENTADA S.A.C."));
    expect(await empresaDe(ruta)).toEqual({
      identificadorTributario: g.ruc,
      razonSocial: "POLLERÍA INVENTADA S.A.C.",
      miradaEn: expect.stringMatching(/^\d{4}-\d\d-\d\dT.*Z$/),
    });
    expect((await resolver(ruta, { decision: "aprobar" })).status).toBe(200);
    expect(await situacionDe(aviso)).toBe("publicado");
  });

  it("RF-TAL-06: mirada y sin poder leerse, el caso lo dice y se aprueba", async () => {
    const { g, aviso, ruta } = await enLaCola();
    await cargar(conNombre(g, "PARTIDA | EN DOS SAC"));

    expect(await empresaDe(ruta)).toEqual({
      identificadorTributario: g.ruc,
      razonSocial: null,
      miradaEn: expect.any(String),
    });
    expect((await resolver(ruta, { decision: "aprobar" })).status).toBe(200);
    expect(await situacionDe(aviso)).toBe("publicado");
  });

  it("RF-TAL-06: sin la mirada, no publicar sí se puede", async () => {
    const { aviso, ruta } = await enLaCola();

    const r = await resolver(ruta, { decision: "rechazar", motivo: "no_es_un_trabajo" });

    expect(r.status, await r.clone().text()).toBe(200);
    expect(await situacionDe(aviso)).toBe("rechazado");
  });

  it("RF-TAL-06: si el RUC se da de baja mientras espera, la empresa sigue sin aprobarse antes de la mirada", async () => {
    const { g, aviso, ruta } = await enLaCola();
    await e.dueno(
      `insert into control.verificacion_negocio (id, negocio_id, situacion, es_persona_natural, fuente)
         values (nucleo.uuid_nuevo(), $1, 'de_baja', false, 'prueba')`,
      [g.negocioId],
    );

    expect((await resolver(ruta, { decision: "aprobar" })).status).toBe(409);
    expect(await situacionDe(aviso)).toBe("en_revision");
  });

  it("RF-TAL-06: si el RUC sale del padrón mientras espera, la carga lo mira igual y el caso no espera para siempre", async () => {
    const { g, ruta } = await enLaCola();
    await e.dueno(
      `insert into control.verificacion_negocio (id, negocio_id, situacion, es_persona_natural, fuente)
         values (nucleo.uuid_nuevo(), $1, 'no_existe', false, 'prueba')`,
      [g.negocioId],
    );

    await cargar(linea([rucInventado("20", 60000100)]));

    expect(await empresaDe(ruta)).toMatchObject({
      razonSocial: null,
      miradaEn: expect.any(String),
    });
    expect((await resolver(ruta, { decision: "aprobar" })).status).toBe(200);
  });

  it("RF-TAL-06: el caso de una persona natural no trae su RUC ni su nombre, y se aprueba sin esperar", async () => {
    const { g, aviso, ruta } = await enLaCola("personaNatural");

    const caso = await (await (await equipo(e)).pedir(ruta)).text();
    expect(caso).not.toContain(g.ruc ?? "");
    expect((JSON.parse(caso) as { empresa: unknown }).empresa).toBeNull();
    expect((await resolver(ruta, { decision: "aprobar" })).status).toBe(200);
    expect(await situacionDe(aviso)).toBe("publicado");
  });

  it("RF-TAL-06: la lista de negocios sigue sin RUC ni razón social", async () => {
    const { g } = await enLaCola();
    await cargar(conNombre(g, "SECRETA INVENTADA S.A.C."));

    const r = await (await equipo(e)).pedir("/api/equipo/talento/negocios");

    expect(r.status).toBe(200);
    const lista = await r.text();
    expect(lista).toContain(g.negocioId);
    expect(lista).not.toContain(g.ruc ?? "");
    expect(lista).not.toContain("SECRETA INVENTADA");
  });
});
