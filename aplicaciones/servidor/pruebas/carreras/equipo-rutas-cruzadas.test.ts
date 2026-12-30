// Las carreras que halló la revisión adversaria de R44, solicitud 2 (RF-TAL-52, RF-NEG-15), por
// las rutas y el trabajador, en la imagen de Supabase. Ninguna depende de la suerte: cada una
// detiene a uno justo donde el otro se cruza. Todas fallaban antes de su arreglo.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { correoNuevo, type DelEquipo, delEquipo, enviarInvitacion } from "../equipo-apoyo.ts";
import {
  administraPorInvitacion,
  type EquipoEnSupabase,
  enviar,
  equipoEnSupabase,
  INVITACIONES,
  invitacionA,
  pedidoDeInvitar,
} from "./equipo-en-supabase.ts";
import { pausarAlAnotarElEnvio, transaccionDetenida } from "./pausa.ts";

let google: GoogleFalso;
let t: EquipoEnSupabase;
let marta: DelEquipo;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await equipoEnSupabase(google);
  marta = await delEquipo(t.e);
}, 300_000);
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

const TOPE_DE_CODIGOS = 5;
/** Un código que no es el bueno, distinto en cada pedido. */
const malos = (bueno: string, n: number) =>
  Array.from({ length: n }, (_, k) => String((Number(bueno) + k + 1) % 1_000_000).padStart(6, "0"));

describe("RF-TAL-52: el tope de códigos equivocados, con los pedidos a la vez", () => {
  it.each([40, 300])(
    "RF-TAL-52, RF-NEG-15: %i códigos distintos a la vez no prueban más de cinco: el bueno, al final, no invita",
    async (cuantos) => {
      const ladron = await delEquipo(t.e);
      const bueno = ladron.codigo();
      t.contador.comparados = 0;
      const r = await Promise.all(
        [...malos(bueno, cuantos - 1), bueno].map((codigo) =>
          enviar(ladron, INVITACIONES, pedidoDeInvitar(codigo, correoNuevo(), "administrador")),
        ),
      );
      const invito = r.at(-1)?.status === 201;
      const { comparados } = t.contador;
      expect({ invito, demas: comparados > TOPE_DE_CODIGOS }, `comparados: ${comparados}`).toEqual({
        invito: false,
        demas: false,
      });
    },
  );

  it("RF-NEG-15: los mismos, uno detrás de otro: al quinto se bloquea y el bueno no invita", async () => {
    const ladron = await delEquipo(t.e);
    const bueno = ladron.codigo();
    const estados: number[] = [];
    for (const codigo of [...malos(bueno, TOPE_DE_CODIGOS), bueno])
      estados.push(
        (await enviar(ladron, INVITACIONES, pedidoDeInvitar(codigo, correoNuevo()))).status,
      );
    expect(estados.slice(0, 5)).toEqual([400, 400, 400, 400, 429]);
    expect(estados[5]).not.toBe(201);
  });
});

/**
 * Quita a esa persona mientras el otro sigue detenido, y lo suelta si quitar lo espera: vale
 * terminar antes o después, pero no dejar la invitación.
 */
async function quitarMientras(lugar: string, soltar: () => unknown): Promise<void> {
  const quitando = enviar(marta, `/api/equipo/personas/${lugar}/quitar`, {
    opId: crypto.randomUUID(),
  });
  await Promise.race([quitando, new Promise((r) => setTimeout(r, 400))]);
  await soltar();
  const r = await quitando;
  expect(r.status, await r.clone().text()).toBe(204);
}

describe("RF-TAL-52: quitar a quien invitó", () => {
  it("RF-TAL-52: si el trabajador está tomando el correo de su invitación, igual queda cancelada", async () => {
    const xime = await administraPorInvitacion(t, marta);
    await t.vaciarLaBandeja();
    const i = await enviarInvitacion(t.e, xime);
    // La transacción de tomar del trabajador, antes de confirmar.
    const tomar = transaccionDetenida(t.b.dueno, async (tx) => {
      await tx.unsafe("set local role coddvisor_trabajos");
      const [f] = await tx.unsafe<{ invitacion_id: string }[]>(
        "select invitacion_id from identidad.tomar_correo_al_equipo('talento', 120, 86400, 'PE')",
      );
      expect(f?.invitacion_id).toBe(i.id);
    });
    try {
      await tomar.llego;
      await quitarMientras(xime.lugar, tomar.seguir);
    } finally {
      tomar.seguir();
    }
    await tomar.p;
    expect((await invitacionA(t, i.id))?.situacion).toBe("cancelada");
  });

  it("RF-TAL-52: si su invitación estaba por guardarse, tampoco queda esperando", async () => {
    const xime = await administraPorInvitacion(t, marta);
    const correo = correoNuevo();
    // La invitación ya pasó su última revisión y todavía no confirma.
    const pausa = await pausarAlAnotarElEnvio(t.b.dueno);
    let invitando: Promise<Response> = Promise.resolve(new Response());
    try {
      invitando = enviar(xime, INVITACIONES, pedidoDeInvitar(xime.codigo(), correo));
      await pausa.llego();
      await quitarMientras(xime.lugar, pausa.soltar);
    } finally {
      await pausa.soltar();
    }
    const r = await invitando;
    const quedaron = await t.dueno(
      "select situacion from control.invitacion_al_equipo where correo = $1 and situacion = 'pendiente'",
      [correo],
    );
    expect(quedaron, `invitar respondió ${r.status}`).toHaveLength(0);
  });
});
