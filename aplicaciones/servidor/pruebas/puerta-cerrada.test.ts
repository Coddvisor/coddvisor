// R21 de Talento, T62 (RF-TAL-16; plan, decisión 15): mientras se restaura una
// copia de la base, /api no atiende a nadie. La cierra un secreto de las
// funciones que pone el flujo, y se lee en cada pedido: una copia de la función
// que ya estaba encendida no vuelve a leer su entorno. La "base" de esta prueba
// solo cuenta quién se conecta.
import { createServer, type Server } from "node:net";
import { texto } from "@coddvisor/textos";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type AvisosDelMotor, arrancarEnElMotor, type MotorQueSeUsa } from "../src/edge/servir.ts";
import { arrancarTrabajosEnElMotor } from "../src/edge/trabajar.ts";
import { ENCABEZADOS_DEL_REPARTIDOR, SECRETO_QUE_CIERRA } from "../src/puerta.ts";
import { ENCABEZADO_DE_TRABAJOS } from "../src/trabajos.ts";
import { entornoDePrueba, ORIGEN } from "./apoyo.ts";

const SECRETO = "secreto-del-repartidor-de-prueba-0123456789abcdef";
const SECRETO_DE_LOS_TRABAJOS = "secreto-de-los-trabajos-de-prueba-0123456789abcdef";
const CERRADO = "talento.errores.cerrado_por_ahora";
let base: Server;
let conexiones = 0;
/** El entorno del motor, que cambia con la función encendida. */
const env: Record<string, string> = {};

beforeAll(async () => {
  base = createServer((s) => {
    conexiones++;
    s.destroy();
  });
  await new Promise<void>((r) => base.listen(0, "127.0.0.1", r));
  const puerto = (base.address() as { port: number }).port;
  for (const [k, v] of Object.entries(entornoDePrueba()))
    if (k !== "CABECERA_DE_LA_IP") env[k] = String(v);
  env.BASE_DE_DATOS_URL = `postgres://servidor:clave@127.0.0.1:${puerto}/postgres`;
  env.BASE_DE_DATOS_URL_AUTENTICACION = `postgres://autenticacion:clave@127.0.0.1:${puerto}/postgres`;
  env.REPARTIDOR_SECRETO = SECRETO;
  env.BASE_DE_DATOS_URL_TRABAJOS = `postgres://trabajos:clave@127.0.0.1:${puerto}/postgres`;
  env.TRABAJOS_SECRETO = SECRETO_DE_LOS_TRABAJOS;
});
afterAll(async () => {
  await new Promise((r) => base.close(r));
});

/** Arranca la función como el motor: lee el entorno entero una vez, y después cada valor cuando se le pide. */
async function encender(
  arrancar: (motor: MotorQueSeUsa, avisos: AvisosDelMotor) => Promise<void> = arrancarEnElMotor,
): Promise<(pedido: Request) => Promise<Response>> {
  let atender: ((pedido: Request) => Promise<Response>) | undefined;
  await arrancar(
    {
      env: { toObject: () => ({ ...env }), get: (nombre) => env[nombre] },
      serve: (f) => {
        atender = f;
      },
    },
    { addEventListener: () => undefined },
  );
  if (!atender) throw new Error("La función no quedó atendiendo");
  return atender;
}

const pedido = (
  camino: string,
  metodo = "GET",
  encabezados: Record<string, string> = { [ENCABEZADOS_DEL_REPARTIDOR.secreto]: SECRETO },
) =>
  new Request(`http://motor.interno/talento${camino}`, {
    method: metodo,
    headers: { origin: ORIGEN, "content-type": "application/json", ...encabezados },
    ...(metodo === "POST" ? { body: "{}" } : {}),
  });

const RUTAS: readonly (readonly [string, string])[] = [
  ["/api/salud", "GET"],
  ["/api/cuenta", "GET"],
  ["/api/auth/sign-in/social", "POST"],
  ["/api/talento/publico/avisos", "GET"],
  ["/api/talento/cuenta/olvidarme", "POST"],
  ["/api/una-que-no-existe", "GET"],
];

