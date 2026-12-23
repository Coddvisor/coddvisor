// RNF-SEG-01, R9 T5: la puerta del servidor en el motor de Supabase. La
// función tiene su propia dirección pública y se puede llamar sin pasar por
// el repartidor de Cloudflare, con cualquier encabezado inventado. Sin el
// secreto del repartidor, o con otro, responde 403 antes de abrir la base: la
// "base" de esta prueba es un servidor que solo cuenta quién se conecta.
import { createServer, type Server } from "node:net";
import { afterAll, beforeAll, describe, expect, it, onTestFinished, vi } from "vitest";
import { atenderEnElMotor } from "../src/edge/servir.ts";
import { ENCABEZADOS_DEL_REPARTIDOR } from "../src/puerta.ts";
import { entornoDePrueba, ORIGEN } from "./apoyo.ts";

const SECRETO = "secreto-del-repartidor-de-prueba-0123456789abcdef";
let base: Server;
let conexiones = 0;
let atender: (pedido: Request) => Promise<Response>;

beforeAll(async () => {
  base = createServer((s) => {
    conexiones++;
    s.destroy();
  });
  await new Promise<void>((r) => base.listen(0, "127.0.0.1", r));
  const puerto = (base.address() as { port: number }).port;
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(entornoDePrueba())) env[k] = String(v);
  env.BASE_DE_DATOS_URL = `postgres://servidor:clave@127.0.0.1:${puerto}/postgres`;
  env.BASE_DE_DATOS_URL_AUTENTICACION = `postgres://autenticacion:clave@127.0.0.1:${puerto}/postgres`;
  env.REPARTIDOR_SECRETO = SECRETO;
  atender = await atenderEnElMotor(env);
});

afterAll(async () => {
  await new Promise((r) => base.close(r));
});

/** Un pedido como llega a la función. Si es POST, con un cuerpo que la ruta acepta. */
const pedido = (camino: string, encabezados: Record<string, string> = {}, metodo = "GET") =>
  new Request(`http://motor.interno/talento${camino}`, {
    method: metodo,
    headers: { origin: ORIGEN, "content-type": "application/json", ...encabezados },
    ...(metodo === "POST"
      ? { body: JSON.stringify({ provider: "google", callbackURL: "/", disableRedirect: true }) }
      : {}),
  });

/** Empezar a entrar no usa la base desde R32, y la puerta la cuida igual. */
const EMPEZAR_A_ENTRAR: [string, string] = ["/api/auth/sign-in/social", "POST"];
const LO_QUE_USA_LA_BASE: [string, string][] = [
  ["/api/cuenta", "GET"],
  ["/api/talento/publico/avisos", "GET"],
  ["/api/talento/publico/avisos/01a25b2c-a8b6-7c80-9d2e-ee3cefd10d35/reportes", "POST"],
];

describe("la puerta del servidor en el motor", () => {
  it("RNF-SEG-01: sin el secreto del repartidor, 403 sin abrir la base", async () => {
    for (const [camino, metodo] of [
      ["/api/salud", "GET"],
      EMPEZAR_A_ENTRAR,
      ...LO_QUE_USA_LA_BASE,
    ] as const) {
      const r = await atender(
        pedido(camino, { [ENCABEZADOS_DEL_REPARTIDOR.ip]: "203.0.113.7" }, metodo),
      );
      expect(r.status, camino).toBe(403);
    }
    expect(conexiones).toBe(0);
  });

  it("RNF-SEG-01: con otro secreto, del mismo largo o de otro, 403 sin abrir la base", async () => {
    for (const otro of [SECRETO.replace(/.$/, "x"), "corto", `${SECRETO}-mas`, ""]) {
      for (const [camino, metodo] of [EMPEZAR_A_ENTRAR, ...LO_QUE_USA_LA_BASE]) {
        const r = await atender(
          pedido(camino, { [ENCABEZADOS_DEL_REPARTIDOR.secreto]: otro }, metodo),
        );
        expect(r.status, `${camino} con «${otro}»`).toBe(403);
      }
    }
    expect(conexiones).toBe(0);
  });

  it("RNF-SEG-01: con el secreto, atiende: la salud responde y lo que usa la base llega a la base", async () => {
    const conSecreto = { [ENCABEZADOS_DEL_REPARTIDOR.secreto]: SECRETO };
    expect((await atender(pedido("/api/salud", conSecreto))).status).toBe(200);
    // RF-TAL-01 (R32): empezar a entrar responde bien sin abrir la base.
    const [entrar, metodo] = EMPEZAR_A_ENTRAR;
    expect((await atender(pedido(entrar, conSecreto, metodo))).status).toBe(200);
    expect(conexiones).toBe(0);
    await atender(pedido("/api/talento/publico/avisos", conSecreto));
    expect(conexiones).toBeGreaterThan(0);
  });
});

