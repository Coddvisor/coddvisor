// RNF-SEG-01 en el motor de Supabase (R9, T1). El servidor, empaquetado con la
// misma configuración que se publica, corre en la imagen del motor con los
// topes del plan gratis, sobre la base de Supabase y con el Google falso. Es
// lo mismo que entrar.test.ts en Node: con alta permitida, entra y nace la
// cuenta con su cookie; sin alta, no nace.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { Network, type StartedNetwork } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { COOKIE, entornoDePrueba, Navegador, ORIGEN, perfil, permitirAlta } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "../carreras/supabase.ts";
import { entornoDelMotor, levantarMotor, type Motor } from "./motor.ts";

let red: StartedNetwork;
let b: BaseDeSupabase;
let google: GoogleFalso;
let motor: Motor;

const contar = async (desde: string) =>
  ((await b.dueno.unsafe(`select count(*)::int as n ${desde}`)) as unknown as { n: number }[])[0]
    ?.n;
const alta = (correo: string) =>
  permitirAlta((sql, params) => b.dueno.unsafe(sql, params as never[]), correo);

beforeAll(async () => {
  const entorno = entornoDePrueba();
  red = await new Network().start();
  google = await iniciarGoogleFalso();
  b = await baseDeSupabase(entorno, red);
  motor = await levantarMotor({ red, google, entorno: entornoDelMotor(entorno, google) });
}, 300_000);

afterAll(async () => {
  await motor?.detener();
  await b?.dueno.end();
  await b?.contenedor.stop();
  await google?.cerrar();
  await red?.stop();
});

describe("el servidor en el motor de Supabase", () => {
  it("RNF-SEG-01: responde su salud por el repartidor, y 403 a quien llama directo", async () => {
    const r = await new Navegador(motor).pedir("/api/salud");
    expect(r.status, motor.registro()).toBe(200);
    expect((await motor.directo(`${ORIGEN}/api/salud`)).status).toBe(403);
    expect((await motor.directo(`${ORIGEN}/api/cuenta`)).status).toBe(403);
  });

  it("RNF-SEG-01: con alta permitida, entra con Google y nace la cuenta con su cookie", async () => {
    const p = perfil();
    await alta(p.email);
    const antes = await contar("from control.cuenta");
    const n = new Navegador(motor);
    const r = await n.entrar(google, p);
    expect(r.status, motor.registro()).toBe(302);
    expect(new URL(r.headers.get("location") ?? "", ORIGEN).origin).toBe(ORIGEN);
    const cookie = n.ultimasCookies.find((c) => c.startsWith(`${COOKIE}=`)) ?? "";
    const atributos = cookie.split(";").map((a) => a.trim().toLowerCase());
    expect(atributos).toEqual(
      expect.arrayContaining(["httponly", "secure", "samesite=lax", "path=/"]),
    );
    expect(atributos.some((a) => a.startsWith("domain"))).toBe(false);
    expect(await contar("from control.cuenta")).toBe((antes ?? 0) + 1);
    const cuenta = await n.pedir("/api/cuenta");
    expect(cuenta.status).toBe(200);
    expect(await cuenta.json()).toMatchObject({ correo: p.email, negocioActivo: null });
  });

  it("RNF-SEG-01: sin alta permitida, no nace la cuenta", async () => {
    const antes = await contar("from control.cuenta");
    const n = new Navegador(motor);
    const r = await n.entrar(google, perfil());
    expect(r.status, motor.registro()).toBe(302);
    expect(new URL(r.headers.get("location") ?? "", ORIGEN).pathname).toBe("/entrar");
    expect(n.cookies.has(COOKIE)).toBe(false);
    expect(await contar("from control.cuenta")).toBe(antes);
  });
});
