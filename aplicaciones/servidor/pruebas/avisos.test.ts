// R2, el primer aviso visible: guardar y publicar un aviso con sus opciones,
// el RUC activo y habido, las publicaciones del plan, la cola del equipo de
// Coddvisor y la lista pública sin cuenta (RF-TAL-03 a 07). La carrera de dos
// publicaciones a la vez va en carreras/, sobre PostgreSQL de verdad.

import { MIRAR_RAZONES_SOCIALES } from "@coddvisor/base/pruebas";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { consultaFalsaDelRuc, rucDePrueba } from "@coddvisor/pais-pe";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ENVEJECER_SESIONES,
  Navegador,
  negocioEnPeru,
  perfil,
  permitirAlta,
  type Servidor,
  servidorEnPGlite,
} from "./apoyo.ts";

let google: GoogleFalso;
let s: Servidor & { pg: PGlite };
let consulta: ReturnType<typeof consultaFalsaDelRuc>;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  consulta = consultaFalsaDelRuc();
  s = await servidorEnPGlite({ consultas: { PE: consulta } });
});

async function comoDueno<T>(fn: () => Promise<T>): Promise<T> {
  await s.pg.exec("reset role");
  try {
    return await fn();
  } finally {
    await s.pg.exec("set role coddvisor_autenticacion");
  }
}
const consultar = <T>(sql: string, params: unknown[] = []) =>
  comoDueno(async () => (await s.pg.query<T>(sql, params)).rows);

async function personaQueEntro(): Promise<{
  n: Navegador;
  correo: string;
  p: ReturnType<typeof perfil>;
}> {
  const p = perfil();
  await comoDueno(() => permitirAlta((q, v) => s.pg.query(q, v), p.email));
  const n = new Navegador(s.app);
  await n.entrar(google, p);
  return { n, correo: p.email, p };
}

interface Negocio {
  n: Navegador;
  negocioId: string;
  localId: string;
  /** El RUC de prueba con que se abrió, propio de este negocio. */
  ruc: string;
}

/** Una persona entra, registra su negocio del Perú y queda con él activo. */
async function negocioQuePublica(ruc: string = rucDePrueba(), nombre?: string): Promise<Negocio> {
  const { n } = await personaQueEntro();
  const r = await n.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioEnPeru(ruc, nombre)),
  });
  expect(r.status).toBe(201);
  const { negocioId } = (await r.json()) as { negocioId: string };
  const negocio = (await (await n.pedir("/api/negocio")).json()) as { locales: { id: string }[] };
  const localId = negocio.locales[0]?.id ?? "";
  return { n, negocioId, localId, ruc };
}

type Opcion = {
  sueldo: string | null;
  unidad: string | null;
  horasPorSemana: number | null;
  diasPorSemana: number | null;
  personas: number | null;
};
const opcion = (o: Partial<Opcion> = {}): Opcion => ({
  sueldo: "1300.00",
  unidad: "mes",
  horasPorSemana: 48,
  diasPorSemana: 6,
  personas: 1,
  ...o,
});