describe("lo que responde la puerta", () => {
  const clave = async (r: Response) => ((await r.json()) as { clave: string }).clave;

  it("sin el secreto, la puerta dice con su propia clave que falló de nuestro lado", async () => {
    // Revisión adversaria de R9: con el secreto desfasado entre el
    // repartidor y la función, la persona ya está en Talento. «Vuelva a
    // Coddvisor Talento» (otro_origen) no le dice qué pasó ni qué hacer, y en
    // el registro no se distinguía de la revisión del origen.
    const sinSecreto = await atender(pedido("/api/cuenta"));
    const deOtroOrigen = await atender(
      pedido(
        "/api/auth/sign-in/social",
        {
          [ENCABEZADOS_DEL_REPARTIDOR.secreto]: SECRETO,
          origin: "https://otro-sitio.example",
        },
        "POST",
      ),
    );
    expect([sinSecreto.status, deOtroOrigen.status]).toEqual([403, 403]);
    expect(await clave(sinSecreto)).toBe("identidad.errores.sin_repartidor");
    expect(await clave(deOtroOrigen)).toBe("identidad.errores.otro_origen");
  });

  it("RF-TAL-17: detrás del repartidor, cada persona tiene su propio freno, aunque el entorno sea el de Node", async () => {
    // Revisión adversaria de R9: el entorno de Node trae
    // CABECERA_DE_LA_IP=cf-connecting-ip, que en el motor es la IP del
    // repartidor, la misma para todos: tras el tope, nadie más reportaba.
    const env: Record<string, string> = {};
    for (const [k, v] of Object.entries(entornoDePrueba())) env[k] = String(v);
    const puerto = (base.address() as { port: number }).port;
    env.BASE_DE_DATOS_URL = `postgres://servidor:clave@127.0.0.1:${puerto}/postgres`;
    env.BASE_DE_DATOS_URL_AUTENTICACION = `postgres://autenticacion:clave@127.0.0.1:${puerto}/postgres`;
    env.REPARTIDOR_SECRETO = SECRETO;
    env.REPORTES_POR_IP_POR_HORA = "1";
    // El freno cuenta por hora de reloj (freno.ts), y contra esta base falsa
    // cada reporte que llega a ella puede tardar diez segundos: si la hora
    // cambia en medio, la cuenta empieza de nuevo y el tercero da 503 en vez
    // de 429. El reloj sigue corriendo, pero empieza a media hora.
    const deVerdad = Date.now;
    const corrido = Date.UTC(2026, 11, 21, 12, 30) - deVerdad();
    const reloj = vi.spyOn(Date, "now").mockImplementation(() => deVerdad() + corrido);
    onTestFinished(() => reloj.mockRestore());
    const conFreno = await atenderEnElMotor(env);
    const reportar = (ip: string) =>
      conFreno(
        new Request(
          `http://motor.interno/talento/api/talento/publico/avisos/${crypto.randomUUID()}/reportes`,
          {
            method: "POST",
            headers: {
              origin: ORIGEN,
              "content-type": "application/json",
              [ENCABEZADOS_DEL_REPARTIDOR.secreto]: SECRETO,
              [ENCABEZADOS_DEL_REPARTIDOR.ip]: ip,
              "cf-connecting-ip": "2a06:98c0:3600::103",
            },
            body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "engano" }),
          },
        ),
      );
    await reportar("203.0.113.7");
    expect((await reportar("198.51.100.9")).status).not.toBe(429);
    expect((await reportar("203.0.113.7")).status).toBe(429);
  });
});
