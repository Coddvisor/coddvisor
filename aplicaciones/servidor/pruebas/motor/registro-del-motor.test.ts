// RF-TAL-16, en la imagen del motor: lo que el motor escribe en su registro,
// que en el proyecto real guarda Supabase, cuando la base no responde (un
// proyecto que se reinicia o se pausa, el repartidor de conexiones lleno, una
// caída de red) no lleva datos de la persona: olvidarla no llega hasta ahí.
// Lo encontró la revisión adversaria de R9: Better Auth y better-call anotaban
// el error de drizzle entero, con los parámetros de la consulta
// (modulos/identidad/servidor/registro.ts).
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { Network, type StartedNetwork } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba, ORIGEN, perfil } from "../apoyo.ts";
import { entornoDelMotor, levantarMotor, type Motor } from "./motor.ts";

let red: StartedNetwork;
let google: GoogleFalso;
let motor: Motor;

beforeAll(async () => {
  red = await new Network().start();
  google = await iniciarGoogleFalso();
  const entorno = entornoDelMotor(entornoDePrueba(), google);
  // Nadie atiende con ese nombre en la red: la base no responde.
  entorno.BASE_DE_DATOS_URL =
    "postgres://prueba_servidor:prueba@base-que-no-responde:5432/postgres";
  entorno.BASE_DE_DATOS_URL_AUTENTICACION =
    "postgres://prueba_autenticacion:prueba@base-que-no-responde:5432/postgres";
  motor = await levantarMotor({ red, google, entorno });
}, 300_000);

afterAll(async () => {
  await motor?.detener();
  await google?.cerrar();
  await red?.stop();
});

/** Espera a que el registro del motor diga algo de Better Auth o de better-call. */
async function registroDespuesDelFallo(): Promise<string> {
  for (let i = 0; i < 50; i++) {
    const r = motor.registro();
    if (/Better Auth|SERVER_ERROR/.test(r)) {
      await new Promise((ok) => setTimeout(ok, 300));
      return motor.registro();
    }
    await new Promise((ok) => setTimeout(ok, 100));
  }
  return motor.registro();
}

const pedirEntrada = (cuerpo: unknown) =>
  motor.request(`${ORIGEN}/api/auth/sign-in/social`, {
    method: "POST",
    headers: { origin: ORIGEN, "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });

describe("el registro del motor, con la base caída", () => {
  it("RF-TAL-16: pedir la entrada no deja el code_verifier de PKCE ni el state", async () => {
    const r = await pedirEntrada({ provider: "google", callbackURL: "/", disableRedirect: true });
    expect(r.status).toBe(500);
    const registro = await registroDespuesDelFallo();
    expect(registro).not.toMatch(/codeVerifier/);
    expect(registro).not.toMatch(/oauthState/);
  });

  it("RF-TAL-16: entrar con el pase de Google no deja el identificador de la persona en Google", async () => {
    const p = perfil();
    const ficha = await fetch(`${google.url}/token`, {
      method: "POST",
      body: new URLSearchParams({ code: google.codigoPara(p) }),
    });
    const { id_token } = (await ficha.json()) as { id_token: string };
    const r = await pedirEntrada({
      provider: "google",
      callbackURL: "/",
      idToken: { token: id_token },
    });
    expect(r.status).toBeGreaterThanOrEqual(300);
    const registro = await registroDespuesDelFallo();
    // control.proveedor_cuenta.id_en_proveedor es [personal]: el sub de Google.
    expect(registro).not.toContain(p.sub);
  });
});
