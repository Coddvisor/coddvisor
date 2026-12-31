// Una cuenta para cada lado (RF-TAL-60, R53): dos pedidos de la misma cuenta a la
// vez, sobre la imagen de Supabase. Cada carrera toma antes el candado de la
// persona, deja que los dos pedidos lleguen y lo suelta. Gane quien gane, nunca
// quedan las dos cosas: un negocio donde trabaja y algo que otro negocio le lee.
import { ENCABEZADO_DE_LA_CUENTA } from "@coddvisor/identidad/contratos/pestana";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { negocioEnPeru } from "../apoyo.ts";
import {
  cambiarSituacion,
  codigoDelEnlace,
  conPlan,
  darSegundoPaso,
  invitada,
  invitar,
} from "../integrantes-apoyo.ts";
import {
  avisoVisible,
  entrar,
  guardarPerfil,
  type Negocio,
  negocio,
  type Persona,
  personaConPerfil,
  postular,
  problema,
} from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let g: Negocio;
let aviso: string;

const regla = (encendida: boolean) =>
  t.dueno("update empleo.politica set valor = $1 where clave = 'talento.una_cuenta_por_lado'", [
    encendida ? 1 : 0,
  ]);

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  g = await negocio(t);
  await conPlan(t, g);
  await darSegundoPaso(t, g.n);
  aviso = await avisoVisible(t, await negocio(t));
  await regla(true);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

const mandar = (p: Persona, ruta: string, cuerpo: unknown) =>
  p.n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });

async function invitarA(p: Persona): Promise<string> {
  const { correo } = (await (await p.n.pedir("/api/cuenta")).json()) as { correo: string };
  const r = await invitar(g, correo, "vendedor", g.localId);
  expect(r.status, await r.clone().text()).toBe(201);
  return codigoDelEnlace(((await r.json()) as { enlace: string }).enlace);
}

/** Corre algo con el candado de la persona tomado, y lo suelta pase lo que pase. */
async function conLaPersonaTomada<T>(cuenta: string, fn: () => Promise<T>): Promise<T> {
  const c = await t.b.dueno.reserve();
  try {
    await c`begin`;
    await c.unsafe("select pg_advisory_xact_lock(hashtextextended($1, 0))", [
      `empleo.persona|${cuenta}`,
    ]);
    return await fn();
  } finally {
    await c`commit`;
    c.release();
  }
}
/**
 * Con el candado de la persona tomado: primero lo que no espera por ella, que se
 * responde ahí mismo, y después lo que sí, que se queda esperando. Suelta el
 * candado cuando todos llegaron y devuelve sus respuestas.
 */
async function mientrasEstaTomada(
  cuenta: string,
  esperan: () => Promise<Response>[],
  noEspera?: () => Promise<Response>,
) {
  const { enFila, enElMomento } = await conLaPersonaTomada(cuenta, async () => {
    const pedidos = esperan();
    const enFila = Promise.all(pedidos);
    enFila.catch(() => {});
    await t.esperarEsperas(pedidos.length);
    return { enFila, enElMomento: await noEspera?.() };
  });
  return { respuestas: await enFila, enElMomento };
}
/** La respuesta de un pedido que sí se hizo. */
const de = (r: Response | undefined): Response => {
  if (!r) throw new Error("Falta una respuesta");
  return r;
};

/** Cuántos negocios donde trabaja y cuántas postulaciones vivas tiene. */
async function comoQuedo(cuenta: string) {
  const [f] = await t.dueno<{ trabaja: boolean; vivas: number; perfil: boolean }>(
    `select identidad.trabaja_en_un_negocio($1) as trabaja,
            (select count(*)::int from empleo.postulacion where cuenta_id = $1 and situacion = 'enviada') as vivas,
            exists (select 1 from empleo.perfil_postulante where cuenta_id = $1) as perfil`,
    [cuenta],
  );
  if (!f) throw new Error("La base no respondió");
  return f;
}

