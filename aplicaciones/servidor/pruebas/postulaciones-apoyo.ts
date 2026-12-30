// Lo que comparten las pruebas de las postulaciones de Talento (R3), sobre
// PGlite o sobre la imagen de Supabase: personas que entran por el Google
// falso, negocios del Perú con su aviso visible (aprobado por una persona del
// equipo con su segundo paso), el perfil completo y postular, todo por las
// rutas del servidor. Lo único que va directo a la base es lo que hace el
// equipo fuera del servidor: el alta permitida y quién es del equipo.
import { MIRAR_RAZONES_SOCIALES } from "@coddvisor/base/pruebas";
import type { PerfilParaGuardar } from "@coddvisor/empleo/contratos";
import type { GoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import {
  codigoDelPaso,
  deBase32,
  ENCABEZADO_DE_LA_CUENTA,
  ENCABEZADO_DEL_NEGOCIO,
  pasoDe,
} from "@coddvisor/identidad/servidor";
import { consultaFalsaDelRuc, rucDePrueba } from "@coddvisor/pais-pe";
import type { PGlite } from "@electric-sql/pglite";
import { expect } from "vitest";
import type { DependenciasDelServidor } from "../src/app.ts";
import {
  Navegador,
  negocioEnPeru,
  perfil,
  permitirAlta,
  type QuienAtiende,
  type Servidor,
  servidorEnPGlite,
} from "./apoyo.ts";

export interface Escenario {
  /** Quien atiende: la app en Node o el motor de Supabase (motor/motor.ts). */
  readonly app: QuienAtiende;
  readonly google: GoogleFalso;
  /** Corre SQL como el dueño de la base y devuelve las filas. */
  readonly dueno: <T>(sql: string, params?: unknown[]) => Promise<T[]>;
}

/**
 * La app sobre PGlite como escenario. Con la consulta falsa del RUC, salvo que
 * se pidan las de verdad (el padrón).
 */
export async function escenarioEnPGlite(
  google: GoogleFalso,
  extra: Pick<DependenciasDelServidor, "ahora" | "frenoDeReportes" | "frenoDeVistas" | "correo"> & {
    consultasDeVerdad?: boolean;
    entorno?: Parameters<typeof servidorEnPGlite>[0] extends infer P
      ? P extends { entorno?: infer E }
        ? E
        : never
      : never;
  } = {},
): Promise<Escenario & { s: Servidor & { pg: PGlite } }> {
  const { consultasDeVerdad, ...resto } = extra;
  const s = await servidorEnPGlite(
    consultasDeVerdad ? resto : { consultas: { PE: consultaFalsaDelRuc() }, ...resto },
  );
  const dueno = async <T>(sql: string, params: unknown[] = []): Promise<T[]> => {
    await s.pg.exec("reset role");
    try {
      return (await s.pg.query<T>(sql, params)).rows;
    } finally {
      await s.pg.exec("set role coddvisor_autenticacion");
    }
  };
  return { app: s.app, google, dueno, s };
}

export interface Persona {
  readonly n: Navegador;
  readonly cuenta: string;
}

export interface Negocio extends Persona {
  readonly negocioId: string;
  readonly localId: string;
  /** El RUC de prueba con que se abrió, propio de este negocio. */
  readonly ruc?: string;
}

export const problema = async (r: Response) =>
  (await r.json()) as { clave: string; detalle?: string[] };

/** Una persona que entró con Google. */
export async function entrar(e: Escenario): Promise<Persona> {
  const p = perfil();
  await permitirAlta((q, v) => e.dueno(q, v), p.email);
  const n = new Navegador(e.app);
  await n.entrar(e.google, p);
  const yo = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
  return { n, cuenta: yo.id };
}

/** Una persona entra, registra su negocio del Perú y queda con él activo. */
export async function negocio(
  e: Escenario,
  familia: Parameters<typeof rucDePrueba>[0] = "activo",
): Promise<Negocio> {
  const persona = await entrar(e);
  // Un RUC, un negocio (R10): cada negocio de prueba con el suyo.
  const ruc = rucDePrueba(familia);
  const r = await persona.n.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioEnPeru(ruc)),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  const { negocioId } = (await r.json()) as { negocioId: string };
  const { locales } = (await (await persona.n.pedir("/api/negocio")).json()) as {
    locales: { id: string }[];
  };
  return { ...persona, negocioId, localId: locales[0]?.id ?? "", ruc };
}

