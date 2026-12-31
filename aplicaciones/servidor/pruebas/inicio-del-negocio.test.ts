// R51, T7 y T8 (RF-TAL-58), por las rutas del servidor: lo que dice el Inicio del negocio. Los números son los de Mis
// avisos, cada integrante recibe lo de sus locales, y «Por resolver» llega en orden, cinco a la vista y contado entero.
import { InicioDelNegocio, MisAvisos } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Navegador } from "./apoyo.ts";
import { aceptada, escribir, miEntrevista, postulacionCon } from "./entrevistas-apoyo.ts";
import { conPlan, invitada, sumarLocal } from "./integrantes-apoyo.ts";
import {
  avisoEnviado,
  avisoVisible,
  bloquear,
  type Escenario,
  escenarioEnPGlite,
  integrante,
  leer,
  type Negocio,
  negocio,
  olvidarLocales,
  PERFIL_COMPLETO,
  type Persona,
  personaConPerfil,
  postulada,
  responder,
} from "./postulaciones-apoyo.ts";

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
});

const RUTA = "/api/talento/negocio/inicio";

/** Inicio, mirado contra el contrato: un campo de más, como un nombre entero, no pasa. */
async function inicio(g: Persona) {
  const r = await g.n.pedir(RUTA);
  expect(r.status, await r.clone().text()).toBe(200);
  expect(r.headers.get("cache-control")).toBe("private, no-store");
  const cuerpo = await r.json();
  const leido = InicioDelNegocio.parse(cuerpo);
  expect(leido).toEqual(cuerpo);
  return leido;
}
const filas = async (g: Persona) =>
  (await inicio(g)).porResolver.filas.map((f) => [f.tipo, f.avisoId]);

async function postulan(aviso: string, cuantas: number) {
  const ids: string[] = [];
  for (let i = 0; i < cuantas; i++) ids.push(await postulada(e, await personaConPerfil(e), aviso));
  return ids;
}
/** Las que esperan en ese aviso cumplen sus días dentro de tantos días. */
const vencenEn = (aviso: string, dias: number) =>
  e.dueno(
    `update empleo.postulacion set enviada_en = now() + ($2::int - 10) * interval '1 day',
       vence_en = now() + $2::int * interval '1 day' where aviso_publicado_id = $1`,
    [aviso, dias],
  );
const meInteresa = async (g: Persona, id: string) => {
  const { version } = (await (await leer(g, id)).json()) as { version: number };
  expect((await responder(g, id, "me_interesa", version)).status).toBe(200);
};
async function conAvisos(cuantos: number): Promise<{ g: Negocio; avisos: string[] }> {
  const g = await negocio(e);
  await conPlan(e, g);
  const avisos: string[] = [];
  for (let i = 0; i < cuantos; i++) avisos.push(await avisoVisible(e, g));
  return { g, avisos };
}
async function soloPublica(g: Negocio) {
  // Ningún rol de fábrica publica sin revisar: este es de la prueba.
  await e.dueno(
    "insert into identidad.rol (codigo, clave_de_texto, orden) values ('solo_publica', 'prueba', 90)",
  );
  await e.dueno(
    "insert into identidad.permiso_de_rol (rol_codigo, permiso_codigo) values ('solo_publica', 'talento.publicar_avisos')",
  );
  return integrante(e, g, "solo_publica");
}
async function soloRevisa(g: Negocio) {
  await e.dueno(
    "insert into identidad.rol (codigo, clave_de_texto, orden) values ('solo_revisa', 'prueba', 91)",
  );
  await e.dueno(
    "insert into identidad.permiso_de_rol (rol_codigo, permiso_codigo) values ('solo_revisa', 'talento.revisar_postulantes')",
  );
  return integrante(e, g, "solo_revisa");
}

