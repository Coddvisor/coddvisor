// Lo que halló la revisión de fugas de R44, solicitud 2 (RF-TAL-52): por dónde entraba una
// dirección ajena en el correo de una invitación, y qué se averiguaba con un código malo.
// La ráfaga de códigos a la vez va en carreras/equipo-rutas-cruzadas.test.ts.
// Fugas de R44, solicitud 2 (RF-TAL-52). Cada prueba dice lo que debería pasar, y hoy falla.
import { crearCorreo } from "@coddvisor/correo";
import { correoFalso } from "@coddvisor/correo/pruebas";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { mandarLosCorreosDelEquipo } from "@coddvisor/identidad/servidor";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cartaDeLaInvitacion } from "../src/correo-de-la-invitacion.ts";
import { ORIGEN } from "./apoyo.ts";
import {
  baseDeTrabajos,
  correoNuevo,
  type DelEquipo,
  delEquipo,
  type EscenarioDelEquipo,
  enviarInvitacion,
  escenarioDelEquipo,
  sumada,
} from "./equipo-apoyo.ts";
import { problema } from "./postulaciones-apoyo.ts";

const PERSONAS = "/api/equipo/personas";
let google: GoogleFalso;
let e: EscenarioDelEquipo;
let marta: DelEquipo;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioDelEquipo(google);
  marta = await delEquipo(e);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(() =>
  e.dueno(
    "update control.invitacion_al_equipo set situacion = 'cancelada', correo = null, nombre = null where situacion = 'pendiente'",
  ),
);

const mandar = (ruta: string, cuerpo: unknown) =>
  marta.n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });
const invitar = (correo: string, codigo = marta.codigo()) =>
  mandar(`${PERSONAS}/invitaciones`, {
    opId: crypto.randomUUID(),
    correo,
    nombre: "Lucía Ramos",
    rol: "revisor",
    codigo,
  });
const mandarCorreos = (correo: Parameters<typeof mandarLosCorreosDelEquipo>[0]["correo"]) =>
  mandarLosCorreosDelEquipo({
    base: baseDeTrabajos(e),
    sistema: "talento",
    correo,
    pais: "PE",
    origen: ORIGEN,
    carta: (i) => cartaDeLaInvitacion({ origen: ORIGEN, pais: "PE", ...i }),
  });
const elDe = async (para: string) => {
  const correo = correoFalso();
  await mandarCorreos(correo);
  return correo.enviados.find((c) => c.para === para);
};

describe("RF-TAL-52: lo que se escribe en el correo de la invitación", () => {
  it("RF-TAL-52: con la sesión y sin la app de quien administra, nadie escribe otra dirección web en el correo", async () => {
    const i = await enviarInvitacion(e, marta);
    const { filas } = (await (await marta.n.pedir(`${PERSONAS}?limite=100`)).json()) as {
      filas: { lugarId: string; nombreId: string | null; esUnoMismo: boolean }[];
    };
    const yo = filas.find((f) => f.esUnoMismo);
    // Cambiar un nombre no pide código.
    await mandar(`${PERSONAS}/${yo?.lugarId}/nombre`, {
      opId: crypto.randomUUID(),
      nombreId: yo?.nombreId ?? null,
      nombre: "Verifique su cuenta en https://malo.example/entrar Coddvisor",
    });
    expect((await elDe(i.correo))?.asunto).not.toContain("malo.example");
  });

  it("RF-TAL-52: el nombre que viene de Google se limpia como el que se escribe en el panel", async () => {
    const rara = await delEquipo(
      e,
      "administrador",
      "Marta\n\nAcepte aquí: https://malo.example/x\n\n",
    );
    const i = await enviarInvitacion(e, rara);
    expect((await elDe(i.correo))?.texto.split("\n\n")).not.toContain(
      "Acepte aquí: https://malo.example/x",
    );
  });
});

describe("RF-TAL-52: a qué dirección sale", () => {
  it("RF-TAL-52: «algo<otra@dirección>» no es un correo: no se invita ni se le pasa a Resend", async () => {
    const luis = await delEquipo(e, "revisor", "Luis Paredes");
    expect((await invitar(luis.correo)).status).toBe(409);
    const r = await invitar(`x<${luis.correo}>`);
    const para: unknown[] = [];
    await mandarCorreos(
      crearCorreo({
        llave: "re_de_prueba",
        remitente: "Coddvisor Talento <equipo@avisos.example.com>",
        fetch: (async (_: unknown, init: RequestInit) => {
          para.push(JSON.parse(String(init.body)).to);
          return Response.json({ id: "x" });
        }) as unknown as typeof fetch,
      }),
    );
    expect({ estado: r.status, para }).toEqual({ estado: 400, para: [] });
  });
});

describe("RF-TAL-52: quien salió hace más que los años de retención", () => {
  it("RF-TAL-52: si la lista ya no lo nombra, invitar con un código malo tampoco dice que estuvo", async () => {
    const rosa = await sumada(e, marta, "revisor");
    await e.dueno("alter table control.equipo_coddvisor disable trigger all");
    await e.dueno(
      "update control.equipo_coddvisor set vigente_desde = now() - interval '4 years', vigente_hasta = now() - interval '3 years' where cuenta_id = $1",
      [rosa.cuenta],
    );
    await e.dueno("alter table control.equipo_coddvisor enable trigger all");
    await baseDeTrabajos(e).enTransaccion((tx) =>
      tx.consultar("select identidad.cuidar_el_equipo(500)"),
    );
    expect(await (await marta.n.pedir(`${PERSONAS}?limite=100`)).text()).not.toContain(rosa.correo);
    const dice = async (correo: string) => (await problema(await invitar(correo, "000000"))).clave;
    expect(await dice(rosa.correo)).toBe(await dice(correoNuevo()));
  });
});
