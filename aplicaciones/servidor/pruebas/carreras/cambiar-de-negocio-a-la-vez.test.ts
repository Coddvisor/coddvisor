// R24, decisión 5 (RNF-SEG-01): otra pestaña cambia de negocio justo entre que
// el servidor comparó la pestaña y que la ruta guarda. Si la ruta leyera la
// sesión otra vez, el local nacería en el otro negocio.
//
// La pausa no depende de la suerte: el cuerpo del pedido llega en partes y con
// su largo, así que nadie lo lee hasta que la ruta lo pide, después de la
// comprobación. La prueba lo entrega cuando ya cambió de negocio.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { ENCABEZADO_DE_LA_CUENTA, ENCABEZADO_DEL_NEGOCIO } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { negocioEnPeru } from "../apoyo.ts";
import { escenarioEnPGlite, negocio } from "../postulaciones-apoyo.ts";

let google: GoogleFalso;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

it("RNF-SEG-01: cambia de negocio entre la comprobación y el guardado: no se guarda en el otro", async () => {
  const e = await escenarioEnPGlite(google);
  const { n, cuenta, negocioId: primero } = await negocio(e);
  const abierto = await n.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioEnPeru(rucDePrueba("activo"))),
  });
  expect(abierto.status, await abierto.clone().text()).toBe(201);
  const { negocioId: segundo } = (await abierto.json()) as { negocioId: string };
  const elegir = (negocioId: string) =>
    n.pedir("/api/sesion/negocio", { method: "POST", body: JSON.stringify({ negocioId }) });
  expect((await elegir(primero)).status).toBe(200);

  const texto = new TextEncoder().encode(
    JSON.stringify({
      opId: crypto.randomUUID(),
      nombre: "Local de la carrera",
      direccion: "Avenida Siempre Viva 100",
      distrito: "Ate",
      zonaHoraria: "America/Lima",
    }),
  );
  let pidieronElCuerpo = () => {};
  const yaComparo = new Promise<void>((r) => {
    pidieronElCuerpo = r;
  });
  let entregar = () => {};
  const entregado = new Promise<void>((r) => {
    entregar = r;
  });
  const sumar = n.pedir("/api/negocio/locales", {
    method: "POST",
    headers: {
      [ENCABEZADO_DE_LA_CUENTA]: cuenta,
      [ENCABEZADO_DEL_NEGOCIO]: primero,
      "content-length": String(texto.byteLength),
    },
    body: new ReadableStream(
      {
        async pull(c) {
          pidieronElCuerpo();
          await entregado;
          c.enqueue(texto);
          c.close();
        },
      },
      { highWaterMark: 0 },
    ),
    duplex: "half",
  } as RequestInit);
  await yaComparo;
  expect((await elegir(segundo)).status).toBe(200);
  entregar();
  const r = await sumar;
  expect(r.status, await r.clone().text()).toBe(201);

  // Nació en el de la pestaña, que es el que se comparó.
  const nacidos = await e.dueno<{ negocio: string }>(
    "select tenant_id as negocio from nucleo.establecimiento where nombre = 'Local de la carrera'",
  );
  expect(nacidos).toEqual([{ negocio: primero }]);
  // Y el intento siguiente de esa pestaña ya no coincide.
  const siguiente = await n.pedir("/api/negocio", {
    headers: { [ENCABEZADO_DE_LA_CUENTA]: cuenta, [ENCABEZADO_DEL_NEGOCIO]: primero },
  });
  expect(siguiente.status).toBe(409);
});