describe("RF-TAL-58: los números del Inicio del negocio", () => {
  it("RF-TAL-58: con 2 y 4 esperando dice 6, igual que Mis avisos, y va primero el de fecha más cercana; al responder a los 2, dice 4", async () => {
    const { g, avisos } = await conAvisos(2);
    const [limpieza = "", panaderia = ""] = avisos;
    const dos = await postulan(limpieza, 2);
    await postulan(panaderia, 4);
    await vencenEn(limpieza, 3);
    await vencenEn(panaderia, 6);
    const antes = await inicio(g);
    expect(antes).toMatchObject({
      avisos: { hay: true, abiertos: 2 },
      zonaHoraria: "America/Lima",
    });
    expect(antes.revisa).toMatchObject({
      esperan: 6,
      postularon: 6,
      avisoQueLleva: panaderia,
    });
    expect(await filas(g)).toEqual([
      ["esperan", limpieza],
      ["esperan", panaderia],
    ]);
    const mis = MisAvisos.parse(await (await g.n.pedir("/api/talento/avisos")).json());
    expect(mis.cuentas?.abiertos).toBe(antes.avisos?.abiertos);
    expect(mis.avisos.reduce((n, a) => n + (a.esperanRespuesta ?? 0), 0)).toBe(6);
    for (const id of dos) await meInteresa(g, id);
    expect((await inicio(g)).revisa).toMatchObject({ esperan: 4, postularon: 6 });
    expect(await filas(g)).toEqual([["esperan", panaderia]]);
  });

  it("RF-TAL-58: la fecha es la del aviso si termina antes, y no hay fecha si la primera ya cumplió sus días", async () => {
    const { g, avisos } = await conAvisos(2);
    const [termina = "", vieja = ""] = avisos;
    await postulan(termina, 1);
    await postulan(vieja, 1);
    const [{ v } = { v: null }] = await e.dueno<{ v: Date }>(
      "update empleo.aviso_publicado set vence_en = now() + interval '8 days' where id = $1 returning vence_en as v",
      [termina],
    );
    await vencenEn(vieja, -1);
    const { porResolver, revisa } = await inicio(g);
    expect(porResolver.filas).toMatchObject([
      { tipo: "esperan", avisoId: vieja, cuantas: 1, hasta: null, dias: 10 },
      { tipo: "esperan", avisoId: termina, hasta: new Date(v as Date).toISOString() },
    ]);
    expect(revisa?.esperan).toBe(2);
  });

  it("RF-TAL-58 y RF-TAL-10: la próxima entrevista dice cuándo y el primer nombre, y nada más de la persona", async () => {
    const { g, p, id } = await postulacionCon(e);
    expect((await inicio(g)).revisa?.entrevistas).toEqual({ dias: 7, cuantas: 0, proxima: null });
    await aceptada(g, p, id);
    const r = await inicio(g);
    const [primero = "", ...resto] = PERFIL_COMPLETO.nombre.split(" ");
    expect(r.revisa?.entrevistas).toEqual({
      dias: 7,
      cuantas: 1,
      proxima: {
        iniciaEn: expect.any(String),
        zonaHoraria: "America/Lima",
        primerNombre: primero,
      },
    });
    const texto = JSON.stringify(r);
    for (const dato of [...resto, PERFIL_COMPLETO.celular, id, p.cuenta])
      expect(texto).not.toContain(dato);
    expect((await bloquear(p, id)).status).toBe(200);
    expect((await inicio(g)).revisa).toMatchObject({
      postularon: 0,
      entrevistas: { cuantas: 0, proxima: null },
    });
  });

  it("RF-TAL-58 y RF-TAL-15: si la política cambia, el renglón dice los días que tenía quien ya postuló", async () => {
    const { g, avisos } = await conAvisos(1);
    await postulan(avisos[0] ?? "", 1);
    await vencenEn(avisos[0] ?? "", -1);
    await e.dueno(
      `insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente)
         values (gen_random_uuid(), 'PE', 'talento.dias_sin_respuesta', current_date - 1, 20, 'prueba')`,
    );
    expect((await inicio(g)).porResolver.filas).toMatchObject([{ hasta: null, dias: 10 }]);
  });

  it("RF-TAL-58 y RF-TAL-16: borrados los locales y sumado otro, la entrevista por llamada que sigue en pie se cuenta", async () => {
    const { g, p, id } = await postulacionCon(e);
    await aceptada(g, p, id);
    const olvido = await g.n.pedir("/api/talento/olvidarme", {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    expect(olvido.status).toBe(200);
    expect((await olvidarLocales(g)).status).toBe(200);
    await sumarLocal(g);
    expect((await miEntrevista(p, id))?.situacion, "control: la persona la espera").toBe(
      "aceptada",
    );
    expect((await inicio(g)).revisa?.entrevistas.cuantas).toBe(1);
  });

  it("RF-TAL-58: un negocio sin avisos lo dice, sin nada por resolver", async () => {
    expect(await inicio(await negocio(e))).toMatchObject({
      avisos: { hay: false, abiertos: 0 },
      revisa: { esperan: 0, postularon: 0, avisoQueLleva: null },
      porResolver: { total: 0, filas: [] },
    });
  });

  it("RF-TAL-10: abrir Inicio no gasta lecturas ni anota una vista", async () => {
    const { g, avisos } = await conAvisos(1);
    await postulan(avisos[0] ?? "", 1);
    const huella = () =>
      e.dueno(
        `select (select count(*)::int from control.postulacion_vista where negocio_id = $1) as vistas,
                (select count(*)::int from empleo.operacion where tenant_id = $1) as operaciones`,
        [g.negocioId],
      );
    const antes = await huella();
    await inicio(g);
    expect(await huella()).toEqual(antes);
  });
});

describe("RF-TAL-58 y EX-15: «Por resolver», en orden", () => {
  it("RF-TAL-58: primero lo que no se publica, después quienes esperan, quienes escribieron y lo que está por vencer", async () => {
    const { g, avisos } = await conAvisos(5);
    const [vence = "", escribio = "", espera = "", pausado = "", rechazado = ""] = avisos;
    const p = await personaConPerfil(e);
    const suya = await postulada(e, p, escribio);
    await meInteresa(g, suya);
    expect((await escribir(p, "persona", suya, "Buenas tardes")).status).toBe(201);
    await postulan(espera, 1);
    const cambiar = (id: string, sql: string) =>
      e.dueno(`update empleo.aviso set ${sql} where id = $1`, [id]);
    await cambiar(vence, "vence_en = now() + interval '1 day'");
    await cambiar(rechazado, "situacion = 'rechazado', motivo_del_equipo = 'datos_que_no_cuadran'");
    // Los dos van primero, y entre ellos el que cambió antes. La base puede anotarles la misma hora si caen en el mismo
    // milisegundo, y entonces decide el id, que es al azar.
    await e.dueno("select pg_sleep(0.01)");
    await cambiar(pausado, "situacion = 'pausado'");
    const { porResolver } = await inicio(g);
    expect(porResolver.total).toBe(5);
    expect(porResolver.filas).toMatchObject([
      { tipo: "no_publicado", avisoId: rechazado, motivo: "datos_que_no_cuadran" },
      { tipo: "pausado", avisoId: pausado },
      { tipo: "esperan", avisoId: espera, cuantas: 1 },
      { tipo: "escribieron", avisoId: escribio, cuantas: 1 },
      { tipo: "por_vencer", avisoId: vence, diasParaVencer: 1 },
    ]);
  });

  it("RF-TAL-58: con siete cosas trae cinco y dice que son 7", async () => {
    const { g, avisos } = await conAvisos(7);
    for (const [i, a] of avisos.entries()) {
      await postulan(a, 1);
      await vencenEn(a, i + 1);
    }
    const { porResolver } = await inicio(g);
    expect(porResolver.total).toBe(7);
    expect(porResolver.filas.map((f) => f.avisoId)).toEqual(avisos.slice(0, 5));
  });

  it("RF-TAL-58: un pausado que ya venció no pide nada: está cerrado", async () => {
    const { g, avisos } = await conAvisos(1);
    await e.dueno(
      "update empleo.aviso set situacion = 'pausado', publicado_en = now() - interval '40 days', vence_en = now() - interval '1 day' where id = $1",
      [avisos[0]],
    );
    expect(await inicio(g)).toMatchObject({ avisos: { abiertos: 0 }, porResolver: { total: 0 } });
  });
});

describe("RF-TAL-18: cada integrante recibe lo de sus locales", () => {
  it("RF-TAL-18: quien solo publica no recibe números de personas, entrevistas ni nombres; sí lo que tiene que corregir", async () => {
    const { g, p, id, aviso } = await postulacionCon(e);
    await aceptada(g, p, id);
    await postulan(aviso, 1);
    await e.dueno(
      "update empleo.aviso set vence_en = now() + interval '1 day' where tenant_id = $1",
      [g.negocioId],
    );
    const r = await inicio(await soloPublica(g));
    expect(r).toMatchObject({ avisos: { hay: true, abiertos: 1 }, revisa: null });
    expect(r.porResolver.filas.map((f) => f.tipo)).toEqual(["por_vencer"]);
    expect(r.porResolver.total).toBe(1);
  });

  it("RF-TAL-18: quien solo revisa no recibe los avisos por corregir ni por vencer", async () => {
    const { g, avisos } = await conAvisos(2);
    await postulan(avisos[0] ?? "", 1);
    await e.dueno(
      "update empleo.aviso set vence_en = now() + interval '1 day' where tenant_id = $1",
      [g.negocioId],
    );
    await e.dueno("update empleo.aviso set situacion = 'pausado' where id = $1", [avisos[1]]);
    const r = await inicio(await soloRevisa(g));
    expect(r.porResolver).toMatchObject({ total: 1, filas: [{ tipo: "esperan" }] });
  });

  it("RF-TAL-18: el encargado de un local no recibe ningún número, aviso ni nombre de otro", async () => {
    const { g, p, id, aviso } = await postulacionCon(e);
    await aceptada(g, p, id);
    await conPlan(e, g);
    await postulan(aviso, 2);
    const segundo = await sumarLocal(g);
    const encargado = await invitada(e, g, "encargado", segundo);
    const vacio = await inicio(encargado);
    expect(vacio).toMatchObject({
      avisos: { hay: false, abiertos: 0 },
      revisa: { esperan: 0, postularon: 0, avisoQueLleva: null, entrevistas: { cuantas: 0 } },
      porResolver: { total: 0 },
    });
    const suyo = await avisoVisible(e, { ...g, localId: segundo });
    await postulan(suyo, 1);
    expect((await inicio(encargado)).revisa).toMatchObject({ esperan: 1, avisoQueLleva: suyo });
    expect((await inicio(g)).revisa).toMatchObject({ esperan: 3, avisoQueLleva: aviso });
  });

  it("RF-TAL-18: un vendedor no recibe nada, tampoco un cero, y otro negocio tampoco", async () => {
    const { g, avisos } = await conAvisos(1);
    await postulan(avisos[0] ?? "", 1);
    expect(await inicio(await integrante(e, g, "vendedor"))).toMatchObject({
      avisos: null,
      revisa: null,
      porResolver: { total: 0, filas: [] },
    });
    expect((await inicio(await negocio(e))).revisa).toMatchObject({ esperan: 0 });
  });

  it("RF-TAL-58: el primer aviso, todavía en revisión, cuenta como abierto y no pide nada", async () => {
    const g = await negocio(e);
    expect((await avisoEnviado(g)).situacion).toBe("en_revision");
    expect(await inicio(g)).toMatchObject({
      avisos: { hay: true, abiertos: 1 },
      porResolver: { total: 0 },
    });
  });

  it("RF-TAL-58: sin sesión, 403; sin negocio, 404", async () => {
    expect((await new Navegador(e.app).pedir(RUTA)).status).toBe(403);
    expect((await (await personaConPerfil(e)).n.pedir(RUTA)).status).toBe(404);
  });
});
