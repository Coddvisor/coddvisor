// Lo que comparten las pruebas de «Equipo de Coddvisor» y de su invitación (R44 de Talento, RF-TAL-52): entrar como
// alguien del equipo con su app de códigos, dar un código nuevo cada vez, invitar por su ruta y aceptar. Todo pasa
// por el servidor de verdad; lo que en la vida real es una migración o el paso de los días lo hacen las rutas
// /__prueba de servidor.ts.
import type { InvitacionAlEquipoHecha } from "@coddvisor/identidad/contratos";
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { type Browser, expect, type Page } from "@playwright/test";
import {
  alServidor,
  api,
  entrarComo as entrarConPerfil,
  otraPagina,
  type Perfil,
  perfilDe,
} from "./escenario.ts";
import type { PERSONAS } from "./personas.ts";

type Persona = (typeof PERSONAS)[keyof typeof PERSONAS];
export type RolDelEquipo = "solo_cifras" | "revisor" | "administrador";

/** Un tope que no estorba, salvo en la prueba del tope. */
const SIN_ESTORBAR = 1000;
/** El de fábrica, para que otro archivo encuentre la base como nace. */
const DE_FABRICA = 10;

/** Quien administra ya puede sumar gente: lo que encenderá la solicitud 4 de R44. */
export const encender = (porDia = SIN_ESTORBAR) =>
  alServidor("/__prueba/equipo-que-invita", { enciende: true, porDia });
/** Como nace: nadie puede sumar gente. */
export const apagar = () =>
  alServidor("/__prueba/equipo-que-invita", { enciende: false, porDia: DE_FABRICA });

/** Un correo que nadie más usa. No tiene alta: la cuenta solo puede nacer con su invitación. */
export const correoNuevo = (nombre = "lucia") => `${nombre}-${crypto.randomUUID()}@example.com`;

/** El Google de un correo cualquiera, para quien no está en personas.ts. */
export const googleDe = (correo: string, nombre: string): Perfil => ({
  sub: `sub-${crypto.randomUUID()}`,
  email: correo,
  email_verified: true,
  name: nombre,
});

/** El código que muestra ahora la app con esa clave, o el que mostrará en tantos pasos de 30 segundos. */
export const codigoDe = (clave: string, masTarde = 0) =>
  codigoDelPaso(deBase32(clave), pasoDe(Date.now()) + masTarde);

/** Prepara la app de códigos y da el primero, por las rutas de la cuenta o del equipo. Devuelve su clave. */
export async function conSuApp(
  page: Page,
  ruta: "/api/cuenta/segundo-paso" | "/api/equipo/segundo-paso",
): Promise<string> {
  const app = await api<{ direccion: string }>(page, `${ruta}/app`, "POST");
  expect(app.estado, JSON.stringify(app.datos)).toBe(201);
  const clave = new URL(app.datos.direccion).searchParams.get("secret") ?? "";
  const dado = await api(page, ruta, "POST", { codigo: codigoDe(clave) });
  expect(dado.estado, JSON.stringify(dado.datos)).toBe(204);
  return clave;
}

export interface Administra {
  readonly page: Page;
  readonly correo: string;
  /** Un código que todavía sirve: cada uno vale una sola vez. */
  codigo(masTarde?: number): Promise<string>;
}

/**
 * Entra como alguien del equipo que administra, con el código ya dado en esta sesión. De fábrica su app ya da accesos;
 * con `appNueva`, todavía no (RF-NEG-15).
 */
export async function administra(
  page: Page,
  persona: Persona,
  { appNueva = false } = {},
): Promise<Administra> {
  const { correo } = persona;
  await entrarConPerfil(page, perfilDe(persona));
  await alServidor("/__prueba/equipo", { correo, rol: "administrador" });
  const clave = await conSuApp(page, "/api/equipo/segundo-paso");
  if (!appNueva) await alServidor("/__prueba/app-que-vale", { correo });
  return {
    page,
    correo,
    codigo: async (masTarde) => {
      await alServidor("/__prueba/otro-codigo", { correo });
      return codigoDe(clave, masTarde);
    },
  };
}

export interface Invitada {
  readonly id: string;
  readonly envio: number;
  readonly nombre: string;
  readonly correo: string;
  readonly enlace: string;
}

