// RF-TAL-17, por las rutas del servidor: reportar un aviso desde la ficha
// pública (con sesión o sin ella, sin caché y con el freno por IP en la
// memoria) y desde Mis postulaciones; el equipo ve el caso con sus reportes
// por motivo, nunca quién reportó, y lo desestima o retira el aviso.
import { Caso } from "@coddvisor/empleo/contratos";
import { crearFrenoPorIp, rutasDeEmpleo } from "@coddvisor/empleo/servidor";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador } from "./apoyo.ts";
import { postulacionCon } from "./entrevistas-apoyo.ts";
import {
  avisoVisible,
  type Escenario,
  entrar,
  equipo,
  escenarioEnPGlite,
  negocio,
  problema,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

/**
 * Un aviso visible de un negocio nuevo (el plan publica pocos al mes). Su
 * primer aviso pasa por la cola, donde avisoVisible aprueba todo lo pendiente:
 * cada prueba crea sus avisos antes de reportar.
 */
const avisoNuevo = async (): Promise<string> => avisoVisible(e, await negocio(e));

const reportar = (
  aviso: string,
  motivo: string,
  { n = new Navegador(e.app), opId = crypto.randomUUID(), ip = "203.0.113.7" } = {},
) =>
  n.pedir(`/api/talento/publico/avisos/${aviso}/reportes`, {
    method: "POST",
    headers: { "cf-connecting-ip": ip },
    body: JSON.stringify({ opId, motivo }),
  });

interface CasoDeLaCola {
  id: string;
  motivoDeEntrada: string;
  reportes?: number;
  motivoMasGrave?: string | null;
}

async function casoDe(aviso: string): Promise<CasoDeLaCola | undefined> {
  const [fila] = await e.dueno<{ id: string }>(
    "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'reporte' and situacion = 'pendiente'",
    [aviso],
  );
  const cola = (await (await (await equipo(e)).pedir("/api/equipo/talento/revisiones")).json()) as {
    casos: CasoDeLaCola[];
  };
  return cola.casos.find((c) => c.id === fila?.id);
}

describe("RF-TAL-17: reportar un aviso por el servidor", () => {
  it("RF-TAL-17: los catálogos públicos traen los seis motivos de la lista cerrada", async () => {
    const r = await new Navegador(e.app).pedir("/api/talento/publico/catalogos");
    const c = (await r.json()) as { motivosDeReporte: { codigo: string; clave: string }[] };
    expect(c.motivosDeReporte.map((m) => m.codigo)).toEqual([
      "cobra_a_quien_postula",
      "discrimina",
      "no_es_un_trabajo",
      "sueldo_o_datos_distintos",
      "pide_datos_sensibles",
      "posible_trata",
    ]);
    expect(c.motivosDeReporte[5]?.clave).toBe("talento.reportes.motivos.posible_trata");
  });

  it("RF-TAL-17: sin sesión responde 202 sin caché y el caso aparece en la cola con su motivo", async () => {
    const aviso = await avisoNuevo();
    const r = await reportar(aviso, "posible_trata");
    expect(r.status, await r.clone().text()).toBe(202);
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    expect(await r.json()).toEqual({ recibido: true });
    const caso = await casoDe(aviso);
    expect(caso).toMatchObject({
      motivoDeEntrada: "reporte",
      reportes: 1,
      motivoMasGrave: "posible_trata",
    });
  });

  it("RF-TAL-17: la IP no queda en la base", async () => {
    const aviso = await avisoNuevo();
    const ip = "198.51.100.23";
    expect((await reportar(aviso, "discrimina", { ip })).status).toBe(202);
    const filas = await e.dueno<{ fila: string }>(
      "select row_to_json(r)::text as fila from control.reporte_de_aviso r where aviso_publicado_id = $1",
      [aviso],
    );
    expect(filas).toHaveLength(1);
    expect(filas[0]?.fila).not.toContain(ip);
  });

  it("RF-TAL-17: un motivo que no es de la lista es 400; un aviso que no está a la vista, 404 sin caché", async () => {
    const aviso = await avisoNuevo();
    const malo = await reportar(aviso, "no_me_gusto");
    expect(malo.status).toBe(400);
    expect(malo.headers.get("cache-control")).toBe("private, no-store");
    const ninguno = await reportar(crypto.randomUUID(), "discrimina");
    expect(ninguno.status).toBe(404);
    expect(ninguno.headers.get("cache-control")).toBe("private, no-store");
    expect((await problema(ninguno)).clave).toBe("talento.errores.no_encontrado");
  });

  it("RF-TAL-17: el mismo op_id con otro motivo es 409", async () => {
    const aviso = await avisoNuevo();
    const opId = crypto.randomUUID();
    expect((await reportar(aviso, "discrimina", { opId })).status).toBe(202);
    expect((await reportar(aviso, "discrimina", { opId })).status).toBe(202);
    const otro = await reportar(aviso, "posible_trata", { opId });
    expect(otro.status).toBe(409);
    expect((await problema(otro)).clave).toBe("talento.errores.operacion_repetida");
  });

  it("RF-TAL-17: la cuenta que pasa su tope del día recibe 429 con cuándo se libera", async () => {
    const p = await entrar(e);
    const [politica] = await e.dueno<{ id: string }>(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), 'PE', 'talento.reportes_por_cuenta_al_dia', '2000-01-01', 1, 'prueba') returning id",
    );
    try {
      const a = await avisoNuevo();
      const b = await avisoNuevo();
      expect((await reportar(a, "discrimina", { n: p.n })).status).toBe(202);
      const r = await reportar(b, "discrimina", { n: p.n });
      expect(r.status).toBe(429);
      const { clave, detalle } = await problema(r);
      expect(clave).toBe("talento.errores.tope_de_reportes");
      expect(Date.parse(detalle?.[0] ?? "")).toBeGreaterThan(Date.now());
    } finally {
      await e.dueno("update empleo.politica set estado = 'eliminado' where id = $1", [
        politica?.id,
      ]);
    }
  });

  it("RF-TAL-17: el equipo lee el caso con sus reportes por motivo, sin saber quién reportó, y lo desestima", async () => {
    const aviso = await avisoNuevo();
    const p = await entrar(e);
    expect((await reportar(aviso, "cobra_a_quien_postula", { n: p.n })).status).toBe(202);
    expect((await reportar(aviso, "discrimina")).status).toBe(202);
    const caso = await casoDe(aviso);
    const n = await equipo(e);
    const r = await n.pedir(`/api/equipo/talento/revisiones/${caso?.id}`);
    expect(r.status).toBe(200);
    const texto = await r.clone().text();
    expect(texto).not.toContain(p.cuenta);
    const leido = (await r.json()) as {
      motivoDeEntrada: string;
      reportes: { motivos: { motivo: string; veces: number }[]; deMas: number; primeroEn: string };
    };
    expect(leido.motivoDeEntrada).toBe("reporte");
    expect(leido.reportes.motivos).toEqual([
      { motivo: "cobra_a_quien_postula", veces: 1 },
      { motivo: "discrimina", veces: 1 },
    ]);
    expect(leido.reportes.deMas).toBe(0);
    expect(Date.parse(leido.reportes.primeroEn)).not.toBeNaN();
    const d = await n.pedir(`/api/equipo/talento/revisiones/${caso?.id}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "aprobar" }),
    });
    expect(d.status).toBe(200);
    expect((await new Navegador(e.app).pedir(`/api/talento/publico/avisos/${aviso}`)).status).toBe(
      200,
    );
  });

  it("RF-TAL-17: el caso trae los textos que se reportaron, con los decimales de su moneda en cada sueldo", async () => {
    // El negocio lo escribió «1300».
    const aviso = await avisoVisible(e, await negocio(e), { sueldo: "1300" });
    expect((await reportar(aviso, "discrimina")).status).toBe(202);
    const caso = await casoDe(aviso);
    const n = await equipo(e);
    const leer = async (id: string | undefined) => {
      const r = await n.pedir(`/api/equipo/talento/revisiones/${id}`);
      expect(r.status).toBe(200);
      return Caso.parse(await r.json());
    };
    const leido = await leer(caso?.id);
    expect(leido.avisoHoy).toBe("a_la_vista");
    expect(leido.textos).toEqual([
      {
        papel: "publicada",
        igualAlDeHoy: true,
        puesto: leido.puesto,
        tareas: leido.tareas,
        oficio: leido.oficio,
        pideExperiencia: leido.pideExperiencia,
        opciones: leido.opciones,
      },
    ]);
    expect(leido.textos?.[0]?.opciones.map((o) => o.sueldo)).toEqual(["1300.00"]);
    // El caso de su primer aviso cumple el mismo contrato, sin textos.
    const [primero] = await e.dueno<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'primer_aviso'",
      [aviso],
    );
    const otro = await leer(primero?.id);
    expect(otro.motivoDeEntrada).toBe("primer_aviso");
    expect(otro.avisoHoy).toBeNull();
    expect(otro.textos).toBeNull();
  });

  it("RF-TAL-17: retirar el aviso lo saca de lo público", async () => {
    const aviso = await avisoNuevo();
    expect((await reportar(aviso, "no_es_un_trabajo")).status).toBe(202);
    const caso = await casoDe(aviso);
    const r = await (await equipo(e)).pedir(`/api/equipo/talento/revisiones/${caso?.id}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "rechazar", motivo: "no_es_un_trabajo" }),
    });
    expect(r.status).toBe(200);
    expect((await new Navegador(e.app).pedir(`/api/talento/publico/avisos/${aviso}`)).status).toBe(
      404,
    );
    expect((await reportar(aviso, "no_es_un_trabajo")).status).toBe(404);
  });

  it("RF-TAL-17: quien bloqueó reporta desde su postulación aunque el aviso esté cerrado; otra cuenta, 404", async () => {
    const c = await postulacionCon(e, "me_interesa");
    const bloqueo = await c.p.n.pedir(`/api/talento/mis-postulaciones/${c.id}/bloquear`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    expect(bloqueo.status).toBe(200);
    const cerrar = await c.g.n.pedir(`/api/talento/avisos/${c.aviso}/cerrar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "termino", desde: "publicado" }),
    });
    expect(cerrar.status).toBe(200);
    const cuerpo = JSON.stringify({ opId: crypto.randomUUID(), motivo: "pide_datos_sensibles" });
    const r = await c.p.n.pedir(`/api/talento/mis-postulaciones/${c.id}/reportar`, {
      method: "POST",
      body: cuerpo,
    });
    expect(r.status, await r.clone().text()).toBe(202);
    const otra = await entrar(e);
    const ajena = await otra.n.pedir(`/api/talento/mis-postulaciones/${c.id}/reportar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "pide_datos_sensibles" }),
    });
    expect(ajena.status).toBe(404);
    expect((await problema(ajena)).clave).toBe("talento.errores.postulacion_no_encontrada");
    const sinSesion = await new Navegador(e.app).pedir(
      `/api/talento/mis-postulaciones/${c.id}/reportar`,
      {
        method: "POST",
        body: cuerpo,
      },
    );
    expect(sinSesion.status).toBe(403);
  });
});

