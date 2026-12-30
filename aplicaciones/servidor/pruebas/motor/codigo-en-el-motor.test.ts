// RF-TAL-55 en el motor de Supabase (R47, T26): el servidor empaquetado manda el código
// por Resend desde el motor, con los topes del plan, y con Resend lento responde dentro de
// su tiempo. Resend es uno falso, afuera del motor: nadie recibe nada.
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { Network, type StartedNetwork } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba, permitirAlta } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "../carreras/supabase.ts";
import { correoNuevo, dice, Persona } from "../entrar-con-codigo-apoyo.ts";
import { entornoDelMotor, levantarMotor, type Motor } from "./motor.ts";

/** Lo que Resend recibió. */
interface Recibido {
  readonly llave: string;
  readonly autorizacion: string;
  readonly to: string[];
  readonly text: string;
}
const recibidos: Recibido[] = [];
/** Cuánto tarda Resend en responder. */
let tarda = 0;
let resend: Server;
let red: StartedNetwork;
let b: BaseDeSupabase;
let google: GoogleFalso;
let motor: Motor;

beforeAll(async () => {
  resend = createServer(async (req, res) => {
    let cuerpo = "";
    for await (const parte of req) cuerpo += parte;
    const { to, text } = JSON.parse(cuerpo) as { to: string[]; text: string };
    recibidos.push({
      llave: String(req.headers["idempotency-key"]),
      autorizacion: String(req.headers.authorization),
      to,
      text,
    });
    setTimeout(() => {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ id: crypto.randomUUID() }));
    }, tarda);
  });
  await new Promise<void>((r) => resend.listen(0, "127.0.0.1", r));
  const puerto = (resend.address() as AddressInfo).port;
  const entorno = {
    ...entornoDePrueba(),
    CORREO_DE_CODIGOS_LLAVE: "re_llave_de_prueba",
    CORREO_DE_CODIGOS_REMITENTE: "Coddvisor Talento <codigos@example.com>",
  };
  red = await new Network().start();
  google = await iniciarGoogleFalso();
  b = await baseDeSupabase(entorno, red);
  motor = await levantarMotor({
    red,
    google,
    puertos: [puerto],
    entorno: {
      ...entornoDelMotor(entorno, google),
      RESEND_FALSO_URL: `http://host.testcontainers.internal:${puerto}`,
    },
  });
}, 300_000);

afterAll(async () => {
  await motor?.detener();
  await b?.dueno.end();
  await b?.contenedor.stop();
  await google?.cerrar();
  await red?.stop();
  resend?.closeAllConnections();
  await new Promise((r) => resend?.close(r));
});

const alta = (correo: string) =>
  permitirAlta((sql, params) => b.dueno.unsafe(sql, params as never[]), correo);

describe("RF-TAL-55: el código en el motor de Supabase", () => {
  it("RF-TAL-55: sale por Resend con su llave, y con él se entra y nace la cuenta", async () => {
    const correo = correoNuevo();
    await alta(correo);
    const rosa = new Persona(motor);
    const r = await rosa.pedirCodigo(correo);
    expect(r.status, motor.registro()).toBe(202);
    const mio = recibidos.filter((x) => x.to.includes(correo));
    expect(mio).toHaveLength(1);
    expect(mio[0]?.autorizacion).toBe("Bearer re_llave_de_prueba");
    expect(mio[0]?.llave).toMatch(/^codigo-[0-9a-f-]{36}$/);
    const codigo = /^\d{6}$/m.exec(mio[0]?.text ?? "")?.[0] ?? "";
    expect(await (await rosa.comprobar(codigo)).json()).toEqual({ falta: "nombre" });
    expect((await rosa.decirNombre("Rosa Quispe")).status, motor.registro()).toBe(200);
    expect(await (await rosa.pedir("/api/cuenta")).json()).toMatchObject({
      nombre: "Rosa Quispe",
      correo,
      entroCon: "codigo",
    });
  });

  it("RF-TAL-55: con Resend lento, el motor responde dentro de su tiempo y lo dice, sin mandar dos", async () => {
    tarda = 30_000;
    try {
      const correo = correoNuevo();
      const desde = performance.now();
      const r = await new Persona(motor).pedirCodigo(correo);
      const segundos = (performance.now() - desde) / 1000;
      expect(await dice(r)).toEqual({ estado: 503, clave: "identidad.codigo.errores.no_salio" });
      // Dos esperas de 5 segundos, y nada más: lejos de los 150 en que el motor corta la copia.
      expect(segundos).toBeGreaterThan(9);
      expect(segundos).toBeLessThan(14);
      // El reintento llevó la misma llave: Resend no lo manda dos veces.
      const llaves = recibidos.filter((x) => x.to.includes(correo)).map((x) => x.llave);
      expect(llaves).toHaveLength(2);
      expect(new Set(llaves).size).toBe(1);
    } finally {
      tarda = 0;
    }
    // La copia sigue viva.
    expect((await new Persona(motor).pedirCodigo(correoNuevo())).status).toBe(202);
    expect(motor.registro()).not.toMatch(/rosa-/);
  }, 60_000);
});
