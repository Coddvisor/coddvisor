// Talento R6 (RF-TAL-18): lo que pasa a la vez con los integrantes, sobre la
// imagen de Supabase. Cada prueba toma antes el mismo candado que las puertas
// (el de las lecturas, la fila de la postulación, el de los integrantes del
// negocio, la fila de la invitación o de la membresía, el de la persona), deja
// que las dos esperen y lo suelta:
// - una suspensión mientras una puerta de empleo espera se nota al salir de la
//   espera (404), y no se anota ninguna vista ni respuesta;
// - dos invitaciones por el último lugar: una entra y la otra choca con el tope;
// - aceptar y cancelar la misma invitación: gana una sola;
// - cambiar el rol y suspender sobre la misma versión: el segundo sabe que cambió;
// - aceptar mientras la cuenta se olvida: no nace la membresía (CV073).
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador, perfil } from "../apoyo.ts";
import {
  cambiarSituacion,
  codigoDelEnlace,
  conPlan,
  darSegundoPaso,
  invitada,
  invitar,
  versionDe,
} from "../integrantes-apoyo.ts";
import {
  avisoVisible,
  leer,
  negocio,
  personaConPerfil,
  postulada,
  problema,
  responder,
} from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

/** Toma un candado en una transacción propia; devuelve cómo soltarlo. */
async function tomar(sql: string, params: unknown[]) {
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado.unsafe(sql, params as never[]);
  return {
    candado,
    async soltar() {
      await candado`commit`;
      candado.release();
    },
  };
}

describe("RF-TAL-18: una suspensión mientras una puerta espera", () => {
  it("RF-TAL-18: suspendida mientras leer espera las lecturas del día, la lectura responde 404 y no anota la vista", async () => {
    const duena = await negocio(t);
    await conPlan(t, duena);
    const aviso = await avisoVisible(t, duena);
    const id = await postulada(t, await personaConPerfil(t), aviso);
    const encargada = await invitada(t, duena, "encargado", duena.localId);

    const c = await tomar("select pg_advisory_xact_lock(hashtextextended($1, 0))", [
      `empleo.lecturas|${duena.negocioId}`,
    ]);
    const lectura = leer(encargada, id);
    await t.esperarEsperas(1);
    const s = await cambiarSituacion(duena, encargada.membresiaId, "suspender");
    expect(s.status, await s.clone().text()).toBe(200);
    await c.soltar();
    const r = await lectura;
    expect(r.status).toBe(404);
    const vistas = await t.dueno<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where postulacion_id = $1",
      [id],
    );
    expect(vistas[0]?.n).toBe(0);
  });

  it("RF-TAL-18: suspendida mientras responder espera la fila, la respuesta responde 404 y no queda", async () => {
    const duena = await negocio(t);
    await conPlan(t, duena);
    const aviso = await avisoVisible(t, duena);
    const id = await postulada(t, await personaConPerfil(t), aviso);
    const encargada = await invitada(t, duena, "encargado", duena.localId);
    const { version } = (await (await leer(encargada, id)).json()) as { version: number };

    const c = await tomar("select 1 from empleo.postulacion where id = $1 for update", [id]);
    const respuesta = responder(encargada, id, "me_interesa", version);
    await t.esperarEsperas(1);
    const s = await cambiarSituacion(duena, encargada.membresiaId, "suspender");
    expect(s.status, await s.clone().text()).toBe(200);
    await c.soltar();
    expect((await respuesta).status).toBe(404);
    const eventos = await t.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.postulacion_evento where postulacion_id = $1 and quien = 'negocio'",
      [id],
    );
    expect(eventos[0]?.n).toBe(0);
  });
});