describe("RF-TAL-17: el freno por IP", () => {
  it("RF-TAL-17: pasado el tope de la hora, la misma IP recibe 429; otra IP sigue", async () => {
    const conFreno = await escenarioEnPGlite(google, { frenoDeReportes: crearFrenoPorIp(2) });
    const duena = await negocio(conFreno);
    const aviso = await avisoVisible(conFreno, duena);
    const pedir = (ip: string) =>
      new Navegador(conFreno.app).pedir(`/api/talento/publico/avisos/${aviso}/reportes`, {
        method: "POST",
        headers: { "cf-connecting-ip": ip },
        body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "discrimina" }),
      });
    expect((await pedir("192.0.2.1")).status).toBe(202);
    expect((await pedir("192.0.2.1")).status).toBe(202);
    const frenado = await pedir("192.0.2.1");
    expect(frenado.status).toBe(429);
    expect(frenado.headers.get("cache-control")).toBe("private, no-store");
    expect((await problema(frenado)).clave).toBe("talento.errores.demasiados_reportes");
    expect((await pedir("192.0.2.2")).status).toBe(202);
  });

  it("RF-TAL-17: el freno cuenta por hora y empieza de nuevo en la siguiente", () => {
    let ahora = Date.UTC(2026, 11, 7, 10, 0, 0);
    const freno = crearFrenoPorIp(1, () => ahora);
    expect(freno.permitir("192.0.2.9")).toBe(true);
    expect(freno.permitir("192.0.2.9")).toBe(false);
    ahora += 3_600_000;
    expect(freno.permitir("192.0.2.9")).toBe(true);
  });

  it("RF-TAL-17: con muchas IP distintas en la misma hora, la memoria del freno no pasa de su techo", () => {
    const freno = crearFrenoPorIp(1, () => Date.UTC(2026, 11, 7, 10, 0, 0), 50);
    for (let i = 0; i < 500; i++) expect(freno.permitir(`198.51.100.${i}`)).toBe(true);
    expect(freno.llavesEnMemoria()).toBeLessThanOrEqual(50);
    // La más reciente sigue contada.
    expect(freno.permitir("198.51.100.499")).toBe(false);
  });

  it("RF-TAL-17: la IP sale del encabezado de confianza que da el entorno, no de uno fijo", async () => {
    const vistas: (string | null)[] = [];
    const freno = {
      permitir: (ip: string | null) => {
        vistas.push(ip);
        return false;
      },
      llavesEnMemoria: () => 0,
    };
    const app = rutasDeEmpleo({
      origenDeLaWeb: "https://talento.prueba",
      base: { enTransaccion: () => Promise.reject(new Error("no debe llegar a la base")) },
      portero: {
        abrirPersona: async () => true,
        abrirNegocio: async () => true,
        abrirEquipo: async () => true,
      },
      sesion: async () => null,
      consultas: {},
      frenoDeReportes: freno,
      cabeceraDeLaIp: "x-ip-del-borde",
    });
    const r = await app.request(`/api/talento/publico/avisos/${crypto.randomUUID()}/reportes`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "cf-connecting-ip": "192.0.2.1",
        "x-ip-del-borde": "203.0.113.50",
      },
      body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "discrimina" }),
    });
    expect(r.status).toBe(429);
    expect(vistas).toEqual(["203.0.113.50"]);
  });
});

describe("RF-TAL-17: una sesión de una cuenta que no está activa no reporta", () => {
  it("RF-TAL-17: si la cuenta de la sesión no abre, responde 403 sin_sesion y no reporta", async () => {
    const consultas: string[] = [];
    const app = rutasDeEmpleo({
      origenDeLaWeb: "https://talento.prueba",
      base: {
        enTransaccion: (fn) =>
          fn({
            consultar: async (q: string) => {
              consultas.push(q);
              return [];
            },
          }),
      },
      portero: {
        abrirPersona: async () => false,
        abrirNegocio: async () => true,
        abrirEquipo: async () => true,
      },
      sesion: async () => ({ cuenta: crypto.randomUUID(), sesion: "s", negocioActivo: null }),
      consultas: {},
      frenoDeReportes: crearFrenoPorIp(30),
      cabeceraDeLaIp: "cf-connecting-ip",
    });
    const r = await app.request(`/api/talento/publico/avisos/${crypto.randomUUID()}/reportes`, {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "192.0.2.1" },
      body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "discrimina" }),
    });
    expect(r.status).toBe(403);
    expect(((await r.json()) as { clave: string }).clave).toBe("talento.errores.sin_sesion");
    expect(consultas).toEqual([]);
  });
});