async function guardar(g: Negocio, opciones: Opcion[] = [opcion()], puesto = "Ayudante de cocina") {
  const id = crypto.randomUUID();
  const r = await g.n.pedir("/api/talento/avisos", {
    method: "POST",
    body: JSON.stringify({
      id,
      opId: crypto.randomUUID(),
      establecimientoId: g.localId,
      oficio: "cocina",
      puesto,
      tareas: "Picar, lavar y ordenar la cocina.",
      pideExperiencia: false,
      opciones,
    }),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  return id;
}

const publicar = (g: Negocio, id: string, opId = crypto.randomUUID()) =>
  g.n.pedir(`/api/talento/avisos/${id}/publicar`, {
    method: "POST",
    body: JSON.stringify({ opId }),
  });

const problema = async (r: Response) => (await r.json()) as { clave: string; detalle?: string[] };

/** Aprueba en la base el primer aviso del negocio, como lo haría el equipo. */
async function aprobarPrimero(g: Negocio) {
  await consultar(MIRAR_RAZONES_SOCIALES);
  const equipo = await personaDelEquipo();
  const cola = (await (await equipo.pedir("/api/equipo/talento/revisiones")).json()) as {
    casos: { id: string }[];
  };
  for (const caso of cola.casos) {
    const r = await equipo.pedir(`/api/equipo/talento/revisiones/${caso.id}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "aprobar" }),
    });
    expect(r.status).toBe(200);
  }
  return g;
}

/** Una persona del equipo de Coddvisor con su app de códigos y el segundo paso dado. */
async function personaDelEquipo(conSegundoPaso = true): Promise<Navegador> {
  const { n } = await personaQueEntro();
  const cuenta = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
  await consultar(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, 'revisor', now() - interval '1 minute', 'talento', 'piso')",
    [cuenta.id],
  );
  if (!conSegundoPaso) return n;
  const anotada = await n.pedir("/api/equipo/segundo-paso/app", { method: "POST" });
  expect(anotada.status).toBe(201);
  const { direccion } = (await anotada.json()) as { direccion: string };
  const secreto = deBase32(new URL(direccion).searchParams.get("secret") ?? "");
  const r = await n.pedir("/api/equipo/segundo-paso", {
    method: "POST",
    body: JSON.stringify({ codigo: codigoDelPaso(secreto, pasoDe(Date.now())) }),
  });
  expect(r.status).toBe(204);
  return n;
}

const anonimo = () => new Navegador(s.app);

describe("RF-TAL-03: sueldo y unidad obligatorios, nunca bajo el mínimo", () => {
  it("RF-TAL-03: una opción sin sueldo, sin unidad o sin horas no se publica, y se dice qué falta", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g, [
      opcion({ horasPorSemana: null }),
      opcion({ sueldo: null, unidad: null }),
    ]);
    const r = await publicar(g, id);
    expect(r.status).toBe(422);
    const p = await problema(r);
    expect(p.clave).toBe("talento.errores.opcion_incompleta");
    expect(p.detalle).toEqual(["1:horasPorSemana", "2:sueldo", "2:unidad"]);
  });

  it("RF-TAL-03: una opción por día bajo el mínimo convertido a día no se publica", async () => {
    const g = await negocioQuePublica();
    // 1230 / 30 = 41: 40,99 queda debajo; 41,00 no.
    const bajo = await guardar(g, [opcion({ sueldo: "40.99", unidad: "dia" })]);
    const r = await publicar(g, bajo);
    expect(r.status).toBe(422);
    expect(await problema(r)).toMatchObject({
      clave: "talento.errores.bajo_el_minimo",
      detalle: ["1"],
    });
    const justo = await guardar(g, [opcion({ sueldo: "41.00", unidad: "dia" })]);
    expect((await publicar(g, justo)).status).toBe(200);
  });

  // El mínimo de hoy es el del DS 015-2026-TR, art. 1: S/ 1,230 al mes desde
  // el 1-oct-2026. Los S/ 1,300 esperan otro decreto.
  it("RF-TAL-03: al mes, S/ 1,229.99 queda bajo el mínimo de S/ 1,230 y no se publica; S/ 1,230 se publica", async () => {
    const g = await negocioQuePublica();
    const bajo = await guardar(g, [opcion({ sueldo: "1229.99", unidad: "mes" })]);
    const r = await publicar(g, bajo);
    expect(r.status).toBe(422);
    expect(await problema(r)).toMatchObject({
      clave: "talento.errores.bajo_el_minimo",
      detalle: ["1"],
    });
    const justo = await guardar(g, [opcion({ sueldo: "1230.00", unidad: "mes" })]);
    expect((await publicar(g, justo)).status).toBe(200);
  });

  it("RF-TAL-03: por hora, S/ 5.12 queda bajo el mínimo de S/ 5.125 (S/ 1,230 entre 240) y no se publica; S/ 5.13 se publica", async () => {
    const g = await negocioQuePublica();
    const bajo = await guardar(g, [opcion({ sueldo: "5.12", unidad: "hora", horasPorSemana: 12 })]);
    const r = await publicar(g, bajo);
    expect(r.status).toBe(422);
    expect(await problema(r)).toMatchObject({
      clave: "talento.errores.bajo_el_minimo",
      detalle: ["1"],
    });
    // 12 horas por semana: menos de 4 horas al día, donde solo cuenta la hora.
    const justo = await guardar(g, [
      opcion({ sueldo: "5.13", unidad: "hora", horasPorSemana: 12 }),
    ]);
    expect((await publicar(g, justo)).status).toBe(200);
  });

  // Con un promedio de 4 horas o más al día, el total del mes no baja del
  // mínimo (talento.md, «El mínimo de ley en cada opción»). El total cuenta las
  // jornadas trabajadas más la de descanso, que también se paga (DL 713), y
  // pasa la semana al mes con 30/7. 40 horas en 5 días son 8 horas al día y 6
  // jornadas pagadas: 5.13 × 8 × 6 × 30/7 = S/ 1,055.31.
  it("RF-TAL-03: 40 horas en 5 días a S/ 5.13 la hora quedan bajo el mínimo del mes y no se publican", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g, [
      opcion({ sueldo: "5.13", unidad: "hora", horasPorSemana: 40, diasPorSemana: 5 }),
    ]);
    const r = await publicar(g, id);
    expect(r.status).toBe(422);
    expect(await problema(r)).toMatchObject({
      clave: "talento.errores.bajo_el_minimo",
      detalle: ["1"],
    });
  });

  it("RF-TAL-03: 40 horas en 5 días: S/ 5.97 la hora no se publica; S/ 5.98 sí", async () => {
    const g = await negocioQuePublica();
    // 5.97 × 8 × 6 × 30/7 = 1,228.11; 5.98 × 8 × 6 × 30/7 = 1,230.17.
    const bajo = await guardar(g, [
      opcion({ sueldo: "5.97", unidad: "hora", horasPorSemana: 40, diasPorSemana: 5 }),
    ]);
    expect((await publicar(g, bajo)).status).toBe(422);
    const justo = await guardar(g, [
      opcion({ sueldo: "5.98", unidad: "hora", horasPorSemana: 40, diasPorSemana: 5 }),
    ]);
    expect((await publicar(g, justo)).status).toBe(200);
  });

  it("RF-TAL-03: por día y 5 días a la semana, S/ 47.83 no se publica; S/ 47.84 sí", async () => {
    const g = await negocioQuePublica();
    // 6 jornadas pagadas: 47.83 × 6 × 30/7 = 1,229.91; 47.84 × 6 × 30/7 = 1,230.17.
    const bajo = await guardar(g, [
      opcion({ sueldo: "47.83", unidad: "dia", horasPorSemana: 40, diasPorSemana: 5 }),
    ]);
    const r = await publicar(g, bajo);
    expect(r.status).toBe(422);
    expect((await problema(r)).clave).toBe("talento.errores.bajo_el_minimo");
    const justo = await guardar(g, [
      opcion({ sueldo: "47.84", unidad: "dia", horasPorSemana: 40, diasPorSemana: 5 }),
    ]);
    expect((await publicar(g, justo)).status).toBe(200);
  });

  it("RF-TAL-03: el mínimo completo empieza justo en 4 horas al día: 20 horas en 5 días sí lo piden, 19 no", async () => {
    const g = await negocioQuePublica();
    // 19 horas en 5 días son 3.8 al día: rige solo la hora, y S/ 5.13 alcanza.
    const debajo = await guardar(g, [
      opcion({ sueldo: "5.13", unidad: "hora", horasPorSemana: 19, diasPorSemana: 5 }),
    ]);
    expect((await publicar(g, debajo)).status).toBe(200);
    // 20 horas en 5 días son 4 al día: 5.13 × 4 × 6 × 30/7 = 527.66, debajo.
    const justo = await guardar(g, [
      opcion({ sueldo: "5.13", unidad: "hora", horasPorSemana: 20, diasPorSemana: 5 }),
    ]);
    const r = await publicar(g, justo);
    expect(r.status).toBe(422);
    expect((await problema(r)).clave).toBe("talento.errores.bajo_el_minimo");
  });

  // El promedio divide entre la semana laboral de la empresa, 5 o 6 días
  // (DS 001-96-TR, art. 12; MTPE, informe 136-2018), no entre los días de la
  // persona. Sin saber la de la empresa: 6 si la opción trabaja 6 días o más,
  // y 5 si trabaja menos. El descanso se paga en proporción: con 2 días de 5,
  // 2 × 6/5 jornadas.
  it("RF-TAL-03: un trabajo de fin de semana, 16 horas en 2 días a S/ 41 el día, no llega a 4 horas de promedio y se publica", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g, [
      opcion({ sueldo: "41.00", unidad: "dia", horasPorSemana: 16, diasPorSemana: 2 }),
    ]);
    expect((await publicar(g, id)).status).toBe(200);
  });

  it("RF-TAL-03: 20 horas en 2 días llegan a 4 horas de promedio: S/ 11.95 la hora no se publica; S/ 11.96 sí", async () => {
    const g = await negocioQuePublica();
    // 20 × 6/5 = 24 horas pagadas: 11.95 × 24 × 30/7 = 1,229.14; 11.96 × 24 × 30/7 = 1,230.17.
    const bajo = await guardar(g, [
      opcion({ sueldo: "11.95", unidad: "hora", horasPorSemana: 20, diasPorSemana: 2 }),
    ]);
    expect((await publicar(g, bajo)).status).toBe(422);
    const justo = await guardar(g, [
      opcion({ sueldo: "11.96", unidad: "hora", horasPorSemana: 20, diasPorSemana: 2 }),
    ]);
    expect((await publicar(g, justo)).status).toBe(200);
  });

  it("RF-TAL-03: con 6 días el promedio divide entre 6: 23 horas no piden el mínimo completo; con 24, S/ 10.24 no y S/ 10.25 sí", async () => {
    const g = await negocioQuePublica();
    const debajo = await guardar(g, [
      opcion({ sueldo: "5.13", unidad: "hora", horasPorSemana: 23, diasPorSemana: 6 }),
    ]);
    expect((await publicar(g, debajo)).status).toBe(200);
    // 24 × 7/6 = 28 horas pagadas: 10.25 × 28 × 30/7 = 1,230 justo.
    const bajo = await guardar(g, [
      opcion({ sueldo: "10.24", unidad: "hora", horasPorSemana: 24, diasPorSemana: 6 }),
    ]);
    expect((await publicar(g, bajo)).status).toBe(422);
    const justo = await guardar(g, [
      opcion({ sueldo: "10.25", unidad: "hora", horasPorSemana: 24, diasPorSemana: 6 }),
    ]);
    expect((await publicar(g, justo)).status).toBe(200);
  });

  it("RF-TAL-03: de varias opciones, el detalle nombra solo la que queda debajo", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g, [
      opcion(),
      opcion({ sueldo: "5.13", unidad: "hora", horasPorSemana: 40, diasPorSemana: 5 }),
    ]);
    const r = await publicar(g, id);
    expect(r.status).toBe(422);
    expect(await problema(r)).toMatchObject({
      clave: "talento.errores.bajo_el_minimo",
      detalle: ["2"],
    });
  });

  it("RF-TAL-03: una opción sin días por semana no se publica, y se dice qué falta", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g, [opcion({ diasPorSemana: null })]);
    const r = await publicar(g, id);
    expect(r.status).toBe(422);
    expect(await problema(r)).toMatchObject({
      clave: "talento.errores.opcion_incompleta",
      detalle: ["1:diasPorSemana"],
    });
  });

  it("RF-TAL-03: más horas que las que caben en los días no se guarda", async () => {
    const g = await negocioQuePublica();
    const r = await g.n.pedir("/api/talento/avisos", {
      method: "POST",
      body: JSON.stringify({
        id: crypto.randomUUID(),
        opId: crypto.randomUUID(),
        establecimientoId: g.localId,
        oficio: "cocina",
        puesto: "Ayudante de cocina",
        tareas: "Picar, lavar y ordenar la cocina.",
        pideExperiencia: false,
        // 2 días tienen 48 horas: 49 no caben.
        opciones: [opcion({ horasPorSemana: 49, diasPorSemana: 2 })],
      }),
    });
    expect(r.status).toBe(400);
    expect((await problema(r)).clave).toBe("talento.errores.datos_invalidos");
  });

  it("RF-TAL-03: una semana tiene de 1 a 7 días: 0 u 8 no se guardan", async () => {
    const g = await negocioQuePublica();
    for (const dias of [0, 8]) {
      const r = await g.n.pedir("/api/talento/avisos", {
        method: "POST",
        body: JSON.stringify({
          id: crypto.randomUUID(),
          opId: crypto.randomUUID(),
          establecimientoId: g.localId,
          oficio: "cocina",
          puesto: "Ayudante de cocina",
          tareas: "Picar, lavar y ordenar la cocina.",
          pideExperiencia: false,
          opciones: [opcion({ diasPorSemana: dias })],
        }),
      });
      expect(r.status, `${dias} días`).toBe(400);
    }
  });

  it("RF-TAL-03: si el mínimo sube después, el aviso publicado sigue igual hasta que se renueve", async () => {
    const g = await negocioQuePublica();
    const primero = { id: await guardar(g, [opcion({ sueldo: "1230.00" })]) };
    expect((await publicar(g, primero.id)).status).toBe(200);
    await aprobarPrimero(g);
    await consultar(
      "insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente) values ('PE', 'laboral.sueldo_minimo.mensual', (now() at time zone 'America/Lima')::date, 'importe', '1500', 'PEN', 'Norma de prueba')",
    );
    const ficha = await anonimo().pedir(`/api/talento/publico/avisos/${primero.id}`);
    expect(ficha.status).toBe(200);
    expect(((await ficha.json()) as { opciones: { sueldo: string }[] }).opciones[0]?.sueldo).toBe(
      "1230.00",
    );
    // Al renovar rige el mínimo nuevo: cerrado y vuelto a publicar, ya no pasa.
    await g.n.pedir(`/api/talento/avisos/${primero.id}/cerrar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "termino", desde: "publicado" }),
    });
    const renovado = await publicar(g, primero.id);
    expect(renovado.status).toBe(422);
    expect((await problema(renovado)).clave).toBe("talento.errores.bajo_el_minimo");
  });

  it("RF-TAL-03: un aviso con más opciones que las de su plan no se publica", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g, [opcion(), opcion(), opcion(), opcion()]);
    const r = await publicar(g, id);
    expect(r.status).toBe(422);
    expect(await problema(r)).toMatchObject({
      clave: "talento.errores.demasiadas_opciones",
      detalle: ["3"],
    });
  });
});

