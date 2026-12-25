// Revisión adversaria de R2 (ola 5): una prueba que falla por cada fuga
// demostrada. Los ayudantes son copia de avisos.test.ts.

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
  alConsultar = null;
  s = await servidorEnPGlite({
    consultas: {
      PE: {
        async consultar(ruc: string) {
          const r = await consulta.consultar(ruc);
          if (alConsultar) {
            const f = alConsultar;
            alConsultar = null;
            await f();
          }
          return r;
        },
      },
    },
  });
});
/** Lo que pasa mientras el servidor espera la consulta del RUC (fuera de toda transacción). */
let alConsultar: (() => Promise<void>) | null = null;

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
  return { n, negocioId, localId };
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

const elegir = (n: Navegador, negocioId: string) =>
  n.pedir("/api/sesion/negocio", { method: "POST", body: JSON.stringify({ negocioId }) });

async function guardarCon(
  n: Navegador,
  localId: string,
  id: string,
  puesto = "Ayudante de cocina",
) {
  const r = await n.pedir("/api/talento/avisos", {
    method: "POST",
    body: JSON.stringify({
      id,
      opId: crypto.randomUUID(),
      establecimientoId: localId,
      oficio: "cocina",
      puesto,
      tareas: "Picar, lavar y ordenar la cocina.",
      pideExperiencia: false,
      opciones: [opcion()],
    }),
  });
  expect(r.status, await r.clone().text()).toBe(201);
}

