// RF-CAJ-01 y RF-REG-03 por el servidor: con qué nace un negocio, y las rutas de
// los medios de cobro y de los módulos. Todo por HTTP, como lo pedirá la web.

import type { Modulos } from "@coddvisor/identidad/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type { MediosDeCobro } from "@coddvisor/tesoreria/contratos";
import { existe } from "@coddvisor/textos";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.ts";
import { Navegador, negocioEnPeru } from "./apoyo.ts";
import { conPlan, invitada } from "./integrantes-apoyo.ts";
import {
  entrar,
  escenarioEnPGlite,
  integrante,
  type Negocio,
  negocio,
  problema,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Awaited<ReturnType<typeof escenarioEnPGlite>>;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google, { gestion: true });
});
afterAll(async () => {
  await e?.s.pg.close();
  vi.unstubAllGlobals();
  await google.cerrar();
});

const op = () => crypto.randomUUID();
const MEDIOS = "/api/tesoreria/medios";
const enviar = (g: Pick<Negocio, "n">, ruta: string, cuerpo: object) =>
  g.n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });
async function medios(g: Pick<Negocio, "n">): Promise<MediosDeCobro> {
  const r = await g.n.pedir(MEDIOS);
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as MediosDeCobro;
}
async function modulos(g: Pick<Negocio, "n">) {
  const r = await g.n.pedir("/api/modulos");
  expect(r.status, await r.clone().text()).toBe(200);
  return ((await r.json()) as Modulos).modulos;
}
const nombres = async (g: Pick<Negocio, "n">) => (await medios(g)).medios.map((m) => m.nombre);
async function elMedio(g: Pick<Negocio, "n">, nombre: string) {
  const { version, medios: lista } = await medios(g);
  const m = lista.find((x) => x.nombre === nombre);
  if (!m) throw new Error(`no hay un medio ${nombre}`);
  return { ...m, version };
}
/** El estado y la clave con que respondió, y que su frase existe en el catálogo. */
async function rechazo(r: Response) {
  const { clave } = await problema(r);
  expect(existe(clave), clave).toBe(true);
  return [r.status, clave];
}
/** Una puerta que cobra, como las que traerán las ventas: estrena el medio. */
const usar = (g: Negocio, medio: string) =>
  e.dueno(
    "insert into tesoreria.uso_de_medio (tenant_id, id, medio_id) values ($1, gen_random_uuid(), $2)",
    [g.negocioId, medio],
  );

describe("RF-CAJ-01 y RF-REG-03: con qué nace un negocio", () => {
  it("RF-CAJ-01: nace con efectivo, Yape y Plin prendidos, en ese orden, y con tesorería encendida", async () => {
    const g = await negocio(e);
    const { version, medios: lista } = await medios(g);
    expect(version).toBe(1);
    expect(lista.map((m) => [m.nombre, m.destino, m.prendido, m.siempreEsta])).toEqual([
      ["Efectivo", "caja", true, true],
      ["Yape", "cuenta", true, false],
      ["Plin", "cuenta", true, false],
    ]);
    expect(await modulos(g)).toEqual([
      {
        codigo: "tesoreria",
        clave: "configuracion.modulos.tesoreria",
        encendido: true,
        sePuedeApagar: true,
        version: 1,
      },
    ]);
  });

  it("RF-CAJ-01: repetir el pedido de abrir, o volver a elegir el negocio, no repite los medios ni deshace sus cambios", async () => {
    const persona = await entrar(e);
    const pedido = negocioEnPeru("20123456786");
    const abrir = () => enviar(persona, "/api/negocios", pedido);
    const primera = (await (await abrir()).json()) as { negocioId: string };
    const plin = await elMedio(persona, "Plin");
    expect(
      (await enviar(persona, `${MEDIOS}/${plin.id}/apagar`, { opId: op(), version: 1 })).status,
    ).toBe(200);
    expect(await (await abrir()).json()).toEqual(primera);
    const elegir = await enviar(persona, "/api/sesion/negocio", primera);
    expect(elegir.status).toBe(200);
    const { version, medios: lista } = await medios(persona);
    expect([version, lista.map((m) => m.prendido)]).toEqual([2, [true, true, false]]);
  });

  it("RF-CAJ-01: si la siembra falla, no queda negocio", async () => {
    const persona = await entrar(e);
    // Un país sin medios de fábrica: es una falla nuestra, no de la persona.
    const r = await enviar(persona, "/api/negocios", {
      ...negocioEnPeru("20123456786"),
      empresa: { identificadorTributario: "20123456786", paisCodigo: "XA" },
    });
    expect(await rechazo(r)).toEqual([500, "identidad.errores.algo_fallo"]);
    const [{ n } = { n: -1 }] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from identidad.membresia where cuenta_id = $1",
      [persona.cuenta],
    );
    expect(n).toBe(0);
    const cuenta = (await (await persona.n.pedir("/api/cuenta")).json()) as object;
    expect(cuenta).toMatchObject({ negocioActivo: null });
  });

  it("RF-CAJ-01: en Talento, abrir un negocio no siembra nada y estas rutas no existen; al elegirlo en el sistema recibe lo suyo", async () => {
    const { conexion, entorno } = e.s;
    const talento = { ...e, app: crearApp({ entorno, conexion }) };
    const g = await negocio(talento);
    for (const ruta of [MEDIOS, "/api/modulos"]) expect((await g.n.pedir(ruta)).status).toBe(404);
    const sembrados = async () =>
      (await e.dueno("select 1 from tesoreria.medio_de_cobro where tenant_id = $1", [g.negocioId]))
        .length;
    expect(await sembrados()).toBe(0);
    // La misma sesión, en la app del sistema.
    const n = new Navegador(e.app);
    for (const [nombre, valor] of g.n.cookies) n.cookies.set(nombre, valor);
    expect(await medios({ n })).toEqual({ version: 0, medios: [] });
    expect((await enviar({ n }, "/api/sesion/negocio", { negocioId: g.negocioId })).status).toBe(
      200,
    );
    expect(await nombres({ n })).toEqual(["Efectivo", "Yape", "Plin"]);
  });

  it("RF-CAJ-01: quien acepta una invitación ve los medios del negocio", async () => {
    const g = await negocio(e);
    await conPlan(e, g);
    const vendedor = await invitada(e, g, "vendedor", g.localId);
    expect(await nombres(vendedor)).toEqual(["Efectivo", "Yape", "Plin"]);
  });
});

