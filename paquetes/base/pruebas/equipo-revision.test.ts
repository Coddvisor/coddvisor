// Revisión adversaria de R44, solicitud 1 (reglas del proyecto): lo que halló el revisor de reglas
// y no estaba en equipo-fugas.test.ts.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { pedidoDePrueba } from "./acceso.ts";
import { baseMigrada } from "./apoyo.ts";
import { aceptar, administra, correoNuevo, encender, invitar, personaCon } from "./equipo-apoyo.ts";
import { type Equipo, enEquipo, enPersona, equipo, LLAVE, sembrarTalento } from "./talento.ts";

let db: PGlite;
let marta: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await encender(db);
  await db.exec(
    "update identidad.regla set valor = 1000 where clave = 'identidad.invitaciones_al_equipo_por_dia'",
  );
  marta = await administra(db);
});
afterAll(async () => {
  await db.close();
});

interface Cambio {
  tipo: string;
  quien: string | null;
  aQuien: string | null;
  nombreAntes: string | null;
  nombreDespues: string | null;
  invitacion: { id: string } | null;
}
interface Persona {
  cuentaId: string;
  nombre: string;
  correo: string;
  tieneAcceso: boolean;
  hasta: string;
  ultimaVez: string;
}
const dormir = () => new Promise((r) => setTimeout(r, 5));
const lista = <T>(cual: string) =>
  enEquipo(
    db,
    marta,
    async () =>
      (await db.query<{ v: { filas: T[] } }>(`select identidad.${cual}(null, 100) as v`)).rows[0]?.v
        .filas ?? [],
  );
const historialDe = async (i: { id: string }) =>
  (await lista<Cambio>("historial_del_equipo")).filter((f) => f.invitacion?.id === i.id);
const enLaLista = async (cuenta: string) =>
  (await lista<Persona>("personas_del_equipo")).find((p) => p.cuentaId === cuenta);
async function entra(p: { rol?: string; nombre?: string } = {}) {
  const correo = correoNuevo();
  const i = await invitar(db, marta, { correo, ...p });
  const quien = await personaCon(db, correo);
  const lugar = await aceptar(db, quien, i);
  await dormir();
  return { i, quien, lugar };
}
describe("R44, solicitud 1: revisión", () => {
  it("RF-TAL-52: si la suman por un pedido, el historial no dice que ella canceló su invitación", async () => {
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema, es_ofrecible_por_pedido) values
        ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, timestamptz '2026-12-01 00:00:00+00', 'sistema', true);
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
        ('cifras_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
    const lucia = await equipo(db, "cifras_de_sistema", true, "sistema");
    const nombre = `Cuenta${crypto.randomUUID()}`;
    const { rows } = await db.query<{ correo: string }>(
      "update control.cuenta set nombre = $2 where id = $1 returning correo",
      [lucia.cuenta, nombre],
    );
    const i = await invitar(db, marta, { correo: rows[0]?.correo as string });
    const pedido = await pedidoDePrueba(db, {
      cuenta: lucia.cuenta,
      pidio: marta.cuenta,
      origen: "sistema",
      destino: "talento",
      situacion: "pendiente_persona",
      rol: "revisor",
    });
    await enPersona(db, lucia.cuenta, () =>
      db.query("select identidad.responder_pedido(gen_random_uuid(), $1, true, $2, null)", [
        pedido.id,
        lucia.sesion,
      ]),
    );
    const suyas = await historialDe(i);
    assert.isFalse(suyas.some((f) => f.tipo === "invitacion_cancelada" && f.quien === nombre));
  });

  it("BD-14: de las tablas de control, las puertas cambian solo las columnas que usan", async () => {
    const usan = {
      invitacion_al_equipo: [
        "aceptada_por",
        "correo",
        "huella_del_enlace",
        "invitada_por",
        "nombre",
        "numero_de_envio",
        "situacion",
        "vence_en",
      ],
      nombre_del_equipo: ["nombre", "vigente_hasta"],
    };
    for (const [tabla, columnas] of Object.entries(usan)) {
      const { rows } = await db.query<{ c: string }>(
        `select attname as c from pg_attribute where attrelid = $1::regclass and attnum > 0 and not attisdropped
           and has_column_privilege('coddvisor_puertas_identidad', attrelid, attnum, 'UPDATE') order by 1`,
        [`control.${tabla}`],
      );
      assert.deepStrictEqual(
        rows.map((r) => r.c),
        columnas,
        tabla,
      );
    }
  });

  it("RF-TAL-52: la lista no dice que tiene acceso quien el portero no abre", async () => {
    const { quien } = await entra();
    await db.query("update control.cuenta set situacion = 'suspendida' where id = $1", [
      quien.cuenta,
    ]);
    const { rows } = await db.query<{ ok: boolean }>(
      "select portero.abrir_equipo($1, $2, $3) as ok",
      [LLAVE, quien.cuenta, quien.sesion],
    );
    assert.isFalse(rows[0]?.ok);
    assert.isFalse((await enLaLista(quien.cuenta))?.tieneAcceso);
  });

  it("RF-TAL-52: si aceptar le cambia el nombre con que ya se la mostraba, el anterior queda en el historial", async () => {
    const correo = correoNuevo();
    const i = await invitar(db, marta, { correo, nombre: "Lucía" });
    const quien = await personaCon(db, correo);
    // Ya se la mostraba con otro nombre: es del equipo en el otro sistema.
    await db.query(
      "insert into control.nombre_del_equipo (id, cuenta_id, nombre, vigente_desde) values (gen_random_uuid(), $1, 'Lucía Torres', now() - interval '1 day')",
      [quien.cuenta],
    );
    await aceptar(db, quien, i);
    const f = (await historialDe(i)).find((x) => x.tipo === "invitacion_aceptada");
    assert.deepInclude(f, { nombreAntes: "Lucía Torres", nombreDespues: "Lucía" });
  });
});