describe("RF-TAL-18: invitaciones a la vez", () => {
  it("RF-TAL-18: dos invitaciones a la vez por el último lugar del plan: una entra y la otra choca con el tope", async () => {
    const duena = await negocio(t);
    await conPlan(t, duena, "contrata_seguido");
    await invitada(t, duena, "vendedor", duena.localId);
    await darSegundoPaso(t, duena.n);

    const c = await tomar("select pg_advisory_xact_lock(hashtextextended($1, 0))", [
      `identidad.integrantes|${duena.negocioId}`,
    ]);
    const ambas = Promise.all([
      invitar(duena, "primera@example.com", "vendedor", duena.localId),
      invitar(duena, "segunda@example.com", "vendedor", duena.localId),
    ]);
    await t.esperarEsperas(2);
    await c.soltar();
    const [r1, r2] = await ambas;
    expect([r1.status, r2.status].sort()).toEqual([201, 422]);
    const sobra = r1.status === 422 ? r1 : r2;
    expect((await problema(sobra)).clave).toBe("identidad.errores.tope_de_integrantes");
    const pendientes = await t.dueno<{ n: number }>(
      "select count(*)::int as n from identidad.invitacion where tenant_id = $1 and situacion = 'pendiente'",
      [duena.negocioId],
    );
    expect(pendientes[0]?.n).toBe(1);
  });

  it("RF-TAL-18: aceptar y cancelar la misma invitación a la vez: gana una sola", async () => {
    const duena = await negocio(t);
    await conPlan(t, duena);
    await darSegundoPaso(t, duena.n);
    const p = perfil();
    const inv = await invitar(duena, p.email, "vendedor", duena.localId);
    expect(inv.status).toBe(201);
    const { id: invitacion, enlace } = (await inv.json()) as { id: string; enlace: string };
    const n = new Navegador(t.app);
    await n.entrar(google, p);

    const c = await tomar("select 1 from identidad.invitacion where id = $1 for update", [
      invitacion,
    ]);
    const ambas = Promise.all([
      n.pedir("/api/invitaciones/aceptar", {
        method: "POST",
        body: JSON.stringify({ codigo: codigoDelEnlace(enlace) }),
      }),
      duena.n.pedir(`/api/negocio/invitaciones/${invitacion}/cancelar`, {
        method: "POST",
        body: JSON.stringify({ opId: crypto.randomUUID() }),
      }),
    ]);
    await t.esperarEsperas(2);
    await c.soltar();
    const [aceptar, cancelar] = await ambas;
    // Gana aceptar (200, y cancelar ve que ya no está pendiente: 410) o gana
    // cancelar (204, y aceptar ve que ya no vale: 410).
    expect([
      [200, 410],
      [204, 410],
    ]).toContainEqual([aceptar.status, cancelar.status].sort());
    const [fila] = await t.dueno<{ situacion: string }>(
      "select situacion from identidad.invitacion where id = $1",
      [invitacion],
    );
    const membresias = await t.dueno<{ n: number }>(
      "select count(*)::int as n from identidad.membresia m join control.cuenta c on c.id = m.cuenta_id where m.tenant_id = $1 and c.correo = $2",
      [duena.negocioId, p.email],
    );
    if (aceptar.status === 200) {
      expect(fila?.situacion).toBe("aceptada");
      expect(membresias[0]?.n).toBe(1);
    } else {
      expect(fila?.situacion).toBe("cancelada");
      expect(membresias[0]?.n).toBe(0);
    }
  });

  it("RF-TAL-18: cambiar el rol y suspender a la vez sobre la misma versión: el segundo sabe que cambió", async () => {
    const duena = await negocio(t);
    await conPlan(t, duena);
    const vendedor = await invitada(t, duena, "vendedor", duena.localId);
    await darSegundoPaso(t, duena.n);
    const version = await versionDe(duena, vendedor.membresiaId);

    const c = await tomar("select 1 from identidad.membresia where id = $1 for update", [
      vendedor.membresiaId,
    ]);
    const ambas = Promise.all([
      duena.n.pedir(`/api/negocio/integrantes/${vendedor.membresiaId}/rol`, {
        method: "POST",
        body: JSON.stringify({
          opId: crypto.randomUUID(),
          version,
          rol: "encargado",
          localId: duena.localId,
        }),
      }),
      cambiarSituacion(duena, vendedor.membresiaId, "suspender", version),
    ]);
    await t.esperarEsperas(2);
    await c.soltar();
    const [r1, r2] = await ambas;
    expect([r1.status, r2.status].sort()).toEqual([200, 409]);
    const segunda = r1.status === 409 ? r1 : r2;
    expect((await problema(segunda)).clave).toBe("identidad.errores.integrante_cambio");
  });

  it("RF-TAL-16: aceptar mientras la cuenta se olvida no espera, y después no nace la membresía y la invitación sigue pendiente", async () => {
    const duena = await negocio(t);
    await conPlan(t, duena);
    await darSegundoPaso(t, duena.n);
    const p = perfil();
    const inv = await invitar(duena, p.email, "vendedor", duena.localId);
    const { id: invitacion, enlace } = (await inv.json()) as { id: string; enlace: string };
    const n = new Navegador(t.app);
    await n.entrar(google, p);
    const { id: cuenta } = (await (await n.pedir("/api/cuenta")).json()) as { id: string };

    // El candado de la persona, el mismo que toman olvidar y la membresía que nace.
    const c = await tomar("select pg_advisory_xact_lock(hashtextextended($1, 0))", [
      `empleo.persona|${cuenta}`,
    ]);
    const aceptar = () =>
      n.pedir("/api/invitaciones/aceptar", {
        method: "POST",
        body: JSON.stringify({ codigo: codigoDelEnlace(enlace) }),
      });
    // Aceptar no espera a la persona ocupada: pide intentar de nuevo.
    const ocupada = await aceptar();
    expect(ocupada.status).toBe(503);
    expect((await problema(ocupada)).clave).toBe("identidad.errores.intente_de_nuevo");
    // Mientras tanto, la cuenta se olvida y queda eliminada.
    await c.candado.unsafe("update control.cuenta set estado = 'eliminado' where id = $1", [
      cuenta,
    ]);
    await c.soltar();
    expect((await aceptar()).status).toBe(404);
    const membresias = await t.dueno<{ n: number }>(
      "select count(*)::int as n from identidad.membresia where tenant_id = $1 and cuenta_id = $2",
      [duena.negocioId, cuenta],
    );
    expect(membresias[0]?.n).toBe(0);
    const [fila] = await t.dueno<{ situacion: string }>(
      "select situacion from identidad.invitacion where id = $1",
      [invitacion],
    );
    expect(fila?.situacion).toBe("pendiente");
  });
});
