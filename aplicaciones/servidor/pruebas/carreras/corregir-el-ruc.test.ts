// RF-TAL-02 (R29 de Talento, T5): la dueña principal corrige su RUC mientras el
// negocio no envió ningún aviso a publicar, y lo sabido del RUC anterior deja de
// valer. Plan: arquitectura/talento/rondas/r29-el-ruc-dice-la-verdad, decisión 3.
// «Envió un aviso» se sabe por el libro de publicaciones, no por la situación
// del aviso: uno cerrado o rechazado vuelve a borrador al editarlo. Corre sobre
// la imagen de Supabase (PostgreSQL 17).
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { avisoVisible, integrante, type Negocio, negocio } from "../postulaciones-apoyo.ts";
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

/** Una sentencia como la aplicación, con el negocio abierto por el portero. */
async function comoNegocio(g: Negocio, sql: string, params: unknown[]): Promise<string | null> {
  const c = postgres(`postgres://prueba_servidor:prueba@${t.b.base}`, {
    prepare: false,
    max: 1,
    onnotice: () => {},
  });
  try {
    await c.begin(async (tx) => {
      await tx`select portero.abrir_negocio(${t.entorno.PORTERO_LLAVE}, ${g.cuenta}, ${g.negocioId})`;
      await tx.unsafe(sql, params as never[]);
    });
    return null;
  } catch (e) {
    return (e as { code?: string }).code ?? String(e);
  } finally {
    await c.end();
  }
}

/** El código con que la base rechaza la corrección, o null si la hizo. */
const corregir = (g: Negocio, ruc: string, op: string = crypto.randomUUID(), visto = g.ruc) =>
  comoNegocio(g, "select empleo.corregir_identificador_tributario($1, $2, $3)", [op, visto, ruc]);

const rucDe = async (g: Negocio) =>
  (
    await t.dueno<{ ruc: string }>(
      "select identificador_tributario as ruc from nucleo.empresa where tenant_id = $1",
      [g.negocioId],
    )
  )[0]?.ruc;

const anotaciones = (g: Negocio) =>
  t.dueno<{ anterior: string; nuevo: string; quien: string }>(
    `select identificador_anterior as anterior, identificador_nuevo as nuevo, corregido_por as quien
       from control.correccion_del_identificador where negocio_id = $1 order by corregido_en`,
    [g.negocioId],
  );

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

const consultas = (g: Negocio) =>
  t.dueno<{ n: number }>(
    "select count(*)::int as n from control.verificacion_negocio where negocio_id = $1",
    [g.negocioId],
  );

