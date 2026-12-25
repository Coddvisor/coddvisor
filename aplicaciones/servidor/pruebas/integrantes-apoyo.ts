// Lo que comparten las pruebas de integrantes (Talento R6, RF-TAL-18), sobre
// PGlite o sobre la imagen de Supabase: la dueña da su segundo paso, sube de
// plan, suma un local e invita; la persona invitada entra con Google (el alta
// la da la invitación) y acepta. Todo por las rutas del servidor; lo único que
// va directo a la base es el plan, que lo pone quien cobra.
import { appQueVale } from "@coddvisor/base/pruebas";
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { expect } from "vitest";
import { Navegador, perfil } from "./apoyo.ts";
import type { Escenario, Negocio, Persona } from "./postulaciones-apoyo.ts";

const yaConPaso = new WeakSet<Navegador>();

/**
 * Anota la app de códigos de la persona y da su segundo paso en esta sesión.
 * La app queda en espera: todavía no da accesos (RF-NEG-15). Devuelve el código que dio.
 */
export async function anotarApp(n: Navegador): Promise<string> {
  const anotada = await n.pedir("/api/cuenta/segundo-paso/app", { method: "POST" });
  expect(anotada.status, await anotada.clone().text()).toBe(201);
  const { direccion } = (await anotada.json()) as { direccion: string };
  const secreto = deBase32(new URL(direccion).searchParams.get("secret") ?? "");
  const codigo = codigoDelPaso(secreto, pasoDe(Date.now()));
  const r = await n.pedir("/api/cuenta/segundo-paso", {
    method: "POST",
    body: JSON.stringify({ codigo }),
  });
  expect(r.status, await r.clone().text()).toBe(204);
  return codigo;
}

/**
 * La persona tiene su app de códigos desde hace semanas, ya vale para dar
 * accesos, y dio su segundo paso en esta sesión.
 */
export async function darSegundoPaso(e: Pick<Escenario, "dueno">, n: Navegador): Promise<void> {
  if (yaConPaso.has(n)) return;
  await anotarApp(n);
  const yo = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
  await e.dueno(appQueVale(yo.id));
  yaConPaso.add(n);
}

/** El negocio pasa a un plan con más integrantes. Lo hace quien cobra, fuera del servidor. */
export async function conPlan(e: Escenario, g: Negocio, plan = "varias_sedes"): Promise<void> {
  await e.dueno(
    "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), $2, now() - interval '1 minute')",
    [g.negocioId, plan],
  );
}

/** La dueña suma un local por su ruta y devuelve su id. */
export async function sumarLocal(g: Negocio, nombre = "Segundo local"): Promise<string> {
  const r = await g.n.pedir("/api/negocio/locales", {
    method: "POST",
    body: JSON.stringify({
      opId: crypto.randomUUID(),
      nombre,
      direccion: "Avenida Siempre Viva 100",
      distrito: "Ate",
      zonaHoraria: "America/Lima",
    }),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  return ((await r.json()) as { id: string }).id;
}

/** La dueña invita un correo con un rol (y su local, si lo pide). */
export function invitar(
  g: Persona,
  correo: string,
  rol: string,
  localId: string | null,
  opId: string = crypto.randomUUID(),
): Promise<Response> {
  return g.n.pedir("/api/negocio/invitaciones", {
    method: "POST",
    body: JSON.stringify({ opId, correo, rol, localId }),
  });
}

/** El código que lleva el enlace, después de «#». */
export const codigoDelEnlace = (enlace: string) => new URL(enlace).hash.slice(1);

/**
 * Una persona invitada con un rol: la dueña la invita, ella entra con Google
 * con ese correo (sin otra alta), acepta y queda con el negocio activo.
 */
export async function invitada(
  e: Escenario,
  g: Negocio,
  rol: string,
  localId: string | null,
): Promise<Negocio & { membresiaId: string }> {
  await darSegundoPaso(e, g.n);
  const p = perfil();
  const r = await invitar(g, p.email, rol, localId);
  expect(r.status, await r.clone().text()).toBe(201);
  const { enlace } = (await r.json()) as { enlace: string };
  const n = new Navegador(e.app);
  await n.entrar(e.google, p);
  const yo = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
  const aceptada = await n.pedir("/api/invitaciones/aceptar", {
    method: "POST",
    body: JSON.stringify({ codigo: codigoDelEnlace(enlace) }),
  });
  expect(aceptada.status, await aceptada.clone().text()).toBe(200);
  const lista = (await (await g.n.pedir("/api/negocio/integrantes")).json()) as {
    integrantes: { id: string; cuentaId: string }[];
  };
  const membresiaId = lista.integrantes.find((i) => i.cuentaId === yo.id)?.id ?? "";
  return { n, cuenta: yo.id, negocioId: g.negocioId, localId: g.localId, membresiaId };
}

/** La versión de hoy de una membresía, como la ve la dueña en su lista. */
export async function versionDe(g: Persona, membresiaId: string): Promise<number> {
  const lista = (await (await g.n.pedir("/api/negocio/integrantes")).json()) as {
    integrantes: { id: string; version: number }[];
  };
  return lista.integrantes.find((i) => i.id === membresiaId)?.version ?? -1;
}

/** La dueña cambia la situación de un integrante: suspender, reactivar o dar de baja. */
export async function cambiarSituacion(
  g: Persona,
  membresiaId: string,
  accion: "suspender" | "reactivar" | "dar-de-baja",
  version?: number,
): Promise<Response> {
  return g.n.pedir(`/api/negocio/integrantes/${membresiaId}/${accion}`, {
    method: "POST",
    body: JSON.stringify({
      opId: crypto.randomUUID(),
      version: version ?? (await versionDe(g, membresiaId)),
    }),
  });
}