describe("RF-CAJ-01: cambiar los medios de cobro", () => {
  it("RF-CAJ-01: el dueño agrega, renombra, mueve, apaga, prende, ordena y elimina", async () => {
    const g = await negocio(e);
    const r = await enviar(g, MEDIOS, { opId: op(), version: 1, nombre: "Vales", destino: "caja" });
    expect(r.status).toBe(201);
    const vales = (await r.json()) as { id: string; version: number };
    expect(vales.version).toBe(2);
    const hacer = async (ruta: string, version: number, datos: object = {}) => {
      const x = await enviar(g, `${MEDIOS}/${ruta}`, { opId: op(), version, ...datos });
      expect(x.status, await x.clone().text()).toBe(200);
      expect(await x.json()).toEqual({ version: version + 1 });
    };
    await hacer(`${vales.id}/nombre`, 2, { nombre: "Vales de consumo" });
    await hacer(`${vales.id}/destino`, 3, { destino: "aplicativo" });
    await hacer(`${vales.id}/apagar`, 4);
    const { medios: lista } = await medios(g);
    expect(lista.at(-1)).toMatchObject({
      nombre: "Vales de consumo",
      destino: "aplicativo",
      prendido: false,
    });
    await hacer(`${vales.id}/prender`, 5);
    await hacer("orden", 6, { medios: [vales.id, ...lista.slice(0, -1).map((m) => m.id)] });
    expect(await nombres(g)).toEqual(["Vales de consumo", "Efectivo", "Yape", "Plin"]);
    await hacer(`${vales.id}/eliminar`, 7);
    expect(await nombres(g)).toEqual(["Efectivo", "Yape", "Plin"]);
  });

  it("RF-CAJ-01: el mismo pedido dos veces se aplica una vez; con otros datos, 409", async () => {
    const g = await negocio(e);
    const pedido = { opId: op(), version: 1, nombre: "Vales", destino: "caja" };
    const primera = await (await enviar(g, MEDIOS, pedido)).json();
    const segunda = await enviar(g, MEDIOS, pedido);
    expect([segunda.status, await segunda.json()]).toEqual([201, primera]);
    expect(await nombres(g)).toHaveLength(4);
    expect(await rechazo(await enviar(g, MEDIOS, { ...pedido, nombre: "Otro" }))).toEqual([
      409,
      "identidad.errores.operacion_repetida",
    ]);
  });

  it("RF-CAJ-01: el segundo dueño que cambia desde una versión vieja recibe 409 y no pisa al primero", async () => {
    const g = await negocio(e);
    const yape = await elMedio(g, "Yape");
    const cambio = (nombre: string) =>
      enviar(g, `${MEDIOS}/${yape.id}/nombre`, { opId: op(), version: 1, nombre });
    expect((await cambio("Yape 1")).status).toBe(200);
    expect(await rechazo(await cambio("Yape 2"))).toEqual([
      409,
      "tesoreria.errores.medios_cambiaron",
    ]);
    expect(await nombres(g)).toContain("Yape 1");
  });

  it("RNF-USA-01: cada rechazo dice qué pasó, con su clave del catálogo", async () => {
    const g = await negocio(e);
    const efectivo = await elMedio(g, "Efectivo");
    const plin = await elMedio(g, "Plin");
    await usar(g, plin.id);
    const base = { version: 1, destino: "caja" };
    for (const [ruta, datos, esperado] of [
      ["", { nombre: "yápe" }, [409, "tesoreria.errores.nombre_repetido"]],
      ["", { nombre: "   " }, [400, "tesoreria.errores.nombre_vacio"]],
      ["", { nombre: "a".repeat(61) }, [400, "tesoreria.errores.nombre_largo"]],
      [`/${plin.id}/eliminar`, {}, [409, "tesoreria.errores.medio_usado"]],
      [`/${efectivo.id}/apagar`, {}, [409, "tesoreria.errores.medio_siempre_esta"]],
      [`/${efectivo.id}/eliminar`, {}, [409, "tesoreria.errores.medio_siempre_esta"]],
      [`/${op()}/apagar`, {}, [404, "tesoreria.errores.medio_no_esta"]],
      ["/orden", { medios: [plin.id] }, [400, "identidad.errores.datos_invalidos"]],
      ["", { nombre: "Vales", destino: "banco" }, [400, "identidad.errores.datos_invalidos"]],
      ["", {}, [400, "identidad.errores.datos_invalidos"]],
    ] as const) {
      const r = await enviar(g, `${MEDIOS}${ruta}`, { opId: op(), ...base, ...datos });
      expect(await rechazo(r), `${ruta} ${JSON.stringify(datos)}`).toEqual(esperado);
    }
    expect((await medios(g)).version).toBe(1);
  });

  it("RF-NEG-05: el encargado, el vendedor y el contador ven los medios y reciben 403 al cambiarlos", async () => {
    const g = await negocio(e);
    const yape = await elMedio(g, "Yape");
    for (const rol of ["encargado", "vendedor", "contador"]) {
      const otro = await integrante(e, g, rol);
      expect(await nombres(otro), rol).toHaveLength(3);
      const cambio = { opId: op(), version: 1 };
      const pedidos = [
        enviar(otro, MEDIOS, { ...cambio, nombre: "Vales", destino: "caja" }),
        enviar(otro, `${MEDIOS}/${yape.id}/destino`, { ...cambio, destino: "caja" }),
        enviar(otro, "/api/modulos/tesoreria", { ...cambio, encendido: false }),
      ];
      for (const r of pedidos)
        expect(await rechazo(await r), rol).toEqual([403, "identidad.errores.sin_permiso"]);
    }
    expect((await medios(g)).version).toBe(1);
  });

  it("RNF-SEG-01: con el negocio de otro activo, un medio ajeno es 404 y queda igual; sin sesión, 401", async () => {
    const a = await negocio(e);
    const b = await negocio(e);
    const deB = await elMedio(b, "Yape");
    const r = await enviar(a, `${MEDIOS}/${deB.id}/nombre`, {
      opId: op(),
      version: 1,
      nombre: "Mío",
    });
    expect(await rechazo(r)).toEqual([404, "tesoreria.errores.medio_no_esta"]);
    expect(await nombres(b)).toContain("Yape");
    const anonimo = { n: new Navegador(e.app) };
    for (const ruta of [MEDIOS, "/api/modulos"])
      expect(await rechazo(await anonimo.n.pedir(ruta))).toEqual([
        401,
        "identidad.errores.sin_sesion",
      ]);
  });
});