describe("empleo: lo de un negocio no pasa a otro", () => {
  it("RF-TAL-04: lo que dijo la consulta del RUC de un negocio no se anota en otro (negocio activo cambiado durante la consulta)", async () => {
    // Una persona con dos negocios: A con RUC activo y habido, B con RUC no habido.
    const { n } = await personaQueEntro();
    const abrir = async (ruc: string) => {
      const r = await n.pedir("/api/negocios", {
        method: "POST",
        body: JSON.stringify(negocioEnPeru(ruc)),
      });
      expect(r.status).toBe(201);
      const { negocioId } = (await r.json()) as { negocioId: string };
      const neg = (await (await n.pedir("/api/negocio")).json()) as { locales: { id: string }[] };
      return { negocioId, localId: neg.locales[0]?.id ?? "" };
    };
    const a = await abrir(rucDePrueba());
    const b = await abrir(rucDePrueba("noHabido"));
    // B, solo, no publica: su RUC no está habido.
    const propio = crypto.randomUUID();
    await guardarCon(n, b.localId, propio);
    const solo = await n.pedir(`/api/talento/avisos/${propio}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    expect(solo.status).toBe(422);

    // El id lo elige el cliente: el mismo id, como borrador en B y en A.
    const id = crypto.randomUUID();
    await guardarCon(n, b.localId, id);
    expect((await elegir(n, a.negocioId)).status).toBe(200);
    await guardarCon(n, a.localId, id);

    // Publica con A activo; mientras se consulta el RUC de A, la sesión pasa a B.
    alConsultar = async () => {
      expect((await elegir(n, b.negocioId)).status).toBe(200);
    };
    const r = await n.pedir(`/api/talento/avisos/${id}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    const anotadaEn = async (negocio: string) => {
      const [v] = await consultar<{ situacion: string }>(
        `select situacion from control.verificacion_negocio where negocio_id = $1
          order by consultado_en desc, id desc limit 1`,
        [negocio],
      );
      return v?.situacion;
    };
    const avisoDe = async (negocio: string) => {
      const [x] = await consultar<{ situacion: string }>(
        "select situacion from empleo.aviso where tenant_id = $1 and id = $2",
        [negocio, id],
      );
      return x?.situacion;
    };
    // B nunca debe quedar con «activo y habido» ni tener un aviso que pasó la revisión del RUC.
    expect(await anotadaEn(b.negocioId), "lo último anotado para B").not.toBe("activo_y_habido");
    expect(await avisoDe(b.negocioId), "el aviso de B").toBe("borrador");
    // Todo el pedido es del negocio donde empezó: la consulta de A se anota en A
    // y pasa el aviso de A, que por ser el primero va a la revisión del equipo
    // (R24, decisión 5). Antes, cada paso volvía a leer la
    // sesión: pasaba a B a mitad de camino y no pasaba ninguno.
    expect(r.status, await r.clone().text()).toBe(200);
    expect(await anotadaEn(a.negocioId), "lo último anotado para A").toBe("activo_y_habido");
    expect(await avisoDe(a.negocioId), "el aviso de A").toBe("en_revision");
  });

  it("RF-TAL-04: con un RUC 10, el nombre de la persona no sale en lo público aunque el negocio activo cambie durante la consulta", async () => {
    // Quien puede publicar en dos negocios: A con RUC 20, B con RUC 10 a nombre de una persona.
    const { n } = await personaQueEntro();
    const abrir = async (ruc: string, nombre: string) => {
      const r = await n.pedir("/api/negocios", {
        method: "POST",
        body: JSON.stringify(negocioEnPeru(ruc, nombre)),
      });
      expect(r.status).toBe(201);
      const { negocioId } = (await r.json()) as { negocioId: string };
      const neg = (await (await n.pedir("/api/negocio")).json()) as { locales: { id: string }[] };
      return { negocioId, localId: neg.locales[0]?.id ?? "" };
    };
    const a = await abrir(rucDePrueba(), "Pollería de Prueba");
    const b = await abrir(rucDePrueba("personaNatural"), "Rosa Quispe Mamani");
    const id = crypto.randomUUID();
    await guardarCon(n, b.localId, id);
    expect((await elegir(n, a.negocioId)).status).toBe(200);
    await guardarCon(n, a.localId, id);
    alConsultar = async () => {
      expect((await elegir(n, b.negocioId)).status).toBe(200);
    };
    await n.pedir(`/api/talento/avisos/${id}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    // El equipo aprueba el primer aviso de B, que se ve normal.
    await consultar(MIRAR_RAZONES_SOCIALES);
    const equipo = await personaDelEquipo();
    const { casos } = (await (await equipo.pedir("/api/equipo/talento/revisiones")).json()) as {
      casos: { id: string }[];
    };
    for (const c of casos)
      await equipo.pedir(`/api/equipo/talento/revisiones/${c.id}/resolver`, {
        method: "POST",
        body: JSON.stringify({ decision: "aprobar" }),
      });
    const ficha = await anonimo().pedir(`/api/talento/publico/avisos/${id}`);
    const texto = await ficha.text();
    console.log("ficha pública del aviso de B:", ficha.status, texto);
    expect(texto).not.toContain("Rosa Quispe");
  });

  it("RF-TAL-06: aprobar un caso cuyo aviso ya no espera no libera al negocio de la cola para lo que publique después", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g, [opcion()], "Ayudante de cocina");
    expect(await (await publicar(g, id)).json()).toEqual({ id, situacion: "en_revision" });
    const equipo = await personaDelEquipo();
    const { casos } = (await (await equipo.pedir("/api/equipo/talento/revisiones")).json()) as {
      casos: { id: string }[];
    };
    const caso = casos[0]?.id ?? "";
    // El equipo lee el caso con lo que el negocio mandó.
    expect((await equipo.pedir(`/api/equipo/talento/revisiones/${caso}`)).status).toBe(200);

    // Mientras tanto, el negocio cierra el aviso en revisión y escribe otro.
    const cerrar = await g.n.pedir(`/api/talento/avisos/${id}/cerrar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "termino", desde: "en_revision" }),
    });
    expect(cerrar.status).toBe(200);
    const otro = await guardar(g, [opcion()], "Puesto que el equipo nunca leyó");

    // El equipo aprueba lo que leyó.
    await consultar(MIRAR_RAZONES_SOCIALES);
    const aprobada = await equipo.pedir(`/api/equipo/talento/revisiones/${caso}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "aprobar" }),
    });
    console.log(
      "aprobar un caso cuyo aviso está cerrado:",
      aprobada.status,
      await aprobada.clone().text(),
    );

    // El aviso nuevo, que nadie del equipo leyó, no debe salir al público sin pasar por la cola.
    const r = await publicar(g, otro);
    const cuerpo = (await r.json()) as { situacion: string };
    const ficha = await anonimo().pedir(`/api/talento/publico/avisos/${otro}`);
    console.log(
      "el aviso que nadie leyó:",
      r.status,
      cuerpo,
      "ficha pública:",
      ficha.status,
      await ficha.clone().text(),
    );
    expect(cuerpo.situacion).toBe("en_revision");
    expect(ficha.status).toBe(404);
  });

  it("RF-TAL-06: los códigos fallidos del segundo paso tienen un tope por cuenta", async () => {
    const { n, p } = await personaQueEntro();
    const cuenta = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
    await consultar(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, 'revisor', now() - interval '1 minute', 'talento', 'piso')",
      [cuenta.id],
    );
    const { direccion } = (await (
      await n.pedir("/api/equipo/segundo-paso/app", { method: "POST" })
    ).json()) as { direccion: string };
    const secreto = deBase32(new URL(direccion).searchParams.get("secret") ?? "");
    const ahora = pasoDe(Date.now());
    const validos = new Set([-1, 0, 1, 2].map((d) => codigoDelPaso(secreto, ahora + d)));
    // Cien códigos equivocados seguidos, como un ataque a ciegas.
    let intentos = 0;
    for (let i = 0; intentos < 100; i++) {
      const codigo = String(i).padStart(6, "0");
      if (validos.has(codigo)) continue;
      intentos++;
      const mandar = () =>
        n.pedir("/api/equipo/segundo-paso", {
          method: "POST",
          body: JSON.stringify({ codigo }),
        });
      let r = await mandar();
      if (r.status === 401) {
        // Al llegar al tope se cerró la sesión que los mandó (RF-NEG-15). El
        // ataque sigue desde otra: el tope es de la cuenta, no de la sesión.
        await n.entrar(google, p);
        r = await mandar();
      }
      // Equivocado (400) o, pasado el tope, bloqueado (429).
      expect([400, 429]).toContain(r.status);
    }
    // Después de cien fallos seguidos, el código bueno ya no debería abrir la cola.
    const r = await n.pedir("/api/equipo/segundo-paso", {
      method: "POST",
      body: JSON.stringify({ codigo: codigoDelPaso(secreto, pasoDe(Date.now())) }),
    });
    // Pasadas las horas de su entrada con Google, que abre la cola sin el código (R50).
    await consultar(ENVEJECER_SESIONES);
    const cola = await n.pedir("/api/equipo/talento/revisiones");
    expect(r.status).toBe(429);
    // Sin el segundo paso, la cola responde que no existe (R13, decisión 6).
    expect(cola.status).toBe(404);
  });
});

const anonimo = () => new Navegador(s.app);
