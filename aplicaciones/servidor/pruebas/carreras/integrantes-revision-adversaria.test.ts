// Lo que encontró la revisión adversaria de Talento R6 (RF-TAL-18, RF-TAL-20,
// principio 7), sobre la imagen de Supabase. Cada prueba reproduce una carrera
// o un cruce que falló antes de su corrección, de forma estable: fuerza el
// orden con el mismo candado que toman las puertas, o con una transacción del
// trabajo que queda abierta.
// - invitar dos veces a la vez con el mismo op_id: las dos respuestas traen
//   enlaces distintos y el de la que terminó primero ya no valía (repetirlo
//   después de aceptada, y olvidarse con una invitación pendiente, van en
//   pruebas/revision-adversaria-r6.test.ts y en la base);
// - con anonimizar_vencidos a medias (tiene el candado de la persona), aceptar
//   esperaba con el candado de los integrantes tomado y suspender a otro
//   integrante, que no debería esperar, esperaba a que termine el trabajo;
//   ahora aceptar responde «intente de nuevo» enseguida;
// - olvidarse mientras anonimizar_vencidos vacía la misma invitación vencida:
//   olvidar tomaba la invitación y después su alta, y el trabajo el alta y
//   después la invitación (40P01); ahora los dos toman primero la invitación;
// - la lista del equipo por páginas: en Postgres creado_en lleva
//   microsegundos y el cursor los perdía (PGlite solo da milisegundos).
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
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
  negocio,
  type Persona,
  personaConPerfil,
  postulada,
  problema,
} from "../postulaciones-apoyo.ts";
import { conectar } from "./supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let trabajos: postgres.Sql;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  await t.b.dueno.unsafe(
    "create role prueba_trabajos login password 'prueba' nosuperuser nobypassrls inherit; grant coddvisor_trabajos to prueba_trabajos",
  );
  trabajos = await conectar(`postgres://prueba_trabajos:prueba@${t.b.base}`);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await trabajos?.end();
  await t?.cerrar();
  await google?.cerrar();
});

/** Toma un candado en una transacción propia; devuelve cómo soltarlo. */
async function tomar(sql: string, params: unknown[]) {
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado.unsafe(sql, params as never[]);
  return async () => {
    await candado`commit`;
    candado.release();
  };
}

const correoDe = async (p: Persona) =>
  (
    await t.dueno<{ correo: string }>("select correo from control.cuenta where id = $1", [p.cuenta])
  )[0]?.correo ?? "";

const ver = (p: Persona, enlace: string) =>
  p.n.pedir("/api/invitaciones/ver", {
    method: "POST",
    body: JSON.stringify({ codigo: codigoDelEnlace(enlace) }),
  });
const aceptar = (p: Persona, enlace: string) =>
  p.n.pedir("/api/invitaciones/aceptar", {
    method: "POST",
    body: JSON.stringify({ codigo: codigoDelEnlace(enlace) }),
  });

describe("principio 7: invitar con el mismo op_id", () => {
  it("RF-TAL-18: dos invitar a la vez con el mismo op_id: el enlace de cada respuesta abre la invitación", async () => {
    const duena = await negocio(t);
    await conPlan(t, duena);
    await darSegundoPaso(t, duena.n);
    const p = await entrar(t);
    const correo = await correoDe(p);
    const opId = crypto.randomUUID();

    const soltar = await tomar("select pg_advisory_xact_lock(hashtextextended($1, 0))", [
      `identidad.integrantes|${duena.negocioId}`,
    ]);
    const ambas = Promise.all([
      invitar(duena, correo, "vendedor", duena.localId, opId),
      invitar(duena, correo, "vendedor", duena.localId, opId),
    ]);
    await t.esperarEsperas(2);
    await soltar();
    const [r1, r2] = await ambas;
    expect([r1.status, r2.status]).toEqual([201, 201]);
    const e1 = (await r1.json()) as { id: string; enlace: string };
    const e2 = (await r2.json()) as { id: string; enlace: string };
    expect(e1.id).toBe(e2.id);
    // Las dos respuestas llegan y las dos traen el mismo enlace, que vale.
    const v1 = await ver(p, e1.enlace);
    const v2 = await ver(p, e2.enlace);
    expect([v1.status, v2.status]).toEqual([200, 200]);
    expect(e2.enlace).toBe(e1.enlace);
  });
});