describe("RF-TAL-04: solo publica un negocio con RUC activo y habido", () => {
  it("RF-TAL-04: un negocio con RUC de baja o no habido no publica, y se le dice por qué", async () => {
    for (const [ruc, situacion] of [
      [rucDePrueba("deBaja"), "de_baja"],
      [rucDePrueba("noHabido"), "no_habido"],
    ] as const) {
      const g = await negocioQuePublica(ruc);
      const r = await publicar(g, await guardar(g));
      expect(r.status).toBe(422);
      expect(await problema(r)).toMatchObject({
        clave: "talento.errores.ruc_no_habilitado",
        detalle: [situacion],
      });
    }
  });

  it("RF-TAL-04: si la consulta del RUC no responde, no publica y lo dice", async () => {
    const g = await negocioQuePublica();
    consulta.caida(true);
    const r = await publicar(g, await guardar(g));
    expect(r.status).toBe(503);
    expect((await problema(r)).clave).toBe("talento.errores.consulta_ruc_caida");
  });

  it("RF-TAL-04: si la consulta del RUC falla con un error, no publica y lo dice", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g);
    vi.spyOn(consulta, "consultar").mockRejectedValueOnce(new Error("sin red"));
    const r = await publicar(g, id);
    expect(r.status).toBe(503);
    expect((await problema(r)).clave).toBe("talento.errores.consulta_ruc_caida");
  });

  it("RF-TAL-04: un integrante sin permiso de publicar no gasta una consulta del RUC", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g);
    const { n } = await personaQueEntro();
    const cuenta = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
    const membresia = crypto.randomUUID();
    await consultar(
      "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
      [g.negocioId, membresia, cuenta.id],
    );
    await consultar(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'vendedor')",
      [g.negocioId, membresia],
    );
    const elegido = await n.pedir("/api/sesion/negocio", {
      method: "POST",
      body: JSON.stringify({ negocioId: g.negocioId }),
    });
    expect(elegido.status).toBe(200);
    const espia = vi.spyOn(consulta, "consultar");
    const r = await publicar({ ...g, n }, id);
    expect(r.status).toBe(403);
    expect((await problema(r)).clave).toBe("talento.errores.sin_permiso");
    expect(espia).not.toHaveBeenCalled();
  });

  it("RF-TAL-04: repetir publicar con el mismo op_id no vuelve a consultar el RUC", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g);
    const opId = crypto.randomUUID();
    expect((await publicar(g, id, opId)).status).toBe(200);
    const espia = vi.spyOn(consulta, "consultar");
    const r = await publicar(g, id, opId);
    expect(r.status).toBe(200);
    expect(espia).not.toHaveBeenCalled();
  });

  it("RF-TAL-04: si el RUC pasa a no habido, sus avisos públicos se pausan en la misma transacción", async () => {
    const g = await negocioQuePublica();
    const visible = await guardar(g);
    expect((await publicar(g, visible)).status).toBe(200);
    await aprobarPrimero(g);
    expect((await anonimo().pedir(`/api/talento/publico/avisos/${visible}`)).status).toBe(200);

    consulta.poner(g.ruc, "no_habido");
    const otro = await publicar(g, await guardar(g));
    expect(otro.status).toBe(422);
    expect((await anonimo().pedir(`/api/talento/publico/avisos/${visible}`)).status).toBe(404);
    const [fila] = await consultar<{ situacion: string }>(
      "select situacion from empleo.aviso where id = $1",
      [visible],
    );
    expect(fila?.situacion).toBe("pausado");

    // Vuelve a estar activo y habido: el aviso pausado vuelve sin gastar otra publicación.
    consulta.poner(g.ruc, "activo_y_habido");
    const antes = await consultar<{ n: string }>(
      "select count(*) as n from empleo.publicacion_usada",
    );
    expect((await publicar(g, visible)).status).toBe(200);
    const despues = await consultar<{ n: string }>(
      "select count(*) as n from empleo.publicacion_usada",
    );
    expect(despues[0]?.n).toBe(antes[0]?.n);
    expect((await anonimo().pedir(`/api/talento/publico/avisos/${visible}`)).status).toBe(200);
  });

  it("RF-TAL-04: «Publicar otra vez» desde una pestaña vieja, con el aviso ya a la vista, no consulta el RUC ni lo renueva", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g);
    expect((await publicar(g, id)).status).toBe(200);
    await aprobarPrimero(g);
    const huella = () =>
      consultar<{ usadas: number; vence: string }>(
        `select (select count(*)::int from empleo.publicacion_usada u where u.aviso_id = a.id) as usadas,
                a.vence_en::text as vence
           from empleo.aviso a where a.id = $1`,
        [id],
      );
    const antes = await huella();

    // La pestaña lo vio pausado; ya no lo está.
    const espia = vi.spyOn(consulta, "consultar");
    const r = await g.n.pedir(`/api/talento/avisos/${id}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), desde: "pausado" }),
    });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ id, situacion: "publicado" });
    expect(espia).not.toHaveBeenCalled();
    expect(await huella()).toEqual(antes);
  });

  it("RF-TAL-04: publicar desde una situación que no existe se rechaza antes de tocar nada", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g);
    const r = await g.n.pedir(`/api/talento/avisos/${id}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), desde: "vigente" }),
    });
    expect(r.status).toBe(400);
  });

  it("RF-TAL-04: con un RUC 10, lo público muestra la insignia sin el número ni el nombre de la persona", async () => {
    const g = await negocioQuePublica(rucDePrueba("personaNatural"), "Rosa Quispe Mamani");
    const id = await guardar(g);
    expect((await publicar(g, id)).status).toBe(200);
    await aprobarPrimero(g);
    const ficha = await anonimo().pedir(`/api/talento/publico/avisos/${id}`);
    const texto = await ficha.text();
    expect(ficha.status).toBe(200);
    expect(JSON.parse(texto)).toMatchObject({ rucActivoYHabido: true, nombrePublico: null });
    expect(texto).not.toContain(g.ruc);
    expect(texto).not.toContain("Rosa Quispe");
  });
});

