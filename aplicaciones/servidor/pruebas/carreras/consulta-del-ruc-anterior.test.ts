// RF-TAL-02 y RF-TAL-04 (R29 de Talento): la dueña corrige su RUC a uno de
// persona natural, que lleva su DNI, mientras alguien publica o la carga arma su
// lista. Lo sabido del RUC anterior no vale para el nuevo. De la revisión
// adversaria del 22-dic-2026. Sobre la imagen de Supabase (PostgreSQL 17).
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { equipo, type Negocio, negocio } from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google, undefined, false, { esperaPorUnCandado: "60s" });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

async function borrador(g: Negocio): Promise<string> {
  const id = crypto.randomUUID();
  const r = await g.n.pedir("/api/talento/avisos", {
    method: "POST",
    body: JSON.stringify({
      id,
      opId: crypto.randomUUID(),
      establecimientoId: g.localId,
      oficio: "caja",
      puesto: "Cajera o cajero",
      tareas: "Cobrar y cuadrar la caja.",
      pideExperiencia: false,
      opciones: [
        { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
      ],
    }),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  return id;
}

const lista = async () =>
  (
    await t.b.dueno.begin(async (tx) => {
      await tx.unsafe("set local role coddvisor_padron");
      return tx.unsafe(
        "select identificador from empleo.padron_identificadores_con_negocio('PE') as identificador",
      );
    })
  ).map((f) => f.identificador as string);

describe("RF-TAL-02 y RF-TAL-04: corregir a un RUC de persona natural mientras otro mira el anterior", () => {
  it("RF-TAL-02: la consulta del RUC anterior que esperaba a la corrección no publica con el nuevo", async () => {
    const g = await negocio(t);
    const id = await borrador(g);
    const natural = rucDePrueba("personaNatural");

    // La corrección ya escribió y todavía no confirma.
    const c = postgres(`postgres://prueba_servidor:prueba@${t.b.base}`, {
      prepare: false,
      max: 1,
      onnotice: () => {},
    });
    let soltar = () => {};
    const suelta = new Promise<void>((r) => {
      soltar = r;
    });
    let escrita = () => {};
    const yaEscrita = new Promise<void>((r) => {
      escrita = r;
    });
    const correccion = c.begin(async (tx) => {
      await tx`select portero.abrir_negocio(${t.entorno.PORTERO_LLAVE}, ${g.cuenta}, ${g.negocioId})`;
      await tx`select empleo.corregir_identificador_tributario(${crypto.randomUUID()}, ${g.ruc ?? ""}, ${natural})`;
      escrita();
      await suelta;
    });
    await yaEscrita;
    const publicar = g.n.pedir(`/api/talento/avisos/${id}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    await t.esperarEsperas(1);
    soltar();
    await correccion;
    const r = await publicar;
    await c.end();

    const [caso] = await t.dueno<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1",
      [id],
    );
    expect.soft(r.status, "publicó con la consulta del RUC 20").not.toBe(200);
    expect.soft(caso, "el aviso entró a la cola del equipo").toBeUndefined();
    // El caso del equipo muestra el RUC 10, que lleva el DNI.
    if (caso) {
      const leido = await (await equipo(t)).pedir(`/api/equipo/talento/revisiones/${caso.id}`);
      expect.soft(await leido.text(), "el equipo ve el RUC 10").not.toContain(natural);
    }
    // Y con esa consulta, el RUC 10 (su DNI) sale de la base hacia la carga.
    expect.soft(await lista(), "la carga recibe el RUC 10").not.toContain(natural);
  });

  it("RF-TAL-04: la lista que recibe la carga no trae el RUC 10 corregido mientras se armaba", async () => {
    const g = await negocio(t);
    await t.dueno(
      `insert into control.verificacion_negocio (id, negocio_id, situacion, es_persona_natural, fuente)
         values (nucleo.uuid_nuevo(), $1, 'de_baja', false, 'prueba')`,
      [g.negocioId],
    );
    const natural = rucDePrueba("personaNatural");

    // Detiene la lista entre «es de empresa» y la lectura del RUC.
    const pausa = await t.b.dueno.reserve();
    await pausa`begin`;
    await pausa`lock table nucleo.empresa in access exclusive mode`;
    const pedida = lista();
    await t.esperarEsperas(1);
    await pausa`set local role coddvisor_app`;
    await pausa`select portero.abrir_negocio(${t.entorno.PORTERO_LLAVE}, ${g.cuenta}, ${g.negocioId})`;
    await pausa`select empleo.corregir_identificador_tributario(${crypto.randomUUID()}, ${g.ruc ?? ""}, ${natural})`;
    await pausa`commit`;
    pausa.release();

    expect(await pedida).not.toContain(natural);
  });
});
