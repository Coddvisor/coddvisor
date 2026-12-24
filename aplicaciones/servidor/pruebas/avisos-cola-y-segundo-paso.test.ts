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
  volverAEntrar: () => Promise<Response>;
}> {
  const p = perfil();
  await comoDueno(() => permitirAlta((q, v) => s.pg.query(q, v), p.email));
  const n = new Navegador(s.app);
  await n.entrar(google, p);
  return { n, correo: p.email, volverAEntrar: () => n.entrar(google, p) };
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
async function personaDelEquipo(conSegundoPaso = true, rol = "revisor"): Promise<Navegador> {
  const { n } = await personaQueEntro();
  const cuenta = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
  await consultar(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, $2, now() - interval '1 minute', 'talento', 'piso')",
    [cuenta.id, rol],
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

// Revisión adversaria de R2: cada prueba de abajo falla con el código de 74592b0.
describe("empleo: el aviso pausado, la cola y el segundo paso", () => {
  async function pausado() {
    const g = await negocioQuePublica();
    const id = await guardar(g);
    expect((await publicar(g, id)).status).toBe(200);
    await aprobarPrimero(g);
    consulta.poner(g.ruc, "no_habido");
    expect((await publicar(g, await guardar(g))).status).toBe(422);
    const [f] = await consultar<{ situacion: string }>(
      "select situacion from empleo.aviso where id = $1",
      [id],
    );
    expect(f?.situacion).toBe("pausado");
    return { g, id };
  }
  const cambiar = async (g: Negocio, id: string, sueldo: string) => {
    const { version } = (await (await g.n.pedir(`/api/talento/avisos/${id}`)).json()) as {
      version: number;
    };
    return g.n.pedir(`/api/talento/avisos/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        version,
        opId: crypto.randomUUID(),
        establecimientoId: g.localId,
        oficio: "cocina",
        puesto: "Otro puesto",
        tareas: "Otra cosa.",
        pideExperiencia: false,
        opciones: [opcion({ sueldo })],
      }),
    });
  };

  it("RF-TAL-03: un aviso pausado no se cambia, como uno publicado", async () => {
    const { g, id } = await pausado();
    expect((await cambiar(g, id, "10.00")).status).toBe(409);
  });

  it("RF-TAL-03: un aviso pausado y cambiado bajo el mínimo no vuelve a publicarse sin revisar el mínimo", async () => {
    const { g, id } = await pausado();
    // Pausado no se cambia; al volver a publicarse sale lo que ya estaba publicado.
    expect((await cambiar(g, id, "10.00")).status).toBe(409);
    consulta.poner(g.ruc, "activo_y_habido");
    const r = await publicar(g, id);
    const privado = (await (await g.n.pedir(`/api/talento/avisos/${id}`)).json()) as {
      situacion: string;
      puesto: string;
    };
    const ficha = (await (await anonimo().pedir(`/api/talento/publico/avisos/${id}`)).json()) as {
      puesto: string;
    };
    // Lo público y lo privado dicen lo mismo, con el sueldo que se publicó.
    expect({ estado: r.status, situacion: privado.situacion, publico: ficha.puesto }).toEqual({
      estado: 200,
      situacion: "publicado",
      publico: privado.puesto,
    });
  });

  it("RF-TAL-06: un aviso cerrado mientras espera la revisión se vuelve a publicar sin error del servidor", async () => {
    const g = await negocioQuePublica();
    const id = await guardar(g);
    expect((await publicar(g, id)).status).toBe(200);
    const cerrado = await g.n.pedir(`/api/talento/avisos/${id}/cerrar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "termino", desde: "en_revision" }),
    });
    expect(cerrado.status).toBe(200);
    const r = await publicar(g, id);
    expect(r.status, await r.clone().text()).toBe(200);
  });

  it("RF-TAL-06: aprobar un caso cuyo aviso ya se cerró no deja aprobado al negocio", async () => {
    const g = await negocioQuePublica();
    const a = await guardar(g);
    await publicar(g, a);
    await g.n.pedir(`/api/talento/avisos/${a}/cerrar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "termino", desde: "en_revision" }),
    });
    await aprobarPrimero(g);
    const b = await guardar(g, [opcion()], "Nunca revisado");
    expect(await (await publicar(g, b)).json()).toEqual({ id: b, situacion: "en_revision" });
  });

  it("RF-TAL-06: el segundo paso deja de aceptar códigos tras muchos intentos fallidos", async () => {
    const { n, volverAEntrar } = await personaQueEntro();
    const cuenta = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
    await consultar(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, 'revisor', now() - interval '1 minute', 'talento', 'piso')",
      [cuenta.id],
    );
    const { direccion } = (await (
      await n.pedir("/api/equipo/segundo-paso/app", { method: "POST" })
    ).json()) as { direccion: string };
    const secreto = deBase32(new URL(direccion).searchParams.get("secret") ?? "");
    const bueno = codigoDelPaso(secreto, pasoDe(Date.now()));
    for (let i = 0; i < 30; i++) {
      const malo = String((Number(bueno) + 1 + i) % 1_000_000).padStart(6, "0");
      await n.pedir("/api/equipo/segundo-paso", {
        method: "POST",
        body: JSON.stringify({ codigo: malo }),
      });
    }
    // La sesión que los mandó se cerró (RF-NEG-15): con otra, el código bueno tampoco vale.
    await volverAEntrar();
    const r = await n.pedir("/api/equipo/segundo-paso", {
      method: "POST",
      body: JSON.stringify({ codigo: bueno }),
    });
    expect(r.status).toBe(429);
  });
});

// F1 de la revisión de privacidad de R12: el menú ofrecía «Revisión de avisos» a cualquier cuenta que abriera
// /equipo, porque la web no tenía cómo saber quién puede revisar.
describe("RF-TAL-06: la cuenta dice qué partes del equipo tiene en este sistema", () => {
  const cuentaDe = async (n: Navegador) =>
    (await (await n.pedir("/api/cuenta")).json()) as { id: string; partesDelEquipo: string[] };
  const darAcceso = (cuenta: string, rol: string, sistema: string) =>
    consultar(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, $2, now() - interval '1 minute', $3, 'piso')",
      [cuenta, rol, sistema],
    );
  const conRol = async (rol: string) => {
    const { n } = await personaQueEntro();
    const { id } = await cuentaDe(n);
    await darAcceso(id, rol, "talento");
    return n;
  };

  it("RF-TAL-06: quien no es del equipo no tiene ninguna parte, y un revisor tiene la cola aun sin su segundo paso", async () => {
    const { n } = await personaQueEntro();
    const antes = await cuentaDe(n);
    expect(antes.partesDelEquipo).toEqual([]);
    await darAcceso(antes.id, "revisor", "talento");
    expect((await cuentaDe(n)).partesDelEquipo).toEqual(["cifras", "cola"]);
  });

  it("RF-TAL-06: el rol de solo cifras no trae la cola", async () => {
    expect((await cuentaDe(await conRol("solo_cifras"))).partesDelEquipo).toEqual(["cifras"]);
  });

  it("RF-TAL-06: una parte que ya venció no cuenta", async () => {
    // El rol y sus partes, en una sola sentencia: la base no deja confirmar un rol sin partes.
    await consultar(
      "with r as (insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema) values ('de_ensayo_vencida', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'talento') returning codigo) insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde, vigente_hasta) select codigo, p.parte, timestamptz '2026-12-01 00:00:00+00', p.hasta from r cross join (values ('cifras', null::timestamptz), ('cola', timestamptz '2026-12-02 00:00:00+00')) as p (parte, hasta)",
    );
    expect((await cuentaDe(await conRol("de_ensayo_vencida"))).partesDelEquipo).toEqual(["cifras"]);
  });

  it("RF-TAL-06: un acceso que solo es de otro sistema no cuenta en Talento", async () => {
    const { n } = await personaQueEntro();
    const { id } = await cuentaDe(n);
    await consultar(
      "with r as (insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema) values ('de_ensayo_menu', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'sistema') returning codigo) insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) select codigo, 'cola', timestamptz '2026-12-01 00:00:00+00' from r",
    );
    await darAcceso(id, "de_ensayo_menu", "sistema");
    expect((await cuentaDe(n)).partesDelEquipo).toEqual([]);
  });
});

// La regla de qué vale hoy está escrita dos veces: en identidad.equipo_puede, que abre la cola, y en
// identidad.mis_partes_del_equipo, que ofrece la pestaña. Si una cambia sola, esta prueba falla.
describe("RF-TAL-06: la pestaña se ofrece justo cuando la cola abre", () => {
  it("RF-TAL-06: acceso, rol, parte y sistema que dejan de valer cierran la cola y quitan la pestaña", async () => {
    await consultar(
      "with r as (insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema) values ('de_ensayo_estados', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'talento') returning codigo) insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) select codigo, 'cola', timestamptz '2026-12-01 00:00:00+00' from r",
    );
    const n = await personaDelEquipo(true, "de_ensayo_estados");
    const { id } = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
    const ahora = async () => ({
      pestana: (
        (await (await n.pedir("/api/cuenta")).json()) as { partesDelEquipo: string[] }
      ).partesDelEquipo.includes("cola"),
      cola: (await n.pedir("/api/equipo/talento/revisiones")).status === 200,
    });
    expect(await ahora()).toEqual({ pestana: true, cola: true });

    const filas = {
      acceso: ["control.equipo_coddvisor", `cuenta_id = '${id}'`],
      rol: ["control.rol_del_equipo", "codigo = 'de_ensayo_estados'"],
      parte: ["control.parte_del_rol_del_equipo", "rol_codigo = 'de_ensayo_estados'"],
      sistema: ["control.sistema_del_equipo", "codigo = 'talento'"],
    } as const;
    const inactiva = ["estado = 'inactivo'", "estado = 'activo'"] as const;
    const vencida = [
      "vigente_hasta = now() - interval '1 second'",
      "vigente_hasta = null",
    ] as const;
    const casos = [
      ["acceso", inactiva],
      ["acceso", vencida],
      ["rol", inactiva],
      ["rol", vencida],
      ["parte", inactiva],
      ["parte", vencida],
      ["sistema", inactiva],
    ] as const;
    for (const [cual, [mal, bien]] of casos) {
      const [tabla, donde] = filas[cual];
      await consultar(`update ${tabla} set ${mal} where ${donde}`);
      expect(await ahora(), `${cual}: ${mal}`).toEqual({ pestana: false, cola: false });
      await consultar(`update ${tabla} set ${bien} where ${donde}`);
    }
    expect(await ahora()).toEqual({ pestana: true, cola: true });
  });
});
