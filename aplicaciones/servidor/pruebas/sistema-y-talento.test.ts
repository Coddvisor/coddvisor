// RF-CAJ-01, RF-NEG-01 y RNF-SEG-01: lo que pasa entre los dos servidores
// cuando el negocio se abre en Talento y el sistema lo lee de la misma base.
//
// Estas pruebas se quedan en la base pública a propósito. Usan de verdad los
// dos servidores sobre las mismas filas (abrir en Talento, invitar o aceptar en
// uno y entrar por el otro), y en la base del ERP eso no pasa: ahí el negocio y
// su gente llegan con la ficha. Lo que comprueban solo del sistema está además
// en medios-y-modulos.test.ts y en servidor-del-sistema.test.ts, sobre la base
// del ERP. Se quedan mientras la base pública tenga las 9 tablas del ERP: el
// paso 11 de arquitectura/propuestas/bases-por-producto.md las retira de ahí, y
// con ellas estas pruebas cambian a la vista.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import type { MediosDeCobro } from "@coddvisor/tesoreria/contratos";
import { existe } from "@coddvisor/textos";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador, negocioEnPeru, perfil } from "./apoyo.ts";
import { codigoDelEnlace, conPlan, darSegundoPaso, invitar } from "./integrantes-apoyo.ts";
import { type Negocio, problema } from "./postulaciones-apoyo.ts";
import { alSistema, integranteDelSistema, NavegadorDelSistema } from "./sistema-apoyo.ts";
import {
  abrirEnTalento,
  darElSistema,
  losDosEnLaBasePublica,
  negocioDeLosDos,
  personaDeTalento,
} from "./sistema-y-talento-apoyo.ts";

let google: GoogleFalso;
let e: Awaited<ReturnType<typeof losDosEnLaBasePublica>>;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await losDosEnLaBasePublica(google);
});
afterAll(async () => {
  await e?.talento.s.pg.close();
  vi.unstubAllGlobals();
  await google.cerrar();
});

const MEDIOS = "/api/tesoreria/medios";
const enviar = (g: Pick<Negocio, "n">, ruta: string, cuerpo: object) =>
  g.n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });
async function medios(g: Pick<Negocio, "n">): Promise<MediosDeCobro> {
  const r = await g.n.pedir(MEDIOS);
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as MediosDeCobro;
}
const nombres = async (g: Pick<Negocio, "n">) => (await medios(g)).medios.map((m) => m.nombre);
/** El estado y la clave con que respondió, y que su frase existe en el catálogo. */
async function rechazo(r: Response) {
  const { clave } = await problema(r);
  expect(existe(clave), clave).toBe(true);
  return [r.status, clave];
}

/**
 * Una persona invitada con un rol: la dueña la invita desde el sistema. La
 * invitación le da su alta; entra con Google en Talento, acepta y, ya con el
 * negocio, entra al sistema. (Crear el acceso con la invitación desde el
 * sistema es de «Dar acceso por invitación».)
 */
async function invitada(g: Negocio, rol: string, localId: string | null) {
  await darSegundoPaso(e.talento, g.n);
  const p = perfil();
  const r = await invitar(g, p.email, rol, localId);
  expect(r.status, await r.clone().text()).toBe(201);
  const { enlace } = (await r.json()) as { enlace: string };
  const enTalento = new Navegador(e.talento.app);
  await enTalento.entrar(google, p);
  const aceptada = await enTalento.pedir("/api/invitaciones/aceptar", {
    method: "POST",
    body: JSON.stringify({ codigo: codigoDelEnlace(enlace) }),
  });
  expect(aceptada.status, await aceptada.clone().text()).toBe(200);
  const n = new NavegadorDelSistema(e.sistema.app);
  await n.entrarAlSistema(google, p);
  expect((await n.elegir(g.negocioId)).status).toBe(200);
  return { n, negocioId: g.negocioId };
}