/** Quien administra invita por su ruta. */
export async function invitar(
  quien: Administra,
  { nombre = "Lucía Ramos", correo = correoNuevo(), rol = "revisor" as RolDelEquipo } = {},
): Promise<Invitada> {
  const r = await api<InvitacionAlEquipoHecha>(
    quien.page,
    "/api/equipo/personas/invitaciones",
    "POST",
    { opId: crypto.randomUUID(), correo, nombre, rol, codigo: await quien.codigo() },
  );
  expect(r.estado, JSON.stringify(r.datos)).toBe(201);
  return { id: r.datos.id, envio: r.datos.envio, nombre, correo, enlace: r.datos.enlace ?? "" };
}

/** La misma invitación con un enlace nuevo: el anterior deja de servir. */
export async function enviarOtraVez(quien: Administra, i: Invitada): Promise<Invitada> {
  const r = await api<InvitacionAlEquipoHecha>(
    quien.page,
    `/api/equipo/personas/invitaciones/${i.id}/reenviar`,
    "POST",
    { opId: crypto.randomUUID(), envio: i.envio, codigo: await quien.codigo() },
  );
  expect(r.estado, JSON.stringify(r.datos)).toBe(200);
  return { ...i, envio: r.datos.envio, enlace: r.datos.enlace ?? "" };
}

export async function cancelar(quien: Administra, i: Invitada): Promise<void> {
  const r = await api(quien.page, `/api/equipo/personas/invitaciones/${i.id}/cancelar`, "POST", {
    opId: crypto.randomUUID(),
    envio: i.envio,
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(204);
}

/** La persona invitada entra en su navegador con el Google de ese correo, prepara su app y acepta. */
export async function aceptar(browser: Browser, i: Invitada): Promise<Page> {
  const suya = await otraPagina(browser);
  await entrarConPerfil(suya, googleDe(i.correo, i.nombre));
  await conSuApp(suya, "/api/cuenta/segundo-paso");
  const r = await api(suya, "/api/equipo/invitacion/aceptar", "POST", {
    codigo: new URL(i.enlace).hash.slice(1),
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(204);
  return suya;
}

/** Suma a alguien como se suma de verdad: por su invitación. Así no es del piso, y se le puede cambiar el rol. */
export async function sumar(
  browser: Browser,
  quien: Administra,
  datos: { nombre: string; rol?: RolDelEquipo },
): Promise<Invitada & { readonly page: Page }> {
  const i = await invitar(quien, datos);
  return { ...i, page: await aceptar(browser, i) };
}

/** Su lugar de hoy en el equipo, como lo dice la lista. */
export async function lugarDe(quien: Administra, correo: string): Promise<string> {
  const r = await api<{ filas: { correo: string; lugarId: string }[] }>(
    quien.page,
    "/api/equipo/personas?limite=100",
  );
  const lugar = r.datos.filas.find((f) => f.correo === correo)?.lugarId;
  expect(lugar, `${correo} no está en la lista`).toBeDefined();
  return lugar ?? "";
}

/**
 * Cada lista de a tantas filas. Responde el servidor de verdad: solo cambia cuántas se le piden, para ver «Ver más»
 * sin sembrar decenas, o para verlas todas aunque otra prueba haya sumado gente.
 */
export async function deATantas(page: Page, limite: number): Promise<void> {
  await page.route(/\/api\/equipo\/personas(\/(invitaciones|historial))?(\?.*)?$/, (r) => {
    if (r.request().method() !== "GET") return r.fallback();
    const url = new URL(r.request().url());
    url.searchParams.set("limite", String(limite));
    return r.continue({ url: url.toString() });
  });
}

/** Lo que responde el servidor de verdad, con algo cambiado: un correo que salió, por ejemplo. */
export async function cambiando<T extends object>(
  page: Page,
  ruta: RegExp,
  metodo: "GET" | "POST",
  cambio: (respuesta: T) => object,
): Promise<void> {
  await page.route(ruta, async (r) => {
    if (r.request().method() !== metodo) return r.fallback();
    const respuesta = await r.fetch();
    if (!respuesta.ok()) return r.fulfill({ response: respuesta });
    await r.fulfill({ response: respuesta, json: cambio((await respuesta.json()) as T) });
  });
}
