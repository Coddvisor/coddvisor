// RNF-SEG-01, R9 T3: lo que hace el arranque del motor con cada pedido, sin el
// motor. Quita el nombre de la función del camino y lo pone en el origen de
// Talento, como lo ven las pruebas en Node; de un fallo sin atender anota solo
// el nombre, nunca el mensaje, que puede traer la consulta con sus datos.
import { resumenDelFallo } from "@coddvisor/identidad/servidor";
import { describe, expect, it } from "vitest";
import { arrancarEnElMotor, comoLoVeLaApp, noCaerPorUnFallo } from "../src/edge/servir.ts";
import { entornoDePrueba } from "./apoyo.ts";

const ORIGEN = "https://talento.coddvisor.test";

describe("el arranque del motor", () => {
  it("RNF-SEG-01: quita el nombre de la función y lleva el pedido al origen de Talento", async () => {
    const pedido = new Request("http://motor.interno/talento/api/cuenta?x=1", {
      method: "POST",
      headers: { origin: ORIGEN, cookie: "a=b" },
      body: '{"hola":1}',
    });
    const visto = comoLoVeLaApp(pedido, ORIGEN);
    expect(visto.url).toBe(`${ORIGEN}/api/cuenta?x=1`);
    expect(visto.method).toBe("POST");
    expect(visto.headers.get("cookie")).toBe("a=b");
    expect(await visto.text()).toBe('{"hola":1}');
  });

  it("RNF-SEG-01: solo quita el nombre entero de la función", () => {
    expect(comoLoVeLaApp(new Request("http://m/talento"), ORIGEN).url).toBe(`${ORIGEN}/`);
    expect(comoLoVeLaApp(new Request("http://m/talentos/api"), ORIGEN).url).toBe(
      `${ORIGEN}/talentos/api`,
    );
    expect(comoLoVeLaApp(new Request("http://m/api/salud"), ORIGEN).url).toBe(
      `${ORIGEN}/api/salud`,
    );
  });

  it("con dos barras o una barra invertida después del nombre de la función, el pedido sigue en el origen de Talento", () => {
    // Revisión adversaria de R9: new URL("//otro.example/...", origen) se
    // lee como otra dirección, y la app vería otro origen y otro camino.
    for (const [camino, visto] of [
      ["/talento//otro.example/api/salud", "//otro.example/api/salud"],
      ["/talento/\\otro.example/api/salud", "//otro.example/api/salud"],
      ["/talento//api/salud", "//api/salud"],
    ] as const) {
      const url = new URL(comoLoVeLaApp(new Request(`http://motor.interno${camino}`), ORIGEN).url);
      expect(url.origin, camino).toBe(ORIGEN);
      expect(url.pathname, camino).toBe(visto);
    }
  });

  it("RNF-SEG-01: de un fallo sin atender anota el nombre y el código, nunca el mensaje", () => {
    const fallo = Object.assign(new Error("insert into control.cuenta ... persona@example.com"), {
      code: "ECONNRESET",
    });
    expect(resumenDelFallo(fallo)).toBe("Error ECONNRESET");
    expect(resumenDelFallo(new TypeError("dato privado"))).toBe("TypeError");
    expect(resumenDelFallo("texto suelto")).toBe("string");
    // De la causa, también solo el nombre y el código.
    const conCausa = new Error("Failed query: ... params: persona@example.com", { cause: fallo });
    expect(resumenDelFallo(conCausa)).toBe("Error (por Error ECONNRESET)");
    const anotados: unknown[] = [];
    const oyentes = new Map<
      string,
      (e: { reason?: unknown; error?: unknown; preventDefault(): void }) => void
    >();
    noCaerPorUnFallo({ addEventListener: (t, f) => oyentes.set(t, f) }, (e) => anotados.push(e));
    let evitado = 0;
    oyentes.get("unhandledrejection")?.({ reason: fallo, preventDefault: () => evitado++ });
    oyentes.get("error")?.({ error: fallo, preventDefault: () => evitado++ });
    expect(evitado).toBe(2);
    expect(anotados).toEqual([fallo, fallo]);
  });
});

/** El motor de mentira: anota a quién atiende y qué oyentes se registran. */
function motorDePrueba(env: Record<string, string>) {
  const oyentes: string[] = [];
  let servidos = 0;
  return {
    oyentes,
    servidos: () => servidos,
    motor: {
      env: { toObject: () => env, get: (nombre: string) => env[nombre] },
      serve: () => {
        servidos++;
      },
    },
    avisos: { addEventListener: (tipo: string) => oyentes.push(tipo) },
  };
}

const entornoDelMotor = (): Record<string, string> => {
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(entornoDePrueba()))
    if (k !== "CABECERA_DE_LA_IP") env[k] = String(v);
  // Una base que nadie abre: arrancar no se conecta.
  env.BASE_DE_DATOS_URL = "postgres://servidor:clave@127.0.0.1:9/postgres";
  env.BASE_DE_DATOS_URL_AUTENTICACION = "postgres://autenticacion:clave@127.0.0.1:9/postgres";
  env.REPARTIDOR_SECRETO = "secreto-del-repartidor-de-prueba-0123456789";
  return env;
};

describe("RNF-SEG-02: el arranque del motor", () => {
  it("RNF-SEG-02: sin una llave, el arranque falla y dice cuál: no queda una copia viva sin atender", async () => {
    // Revisión adversaria de R9: si el oyente de los fallos se registraba
    // antes de leer el entorno, se tragaba el error del arranque y la copia
    // quedaba viva sin Deno.serve: cada pedido esperaba hasta 150 s.
    const { REPARTIDOR_SECRETO: _sin, ...sinSecreto } = entornoDelMotor();
    const m = motorDePrueba(sinSecreto);
    await expect(arrancarEnElMotor(m.motor, m.avisos)).rejects.toThrow("REPARTIDOR_SECRETO");
    expect(m.oyentes).toEqual([]);
    expect(m.servidos()).toBe(0);
  });

  it("RNF-SEG-02: con las llaves, atiende y recién entonces cuida los fallos sin atender", async () => {
    const m = motorDePrueba(entornoDelMotor());
    await arrancarEnElMotor(m.motor, m.avisos);
    expect(m.servidos()).toBe(1);
    expect([...m.oyentes].sort()).toEqual(["error", "unhandledrejection"]);
  });
});