/** Suma a la cuenta como integrante del negocio, con un rol de fábrica, y lo deja activo en su sesión. */
export async function integrante(e: Escenario, g: Negocio, rol: string): Promise<Negocio> {
  const persona = await entrar(e);
  const membresia = crypto.randomUUID();
  await e.dueno(
    "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
    [g.negocioId, membresia, persona.cuenta],
  );
  await e.dueno(
    "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, $2, $3, $4)",
    [g.negocioId, crypto.randomUUID(), membresia, rol],
  );
  const elegir = await persona.n.pedir("/api/sesion/negocio", {
    method: "POST",
    body: JSON.stringify({ negocioId: g.negocioId }),
  });
  expect(elegir.status).toBe(200);
  return { ...persona, negocioId: g.negocioId, localId: g.localId };
}

const equipos = new WeakMap<Escenario, Navegador>();

/** Una persona del equipo de Coddvisor con su segundo paso dado, una por escenario. */
export async function equipo(e: Escenario): Promise<Navegador> {
  const hecho = equipos.get(e);
  if (hecho) return hecho;
  const { n, cuenta } = await entrar(e);
  // Algunas pruebas corren sobre una base migrada solo hasta una migración vieja (R11), antes de que existan sistema y origen.
  const [{ n: conSistema = 0 } = { n: 0 }] = await e.dueno<{ n: number }>(
    "select count(*)::int as n from information_schema.columns where table_schema = 'control' and table_name = 'equipo_coddvisor' and column_name = 'sistema'",
  );
  await e.dueno(
    conSistema
      ? "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, 'revisor', now() - interval '1 minute', 'talento', 'piso')"
      : "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde) values (nucleo.uuid_nuevo(), $1, 'revisor', now() - interval '1 minute')",
    [cuenta],
  );
  const anotada = await n.pedir("/api/equipo/segundo-paso/app", { method: "POST" });
  expect(anotada.status).toBe(201);
  const { direccion } = (await anotada.json()) as { direccion: string };
  const secreto = deBase32(new URL(direccion).searchParams.get("secret") ?? "");
  const r = await n.pedir("/api/equipo/segundo-paso", {
    method: "POST",
    body: JSON.stringify({ codigo: codigoDelPaso(secreto, pasoDe(Date.now())) }),
  });
  expect(r.status).toBe(204);
  equipos.set(e, n);
  return n;
}

/** Un aviso del negocio, guardado y enviado a publicar. El primero espera al equipo. */
export async function avisoEnviado(
  g: Negocio,
  { pideExperiencia = false, sueldo = "1300.00" } = {},
): Promise<{ id: string; situacion: string }> {
  const id = crypto.randomUUID();
  const guardado = await g.n.pedir("/api/talento/avisos", {
    method: "POST",
    body: JSON.stringify({
      id,
      opId: crypto.randomUUID(),
      establecimientoId: g.localId,
      oficio: "cocina",
      puesto: "Ayudante de cocina",
      tareas: "Picar, lavar y ordenar la cocina.",
      pideExperiencia,
      opciones: [{ sueldo, unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 }],
    }),
  });
  expect(guardado.status, await guardado.clone().text()).toBe(201);
  const publicado = await g.n.pedir(`/api/talento/avisos/${id}/publicar`, {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID() }),
  });
  expect(publicado.status, await publicado.clone().text()).toBe(200);
  return { id, situacion: ((await publicado.json()) as { situacion: string }).situacion };
}