const cerrando = async (valor: string, fn: () => Promise<void>) => {
  env[SECRETO_QUE_CIERRA] = valor;
  try {
    await fn();
  } finally {
    delete env[SECRETO_QUE_CIERRA];
  }
};

describe("RF-TAL-16: la puerta cerrada mientras se restaura una copia", () => {
  it("RF-TAL-16: con el secreto puesto, todo /api responde 503 con un texto del catálogo, sin abrir la base", async () => {
    await cerrando("si", async () => {
      const atender = await encender();
      const antes = conexiones;
      for (const [camino, metodo] of RUTAS) {
        const r = await atender(pedido(camino, metodo));
        expect(r.status, camino).toBe(503);
        expect(r.headers.get("content-type"), camino).toBe("application/problem+json");
        // Ni el Worker ni el navegador la guardan: al abrir, se ve enseguida.
        expect(r.headers.get("cache-control"), camino).toBe("private, no-store");
        expect(await r.json(), camino).toMatchObject({ status: 503, clave: CERRADO });
      }
      expect(conexiones).toBe(antes);
    });
    expect(texto(CERRADO)).toMatch(/cerrado/);
  });

  it("RF-TAL-16: sin él, o vacío, atiende como siempre", async () => {
    const atender = await encender();
    expect((await atender(pedido("/api/salud"))).status).toBe(200);
    await cerrando("", async () => {
      expect((await atender(pedido("/api/salud"))).status).toBe(200);
    });
    const antes = conexiones;
    await atender(pedido("/api/talento/publico/avisos"));
    expect(conexiones).toBeGreaterThan(antes);
  });

  it("RF-TAL-16: una función que ya estaba encendida se cierra en cuanto se pone, y se abre en cuanto se quita", async () => {
    const atender = await encender();
    expect((await atender(pedido("/api/salud"))).status).toBe(200);
    // Cualquier valor la cierra: también uno que parezca decir que no.
    for (const valor of ["si", "false", "0", " "])
      await cerrando(valor, async () => {
        expect((await atender(pedido("/api/salud"))).status, `«${valor}»`).toBe(503);
      });
    expect((await atender(pedido("/api/salud"))).status).toBe(200);
  });

  it("RNF-SEG-01: a quien llama a la función sin pasar por el repartidor no le dice que está cerrada", async () => {
    // Publicar comprueba que la llamada directa responde 403, también al
    // restaurar, que vuelve a publicar la función.
    await cerrando("si", async () => {
      const r = await (await encender())(pedido("/api/salud", "GET", {}));
      expect(r.status).toBe(403);
      expect(await r.json()).toMatchObject({ clave: "identidad.errores.sin_repartidor" });
    });
  });

  it("RF-TAL-16: tampoco corren los trabajos del reloj, aunque ya estuvieran encendidos: 503 sin abrir la base", async () => {
    // Los trabajos vacían postulaciones y cierran avisos: a mitad de la
    // restauración, lo harían sobre una copia que todavía no está lista.
    const despertar = (secreto: string) =>
      new Request("http://motor.interno/trabajos", {
        method: "POST",
        headers: { [ENCABEZADO_DE_TRABAJOS]: secreto },
      });
    const atender = await encender(arrancarTrabajosEnElMotor);
    await cerrando("si", async () => {
      const antes = conexiones;
      const r = await atender(despertar(SECRETO_DE_LOS_TRABAJOS));
      expect(r.status).toBe(503);
      expect(await r.json()).toMatchObject({ clave: CERRADO });
      expect((await atender(despertar("otro"))).status, "sin su secreto").toBe(403);
      expect(conexiones).toBe(antes);
    });
    const antes = conexiones;
    // Esta base no contesta: basta con que la haya buscado.
    await atender(despertar(SECRETO_DE_LOS_TRABAJOS)).catch(() => undefined);
    expect(conexiones, "abierto, corre").toBeGreaterThan(antes);
  });
});
