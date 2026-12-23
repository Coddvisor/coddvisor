// R40: lo que el negocio lee antes de publicar. Cuántas publicaciones le quedan en el
// mes (RF-TAL-05), solo a quien publica (RF-TAL-18), y los parámetros del mínimo
// (RF-TAL-03), vacíos si al país le falta alguno.
import type { ParaPublicar } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Navegador } from "./apoyo.ts";
import { cambiarSituacion, conPlan, invitada, sumarLocal } from "./integrantes-apoyo.ts";
import {
  avisoEnviado,
  avisoVisible,
  cerrarAviso,
  type Escenario,
  entrar,
  escenarioEnPGlite,
  integrante,
  negocio,
  type Persona,
  problema,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  e = await escenarioEnPGlite(google);
});

const pedir = (p: Persona) => p.n.pedir("/api/talento/para-publicar");
async function grupos(p: Persona): Promise<ParaPublicar["grupos"]> {
  const r = await pedir(p);
  expect(r.status, await r.clone().text()).toBe(200);
  expect(r.headers.get("cache-control")).toBe("private, no-store");
  return ((await r.json()) as ParaPublicar).grupos;
}
const quedan = async (p: Persona) => (await grupos(p))[0]?.publicaciones;

describe("RF-TAL-05: cuántas publicaciones quedan", () => {
  it("RF-TAL-05: con 1 de 3 usadas quedan 2, y con las 3 no queda ninguna", async () => {
    const g = await negocio(e);
    expect(await quedan(g)).toEqual({ delMes: 3, usadas: 0, quedan: 3 });
    await avisoVisible(e, g);
    expect(await quedan(g)).toEqual({ delMes: 3, usadas: 1, quedan: 2 });
    await avisoEnviado(g);
    await avisoEnviado(g);
    expect(await quedan(g)).toEqual({ delMes: 3, usadas: 3, quedan: 0 });
    // Lo que dice es lo que pasa: la siguiente se rechaza.
    await expect(avisoEnviado(g)).rejects.toThrow();
  });

  it("RF-TAL-05: un aviso cerrado para corregir y vuelto a publicar gasta otra, mientras no exista el camino gratis (R8, T29)", async () => {
    const g = await negocio(e);
    const id = await avisoVisible(e, g);
    expect((await cerrarAviso(g, id)).status).toBe(200);
    const r = await g.n.pedir(`/api/talento/avisos/${id}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), desde: "cerrado" }),
    });
    expect(r.status, await r.clone().text()).toBe(200);
    expect(await quedan(g)).toEqual({ delMes: 3, usadas: 2, quedan: 1 });
  });

  it("RF-TAL-05: el mes es el del local, y las de otro mes no cuentan", async () => {
    const g = await negocio(e);
    await avisoVisible(e, g);
    const [f] = await e.dueno<{ hoy: string }>(
      "select (now() at time zone 'America/Lima')::date::text as hoy",
    );
    const [grupo] = await grupos(g);
    expect(grupo?.fecha).toBe(f?.hoy);
    expect(grupo?.locales).toEqual([g.localId]);
    expect(grupo?.diasPublicado).toBeGreaterThan(0);
    await e.dueno(
      `insert into empleo.publicacion_usada (tenant_id, id, aviso_id, tipo, fecha_del_mes)
       select tenant_id, gen_random_uuid(), aviso_id, 'renovacion', (fecha_del_mes - interval '1 month')::date
         from empleo.publicacion_usada`,
    );
    expect(await quedan(g)).toEqual({ delMes: 3, usadas: 1, quedan: 2 });
  });

  // Las dos puntas del calendario: a toda hora, una de ellas no está en el día de UTC.
  it.each(["Pacific/Kiritimati", "Pacific/Pago_Pago"])(
    "RF-TAL-05: el día y su mes son los del local, en %s",
    async (zona) => {
      const g = await negocio(e);
      await e.dueno("update nucleo.establecimiento set zona_horaria = $1", [zona]);
      const [f] = await e.dueno<{ hoy: string }>(
        "select (now() at time zone $1)::date::text as hoy",
        [zona],
      );
      expect((await grupos(g))[0]?.fecha).toBe(f?.hoy);
    },
  );

  it("RF-TAL-05: si el plan bajó y ya usó más, no quedan menos de cero", async () => {
    const g = await negocio(e);
    await avisoVisible(e, g);
    await e.dueno(
      "update configuracion.derecho set valor = 0 where clave = 'talento.publicaciones_al_mes'",
    );
    expect(await quedan(g)).toEqual({ delMes: 0, usadas: 1, quedan: 0 });
  });

  it("RF-TAL-05: un negocio no ve lo que usó otro", async () => {
    const uno = await negocio(e);
    const otro = await negocio(e);
    await avisoVisible(e, uno);
    expect(await quedan(otro)).toEqual({ delMes: 3, usadas: 0, quedan: 3 });
    expect((await grupos(otro))[0]?.locales).toEqual([otro.localId]);
  });
});

describe("RF-TAL-18: solo lo ve quien publica", () => {
  it("RF-TAL-18: un vendedor recibe 403; un encargado, solo su local", async () => {
    const g = await negocio(e);
    const vendedor = await integrante(e, g, "vendedor");
    const r = await pedir(vendedor);
    expect(r.status).toBe(403);
    expect((await problema(r)).clave).toBe("talento.errores.sin_permiso");

    await conPlan(e, g);
    const segundo = await sumarLocal(g);
    const encargado = await invitada(e, g, "encargado", segundo);
    expect((await grupos(encargado)).map((x) => x.locales)).toEqual([[segundo]]);
    expect((await grupos(g))[0]?.locales.toSorted()).toEqual([g.localId, segundo].toSorted());
  });

  it("RF-TAL-18: una encargada suspendida deja de verlo en el pedido siguiente", async () => {
    const g = await negocio(e);
    await conPlan(e, g);
    const encargada = await invitada(e, g, "encargado", g.localId);
    expect((await pedir(encargada)).status).toBe(200);
    expect((await cambiarSituacion(g, encargada.membresiaId, "suspender")).ok).toBe(true);
    expect((await pedir(encargada)).status).toBe(404);
  });

  it("RF-TAL-18: un pedido que nació en otra página no usa la sesión", async () => {
    const g = await negocio(e);
    const r = await g.n.pedir("/api/talento/para-publicar", {
      headers: { "sec-fetch-site": "cross-site" },
    });
    expect(r.status).toBe(403);
  });

  it("RF-TAL-18: sin sesión, 403; sin negocio, 404", async () => {
    expect((await new Navegador(e.app).pedir("/api/talento/para-publicar")).status).toBe(403);
    expect((await pedir(await entrar(e))).status).toBe(404);
  });
});

describe("RF-TAL-03: con qué se compara el sueldo", () => {
  it("RF-TAL-03: trae los parámetros vigentes; uno que todavía no rige no cuenta", async () => {
    const g = await negocio(e);
    const [antes] = await grupos(g);
    expect(antes?.minimo).toMatchObject({ monto: "1230", moneda: "PEN", decimales: 2 });
    expect(antes?.minimo?.unidades.map((u) => u.codigo).toSorted()).toEqual(
      ["dia", "hora", "mes", "semana"].toSorted(),
    );
    await e.dueno(
      `insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente)
       values ('PE', 'laboral.sueldo_minimo.mensual', current_date + 30, 'importe', '1300', 'PEN', 'de prueba')`,
    );
    expect((await grupos(g))[0]?.minimo).toEqual(antes?.minimo);
  });

  it("RF-TAL-03: si al país le falta un parámetro, el mínimo va vacío y las publicaciones siguen", async () => {
    const g = await negocio(e);
    await e.dueno(
      "update nucleo.parametro_legal set estado = 'inactivo' where clave = 'laboral.sueldo_minimo.completo_desde_horas_al_dia'",
    );
    const [grupo] = await grupos(g);
    expect(grupo?.minimo).toBeNull();
    expect(grupo?.publicaciones).toEqual({ delMes: 3, usadas: 0, quedan: 3 });
  });

  it("RF-TAL-03: un parámetro mal cargado es como uno que falta, no un cero", async () => {
    const g = await negocio(e);
    await e.dueno(
      `insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, norma_fuente)
       values ('PE', 'laboral.semana_laboral.dias_maximos', current_date - 2, 'texto', 'seis', 'de prueba')`,
    );
    const [grupo] = await grupos(g);
    expect(grupo?.minimo).toBeNull();
    expect(grupo?.publicaciones.quedan).toBe(3);
  });
});