describe("RF-REG-03: encender y apagar módulos", () => {
  it("RF-REG-03: el dueño apaga y enciende tesorería, y los medios siguen iguales", async () => {
    const g = await negocio(e);
    const antes = await medios(g);
    const cambiar = (encendido: boolean, version: number, opId = op()) =>
      enviar(g, "/api/modulos/tesoreria", { opId, version, encendido });
    const opId = op();
    for (let i = 0; i < 2; i++) {
      const r = await cambiar(false, 1, opId);
      expect([r.status, await r.json()]).toEqual([200, { version: 2 }]);
    }
    expect((await modulos(g))[0]).toMatchObject({ encendido: false, version: 2 });
    expect(await medios(g)).toEqual(antes);
    expect(await rechazo(await cambiar(true, 1))).toEqual([
      409,
      "configuracion.errores.modulo_cambio",
    ]);
    expect((await cambiar(true, 2)).status).toBe(200);
    expect((await modulos(g))[0]).toMatchObject({ encendido: true, version: 3 });
  });

  it("RF-REG-03: un módulo que no existe es 404, y uno que no se puede apagar, 409", async () => {
    await e.dueno(
      "insert into configuracion.modulo (codigo, clave_de_texto, se_puede_apagar) values ('prueba_fijo', 'x', false)",
    );
    await e.dueno(
      "insert into configuracion.modulo_de_fabrica (plan_codigo, modulo_codigo, vigente_desde, encendido) values ('gratis', 'prueba_fijo', '2026-01-01', true)",
    );
    const g = await negocio(e);
    const apagar = (codigo: string) =>
      enviar(g, `/api/modulos/${codigo}`, { opId: op(), version: 1, encendido: false });
    expect(await rechazo(await apagar("no_existe"))).toEqual([
      404,
      "identidad.errores.no_encontrado",
    ]);
    expect(await rechazo(await apagar("prueba_fijo"))).toEqual([
      409,
      "configuracion.errores.modulo_siempre_encendido",
    ]);
  });
});
