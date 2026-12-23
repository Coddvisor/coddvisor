// RF-TAL-16, en la imagen del motor: lo que el motor escribe en su registro,
// que en el proyecto real guarda Supabase, cuando la base falla (un proyecto
// que se reinicia o se pausa, el repartidor de conexiones lleno, una caída de
// red) no lleva datos de la persona: olvidarla no llega hasta ahí.
// Lo encontró la revisión adversaria de R9: Better Auth y better-call anotaban
// el error de drizzle entero, con los parámetros de la consulta
// (modulos/identidad/servidor/registro.ts).
import { createConnection, createServer, type Server, type Socket } from "node:net";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { Network, type StartedNetwork, TestContainers } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  COOKIE_DE_LA_ENTRADA,
  entornoDePrueba,
  Navegador,
  perfil,
  permitirAlta,
} from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "../carreras/supabase.ts";
import { entornoDelMotor, levantarMotor, type Motor } from "./motor.ts";

let red: StartedNetwork;
let google: GoogleFalso;

beforeAll(async () => {
  red = await new Network().start();
  google = await iniciarGoogleFalso();
}, 300_000);

afterAll(async () => {
  await google?.cerrar();
  await red?.stop();
});

/**
 * Espera a que el registro del motor diga algo de Better Auth, de better-call
 * o del registro resumido de identidad después de desde (lo que ya tenía).
 * Devuelve el registro entero.
 */
async function registroDespuesDelFallo(motor: Motor, desde = 0): Promise<string> {
  for (let i = 0; i < 50; i++) {
    const r = motor.registro().slice(desde);
    if (/Better Auth|SERVER_ERROR|\[autenticación\]/.test(r)) {
      await new Promise((ok) => setTimeout(ok, 300));
      return motor.registro();
    }
    await new Promise((ok) => setTimeout(ok, 100));
  }
  return motor.registro();
}

describe("el registro del motor, con la base caída", () => {
  let motor: Motor;

  beforeAll(async () => {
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
  });

  it("RF-TAL-16: empezar a entrar responde bien, y volver de Google no deja el code_verifier de PKCE, el state ni la cookie", async () => {
    const n = new Navegador(motor);
    const inicio = await n.pedir("/api/auth/sign-in/social", {
      method: "POST",
      body: JSON.stringify({ provider: "google", callbackURL: "/", disableRedirect: true }),
    });
    // Empezar a entrar no usa la base (R32): responde bien aunque esté caída.
    expect(inicio.status, motor.registro()).toBe(200);
    const state = new URL(((await inicio.json()) as { url: string }).url).searchParams.get("state");
    const cookie = n.cookies.get(COOKIE_DE_LA_ENTRADA);
    // El fallo de la base sale al volver, donde sí se lee la cuenta.
    const vuelta = await n.pedir(
      `/api/auth/callback/google?code=${google.codigoPara(perfil())}&state=${state}`,
    );
    expect(vuelta.status, motor.registro()).toBe(302);
    expect(vuelta.headers.get("location") ?? "").toContain("error=internal_server_error");
    const verificador = google.pedidosDeToken.at(-1)?.get("code_verifier");
    const registro = await registroDespuesDelFallo(motor);
    expect(registro).toMatch(/\[autenticación\] error/);
    for (const secreto of [state, cookie, verificador]) {
      // Sin su valor, buscarlo en el registro no probaría nada.
      if (!secreto) throw new Error("falta el state, la cookie o el code_verifier");
      expect(registro).not.toContain(secreto);
    }
    expect(registro).not.toMatch(/codeVerifier/);
    expect(registro).not.toMatch(/oauthState/);
  });
});

/**
 * Lo que hay entre el motor y la base de Supabase: pasa todo, hasta que el
 * motor manda una consulta que calza. postgres.js manda primero la consulta y
 * después, aparte, sus parámetros: ahí corta la conexión, los dos lados, como
 * una base que se reinicia en medio de la consulta. Si un día los mandara
 * juntos, el corte caería en el envío siguiente y la prueba fallaría a la
 * vista, porque comprueba que lo cortado llevaba el sub. Guarda lo que el motor
 * mandó en cada conexión cortada, desde la consulta que calzó.
 */
interface BaseQueSeCorta {
  readonly puerto: number;
  readonly cortadas: string[];
  cerrar(): Promise<void>;
}