/** Un aviso del negocio, publicado y, si es el primero, aprobado por el equipo: visible. */
export async function avisoVisible(
  e: Escenario,
  g: Negocio,
  pedido: { pideExperiencia?: boolean; sueldo?: string } = {},
): Promise<string> {
  const { id, situacion } = await avisoEnviado(g, pedido);
  if (situacion === "en_revision") {
    await e.dueno(MIRAR_RAZONES_SOCIALES);
    const n = await equipo(e);
    const cola = (await (await n.pedir("/api/equipo/talento/revisiones")).json()) as {
      casos: { id: string }[];
    };
    for (const caso of cola.casos) {
      const r = await n.pedir(`/api/equipo/talento/revisiones/${caso.id}/resolver`, {
        method: "POST",
        body: JSON.stringify({ decision: "aprobar" }),
      });
      expect(r.status).toBe(200);
    }
  }
  return id;
}

/** Lo que la ficha pública da para postular: la opción y la versión que se muestra. */
export async function fichaDe(
  e: Escenario,
  aviso: string,
): Promise<{ opcionId: string; numeroDeVersion: number }> {
  const r = await new Navegador(e.app).pedir(`/api/talento/publico/avisos/${aviso}`);
  expect(r.status).toBe(200);
  const f = (await r.json()) as { numeroDeVersion: number; opciones: { id: string }[] };
  return { opcionId: f.opciones[0]?.id ?? "", numeroDeVersion: f.numeroDeVersion };
}

/** El número del consentimiento que se pide hoy, de los catálogos públicos. */
export async function consentimientoVigente(e: Escenario): Promise<number> {
  const r = await new Navegador(e.app).pedir("/api/talento/publico/catalogos");
  const c = (await r.json()) as { consentimiento: { numero: number } | null };
  return c.consentimiento?.numero ?? 0;
}

export const PERFIL_COMPLETO = {
  nombre: "Lucía Ramos",
  fechaNacimiento: "1998-04-12",
  distrito: "San Juan de Lurigancho",
  celular: "987654321",
  presentacion: "Trabajé dos años en una pollería.",
  oficios: ["cocina", "limpieza"],
  experiencia: "Dos años en cocina.",
};

/** Lo que se puede mandar al guardar: los siete datos de siempre y lo que se elige (RF-TAL-53). */
export type DatosDelPerfil = Partial<Omit<PerfilParaGuardar, "opId" | "version">>;

/** Guarda el perfil de la persona y devuelve la respuesta. */
export function guardarPerfil(
  p: Persona,
  datos: DatosDelPerfil = PERFIL_COMPLETO,
  version: number | null = null,
  opId: string = crypto.randomUUID(),
): Promise<Response> {
  return p.n.pedir("/api/talento/perfil", {
    method: "PUT",
    body: JSON.stringify({
      opId,
      version,
      nombre: null,
      fechaNacimiento: null,
      distrito: null,
      celular: null,
      presentacion: null,
      oficios: [],
      experiencia: null,
      ...datos,
    }),
  });
}

/** Una persona que entró y completó su perfil. */
export async function personaConPerfil(
  e: Escenario,
  datos: DatosDelPerfil = PERFIL_COMPLETO,
): Promise<Persona> {
  const p = await entrar(e);
  const r = await guardarPerfil(p, { ...PERFIL_COMPLETO, ...datos });
  expect(r.status, await r.clone().text()).toBe(200);
  return p;
}

/** Postula a la primera opción del aviso, con la versión y el consentimiento vigentes. */
export async function postular(
  e: Escenario,
  p: Persona,
  aviso: string,
  opId: string = crypto.randomUUID(),
): Promise<Response> {
  const { opcionId, numeroDeVersion } = await fichaDe(e, aviso);
  return p.n.pedir("/api/talento/postulaciones", {
    method: "POST",
    body: JSON.stringify({
      opId,
      opcionId,
      numeroDeVersion,
      consentimiento: await consentimientoVigente(e),
    }),
  });
}

/** Postula y devuelve el id de la postulación. */
export async function postulada(e: Escenario, p: Persona, aviso: string): Promise<string> {
  const r = await postular(e, p, aviso);
  expect(r.status, await r.clone().text()).toBe(201);
  return ((await r.json()) as { id: string }).id;
}