describe("RF-TAL-18: suspender en una emergencia mientras corre anonimizar_vencidos", () => {
  it("RF-TAL-18: con el trabajo a medias y una aceptación esperándolo, suspender a otro integrante no espera al trabajo", async () => {
    const duena = await negocio(t);
    await conPlan(t, duena);
    const vendedor = await invitada(t, duena, "vendedor", duena.localId);

    // Una persona con una postulación a un aviso que terminó hace mucho: la
    // primera fase de anonimizar toma su candado hasta el final de la vuelta.
    const otro = await negocio(t);
    const viejo = await avisoVisible(t, otro);
    const x = await personaConPerfil(t);
    await postulada(t, x, viejo);
    await t.dueno(
      `update empleo.aviso_publicado set publicado_en = now() - interval '800 days',
         vence_en = now() - interval '760 days' where id = $1`,
      [viejo],
    );
    await darSegundoPaso(t, duena.n);
    const inv = await invitar(duena, await correoDe(x), "vendedor", duena.localId);
    expect(inv.status).toBe(201);
    const { enlace } = (await inv.json()) as { enlace: string };

    // La vuelta del trabajo, abierta (dura hasta su statement_timeout de 60 s).
    const vuelta = await trabajos.reserve();
    await vuelta`begin`;
    await vuelta.unsafe("set local role coddvisor_trabajos");
    const [r] = await vuelta.unsafe<{ r: { postulaciones: number } }[]>(
      "select empleo.trabajo_anonimizar_vencidos(500, null) as r",
    );
    expect(r?.r.postulaciones).toBe(1);

    try {
      // X acepta: antes esperaba el candado de su persona con el de los
      // integrantes tomado. Ahora lo prueba sin esperar y responde «intente de
      // nuevo» sin trabar el negocio.
      const aceptando = aceptar(x, enlace);
      // La dueña suspende a otro integrante, que nada tiene que ver con X.
      const suspender = cambiarSituacion(duena, vendedor.membresiaId, "suspender");
      const aTiempo = await Promise.race([
        suspender.then(() => true),
        new Promise<boolean>((ok) => setTimeout(() => ok(false), 3000)),
      ]);
      const aceptada = await aceptando;
      expect(aceptada.status).toBe(503);
      expect((await problema(aceptada)).clave).toBe("identidad.errores.intente_de_nuevo");
      expect((await suspender).status).toBe(200);
      expect(aTiempo).toBe(true);
    } finally {
      await vuelta`commit`;
      vuelta.release();
    }
    // Terminado el trabajo, X acepta.
    expect((await aceptar(x, enlace)).status).toBe(200);
  });
});

describe("RF-TAL-18: la lista del equipo por páginas, en Postgres", () => {
  it("RF-TAL-18: recorrer la lista con el cursor no repite a nadie ni se queda en un bucle", async () => {
    const duena = await negocio(t);
    await conPlan(t, duena);
    await invitada(t, duena, "vendedor", duena.localId);
    await invitada(t, duena, "contador", null);

    const vistos: string[] = [];
    let cursor: string | null = null;
    for (let vuelta = 0; vuelta < 6; vuelta += 1) {
      const ruta: string = `/api/negocio/integrantes?limite=1${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
      const r = await duena.n.pedir(ruta);
      expect(r.status).toBe(200);
      const pagina = (await r.json()) as {
        integrantes: { id: string }[];
        siguiente: string | null;
      };
      vistos.push(...pagina.integrantes.map((i) => i.id));
      cursor = pagina.siguiente;
      if (!cursor) break;
    }
    expect(new Set(vistos).size).toBe(vistos.length);
    expect(vistos).toHaveLength(3);
  });
});

describe("RF-TAL-16 y RF-TAL-20: olvidarse mientras el trabajo vacía su invitación vencida", () => {
  it("RF-TAL-16: olvidarme y anonimizar_vencidos sobre la misma invitación vencida terminan los dos, sin 40P01, y el trabajo no espera", async () => {
    const duena = await negocio(t);
    await conPlan(t, duena);
    await darSegundoPaso(t, duena.n);
    const p = await entrar(t);
    const r = await invitar(duena, await correoDe(p), "vendedor", duena.localId);
    expect(r.status).toBe(201);
    const { id } = (await r.json()) as { id: string };
    // Venció sin que nadie invitara después en el negocio: sigue pendiente.
    await t.dueno(
      "update identidad.invitacion set vence_en = now() - interval '1 day' where id = $1",
      [id],
    );
    await t.dueno(
      `update control.alta_permitida set vigente_desde = now() - interval '8 days',
         vigente_hasta = now() - interval '1 day' where invitacion_id = $1`,
      [id],
    );

    // El orden se fuerza con la fila de la invitación tomada aparte: olvidar
    // entra primero en la fila, el trabajo llega después.
    const soltar = await tomar("select 1 from identidad.invitacion where id = $1 for update", [id]);
    const olvido = p.n.pedir("/api/talento/olvidarme", {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    await t.esperarEsperas(1);

    const vuelta = await trabajos.reserve();
    await vuelta`begin`;
    await vuelta.unsafe("set local role coddvisor_trabajos");
    // El trabajo no espera la fila: la salta y la deja para la próxima vuelta.
    const trabajo = vuelta
      .unsafe<{ r: { invitaciones: number } }[]>(
        "select empleo.trabajo_anonimizar_vencidos(500, null) as r",
      )
      .then(
        (filas) => filas[0]?.r.invitaciones ?? null,
        (e: { code?: string }) => e.code ?? "error",
      );
    const antes = await Promise.race([
      trabajo,
      new Promise<string>((listo) => setTimeout(() => listo("esperó"), 3000)),
    ]);
    await soltar();
    const [o, despues] = await Promise.all([olvido, trabajo]);
    await vuelta`commit`.catch(() => vuelta`rollback`);
    vuelta.release();
    expect({ olvidarme: o.status, trabajo: antes, alTerminar: despues }).toEqual({
      olvidarme: 200,
      trabajo: 0,
      alTerminar: 0,
    });
    // La vuelta siguiente la encuentra vacía: olvidar ya la venció y la vació.
    const [inv] = await t.dueno<{ situacion: string; correo: string | null }>(
      "select situacion, correo from identidad.invitacion where id = $1",
      [id],
    );
    expect(inv).toEqual({ situacion: "vencida", correo: null });
  });
});
