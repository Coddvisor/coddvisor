// R4, la entrevista y el celular: el negocio propone una entrevista desde Me
// interesa, la persona la acepta o la cancela, el negocio la cancela
// (RF-TAL-14), y solo con la entrevista aceptada el negocio recibe el celular
// y la persona la dirección exacta (RF-TAL-11), por las rutas del servidor.
// Lo ajeno va en entrevistas-entre-negocios.test.ts; las carreras, en carreras/.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { negocioEnPeru } from "./apoyo.ts";
import {
  aceptada,
  aceptar,
  cancelarDelNegocio,
  cancelarMia,
  contacto,
  direccionVerificada,
  enDias,
  huellaDelCaso,
  miEntrevista,
  postulacionCon,
  proponer,
  propuesta,
  seguimiento,
  verificarDireccion,
} from "./entrevistas-apoyo.ts";
import {
  type Escenario,
  equipo,
  escenarioEnPGlite,
  integrante,
  leer,
  type Negocio,
  negocio,
  PERFIL_COMPLETO,
  problema,
  responder,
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

const DIRECCION = negocioEnPeru("").local.direccion;

type Seguimiento = {
  id: string;
  situacion: string;
  entrevista: { id: string; situacion: string; version: number; zonaHoraria: string } | null;
  eventos: { hacia: string; quien: string; entrevistaId: string | null }[];
};

describe("RF-TAL-14: proponer, aceptar y cancelar la entrevista", () => {
  it("RF-TAL-14: el negocio propone; la persona la ve y la acepta; el negocio lo ve en el seguimiento, sin cachés", async () => {
    const { g, p, id, aviso } = await postulacionCon(e);
    const opId = crypto.randomUUID();
    const r = await proponer(g, id, enDias(2), "15:30", opId);
    expect(r.status, await r.clone().text()).toBe(201);
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    const { id: entrevista } = (await r.json()) as { id: string };
    // El mismo op_id no propone dos veces.
    const otra = await proponer(g, id, enDias(2), "15:30", opId);
    expect(otra.status).toBe(201);
    expect(((await otra.json()) as { id: string }).id).toBe(entrevista);

    const vista = await miEntrevista(p, id);
    expect(vista).toMatchObject({ id: entrevista, situacion: "propuesta", direccion: null });
    expect(vista?.local).toBe(negocioEnPeru("").local.nombre);

    const ok = await aceptar(p, entrevista, vista?.version ?? 0);
    expect(ok.status, await ok.clone().text()).toBe(200);
    expect(ok.headers.get("cache-control")).toBe("private, no-store");
    expect(await ok.json()).toEqual({ id: entrevista, situacion: "aceptada" });

    const s = await seguimiento(g, id);
    expect(s.status).toBe(200);
    expect(s.headers.get("cache-control")).toBe("private, no-store");
    const texto = await s.text();
    for (const dato of [PERFIL_COMPLETO.nombre, PERFIL_COMPLETO.celular, p.cuenta])
      expect(texto).not.toContain(dato);
    const seg = JSON.parse(texto) as Seguimiento;
    expect(seg).toMatchObject({
      id,
      situacion: "me_interesa",
      entrevista: { id: entrevista, situacion: "aceptada", zonaHoraria: "America/Lima" },
    });
    expect(seg.eventos.map((x) => `${x.quien}:${x.hacia}`)).toEqual([
      "persona:enviada",
      "negocio:me_interesa",
      "negocio:entrevista_propuesta",
      "persona:entrevista_aceptada",
    ]);
    expect(seg.eventos.at(-1)?.entrevistaId).toBe(entrevista);

    // La persona ve su entrevista y su línea de tiempo dice también los pasos de la entrevista.
    const detalle = (await (await p.n.pedir(`/api/talento/mis-postulaciones/${id}`)).json()) as {
      eventos: { hacia: string }[];
      entrevista: { situacion: string } | null;
    };
    expect(detalle.eventos.map((x) => x.hacia)).toEqual([
      "enviada",
      "me_interesa",
      "entrevista_propuesta",
      "entrevista_aceptada",
    ]);
    expect(detalle.entrevista?.situacion).toBe("aceptada");

    // La lista del negocio dice la situación y el momento de la entrevista.
    const lista = (await (
      await g.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`)
    ).json()) as {
      postulaciones: {
        id: string;
        entrevistaSituacion: string | null;
        entrevistaEn: string | null;
      }[];
    };
    const fila = lista.postulaciones.find((x) => x.id === id);
    expect(fila?.entrevistaSituacion).toBe("aceptada");
    expect(fila?.entrevistaEn).not.toBeNull();
  });

  it("RF-TAL-14: con una entrevista vigente no se propone otra (CV075); cancelada, sí", async () => {
    const { g, p, id } = await postulacionCon(e);
    const entrevista = await propuesta(g, id);
    const segunda = await proponer(g, id);
    expect(segunda.status).toBe(409);
    expect((await problema(segunda)).clave).toBe("talento.errores.entrevista_vigente");

    const vista = await miEntrevista(p, id);
    const r = await cancelarMia(p, entrevista, vista?.version ?? 0);
    expect(r.status, await r.clone().text()).toBe(200);
    expect(await r.json()).toEqual({ id: entrevista, situacion: "cancelada" });
    expect((await miEntrevista(p, id))?.canceladaPor).toBe("persona");
    expect((await proponer(g, id)).status).toBe(201);
  });

  it("RF-TAL-14: aceptar o cancelar sobre una versión vieja, o una ya cancelada, es CV076", async () => {
    const { g, p, id } = await postulacionCon(e);
    const entrevista = await propuesta(g, id);
    const vista = await miEntrevista(p, id);
    const version = vista?.version ?? 0;
    const vieja = await aceptar(p, entrevista, version + 1);
    expect(vieja.status).toBe(409);
    expect((await problema(vieja)).clave).toBe("talento.errores.entrevista_cambio");

    const s = (await (await seguimiento(g, id)).json()) as Seguimiento;
    const delNegocio = await cancelarDelNegocio(g, entrevista, s.entrevista?.version ?? 0);
    expect(delNegocio.status, await delNegocio.clone().text()).toBe(200);
    expect(await delNegocio.json()).toEqual({ id: entrevista, situacion: "cancelada" });
    expect((await miEntrevista(p, id))?.canceladaPor).toBe("negocio");

    const tarde = await aceptar(p, entrevista, version);
    expect(tarde.status).toBe(409);
    expect((await problema(tarde)).clave).toBe("talento.errores.entrevista_cambio");
    const otraVez = await cancelarDelNegocio(g, entrevista, s.entrevista?.version ?? 0);
    expect(otraVez.status).toBe(409);
    expect((await problema(otraVez)).clave).toBe("talento.errores.entrevista_cambio");
  });

  it("RF-TAL-14: un día que ya pasó o que queda fuera del plazo es CV077, con los días del plazo", async () => {
    const { g, id } = await postulacionCon(e);
    for (const fecha of [enDias(-1), enDias(45)]) {
      const r = await proponer(g, id, fecha);
      expect(r.status, fecha).toBe(422);
      expect(await problema(r)).toEqual(
        expect.objectContaining({
          clave: "talento.errores.entrevista_fuera_de_plazo",
          detalle: ["30"],
        }),
      );
    }
  });

  it("RF-TAL-14: sin Me interesa no se propone (CV074); un cuerpo inválido es 400", async () => {
    const { g, id } = await postulacionCon(e, "para_la_proxima");
    const r = await proponer(g, id);
    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("talento.errores.sin_me_interesa");
    for (const [fecha, hora] of [
      ["mañana", "10:00"],
      [enDias(1), "25:00"],
      [enDias(1), "10"],
    ]) {
      const malo = await proponer(g, id, fecha, hora);
      expect(malo.status, `${fecha} ${hora}`).toBe(400);
    }
    const sinVersion = await g.n.pedir(
      `/api/talento/negocio/entrevistas/${crypto.randomUUID()}/cancelar`,
      { method: "POST", body: JSON.stringify({ opId: crypto.randomUUID() }) },
    );
    expect(sinVersion.status).toBe(400);
  });

  it("RF-TAL-14: un integrante sin el permiso de revisar no propone ni ve el seguimiento", async () => {
    const { g, id } = await postulacionCon(e);
    const vendedor = await integrante(e, g, "vendedor");
    const r = await proponer(vendedor, id);
    expect(r.status).toBe(403);
    expect((await problema(r)).clave).toBe("talento.errores.sin_permiso_revisar");
    const s = await seguimiento(vendedor, id);
    expect(s.status).toBe(403);
    expect((await problema(s)).clave).toBe("talento.errores.sin_permiso_revisar");
  });
});

describe("RF-TAL-14: responder no cancela una entrevista que quien responde no vio", () => {
  const abierta = async (g: Negocio, id: string) => {
    const { version } = (await (await leer(g, id)).json()) as { version: number };
    const { entrevista } = (await (await seguimiento(g, id)).json()) as Seguimiento;
    return { version, vista: entrevista && { id: entrevista.id, version: entrevista.version } };
  };
  const enQueVa = async (g: Negocio, id: string) =>
    (await (await seguimiento(g, id)).json()) as Seguimiento;

  it("RF-TAL-14: otra persona del equipo la propuso justo antes: 409, y la entrevista sigue", async () => {
    const { g, id } = await postulacionCon(e);
    const antes = await abierta(g, id);
    expect(antes.vista).toBeNull();
    const socio = await integrante(e, g, "dueno");
    const entrevista = await propuesta(socio, id);
    const r = await responder(g, id, "esta_vez_no", antes.version, "otra_persona");
    expect(r.status, await r.clone().text()).toBe(409);
    expect((await problema(r)).clave).toBe("talento.errores.no_se_respondio");
    expect(await enQueVa(g, id)).toMatchObject({
      situacion: "me_interesa",
      entrevista: { id: entrevista, situacion: "propuesta" },
    });
    // Con la entrevista a la vista, la misma respuesta sí sale y la cancela.
    const ahora = await abierta(g, id);
    const otra = await responder(
      g,
      id,
      "esta_vez_no",
      ahora.version,
      "otra_persona",
      undefined,
      ahora.vista,
    );
    expect(otra.status, await otra.clone().text()).toBe(200);
    expect((await enQueVa(g, id)).entrevista).toBeNull();
  });

  it("RF-TAL-14: la persona la aceptó después de verla propuesta: 409, y sigue aceptada", async () => {
    const { g, p, id } = await postulacionCon(e);
    const entrevista = await propuesta(g, id);
    const antes = await abierta(g, id);
    expect((await aceptar(p, entrevista, antes.vista?.version ?? 0)).status).toBe(200);
    const r = await responder(
      g,
      id,
      "para_la_proxima",
      antes.version,
      null,
      undefined,
      antes.vista,
    );
    expect(r.status, await r.clone().text()).toBe(409);
    expect((await enQueVa(g, id)).entrevista?.situacion).toBe("aceptada");
  });

  it("RF-TAL-14: quien no dice qué entrevista vio no cancela ninguna", async () => {
    const { g, id } = await postulacionCon(e);
    const { version } = await abierta(g, id);
    await propuesta(g, id);
    const r = await g.n.pedir(`/api/talento/negocio/postulaciones/${id}/toques`, {
      method: "POST",
      body: JSON.stringify({
        opId: crypto.randomUUID(),
        toque: "para_la_proxima",
        motivo: null,
        version,
      }),
    });
    expect(r.status, await r.clone().text()).toBe(409);
    expect((await enQueVa(g, id)).entrevista?.situacion).toBe("propuesta");
  });
});

describe("RF-TAL-11: el celular y la dirección, solo con la entrevista aceptada", () => {
  it("RF-TAL-11: con el celular viene hasta cuándo se puede ver, según la política, y la hora en que se entregó", async () => {
    const { g, p, id } = await postulacionCon(e);
    const entrevista = await aceptada(g, p, id);
    const r = await contacto(g, id);
    expect(r.status, await r.clone().text()).toBe(200);
    const datos = (await r.json()) as { visibleHasta: string; vistoEn: string };
    const [f] = await e.dueno<{ hasta: string; visto: string }>(
      `select (e.inicia_en + make_interval(hours => empleo.politica_vigente('PE', 'talento.horas_celular_despues', current_date)))::text as hasta,
              (select max(v.visto_en) from empleo.celular_visto v where v.postulacion_id = e.postulacion_id)::text as visto
         from empleo.entrevista e where e.id = $1`,
      [entrevista],
    );
    expect(new Date(datos.visibleHasta).getTime()).toBe(new Date(f?.hasta ?? "").getTime());
    expect(new Date(datos.vistoEn).getTime()).toBe(new Date(f?.visto ?? "").getTime());
  });

  it("RF-TAL-11: sin entrevista o con la entrevista propuesta no hay celular (CV079) ni dirección", async () => {
    const { g, p, id } = await postulacionCon(e);
    const sin = await contacto(g, id);
    expect(sin.status).toBe(409);
    const texto = await sin.text();
    expect(texto).not.toContain(PERFIL_COMPLETO.celular);
    expect(JSON.parse(texto)).toMatchObject({ clave: "talento.errores.sin_entrevista_aceptada" });

    await propuesta(g, id);
    const propuestaSola = await contacto(g, id);
    expect(propuestaSola.status).toBe(409);
    const detalle = await (await p.n.pedir(`/api/talento/mis-postulaciones/${id}`)).text();
    expect(detalle).not.toContain(DIRECCION);
  });

  it("RF-TAL-11: aceptada, el negocio recibe el celular y la persona la dirección; cancelada, ya no", async () => {
    const { g, p, id } = await postulacionCon(e);
    // En el local, la primera pide la dirección verificada (decisión del 12-dic-2026).
    await direccionVerificada(e, g);
    const entrevista = await aceptada(g, p, id, "en_local");
    const r = await contacto(g, id);
    expect(r.status, await r.clone().text()).toBe(200);
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    expect(await r.json()).toEqual({
      celular: PERFIL_COMPLETO.celular,
      visibleHasta: expect.any(String),
      vistoEn: expect.any(String),
    });
    const vista = await miEntrevista(p, id);
    expect(vista).toMatchObject({ situacion: "aceptada", direccion: DIRECCION });

    const cancelada = await cancelarMia(p, entrevista, vista?.version ?? 0);
    expect(cancelada.status).toBe(200);
    expect((await contacto(g, id)).status).toBe(409);
    expect((await miEntrevista(p, id))?.direccion).toBeNull();
  });

  it("RF-TAL-11: pedir el celular no gasta lecturas y queda anotado una vez por día", async () => {
    const { g, p, id } = await postulacionCon(e);
    await aceptada(g, p, id);
    expect((await contacto(g, id)).status).toBe(200);
    expect((await contacto(g, id)).status).toBe(200);
    const [f] = await e.dueno<{ n: number; gasta: boolean }>(
      "select count(*)::int as n, bool_or(usa_cupo) as gasta from control.postulacion_vista where postulacion_id = $1 and puerta = 'contacto'",
      [id],
    );
    expect(f).toEqual({ n: 1, gasta: false });
  });
});

describe("RF-TAL-14: la primera entrevista es por llamada (decisión del 12-dic-2026)", () => {
  it("RF-TAL-14: con un RUC de persona natural, la primera en el local es 422 y por llamada se propone", async () => {
    const g = await negocio(e, "personaNatural");
    const { id } = await postulacionCon(e, "me_interesa", g);
    const r = await proponer(g, id, enDias(1), "10:00", crypto.randomUUID(), "en_local");
    expect(r.status).toBe(422);
    expect(await problema(r)).toMatchObject({
      clave: "talento.errores.primera_entrevista_por_llamada",
    });
    const llamada = await proponer(g, id, enDias(1), "10:00", crypto.randomUUID(), "por_llamada");
    expect(llamada.status, await llamada.clone().text()).toBe(201);
  });

  it("RF-TAL-14: si la dirección cambia después de proponer la primera en el local, la persona no la acepta y no recibe la dirección", async () => {
    const { g, p, id } = await postulacionCon(e);
    await direccionVerificada(e, g);
    const entrevista = await propuesta(g, id, "en_local");
    await e.dueno(
      "update nucleo.establecimiento set direccion = 'Casa sin revisar 9' where id = $1",
      [g.localId],
    );
    const vista = await miEntrevista(p, id);
    expect(vista).toMatchObject({
      direccion: null,
      direccionPorRevisar: true,
      procesoDetenido: false,
    });
    const r = await aceptar(p, entrevista, vista?.version ?? 0);
    expect(r.status).toBe(422);
    expect(await problema(r)).toMatchObject({
      clave: "talento.errores.entrevista_direccion_por_revisar",
    });
    const s = (await (await seguimiento(g, id)).json()) as {
      entrevista: { direccionPorRevisar: boolean };
    };
    expect(s.entrevista.direccionPorRevisar).toBe(true);
  });

  it("RF-TAL-14: persona jurídica sin la dirección verificada es 422; verificada por el equipo, se propone", async () => {
    const { g, id } = await postulacionCon(e);
    const sin = await proponer(g, id, enDias(1), "10:00", crypto.randomUUID(), "en_local");
    expect(sin.status).toBe(422);
    expect(await problema(sin)).toMatchObject({ clave: "talento.errores.direccion_sin_verificar" });
    await direccionVerificada(e, g);
    const con = await proponer(g, id, enDias(1), "10:00", crypto.randomUUID(), "en_local");
    expect(con.status, await con.clone().text()).toBe(201);
  });

  it("RF-TAL-14: el seguimiento dice si es la primera y si puede ser en el local, sin la dirección", async () => {
    const { g, id } = await postulacionCon(e);
    const antes = await seguimiento(g, id);
    expect(antes.status).toBe(200);
    const cuerpo = await antes.text();
    expect(cuerpo).not.toContain(DIRECCION);
    expect(JSON.parse(cuerpo)).toMatchObject({
      primeraEntrevista: true,
      enLocal: { permitido: false, motivo: "direccion_sin_verificar" },
    });
    await direccionVerificada(e, g);
    expect(await (await seguimiento(g, id)).json()).toMatchObject({
      primeraEntrevista: true,
      enLocal: { permitido: true, motivo: null },
    });
  });
});

describe("RF-TAL-25: el equipo verifica la dirección del local, por su ruta", () => {
  it("RF-TAL-25: sin ser del equipo es 404, como la cola (R13); una persona natural es 422; verificar y repetir dan la misma hora", async () => {
    const { g } = await postulacionCon(e);
    const ajeno = await g.n.pedir(
      `/api/equipo/talento/negocios/${g.negocioId}/locales/${g.localId}/direccion`,
      { method: "POST", body: JSON.stringify({ verificada: true }) },
    );
    expect(ajeno.status).toBe(404);

    const natural = await negocio(e, "personaNatural");
    await postulacionCon(e, "me_interesa", natural);
    const r = await verificarDireccion(e, natural);
    expect(r.status).toBe(422);
    expect(await problema(r)).toMatchObject({
      clave: "talento.errores.direccion_de_persona_natural",
    });

    const primera = await verificarDireccion(e, g);
    expect(primera.status, await primera.clone().text()).toBe(200);
    expect(primera.headers.get("cache-control")).toBe("private, no-store");
    const { verificadaEn } = (await primera.json()) as { verificadaEn: string };
    const otra = (await (await verificarDireccion(e, g)).json()) as { verificadaEn: string };
    expect(otra.verificadaEn).toBe(verificadaEn);
    const revocada = (await (await verificarDireccion(e, g, false)).json()) as {
      verificada: boolean;
    };
    expect(revocada.verificada).toBe(false);
    const deOtro = await verificarDireccion(e, g, true, natural.localId);
    expect(deOtro.status).toBe(404);
  });

  it("RF-TAL-25: si la dirección cambió desde que el equipo leyó el caso, es 409 y no se marca", async () => {
    const { g } = await postulacionCon(e);
    const vista = await huellaDelCaso(e, g);
    await e.dueno("update nucleo.establecimiento set direccion = 'Otra casa 7' where id = $1", [
      g.localId,
    ]);
    const r = await verificarDireccion(e, g, true, g.localId, vista);
    expect(r.status).toBe(409);
    expect(await problema(r)).toMatchObject({ clave: "talento.errores.direccion_cambio" });
    const sinHuella = await (await equipo(e)).pedir(
      `/api/equipo/talento/negocios/${g.negocioId}/locales/${g.localId}/direccion`,
      { method: "POST", body: JSON.stringify({ verificada: true }) },
    );
    expect(sinHuella.status).toBe(400);
    const nueva = await verificarDireccion(e, g);
    expect(nueva.status, await nueva.clone().text()).toBe(200);
  });
});
