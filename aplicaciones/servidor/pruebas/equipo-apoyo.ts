// Lo que comparten las pruebas de «El equipo se invita desde el panel» (R44 de
// Talento, RF-TAL-52) por las rutas del servidor y por sus trabajos: la app sobre
// PGlite con el reloj en la mano, quien administra con su app que ya vale, y la parte
// que suma gente encendida, que de fábrica no tiene ningún rol.
import { appQueVale } from "@coddvisor/base/pruebas";
import type { GoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { type BaseDeLaApp, codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { expect } from "vitest";
import type { DependenciasDelServidor } from "../src/app.ts";
import { entornoDePrueba, Navegador, perfil, permitirAlta } from "./apoyo.ts";
import { escenarioEnPGlite } from "./postulaciones-apoyo.ts";

export type EscenarioDelEquipo = Awaited<ReturnType<typeof escenarioDelEquipo>>;

/** La app con el equipo encendido y un reloj que solo avanza cuando se pide un código. */
export async function escenarioDelEquipo(
  google: GoogleFalso,
  extra: Pick<DependenciasDelServidor, "correo"> & { encendido?: boolean } = {},
) {
  const reloj = { ahora: Date.now() };
  const { encendido = true, ...resto } = extra;
  const e = await escenarioEnPGlite(google, {
    entorno: { ...entornoDePrueba(), TALENTO_PAIS: "PE" },
    ahora: () => reloj.ahora,
    ...resto,
  });
  if (encendido) await encender(e);
  await e.dueno(
    "update identidad.regla set valor = 1000 where clave = 'identidad.invitaciones_al_equipo_por_dia'",
  );
  return { ...e, reloj };
}

/** Enciende invitar, cambiar un rol y devolver, como lo hará la solicitud 4. */
export const encender = (e: Pick<EscenarioDelEquipo, "dueno">) =>
  e.dueno(
    "insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values ('administrador', 'sumar_al_equipo', now() - interval '1 hour') on conflict do nothing",
  );

export interface DelEquipo {
  readonly n: Navegador;
  readonly cuenta: string;
  readonly correo: string;
  /** Un código que nadie usó: pasa minuto y medio. */
  codigo(): string;
}

/** Anota la app de códigos de quien ya entró y da su primer código en esta sesión. */
export async function conSuApp(
  e: EscenarioDelEquipo,
  n: Navegador,
  prefijo: "/api/equipo" | "/api/cuenta" = "/api/cuenta",
): Promise<() => string> {
  const anotada = await n.pedir(`${prefijo}/segundo-paso/app`, { method: "POST" });
  expect(anotada.status, await anotada.clone().text()).toBe(201);
  const { direccion } = (await anotada.json()) as { direccion: string };
  const secreto = deBase32(new URL(direccion).searchParams.get("secret") ?? "");
  const codigo = () => {
    e.reloj.ahora += 90_000;
    return codigoDelPaso(secreto, pasoDe(e.reloj.ahora));
  };
  const r = await n.pedir(`${prefijo}/segundo-paso`, {
    method: "POST",
    body: JSON.stringify({ codigo: codigo() }),
  });
  expect(r.status, await r.clone().text()).toBe(204);
  return codigo;
}

export const idDe = async (n: Navegador): Promise<string> =>
  ((await (await n.pedir("/api/cuenta")).json()) as { id: string }).id;

/** Alguien del piso de Talento con ese rol, que entró con Google, dio su segundo paso y cuya app ya vale. */
export async function delEquipo(
  e: EscenarioDelEquipo,
  rol: "solo_cifras" | "revisor" | "administrador" = "administrador",
  nombre = "Marta Quispe",
): Promise<DelEquipo> {
  const p = perfil({ name: nombre });
  await permitirAlta((sql, params) => e.dueno(sql, params), p.email);
  const n = new Navegador(e.app);
  await n.entrar(e.google, p);
  const cuenta = await idDe(n);
  await e.dueno(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, $2, now() - interval '1 minute', 'talento', 'piso')",
    [cuenta, rol],
  );
  const codigo = await conSuApp(e, n, "/api/equipo");
  await e.dueno(appQueVale(cuenta));
  return { n, cuenta, correo: p.email, codigo };
}

/** Un correo que nadie más usa. */
export const correoNuevo = () => `lucia-${crypto.randomUUID()}@example.com`;

/** La base de los trabajos sobre PGlite: cada transacción con su rol y sin contexto. */
export const baseDeTrabajos = (e: Pick<EscenarioDelEquipo, "s">): BaseDeLaApp => ({
  async enTransaccion(fn) {
    const { pg } = e.s;
    await pg.exec("reset role");
    try {
      return await pg.transaction(async (tx) => {
        await tx.exec("set local role coddvisor_trabajos");
        return fn({
          consultar: async (q, params = []) => (await tx.query(q, [...params])).rows as never[],
        });
      });
    } finally {
      await pg.exec("set role coddvisor_autenticacion");
    }
  },
});