describe("RF-TAL-05: las publicaciones salen del plan", () => {
  it("RF-TAL-05: gastadas las del mes, la siguiente se rechaza; el mismo op_id no gasta dos", async () => {
    const g = await negocioQuePublica();
    const opId = crypto.randomUUID();
    const primero = await guardar(g);
    expect((await publicar(g, primero, opId)).status).toBe(200);
    expect((await publicar(g, primero, opId)).status).toBe(200);
    await aprobarPrimero(g);
    for (let i = 0; i < 2; i++) expect((await publicar(g, await guardar(g))).status).toBe(200);
    const r = await publicar(g, await guardar(g));
    expect(r.status).toBe(422);
    expect((await problema(r)).clave).toBe("talento.errores.sin_publicaciones");
    const [usadas] = await consultar<{ n: string }>(
      "select count(*) as n from empleo.publicacion_usada",
    );
    expect(Number(usadas?.n)).toBe(3);
  });

  it("RF-TAL-05: el primer día de un mes nuevo vuelve a tener las de su plan, sin reiniciar nada", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g);
    // Las tres del plan gratis se gastaron el mes pasado: este mes se cuentan de cero.
    await consultar(
      `insert into empleo.publicacion_usada (tenant_id, id, aviso_id, tipo, fecha_del_mes)
       select $1, nucleo.uuid_nuevo(), $2, 'publicacion',
              (date_trunc('month', now() at time zone 'America/Lima') - interval '1 month')::date
       from generate_series(1, 3)`,
      [g.negocioId, id],
    );
    expect((await publicar(g, id)).status).toBe(200);
  });
});

