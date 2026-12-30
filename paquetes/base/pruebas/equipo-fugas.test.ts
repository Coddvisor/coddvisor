// R44, RF-TAL-52, RF-TAL-16, RF-TAL-25, RNF-PRI-06: por dónde sale de más un dato
// de quien es, fue o iba a ser del equipo de Coddvisor.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { pedidoDePrueba } from "./acceso.ts";
import { baseMigrada } from "./apoyo.ts";
import {
  aceptar,
  administra,
  correoNuevo,
  encender,
  type Invitada,
  invitar,
  pasoNuevo,
  personaCon,
  vencer,
} from "./equipo-apoyo.ts";
import {
  type Equipo,
  enEquipo,
  enPersona,
  equipo,
  integrante,
  negocioNuevo,
  sembrarTalento,
  sesionConGoogle,
} from "./talento.ts";

let db: PGlite;
let marta: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await encender(db);
  await db.exec(
    "update identidad.regla set valor = 1000 where clave = 'identidad.invitaciones_al_equipo_por_dia'",
  );
  // Un rol del otro sistema, para que alguien venga de allá por un pedido.
  await db.exec(`
    insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema, es_ofrecible_por_pedido) values
      ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, timestamptz '2026-12-01 00:00:00+00', 'sistema', true);
    insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
      ('cifras_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
  marta = await administra(db);
});
afterAll(async () => {
  await db.close();
});

type Fila = Record<string, unknown>;
const dormir = (ms = 5) => new Promise((r) => setTimeout(r, ms));
const unNombre = () => `Nombre${crypto.randomUUID()}`;
/** Una de las tres listas, como la recibe quien administra. */
const lista = (cual: "personas_del_equipo" | "historial_del_equipo"): Promise<Fila[]> =>
  enEquipo(db, marta, async () => {
    const { rows } = await db.query<{ v: { filas: Fila[] } }>(
      `select identidad.${cual}(null, 100) as v`,
    );
    return rows[0]?.v.filas ?? [];
  });
const enPersonas = async (cuenta: string) =>
  (await lista("personas_del_equipo")).find((f) => f.cuentaId === cuenta);
/** Una persona que Marta invitó y aceptó. */
async function sumar(nombre: string): Promise<{ quien: Invitada; lugar: string }> {
  const correo = correoNuevo();
  const i = await invitar(db, marta, { correo, nombre });
  const quien = await personaCon(db, correo);
  const lugar = await aceptar(db, quien, i);
  await dormir();
  return { quien, lugar };
}
const quitar = (lugar: string) =>
  enEquipo(db, marta, () =>
    db.query("select identidad.quitar_del_equipo($1, $2)", [crypto.randomUUID(), lugar]),
  );
/** Todo lo de una persona pasó hace tres años, y el trabajo ya dio su vuelta. */
async function tresAnosDespues(cuenta: string) {
  const tablas = [
    "cambio_del_equipo",
    "invitacion_al_equipo",
    "nombre_del_equipo",
    "equipo_coddvisor",
  ];
  const frenos = (que: string) =>
    db.exec(tablas.map((t) => `alter table control.${t} ${que} trigger user;`).join("\n"));
  await frenos("disable");
  for (const sql of [
    "update control.cambio_del_equipo set creado_en = creado_en - interval '3 years' where cuenta_id = $1",
    "update control.invitacion_al_equipo set cerrada_en = cerrada_en - interval '3 years' where aceptada_por = $1",
    "update control.nombre_del_equipo set vigente_desde = vigente_desde - interval '3 years' where cuenta_id = $1",
    "update control.equipo_coddvisor set vigente_desde = vigente_desde - interval '3 years', vigente_hasta = vigente_hasta - interval '3 years' where cuenta_id = $1",
  ])
    await db.query(sql, [cuenta]);
  await frenos("enable");
  await db.exec("begin; set local role coddvisor_trabajos");
  await db.query("select identidad.cuidar_el_equipo(1000)");
  await db.exec("commit");
}

describe("R44: lo que queda pasados los 2 años", () => {
  it("RF-TAL-52, RF-TAL-25: la anotación de hace tres años sigue, sin nombres, aunque la persona siga en el equipo", async () => {
    const nombre = unNombre();
    const { quien } = await sumar(nombre);
    await tresAnosDespues(quien.cuenta);
    const viejas = (await lista("historial_del_equipo")).filter(
      (f) => Date.parse(f.cuando as string) < Date.now() - 2 * 366 * 86_400_000,
    );
    assert.isAbove(viejas.length, 0, "las anotaciones siguen");
    assert.notInclude(JSON.stringify(viejas), nombre);
  });

  it("RNF-PRI-06: la anotación vaciada tampoco dice a quién por el id de su nombre", async () => {
    const { quien } = await sumar(unNombre());
    await tresAnosDespues(quien.cuenta);
    const { rows } = await db.query(
      `select c.tipo from control.cambio_del_equipo c
         join control.nombre_del_equipo n on n.id in (c.nombre_antes_id, c.nombre_despues_id)
        where n.cuenta_id = $1 and c.actor_id is null and c.cuenta_id is null`,
      [quien.cuenta],
    );
    assert.deepStrictEqual(rows, []);
  });

  it("RNF-PRI-06: de quien salió hace tres años la lista ya no dice el nombre ni el correo", async () => {
    const { quien, lugar } = await sumar(unNombre());
    await quitar(lugar);
    await tresAnosDespues(quien.cuenta);
    const f = await enPersonas(quien.cuenta);
    assert.notInclude(JSON.stringify(f ?? {}), quien.correo);
    assert.notInclude(JSON.stringify(f ?? {}), "Nombre de Google");
  });
});

describe("R44: quien ya no es del equipo", () => {
  it("RF-TAL-25: la última vez no dice cuándo usó su app fuera del equipo", async () => {
    const { quien, lugar } = await sumar(unNombre());
    await quitar(lugar);
    const alSalir = (await enPersonas(quien.cuenta))?.ultimaVez;
    await dormir(20);
    // Ya fuera del equipo, da el código en lo suyo: un negocio donde da accesos.
    const paso = await pasoNuevo(db, quien.cuenta);
    await enPersona(db, quien.cuenta, () =>
      db.query("select identidad.dar_mi_segundo_paso($1, $2)", [quien.sesion, paso]),
    );
    assert.equal((await enPersonas(quien.cuenta))?.ultimaVez, alSalir);
  });

  /** Integrante de un negocio, que además fue del equipo y pidió que la olviden. */
  async function olvidadaConNegocio() {
    const cuenta = await integrante(db, await negocioNuevo(db), "vendedor");
    const { rows } = await db.query<{ correo: string }>(
      "select correo from control.cuenta where id = $1",
      [cuenta],
    );
    const correo = rows[0]?.correo as string;
    const i = await invitar(db, marta, { correo, nombre: unNombre() });
    const sesion = await sesionConGoogle(db, cuenta);
    await db.query(
      "insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, ultimo_paso, confirmada_en, aviso_hasta) values (gen_random_uuid(), $1, 'cifrado', 'activo', 1, now(), now() + interval '7 days')",
      [cuenta],
    );
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [cuenta, sesion],
    );
    const lugar = await aceptar(db, { cuenta, sesion }, i);
    await dormir();
    await quitar(lugar);
    await enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
    return { cuenta, correo, lugar };
  }

  it("RF-TAL-16: quien se olvidó no sale en la lista, tampoco si conserva su cuenta por un negocio", async () => {
    const { cuenta, correo } = await olvidadaConNegocio();
    assert.notInclude(JSON.stringify((await enPersonas(cuenta)) ?? {}), correo);
  });

  it("RF-TAL-16: a quien se olvidó no se le vuelve a poner un nombre, tampoco si conserva su cuenta", async () => {
    const { cuenta, lugar } = await olvidadaConNegocio();
    const visto = await db.query<{ id: string }>(
      "select id from control.nombre_del_equipo where cuenta_id = $1 and vigente_hasta is null",
      [cuenta],
    );
    await enEquipo(db, marta, () =>
      db.query("select identidad.corregir_nombre_del_equipo($1, $2, $3, $4)", [
        crypto.randomUUID(),
        lugar,
        visto.rows[0]?.id,
        unNombre(),
      ]),
    ).catch(() => {});
    const { rows } = await db.query(
      "select id from control.nombre_del_equipo where cuenta_id = $1 and nombre is not null",
      [cuenta],
    );
    assert.deepStrictEqual(rows, []);
  });
});

describe("R44: quien fue invitado y no aceptó", () => {
  it("RF-TAL-52: vencida, el historial ya no dice a quién, aunque el trabajo no haya pasado", async () => {
    const nombre = unNombre();
    const i = await invitar(db, marta, { nombre });
    await vencer(db, i.id);
    assert.notInclude(JSON.stringify(await lista("historial_del_equipo")), nombre);
  });

  it("RF-TAL-52, RF-NEG-12: la que quedó sin efecto porque entró por un pedido no dice a quién era", async () => {
    const lucia = await equipo(db, "cifras_de_sistema", true, "sistema");
    const nombre = unNombre();
    await db.query("update control.cuenta set nombre = $2 where id = $1", [lucia.cuenta, nombre]);
    const { rows } = await db.query<{ correo: string }>(
      "select correo from control.cuenta where id = $1",
      [lucia.cuenta],
    );
    const i = await invitar(db, marta, { correo: rows[0]?.correo as string });
    const pidio = await equipo(db, "administrador");
    const pedido = await pedidoDePrueba(db, {
      cuenta: lucia.cuenta,
      pidio: pidio.cuenta,
      origen: "sistema",
      destino: "talento",
      situacion: "pendiente_persona",
      rol: "revisor",
    });
    await enPersona(db, lucia.cuenta, () =>
      db.query("select identidad.responder_pedido($1, $2, true, $3, null)", [
        crypto.randomUUID(),
        pedido.id,
        lucia.sesion,
      ]),
    );
    const deEsa = (await lista("historial_del_equipo")).filter(
      (f) => (f.invitacion as { id: string } | null)?.id === i.id,
    );
    assert.lengthOf(deEsa, 2, "que se envió y que quedó cancelada");
    assert.notInclude(JSON.stringify(deEsa), nombre);
  });

  it("RNF-PRI-06: un correo o un nombre que la tabla no admite se rechaza sin llevar la fila en el detalle", async () => {
    for (const [correo, nombre] of [
      ["JOSÉ.QUISPE@EXAMPLE.COM", "Nombre Reservado"],
      ["lucia.reservada@example.com", "\u3000"],
    ] as const) {
      const e = await invitar(db, marta, { correo, nombre }).then(
        () => ({}),
        (x: { code?: string; detail?: string }) => ({ code: x.code, detail: x.detail }),
      );
      assert.notMatch(JSON.stringify(e), /quispe|reservad/i);
    }
  });
});
