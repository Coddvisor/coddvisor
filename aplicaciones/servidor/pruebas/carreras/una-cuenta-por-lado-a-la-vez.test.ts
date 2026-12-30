// Una cuenta para cada lado (RF-TAL-60, R53): dos pedidos de la misma cuenta a la
// vez, sobre la imagen de Supabase. Cada carrera toma antes el candado de la
// persona, deja que los dos pedidos lleguen y lo suelta. Gane quien gane, nunca
// quedan las dos cosas: un negocio donde trabaja y algo que otro negocio le lee.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { negocioDePrueba } from "../apoyo.ts";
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

/** Con el candado de la persona tomado, corre los pedidos, espera a que lleguen y lo suelta. */
async function conLaPersonaTomada<T>(
  cuenta: string,
  esperas: number,
  pedidos: () => Promise<T>,
): Promise<T> {
  const c = await t.b.dueno.reserve();
  await c`begin`;
  await c.unsafe("select pg_advisory_xact_lock(hashtextextended($1, 0))", [
    `empleo.persona|${cuenta}`,
  ]);
  const p = pedidos();
  await t.esperarEsperas(esperas);
  await c`commit`;
  c.release();
  return p;
}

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
    const [perfil, registro] = await conLaPersonaTomada(p.cuenta, 2, () =>
      Promise.all([guardarPerfil(p), mandar(p, "/api/negocios", negocioDePrueba())]),
    );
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
    const [envio, aceptada] = await conLaPersonaTomada(p.cuenta, 1, () =>
      Promise.all([
        postular(t, p, aviso),
        mandar(p, "/api/invitaciones/aceptar", { codigo, enterado: antes }),
      ]),
    );
    expect(aceptada.status).toBe(503);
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
    const [envio, suspendida] = await conLaPersonaTomada(encargada.cuenta, 2, () =>
      Promise.all([
        postular(t, encargada, aviso),
        cambiarSituacion(g, encargada.membresiaId, "suspender"),
      ]),
    );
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
    const [suspendida, aceptada] = await conLaPersonaTomada(encargada.cuenta, 1, () =>
      Promise.all([
        cambiarSituacion(otro, encargada.membresiaId, "suspender"),
        mandar(encargada, "/api/invitaciones/aceptar", { codigo }),
      ]),
    );
    expect(suspendida.status, await suspendida.clone().text()).toBe(200);
    expect(aceptada.status).toBe(503);
    const otraVez = await mandar(encargada, "/api/invitaciones/aceptar", { codigo });
    expect(otraVez.status, await otraVez.clone().text()).toBe(200);
    expect(await comoQuedo(encargada.cuenta)).toMatchObject({ trabaja: true, vivas: 1 });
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
    const c = await t.b.dueno.reserve();
    await c`begin`;
    await c.unsafe("select pg_advisory_xact_lock(hashtextextended($1, 0))", [
      `empleo.persona|${duena.cuenta}`,
    ]);
    expect(await trabajo()).toBe(0);
    await c`commit`;
    c.release();
    expect(await comoQuedo(duena.cuenta)).toMatchObject({ perfil: true });
    expect(await trabajo()).toBe(1);
    expect(await comoQuedo(duena.cuenta)).toMatchObject({ trabaja: true, perfil: false });
  });
});
