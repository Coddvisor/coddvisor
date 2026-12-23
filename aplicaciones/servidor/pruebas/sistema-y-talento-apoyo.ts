// Lo que comparten las pruebas que levantan de verdad los dos servidores,
// Talento y el sistema: la persona que nace en Talento, el negocio que se abre
// en Talento y el sistema que le da el equipo. Lo que es solo del sistema está
// en sistema-apoyo.ts, sobre la base del ERP.
//
// Una prueba que compara los dos servidores usa cada uno sobre su base: la
// persona nace aquí y llega a la del ERP con el mismo identificador
// (personaConCuenta de sistema-apoyo.ts). losDosEnLaBasePublica es solo para
// sistema-y-talento.test.ts y su carrera: lo que pasa cuando el negocio se
// abre en Talento y el sistema lo lee de la misma base.
import type { GoogleFalso, Perfil } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { expect } from "vitest";
import { crearAppDelSistema } from "../src/sistema.ts";
import { Navegador, negocioEnPeru, perfil, permitirAlta, resumen } from "./apoyo.ts";
import { type Escenario, escenarioEnPGlite } from "./postulaciones-apoyo.ts";
import {
  alSistema,
  entornoDelSistemaDePrueba,
  type NegocioDelSistema,
  type PersonaDelSistema,
} from "./sistema-apoyo.ts";

/** Los dos servidores: el escenario de cada uno, con su app. */
export interface LosDos {
  readonly talento: Escenario;
  readonly sistema: Escenario;
}

/** Talento y el sistema sobre la misma base pública en PGlite, con las dos llaves del portero puestas. */
export async function losDosEnLaBasePublica(google: GoogleFalso) {
  const talento = await escenarioEnPGlite(google);
  const entornoDelSistema = entornoDelSistemaDePrueba(talento.s.entorno);
  await talento.dueno("select portero.poner_llave_de($1, 'sistema')", [
    resumen(entornoDelSistema.GESTION_PORTERO_LLAVE),
  ]);
  const app = crearAppDelSistema({ entorno: entornoDelSistema, conexion: talento.s.conexion });
  return { talento, sistema: { app, google, dueno: talento.dueno } };
}

/** Una persona que nació en Talento. */
export interface PersonaDeTalento extends PersonaDelSistema {
  /** Su navegador en Talento, donde abre negocios. */
  readonly enTalento: Navegador;
}

/** Una persona entra a Talento por primera vez, con su alta permitida, y nace su cuenta. */
export async function personaDeTalento(talento: Escenario): Promise<PersonaDeTalento> {
  const p: Perfil = perfil();
  await permitirAlta((q, v) => talento.dueno(q, v), p.email);
  const enTalento = new Navegador(talento.app);
  await enTalento.entrar(talento.google, p);
  const yo = (await (await enTalento.pedir("/api/cuenta")).json()) as { id: string };
  return { p, cuenta: yo.id, enTalento };
}

/** La persona abre un negocio del Perú en Talento. Devuelve su id y su local. */
export async function abrirEnTalento(
  persona: PersonaDeTalento,
  nombre = "Pollería de Prueba",
): Promise<{ negocioId: string; localId: string; ruc: string }> {
  const ruc = rucDePrueba();
  const r = await persona.enTalento.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioEnPeru(ruc, nombre)),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  const { negocioId } = (await r.json()) as { negocioId: string };
  const { locales } = (await (await persona.enTalento.pedir("/api/negocio")).json()) as {
    locales: { id: string }[];
  };
  return { negocioId, localId: locales[0]?.id ?? "", ruc };
}

/** El equipo le da el sistema a un negocio abierto en Talento. */
export async function darElSistema(e: Pick<Escenario, "dueno">, negocioId: string): Promise<void> {
  await e.dueno(
    "insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde) values (gen_random_uuid(), $1, 'sistema', now() - interval '1 minute')",
    [negocioId],
  );
}

/**
 * Una dueña con su negocio, con los dos servidores sobre la misma base: lo
 * abre en Talento, el equipo le da el sistema, y ella entra al sistema y lo
 * elige (ahí recibe lo de fábrica).
 */
export async function negocioDeLosDos(e: LosDos): Promise<NegocioDelSistema & PersonaDeTalento> {
  const persona = await personaDeTalento(e.talento);
  const abierto = await abrirEnTalento(persona);
  await darElSistema(e.talento, abierto.negocioId);
  const n = await alSistema(e.sistema, persona);
  const r = await n.elegir(abierto.negocioId);
  expect(r.status, await r.clone().text()).toBe(200);
  return { ...persona, ...abierto, n };
}