describe("RF-TAL-02: la dueña principal corrige su RUC", () => {
  it("RF-TAL-02: corrige sin avisos enviados y queda la anotación", async () => {
    const g = await negocio(t);
    await borrador(g);
    const nuevo = rucDePrueba();

    expect(await corregir(g, nuevo)).toBeNull();

    expect(await rucDe(g)).toBe(nuevo);
    expect(await anotaciones(g)).toEqual([{ anterior: g.ruc, nuevo, quien: g.cuenta }]);
  });

  it("RF-TAL-02: con un aviso enviado, aunque después volviera a borrador, no se corrige", async () => {
    const g = await negocio(t);
    const id = await avisoVisible(t, g);
    await t.dueno(
      "update empleo.aviso set situacion = 'borrador' where tenant_id = $1 and id = $2",
      [g.negocioId, id],
    );

    expect(await corregir(g, rucDePrueba())).toBe("CV114");

    expect(await rucDe(g)).toBe(g.ruc);
    expect(await anotaciones(g)).toEqual([]);
  });

  it("RF-TAL-02: quien no es la dueña principal no lo corrige", async () => {
    const g = await negocio(t);
    const encargada = await integrante(t, g, "encargado");

    expect(await corregir(encargada, rucDePrueba(), crypto.randomUUID(), g.ruc)).toBe("CV089");

    expect(await rucDe(g)).toBe(g.ruc);
  });

  it("RF-TAL-02: a un RUC que ya tiene un negocio responde CV095 y no cambia nada", async () => {
    const [g, otro] = [await negocio(t), await negocio(t)];

    expect(await corregir(g, otro.ruc ?? "")).toBe("CV095");

    expect(await rucDe(g)).toBe(g.ruc);
    expect(await anotaciones(g)).toEqual([]);
  });

  it("RF-TAL-02: repetir la corrección con su op_id la deja una vez; con otro RUC es CV051", async () => {
    const g = await negocio(t);
    const [nuevo, op] = [rucDePrueba(), crypto.randomUUID()];
    expect(await corregir(g, nuevo, op)).toBeNull();

    expect(await corregir(g, nuevo, op)).toBeNull();
    expect(await corregir(g, rucDePrueba(), op)).toBe("CV051");

    expect(await anotaciones(g)).toHaveLength(1);
  });

  it("RF-TAL-02: la consulta del RUC anterior no habilita publicar con el nuevo", async () => {
    const g = await negocio(t);
    const id = await borrador(g);
    expect(
      await comoNegocio(
        g,
        "select empleo.anotar_verificacion($1, 'activo_y_habido', false, 'prueba', now())",
        [g.ruc],
      ),
    ).toBeNull();

    expect(await corregir(g, rucDePrueba())).toBeNull();

    expect(
      await comoNegocio(g, "select empleo.publicar_aviso($1, $2, 'borrador')", [
        crypto.randomUUID(),
        id,
      ]),
    ).toBe("CV046");
  });

  it("RF-TAL-02: una consulta de antes de la corrección se anota y no pausa; una de después, sí", async () => {
    const g = await negocio(t);
    const id = await avisoVisible(t, g);
    // Con un aviso enviado la puerta no corrige: la anotación se pone a mano para ver solo la consulta.
    await t.dueno(
      `insert into control.correccion_del_identificador
         (id, negocio_id, op_id, corregido_por, identificador_anterior, identificador_nuevo)
       values (nucleo.uuid_nuevo(), $1, gen_random_uuid(), $2, 'el de antes', $3)`,
      [g.negocioId, g.cuenta, g.ruc ?? ""],
    );
    const consulta = async (cuando: string) => {
      const [antes] = await consultas(g);
      await t.dueno(
        `select empleo.anotar_verificacion_de($1, 'de_baja', false, 'prueba', ${cuando}, null)`,
        [g.negocioId],
      );
      const [despues] = await consultas(g);
      expect(despues?.n).toBe((antes?.n ?? 0) + 1);
      const [aviso] = await t.dueno<{ situacion: string }>(
        "select situacion from empleo.aviso where tenant_id = $1 and id = $2",
        [g.negocioId, id],
      );
      return aviso?.situacion;
    };

    expect(
      await consulta(
        "(select max(corregido_en) - interval '1 microsecond' from control.correccion_del_identificador where negocio_id = $1)",
      ),
    ).toBe("publicado");
    expect(await consulta("now()")).toBe("pausado");
  });

  it("RF-TAL-02: corregir y publicar a la vez nunca hacen las dos cosas", async () => {
    const g = await negocio(t);
    const id = await borrador(g);

    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.publicaciones|${g.negocioId}`}, 0))`;
    const publicar = g.n.pedir(`/api/talento/avisos/${id}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    const corregida = corregir(g, rucDePrueba());
    await t.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const [publicado, codigo] = await Promise.all([publicar, corregida]);

    const [aviso] = await t.dueno<{ situacion: string }>(
      "select situacion from empleo.aviso where tenant_id = $1 and id = $2",
      [g.negocioId, id],
    );
    if (codigo === null) {
      // Se corrigió primero: el aviso no salió, y hará falta consultar el RUC nuevo.
      expect(publicado.status).not.toBe(200);
      expect(aviso?.situacion).toBe("borrador");
    } else {
      // Se publicó primero: el RUC ya no se corrige.
      expect(codigo).toBe("CV114");
      expect(publicado.status).toBe(200);
      expect(await rucDe(g)).toBe(g.ruc);
    }
  });
});