describe("RF-TAL-06: el equipo de Coddvisor lee el primer aviso", () => {
  it("RF-TAL-06: el primer aviso de un negocio queda en la cola del equipo y no sale en lo público", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g);
    const r = await publicar(g, id);
    expect(await r.json()).toEqual({ id, situacion: "en_revision" });
    expect((await anonimo().pedir(`/api/talento/publico/avisos/${id}`)).status).toBe(404);
    const equipo = await personaDelEquipo();
    const cola = (await (await equipo.pedir("/api/equipo/talento/revisiones")).json()) as {
      casos: { puesto: string }[];
    };
    expect(cola.casos.map((c) => c.puesto)).toEqual(["Ayudante de cocina"]);
  });

  it("RF-TAL-06: sin el código, a las 13 horas de entrar con Google, una persona del equipo no ve la cola", async () => {
    const g = await negocioQuePublica();
    await publicar(g, await guardar(g));
    const equipo = await personaDelEquipo(false);
    await consultar(ENVEJECER_SESIONES);
    // Responde que no existe, como a quien no es del equipo (R13, decisión 6): la
    // pantalla pregunta después por el segundo paso (/api/equipo/segundo-paso).
    const r = await equipo.pedir("/api/equipo/talento/revisiones");
    expect(r.status).toBe(404);
    expect((await problema(r)).clave).toBe("talento.errores.panel_no_encontrado");
    // Un negocio cualquiera tampoco la ve.
    expect((await g.n.pedir("/api/equipo/talento/revisiones")).status).toBe(404);
  });

  it("RF-TAL-06: un código de la app de códigos no vale dos veces", async () => {
    const { n } = await personaQueEntro();
    const cuenta = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
    await consultar(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, 'revisor', now() - interval '1 minute', 'talento', 'piso')",
      [cuenta.id],
    );
    const { direccion } = (await (
      await n.pedir("/api/equipo/segundo-paso/app", { method: "POST" })
    ).json()) as {
      direccion: string;
    };
    const codigo = codigoDelPaso(
      deBase32(new URL(direccion).searchParams.get("secret") ?? ""),
      pasoDe(Date.now()),
    );
    const dar = () =>
      n.pedir("/api/equipo/segundo-paso", { method: "POST", body: JSON.stringify({ codigo }) });
    expect((await dar()).status).toBe(204);
    expect((await dar()).status).toBe(400);
    const [fila] = await consultar<{ secreto_cifrado: string }>(
      "select secreto_cifrado from control.segundo_paso where cuenta_id = $1",
      [cuenta.id],
    );
    expect(fila?.secreto_cifrado).not.toContain(new URL(direccion).searchParams.get("secret"));
  });

  it("RF-TAL-06: tras varios códigos equivocados, la app de códigos se bloquea un rato aunque llegue el bueno", async () => {
    const { n, p } = await personaQueEntro();
    const cuenta = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
    await consultar(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, 'revisor', now() - interval '1 minute', 'talento', 'piso')",
      [cuenta.id],
    );
    const [limite] = await consultar<{ intentos: number }>(
      "select intentos_del_segundo_paso as intentos from control.equipo_coddvisor where cuenta_id = $1",
      [cuenta.id],
    );
    const { direccion } = (await (
      await n.pedir("/api/equipo/segundo-paso/app", { method: "POST" })
    ).json()) as { direccion: string };
    const secreto = deBase32(new URL(direccion).searchParams.get("secret") ?? "");
    const bueno = codigoDelPaso(secreto, pasoDe(Date.now()));
    const malo = bueno === "000000" ? "111111" : "000000";
    const dar = (codigo: string) =>
      n.pedir("/api/equipo/segundo-paso", { method: "POST", body: JSON.stringify({ codigo }) });
    for (let i = 1; i < (limite?.intentos ?? 0); i++) expect((await dar(malo)).status).toBe(400);
    const ultimo = await dar(malo);
    expect(ultimo.status).toBe(429);
    expect((await problema(ultimo)).clave).toBe("identidad.errores.sesion_cerrada_por_codigos");
    // La sesión que los mandó queda cerrada (RF-NEG-15): ya ni el bueno se le recibe.
    expect((await dar(bueno)).status).toBe(401);
    // Y desde otra sesión de la misma persona, la app sigue bloqueada.
    const otra = new Navegador(s.app);
    await otra.entrar(google, p);
    const desdeOtra = await otra.pedir("/api/equipo/segundo-paso", {
      method: "POST",
      body: JSON.stringify({ codigo: bueno }),
    });
    expect(desdeOtra.status).toBe(429);
    expect((await problema(desdeOtra)).clave).toBe("identidad.errores.demasiados_codigos");
  });

  it("RF-TAL-03: el equipo ve el sueldo con los decimales de su moneda, aunque se escribiera sin ellos", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g, [opcion({ sueldo: "1300" }), opcion({ sueldo: "1300.5" })]);
    await publicar(g, id);
    const equipo = await personaDelEquipo();
    const cola = (await (await equipo.pedir("/api/equipo/talento/revisiones")).json()) as {
      casos: { id: string }[];
    };
    const leido = await equipo.pedir(`/api/equipo/talento/revisiones/${cola.casos[0]?.id}`);
    expect(leido.status).toBe(200);
    const caso = (await leido.json()) as { opciones: { sueldo: string | null }[] };
    expect(caso.opciones.map((o) => o.sueldo)).toEqual(["1300.00", "1300.50"]);
  });

  it("RF-TAL-06: cuando el equipo lee un caso, queda anotada su lectura; aprobar lo libera", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g);
    await publicar(g, id);
    const equipo = await personaDelEquipo();
    const cola = (await (await equipo.pedir("/api/equipo/talento/revisiones")).json()) as {
      casos: { id: string }[];
    };
    const caso = cola.casos[0]?.id ?? "";
    const leido = await equipo.pedir(`/api/equipo/talento/revisiones/${caso}`);
    expect(leido.status).toBe(200);
    const texto = await leido.text();
    // Desde R15 (RF-TAL-14, decisión del 12-dic-2026), el equipo ve la
    // dirección del local de una persona jurídica para revisarla, y solo ahí:
    // en ningún otro campo del caso.
    const { direccionDelLocal, ...resto } = JSON.parse(texto) as {
      direccionDelLocal: { direccion: string } | null;
    };
    expect(JSON.stringify(resto)).not.toContain("Jirón Secreto");
    expect(direccionDelLocal?.direccion).toContain("Jirón Secreto");
    const lecturas = await consultar<{ puerta: string; revision_id: string | null }>(
      "select puerta, revision_id from control.lectura_del_equipo order by creado_en, id",
    );
    expect(lecturas).toEqual([
      { puerta: "cola", revision_id: null },
      { puerta: "caso", revision_id: caso },
    ]);
    await consultar(MIRAR_RAZONES_SOCIALES);
    const r = await equipo.pedir(`/api/equipo/talento/revisiones/${caso}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "aprobar" }),
    });
    expect(await r.json()).toEqual({ id: caso, situacion: "aprobada" });
    expect((await anonimo().pedir(`/api/talento/publico/avisos/${id}`)).status).toBe(200);
  });

  it("RF-TAL-06: rechazar deja el aviso sin publicar, con su motivo de la lista", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g);
    await publicar(g, id);
    const equipo = await personaDelEquipo();
    const { casos } = (await (await equipo.pedir("/api/equipo/talento/revisiones")).json()) as {
      casos: { id: string }[];
    };
    const caso = casos[0]?.id ?? "";
    const inventado = await equipo.pedir(`/api/equipo/talento/revisiones/${caso}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "rechazar", motivo: "no_me_gusta" }),
    });
    expect(inventado.status).toBe(400);
    const r = await equipo.pedir(`/api/equipo/talento/revisiones/${caso}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "rechazar", motivo: "cobra_a_quien_postula" }),
    });
    expect(r.status).toBe(200);
    const aviso = (await (await g.n.pedir(`/api/talento/avisos/${id}`)).json()) as {
      situacion: string;
      motivoDelEquipo: string;
    };
    expect(aviso).toMatchObject({
      situacion: "rechazado",
      motivoDelEquipo: "cobra_a_quien_postula",
    });
    expect((await anonimo().pedir(`/api/talento/publico/avisos/${id}`)).status).toBe(404);
  });

  it("RF-TAL-17: la pantalla ofrece solo los motivos que el equipo elige, no el de restaurar una copia", async () => {
    const r = await anonimo().pedir("/api/talento/publico/catalogos");
    const { motivosDelEquipo } = (await r.json()) as { motivosDelEquipo: { codigo: string }[] };
    expect(motivosDelEquipo.map((m) => m.codigo)).toEqual([
      "discrimina",
      "cobra_a_quien_postula",
      "no_es_un_trabajo",
      "datos_que_no_cuadran",
    ]);
  });

  it("RF-TAL-06: el segundo aviso de un negocio con el primero aprobado sale sin pasar por la cola", async () => {
    const g = await negocioQuePublica();
    await publicar(g, await guardar(g));
    await aprobarPrimero(g);
    const segundo = await guardar(g, [opcion()], "Mesero");
    expect(await (await publicar(g, segundo)).json()).toEqual({
      id: segundo,
      situacion: "publicado",
    });
    expect((await anonimo().pedir(`/api/talento/publico/avisos/${segundo}`)).status).toBe(200);
  });
});

describe("RF-TAL-07: la lista pública se ve sin cuenta", () => {
  it("RF-TAL-07: sin cuenta se ve el puesto, el sueldo y el distrito, nunca la dirección exacta", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g);
    await publicar(g, id);
    await aprobarPrimero(g);
    const lista = await anonimo().pedir("/api/talento/publico/avisos");
    expect(lista.status).toBe(200);
    const texto = await lista.text();
    expect(JSON.parse(texto).avisos).toEqual([
      expect.objectContaining({
        id,
        puesto: "Ayudante de cocina",
        distrito: "San Juan de Lurigancho",
        oficio: "cocina",
        opciones: [
          {
            sueldo: "1300.00",
            moneda: "PEN",
            unidad: "mes",
            horasPorSemana: 48,
            diasPorSemana: 6,
            personas: 1,
          },
        ],
      }),
    ]);
    for (const nada of ["Jirón Secreto", "Pollería de Prueba", g.ruc])
      expect(texto).not.toContain(nada);
    const ficha = await (await anonimo().pedir(`/api/talento/publico/avisos/${id}`)).text();
    expect(ficha).not.toContain("Jirón Secreto");
    expect(JSON.parse(ficha)).toMatchObject({
      nombrePublico: "Pollería de Prueba",
      rucActivoYHabido: true,
    });
  });

  it("RF-TAL-07: lo que no es público lleva la orden de no guardarse; lo público se guarda en el borde", async () => {
    const g = await negocioQuePublica();
    expect((await g.n.pedir("/api/talento/avisos")).headers.get("cache-control")).toBe(
      "private, no-store",
    );
    expect((await anonimo().pedir("/api/talento/avisos")).headers.get("cache-control")).toBe(
      "private, no-store",
    );
    const publico = await anonimo().pedir("/api/talento/publico/avisos");
    expect(publico.headers.get("cache-control")).toMatch(/^public, /);
  });

  it("RF-TAL-07: la lista llega por cursor y nunca sin límite", async () => {
    const g = await negocioQuePublica();
    await publicar(g, await guardar(g));
    await aprobarPrimero(g);
    for (let i = 0; i < 2; i++) await publicar(g, await guardar(g, [opcion()], `Puesto ${i}`));
    const vistos: string[] = [];
    let cursor: string | null = null;
    do {
      const ruta: string = `/api/talento/publico/avisos?limite=2${cursor ? `&cursor=${cursor}` : ""}`;
      const pagina = (await (await anonimo().pedir(ruta)).json()) as {
        avisos: { id: string }[];
        siguiente: string | null;
      };
      expect(pagina.avisos.length).toBeLessThanOrEqual(2);
      vistos.push(...pagina.avisos.map((a) => a.id));
      cursor = pagina.siguiente;
    } while (cursor);
    expect(vistos).toHaveLength(3);
    expect(new Set(vistos).size).toBe(3);
    expect((await anonimo().pedir("/api/talento/publico/avisos?limite=51")).status).toBe(400);
    expect((await anonimo().pedir("/api/talento/publico/avisos?cursor=basura")).status).toBe(400);
  });
});