/** El negocio lee una postulación (un POST con su op_id): gasta una lectura del día. */
export const leer = (g: Persona, id: string, opId: string = crypto.randomUUID()) =>
  g.n.pedir(`/api/talento/negocio/postulaciones/${id}/leer`, {
    method: "POST",
    body: JSON.stringify({ opId }),
  });

/** La entrevista que vio quien responde, con su versión (RF-TAL-14). */
export interface EntrevistaVista {
  readonly id: string;
  readonly version: number;
}

/** El negocio responde con un toque, sobre la versión que leyó y la entrevista que vio (ninguna, si no se dice). */
export const responder = (
  g: Persona,
  id: string,
  toque: string,
  version: number,
  motivo: string | null = null,
  opId: string = crypto.randomUUID(),
  entrevista: EntrevistaVista | null = null,
) =>
  g.n.pedir(`/api/talento/negocio/postulaciones/${id}/toques`, {
    method: "POST",
    body: JSON.stringify({ opId, toque, motivo, version, entrevista }),
  });

/** El negocio cierra un aviso, porque terminó o para corregirlo, desde la situación que vio (RF-TAL-23). */
export const cerrarAviso = (
  g: Persona,
  aviso: string,
  {
    motivo = "termino",
    desde = "publicado",
    opId = crypto.randomUUID() as string,
  }: { motivo?: string; desde?: string; opId?: string } = {},
) =>
  g.n.pedir(`/api/talento/avisos/${aviso}/cerrar`, {
    method: "POST",
    body: JSON.stringify({ opId, motivo, desde }),
  });

/** La persona retira su postulación desde lo que vio. */
export const retirarPostulacion = (p: Persona, id: string, desde = "enviada") =>
  p.n.pedir(`/api/talento/mis-postulaciones/${id}/retirar`, {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID(), desde }),
  });

/** El equipo retira el aviso del caso, por su ruta. */
export const resolverRetiro = async (e: Escenario, caso: string): Promise<Response> =>
  (await equipo(e)).pedir(`/api/equipo/talento/revisiones/${caso}/resolver`, {
    method: "POST",
    body: JSON.stringify({ decision: "rechazar", motivo: "no_es_un_trabajo" }),
  });

/** Alguien sin cuenta reporta el aviso y el equipo lo retira. Devuelve la respuesta del retiro. */
export const retirarAviso = async (e: Escenario, aviso: string): Promise<Response> =>
  resolverRetiro(e, await reportado(e, aviso));

/** Alguien sin cuenta reporta el aviso, por su ruta. Devuelve el caso pendiente. */
export async function reportado(e: Escenario, aviso: string): Promise<string> {
  const r = await new Navegador(e.app).pedir(`/api/talento/publico/avisos/${aviso}/reportes`, {
    method: "POST",
    headers: { "cf-connecting-ip": "192.0.2.200" },
    body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "no_es_un_trabajo" }),
  });
  expect(r.status, await r.clone().text()).toBe(202);
  const [caso] = await e.dueno<{ id: string }>(
    "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'reporte' and situacion = 'pendiente'",
    [aviso],
  );
  return caso?.id ?? "";
}

/** La persona bloquea al negocio desde una postulación suya. */
export const bloquear = (p: Persona, id: string) =>
  p.n.pedir(`/api/talento/mis-postulaciones/${id}/bloquear`, {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID() }),
  });

/**
 * La única persona del negocio borra la dirección de sus locales (RF-TAL-16),
 * desde una pestaña que dice en qué cuenta y en qué negocio está: esta ruta lo exige.
 */
export const olvidarLocales = (g: Negocio, opId: string = crypto.randomUUID()) =>
  g.n.pedir("/api/negocio/locales/olvidar", {
    method: "POST",
    headers: { [ENCABEZADO_DE_LA_CUENTA]: g.cuenta, [ENCABEZADO_DEL_NEGOCIO]: g.negocioId },
    body: JSON.stringify({ opId }),
  });