describe("RF-CAJ-01 y RF-REG-03: con qué nace un negocio abierto en Talento", () => {
  it("RF-CAJ-01: repetir el pedido de abrir, o volver a elegir el negocio, no repite los medios ni deshace sus cambios", async () => {
    const persona = await personaDeTalento(e.talento);
    const pedido = negocioEnPeru(rucDePrueba());
    const abrir = () => enviar({ n: persona.enTalento }, "/api/negocios", pedido);
    const primera = (await (await abrir()).json()) as { negocioId: string };
    await darElSistema(e.talento, primera.negocioId);
    const enElSistema = { n: await alSistema(e.sistema, persona) };
    expect((await enviar(enElSistema, "/api/sesion/negocio", primera)).status).toBe(200);
    const plin = (await medios(enElSistema)).medios.find((m) => m.nombre === "Plin");
    const apagado = await enviar(enElSistema, `${MEDIOS}/${plin?.id}/apagar`, {
      ...primera,
      opId: crypto.randomUUID(),
      version: 1,
    });
    expect(apagado.status).toBe(200);
    expect(await (await abrir()).json()).toEqual(primera);
    const elegir = await enviar(enElSistema, "/api/sesion/negocio", primera);
    expect(elegir.status).toBe(200);
    const { version, medios: lista } = await medios(enElSistema);
    expect([version, lista.map((m) => m.prendido)]).toEqual([2, [true, true, false]]);
  });

  it("RF-CAJ-01 y RF-NEG-01: en Talento, abrir un negocio no siembra nada y estas rutas no existen; en el sistema, sin el acceso es 404 y nada sembrado, y con el acceso recibe lo suyo", async () => {
    const persona = await personaDeTalento(e.talento);
    const { negocioId } = await abrirEnTalento(persona);
    for (const ruta of [MEDIOS, "/api/modulos"])
      expect((await persona.enTalento.pedir(ruta)).status).toBe(404);
    const sembrados = async () =>
      (
        await e.talento.dueno("select 1 from tesoreria.medio_de_cobro where tenant_id = $1", [
          negocioId,
        ])
      ).length;
    expect(await sembrados()).toBe(0);
    // Sin el acceso del negocio: con otro que sí lo tiene, entra al sistema, y
    // elegir este es 404 y no siembra nada.
    const otro = await abrirEnTalento(persona, "Otro negocio");
    await darElSistema(e.talento, otro.negocioId);
    const n = await alSistema(e.sistema, persona);
    expect(await rechazo(await n.elegir(negocioId))).toEqual([
      404,
      "identidad.errores.no_encontrado",
    ]);
    expect(await sembrados()).toBe(0);
    // Con el acceso, al elegirlo recibe lo suyo.
    await darElSistema(e.talento, negocioId);
    expect((await n.elegir(negocioId)).status).toBe(200);
    expect(await nombres({ n })).toEqual(["Efectivo", "Yape", "Plin"]);
  });

  it("RF-CAJ-01: quien acepta una invitación ve los medios del negocio", async () => {
    const g = await negocioDeLosDos(e);
    await conPlan(e.talento, g);
    const vendedor = await invitada(g, "vendedor", g.localId);
    expect(await nombres(vendedor)).toEqual(["Efectivo", "Yape", "Plin"]);
  });
});

describe("RNF-SEG-01: con la llave del sistema no se entra a un negocio sin el sistema", () => {
  it("RNF-SEG-01: aceptar desde el sistema una invitación a un negocio solo de Talento es 404, como lo ajeno", async () => {
    // La dueña de un negocio solo de Talento invita desde Talento.
    const duena = await negocioDeLosDos(e);
    const soloTalento = await abrirEnTalento(duena, "Solo en Talento");
    await duena.enTalento.pedir("/api/sesion/negocio", {
      method: "POST",
      body: JSON.stringify({ negocioId: soloTalento.negocioId }),
    });
    const enTalento = { n: duena.enTalento, negocioId: soloTalento.negocioId };
    await conPlan(e.talento, enTalento as never);
    await darSegundoPaso(e.talento, enTalento.n);
    // Quien acepta ya entra al sistema: trabaja en otro negocio que lo tiene.
    const invitada = await integranteDelSistema(
      e.sistema,
      await negocioDeLosDos(e),
      "vendedor",
      await personaDeTalento(e.talento),
    );
    const r = await invitar(enTalento as never, invitada.p.email, "vendedor", soloTalento.localId);
    expect(r.status, await r.clone().text()).toBe(201);
    const { enlace } = (await r.json()) as { enlace: string };
    const aceptar = await invitada.n.pedir("/api/invitaciones/aceptar", {
      method: "POST",
      body: JSON.stringify({ codigo: codigoDelEnlace(enlace) }),
    });
    expect(aceptar.status, await aceptar.clone().text()).toBe(404);
  });
});