describe("RF-TAL-60: dos pedidos a la vez de la misma cuenta", () => {
  it("RF-TAL-60: guarda su perfil y registra su negocio a la vez: queda una sola cosa", async () => {
    const p = await entrar(t);
    const { respuestas } = await mientrasEstaTomada(p.cuenta, () => [
      guardarPerfil(p),
      mandar(p, "/api/negocios", negocioEnPeru(rucDePrueba("activo"))),
    ]);
    const [perfil, registro] = [de(respuestas[0]), de(respuestas[1])];
    const quedo = await comoQuedo(p.cuenta);
    expect(quedo.trabaja).not.toBe(quedo.perfil);
    if (quedo.trabaja) {
      expect(registro.status).toBe(201);
      expect((await problema(perfil)).clave).toBe("talento.errores.cuenta_de_un_negocio");
    } else {
      expect(perfil.status).toBe(200);
      expect((await problema(registro)).clave).toBe("talento.errores.cuenta_que_busca_trabajo");
    }
  });

  it("RF-TAL-60, RF-TAL-18: postula mientras acepta una invitación: nunca trabaja ahí con una postulación viva afuera", async () => {
    const p = await personaConPerfil(t);
    const codigo = await invitarA(p);
    const leer = async () =>
      (
        (await (await p.n.pedir(`/api/talento/al-aceptar/${g.negocioId}`)).json()) as {
          enterado: string;
        }
      ).enterado;
    // Lo leyó antes de postular: entonces no había nada que retirar.
    const antes = await leer();
    // Aceptar no espera a la persona: prueba su candado y, si está ocupado, 503 y se repite.
    const { respuestas, enElMomento } = await mientrasEstaTomada(
      p.cuenta,
      () => [postular(t, p, aviso)],
      () => mandar(p, "/api/invitaciones/aceptar", { codigo, enterado: antes }),
    );
    const envio = de(respuestas[0]);
    expect(de(enElMomento).status).toBe(503);
    expect(envio.status, await envio.clone().text()).toBe(201);
    // Lo que leyó antes de postular ya no vale: tiene que leerlo otra vez.
    const otraVez = await mandar(p, "/api/invitaciones/aceptar", { codigo, enterado: antes });
    expect((await problema(otraVez)).clave).toBe("talento.errores.lea_lo_que_se_retira");
    const enterado = await leer();
    const bien = await mandar(p, "/api/invitaciones/aceptar", { codigo, enterado });
    expect(bien.status, await bien.clone().text()).toBe(200);
    expect(await comoQuedo(p.cuenta)).toMatchObject({ trabaja: true, vivas: 0 });
  });

  it("RF-TAL-60, RF-TAL-18: el negocio la suspende mientras postula: suspendida tampoco postula", async () => {
    await regla(false);
    const encargada = await invitada(t, g, "encargado", g.localId);
    expect((await guardarPerfil(encargada)).status).toBe(200);
    await regla(true);
    const { respuestas } = await mientrasEstaTomada(encargada.cuenta, () => [
      postular(t, encargada, aviso),
      cambiarSituacion(g, encargada.membresiaId, "suspender"),
    ]);
    const [envio, suspendida] = [de(respuestas[0]), de(respuestas[1])];
    expect(suspendida.status, await suspendida.clone().text()).toBe(200);
    expect((await problema(envio)).clave).toBe("talento.errores.cuenta_de_un_negocio");
    expect(await comoQuedo(encargada.cuenta)).toMatchObject({ trabaja: true, vivas: 0 });
  });

  it("RF-TAL-60, RF-TAL-18: un negocio la suspende mientras acepta la invitación de otro: ya trabajaba, y no pierde lo que tenía en curso", async () => {
    const otro = await negocio(t);
    await conPlan(t, otro);
    await regla(false);
    const encargada = await invitada(t, otro, "encargado", otro.localId);
    expect((await guardarPerfil(encargada)).status).toBe(200);
    expect((await postular(t, encargada, aviso)).status).toBe(201);
    await regla(true);
    const codigo = await invitarA(encargada);
    const { respuestas, enElMomento } = await mientrasEstaTomada(
      encargada.cuenta,
      () => [cambiarSituacion(otro, encargada.membresiaId, "suspender")],
      () => mandar(encargada, "/api/invitaciones/aceptar", { codigo }),
    );
    const suspendida = de(respuestas[0]);
    expect(suspendida.status, await suspendida.clone().text()).toBe(200);
    expect(de(enElMomento).status).toBe(503);
    const otraVez = await mandar(encargada, "/api/invitaciones/aceptar", { codigo });
    expect(otraVez.status, await otraVez.clone().text()).toBe(200);
    expect(await comoQuedo(encargada.cuenta)).toMatchObject({ trabaja: true, vivas: 1 });
  });

  it("RF-TAL-60, RF-TAL-18: si otro negocio tiene una de sus postulaciones, aceptar pide repetir y no frena suspender en el que invita", async () => {
    const otra = await invitada(t, g, "vendedor", g.localId);
    const p = await personaConPerfil(t);
    const codigo = await invitarA(p);
    expect((await postular(t, p, aviso)).status).toBe(201);
    const { enterado } = (await (
      await p.n.pedir(`/api/talento/al-aceptar/${g.negocioId}`)
    ).json()) as { enterado: string };
    // El otro negocio está respondiendo: tiene la fila de la postulación.
    const c = await t.b.dueno.reserve();
    try {
      await c`begin`;
      await c.unsafe("select 1 from empleo.postulacion where cuenta_id = $1 for update", [
        p.cuenta,
      ]);
      expect((await mandar(p, "/api/invitaciones/aceptar", { codigo, enterado })).status).toBe(503);
      expect((await cambiarSituacion(g, otra.membresiaId, "suspender")).status).toBe(200);
    } finally {
      await c`commit`;
      c.release();
    }
    const bien = await mandar(p, "/api/invitaciones/aceptar", { codigo, enterado });
    expect(bien.status, await bien.clone().text()).toBe(200);
    expect(await comoQuedo(p.cuenta)).toMatchObject({ trabaja: true, vivas: 0 });
  });

  const lugarDe = async (p: Persona, id: string) => {
    const { negocios } = (await (await p.n.pedir("/api/cuenta/negocios")).json()) as {
      negocios: { id: string; version: number }[];
    };
    return negocios.find((x) => x.id === id);
  };
  const dejar = (p: Persona, id: string, version: number) =>
    p.n.pedir(`/api/cuenta/negocios/${id}/dejar`, {
      method: "POST",
      headers: { [ENCABEZADO_DE_LA_CUENTA]: p.cuenta },
      body: JSON.stringify({ opId: crypto.randomUUID(), version }),
    });

  it("RF-TAL-60, RF-TAL-18: deja un negocio mientras acepta la invitación de otro: si en algún momento no trabajó en ninguno, lee y retira lo de afuera; si no, conserva lo que tenía", async () => {
    const otro = await negocio(t);
    await conPlan(t, otro);
    await regla(false);
    const p = await invitada(t, otro, "encargado", otro.localId);
    expect((await guardarPerfil(p)).status).toBe(200);
    expect((await postular(t, p, aviso)).status).toBe(201);
    await regla(true);
    const codigo = await invitarA(p);
    const version = (await lugarDe(p, otro.negocioId))?.version ?? 0;
    // Con la persona ocupada, ninguno de los dos la espera: se repiten.
    await conLaPersonaTomada(p.cuenta, async () => {
      expect((await dejar(p, otro.negocioId, version)).status).toBe(503);
      expect((await mandar(p, "/api/invitaciones/aceptar", { codigo })).status).toBe(503);
    });
    const [salida, entrada] = await Promise.all([
      dejar(p, otro.negocioId, version),
      mandar(p, "/api/invitaciones/aceptar", { codigo }),
    ]);
    // Cada uno pasó, pidió repetir, o aceptar ya encontró a quien no trabaja en nada y pide leer.
    expect([200, 503]).toContain(salida.status);
    expect([200, 503, 409]).toContain(entrada.status);
    if (salida.status === 503) expect((await dejar(p, otro.negocioId, version)).status).toBe(200);
    if (entrada.status !== 200) {
      const { enterado } = (await (
        await p.n.pedir(`/api/talento/al-aceptar/${g.negocioId}`)
      ).json()) as { enterado: string };
      const r = await mandar(p, "/api/invitaciones/aceptar", { codigo, enterado });
      expect(r.status, await r.clone().text()).toBe(200);
      expect(await comoQuedo(p.cuenta)).toMatchObject({ trabaja: true, vivas: 0 });
    } else {
      // Aceptó mientras todavía trabajaba en el otro: no cruzó de lado y conserva lo que tenía en curso.
      expect(await comoQuedo(p.cuenta)).toMatchObject({ trabaja: true, vivas: 1 });
    }
    expect(await lugarDe(p, otro.negocioId)).toBeUndefined();
  });

  it("RF-TAL-60, RF-TAL-18: la dueña le da de baja mientras deja el negocio: queda de baja y no se traban", async () => {
    for (let i = 0; i < 5; i++) {
      const p = await invitada(t, g, "vendedor", g.localId);
      const version = (await lugarDe(p, g.negocioId))?.version ?? 0;
      const [salida, baja] = await Promise.all([
        dejar(p, g.negocioId, version),
        cambiarSituacion(g, p.membresiaId, "dar-de-baja"),
      ]);
      expect(salida.status, await salida.clone().text()).toBe(200);
      // Si ella salió primero, la dueña lee que ya está de baja.
      expect([200, 409]).toContain(baja.status);
      expect(await lugarDe(p, g.negocioId)).toBeUndefined();
      expect(await comoQuedo(p.cuenta)).toMatchObject({ trabaja: false });
    }
  });

  it("RF-TAL-60, RF-TAL-20: el trabajo que borra el perfil salta a quien está haciendo algo, y lo borra en la vuelta siguiente", async () => {
    await regla(false);
    const duena = await negocio(t);
    expect((await guardarPerfil(duena)).status).toBe(200);
    await regla(true);
    await t.dueno(
      "update empleo.perfil_postulante set se_borra_en = now() - interval '1 minute' where cuenta_id = $1",
      [duena.cuenta],
    );
    const trabajo = () =>
      t.b.dueno.begin(async (tx) => {
        await tx.unsafe("set local role coddvisor_trabajos");
        const [f] = await tx.unsafe<{ n: number }[]>(
          "select empleo.trabajo_borrar_perfiles(100) as n",
        );
        return f?.n;
      });
    // Con su candado tomado no espera: la deja para después.
    expect(await conLaPersonaTomada(duena.cuenta, trabajo)).toBe(0);
    expect(await comoQuedo(duena.cuenta)).toMatchObject({ perfil: true });
    // Borrarlo y guardarlo a la vez: con la regla encendida, guardarlo no lo trae de vuelta.
    const [borrados, guardado] = await Promise.all([trabajo(), guardarPerfil(duena)]);
    expect((await problema(guardado)).clave).toBe("talento.errores.cuenta_de_un_negocio");
    // Si guardar tenía a la persona, el trabajo la dejó para la vuelta siguiente.
    if (borrados === 0) expect(await trabajo()).toBe(1);
    expect(await comoQuedo(duena.cuenta)).toMatchObject({ trabaja: true, perfil: false });
  });
});
