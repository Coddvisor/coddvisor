// RF-TAL-16: olvidar a la persona mientras otra operación suya espera el mismo
// candado (empleo.persona|cuenta). La prueba toma antes el candado, manda
// primero olvidar y después la otra, y lo suelta cuando las dos esperan: la
// fila de espera es FIFO, así que olvidar pasa primero, siempre.
// - Abrir un negocio a la vez: la membresía nueva espera en su disparador
//   (identidad.copiar_membresia) con la fila ya insertada; olvidar no la ve en
//   control.membresia_de_cuenta, olvida la identidad, y después la membresía
//   entra. Queda un dueño principal activo con la cuenta olvidada.
// - Guardar el perfil por primera vez a la vez: guardar_perfil ya pasó por el
//   portero; al recibir el candado no vuelve a mirar la cuenta y guarda los
//   datos personales de una cuenta olvidada.
// - Repetir un pedido de antes: quien es integrante de un negocio conserva su
//   cuenta activa, así que el reintento que esperaba detrás de olvidar pasaba y
//   traía de vuelta su perfil. Con el candado en la mano ve lo que olvidar dejó
//   y reconoce el op_id.
// Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { negocioEnPeru } from "../apoyo.ts";
import {
  entrar,
  guardarPerfil,
  negocio,
  PERFIL_COMPLETO,
  type Persona,
  problema,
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

const olvidarme = (p: Persona, opId: string = crypto.randomUUID()) =>
  p.n.pedir("/api/talento/olvidarme", { method: "POST", body: JSON.stringify({ opId }) });

/** Olvidar entra primero en la fila del candado de la persona; la otra, después. */
async function olvidarPrimero(p: Persona, otra: () => Promise<Response>, opId?: string) {
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.persona|${p.cuenta}`}, 0))`;
  const olvido = olvidarme(p, opId);
  await t.esperarEsperas(1);
  const segunda = otra();
  await t.esperarEsperas(2);
  await candado`commit`;
  candado.release();
  return Promise.all([olvido, segunda]);
}

describe("RF-TAL-16: olvidar mientras nace una membresía", () => {
  it("RF-TAL-16: abrir un negocio a la vez que se olvida no deja un dueño activo con la cuenta olvidada", async () => {
    const p = await entrar(t);
    const [olvido, alta] = await olvidarPrimero(p, () =>
      p.n.pedir("/api/negocios", {
        method: "POST",
        body: JSON.stringify(negocioEnPeru(rucDePrueba())),
      }),
    );
    expect(olvido.status).toBe(200);
    const [cuenta] = await t.dueno<{ estado: string; nombre: string }>(
      "select estado, nombre from control.cuenta where id = $1",
      [p.cuenta],
    );
    const [m] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from control.membresia_de_cuenta where cuenta_id = $1 and situacion_de_la_membresia = 'activa' and estado_de_la_membresia = 'activo'",
      [p.cuenta],
    );
    // O la cuenta sigue (la membresía llegó antes) o no hay negocio (la cuenta ya no abre).
    const duenoOlvidado = cuenta?.estado === "eliminado" && (m?.n ?? 0) > 0;
    expect(
      duenoOlvidado,
      `negocio ${alta.status} con dueño olvidado: ${JSON.stringify({ cuenta, membresiasActivas: m?.n })}`,
    ).toBe(false);
  });
});

describe("RF-TAL-16: olvidar mientras se guarda el perfil", () => {
  it("RF-TAL-16: guardar el perfil a la vez que se olvida no deja datos personales de la cuenta olvidada", async () => {
    const p = await entrar(t);
    const [olvido, guardado] = await olvidarPrimero(p, () => guardarPerfil(p));
    expect(olvido.status).toBe(200);
    const [cuenta] = await t.dueno<{ estado: string }>(
      "select estado from control.cuenta where id = $1",
      [p.cuenta],
    );
    expect(cuenta?.estado).toBe("eliminado");
    const perfiles = await t.dueno<{ nombre: string | null; celular: string | null }>(
      "select nombre, celular from empleo.perfil_postulante where cuenta_id = $1 and estado = 'activo'",
      [p.cuenta],
    );
    expect({ guardado: guardado.status, perfiles }).toMatchObject({ perfiles: [] });
  });
});

describe("RF-TAL-16: olvidar mientras espera el reintento de un pedido de antes", () => {
  it("RF-TAL-16: el reintento de una integrante no trae de vuelta su perfil, y uno nuevo sí lo guarda", async () => {
    const g = await negocio(t);
    const op = crypto.randomUUID();
    expect((await guardarPerfil(g, PERFIL_COMPLETO, null, op)).status).toBe(200);

    const [olvido, reintento] = await olvidarPrimero(g, () =>
      guardarPerfil(g, PERFIL_COMPLETO, null, op),
    );
    expect(olvido.status).toBe(200);
    expect(reintento.status).toBe(409);
    expect((await problema(reintento)).clave).toBe("talento.errores.pedido_repetido");
    const suyos = () =>
      t.dueno<{ celular: string | null }>(
        "select celular from empleo.perfil_postulante where cuenta_id = $1",
        [g.cuenta],
      );
    expect(await suyos()).toEqual([]);

    // Su cuenta y su sesión siguen: un pedido nuevo funciona.
    expect((await guardarPerfil(g)).status).toBe(200);
    expect(await suyos()).toEqual([{ celular: PERFIL_COMPLETO.celular }]);
  });
});

describe("RF-TAL-16: el mismo pedido de olvidar, dos veces", () => {
  it("RF-TAL-16: a la vez responden lo mismo y queda anotado una sola vez; más tarde no borra lo nuevo", async () => {
    const g = await negocio(t);
    const op = crypto.randomUUID();
    const [uno, dos] = await olvidarPrimero(g, () => olvidarme(g, op), op);
    expect(uno.status).toBe(200);
    expect(dos.status).toBe(200);
    expect(await dos.json()).toEqual(await uno.json());
    const anotados = await t.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.operacion_de_persona where op_id = $1",
      [op],
    );
    expect(anotados).toEqual([{ n: 1 }]);

    expect((await guardarPerfil(g)).status).toBe(200);
    // Con algo guardado después, no dice que la olvidó: pide confirmarlo con otro número.
    const tarde = await olvidarme(g, op);
    expect(tarde.status).toBe(409);
    expect((await problema(tarde)).clave).toBe("talento.errores.pedido_repetido");
    const suyos = await t.dueno<{ celular: string | null }>(
      "select celular from empleo.perfil_postulante where cuenta_id = $1",
      [g.cuenta],
    );
    expect(suyos).toEqual([{ celular: PERFIL_COMPLETO.celular }]);
  });
});