async function baseQueSeCorta(
  host: string,
  puertoDeLaBase: number,
  patron: RegExp,
): Promise<BaseQueSeCorta> {
  const cortadas: string[] = [];
  const abiertas = new Set<Socket>();
  const servidor: Server = createServer((motor) => {
    const base = createConnection(puertoDeLaBase, host);
    for (const s of [motor, base]) {
      abiertas.add(s);
      s.on("close", () => abiertas.delete(s));
      s.on("error", () => {});
    }
    motor.on("close", () => base.destroy());
    base.on("close", () => motor.destroy());
    base.pipe(motor);
    let cola = "";
    let corte: number | null = null;
    motor.on("data", (trozo: Buffer) => {
      const texto = trozo.toString("latin1");
      if (corte !== null) {
        cortadas[corte] += texto;
        base.destroy();
        motor.destroy();
        return;
      }
      // La consulta puede venir partida en dos trozos: mira también el final del anterior.
      if (patron.test(cola + texto)) corte = cortadas.push(texto) - 1;
      cola = texto.slice(-64);
      base.write(trozo);
    });
  });
  await new Promise<void>((r) => servidor.listen(0, "0.0.0.0", r));
  return {
    puerto: (servidor.address() as { port: number }).port,
    cortadas,
    async cerrar() {
      for (const s of abiertas) s.destroy();
      await new Promise((r) => servidor.close(r));
    },
  };
}

describe("el registro del motor, con la conexión cortada al buscar a la persona por su identificador de Google", () => {
  // La base corta la conexión en la primera consulta a
  // control.proveedor_cuenta, la que lleva el sub de Google. Antes esta prueba
  // entraba con un pase de Google suelto (idToken) y la base caída; esa puerta
  // está cerrada (RF-TAL-01, pase-suelto.test.ts). Ahora entra por el flujo con
  // código.
  let b: BaseDeSupabase;
  let corte: BaseQueSeCorta;
  let motor: Motor;

  beforeAll(async () => {
    const entornoDeLaPrueba = entornoDePrueba();
    b = await baseDeSupabase(entornoDeLaPrueba, red);
    corte = await baseQueSeCorta(
      b.contenedor.getHost(),
      b.contenedor.getMappedPort(5432),
      /"control"\."proveedor_cuenta"/,
    );
    await TestContainers.exposeHostPorts(corte.puerto);
    const entorno = entornoDelMotor(entornoDeLaPrueba, google);
    const porElCorte = `host.testcontainers.internal:${corte.puerto}/postgres`;
    entorno.BASE_DE_DATOS_URL = `postgres://prueba_servidor:prueba@${porElCorte}`;
    entorno.BASE_DE_DATOS_URL_AUTENTICACION = `postgres://prueba_autenticacion:prueba@${porElCorte}`;
    motor = await levantarMotor({ red, google, entorno });
  }, 300_000);

  afterAll(async () => {
    await motor?.detener();
    await corte?.cerrar();
    await b?.dueno.end();
    await b?.contenedor.stop();
  });

  it("RF-TAL-16: entrar con Google no deja el identificador de la persona en Google", async () => {
    const p = perfil();
    const desde = motor.registro().length;
    await permitirAlta((sql, params) => b.dueno.unsafe(sql, params as never[]), p.email);
    const r = await new Navegador(motor).entrar(google, p);
    // La entrada falló en la base y volvió con su error. Si el corte no
    // llegara (la consulta y sus parámetros en un solo envío), la entrada
    // terminaría bien y la prueba pasaría sin probar nada.
    expect(r.status, motor.registro()).toBe(302);
    expect(r.headers.get("location") ?? "", motor.registro()).toMatch(/[?&]error=/);
    // La consulta cortada llevaba el sub: si no, la prueba no probaría nada.
    expect(corte.cortadas.join("")).toContain(p.sub);
    const registro = await registroDespuesDelFallo(motor, desde);
    // El fallo llegó al registro, resumido: sin esto, la prueba miraría un registro incompleto.
    expect(registro.slice(desde)).toMatch(/\[autenticación\] error/);
    // control.proveedor_cuenta.id_en_proveedor es [personal]: el sub de Google.
    expect(registro).not.toContain(p.sub);
  });
});
