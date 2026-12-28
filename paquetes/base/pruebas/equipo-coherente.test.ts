// R44, T4 (RF-TAL-52): el lugar que se da desde el panel es coherente con su
// invitación o con el lugar al que sigue, y sumar a alguien por otro camino deja
// sin efecto la invitación que tenía pendiente. Se escribe directo, sin las
// puertas: lo impide la base, aunque el programa lo intente.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { pedidoDePrueba } from "./acceso.ts";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import { altaDe, anotados, comoEsta, correoNuevo, directo, puedeNacer } from "./equipo-apoyo.ts";
import { enPersona, equipo, sembrarTalento } from "./talento.ts";

let db: PGlite;
let marta: string;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  // Un rol del otro sistema, para que alguien venga de allá por un pedido.
  await db.exec(`
    insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema, es_ofrecible_por_pedido) values
      ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, timestamptz '2026-12-01 00:00:00+00', 'sistema', true);
    insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
      ('cifras_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
  marta = (await equipo(db, "administrador")).cuenta;
});
afterAll(async () => {
  await db.close();
});

/** Una invitación pendiente con su correo en la bandeja, escrita directo. */
async function pendiente(correo: string, rol = "revisor", sistema = "talento"): Promise<string> {
  const id = crypto.randomUUID();
  await db.query(
    `insert into control.invitacion_al_equipo (id, sistema, correo, nombre, rol_del_equipo, huella_del_enlace, vence_en, invitada_por)
       values ($1, $5, $2, 'Lucía', $3, repeat('a', 64), now() + interval '7 days', $4)`,
    [id, correo, rol, marta, sistema],
  );
  await db.query(
    "insert into control.envio_de_correo (id, motivo, invitacion_id, numero_de_envio) values (gen_random_uuid(), 'invitacion_al_equipo', $1, 1)",
    [id],
  );
  return id;
}
/** Una cuenta con su invitación pendiente. */
async function invitada(rol?: string, sistema?: string) {
  const correo = correoNuevo();
  const cuenta = await cuentaDePrueba(db, correo);
  return { correo, cuenta, invitacion: await pendiente(correo, rol, sistema) };
}

const POR_INVITACION = `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, invitacion_id)
  values (gen_random_uuid(), $1, $2, now(), 'talento', 'panel', $3)`;
const POR_LUGAR = `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, viene_de_id)
  values (gen_random_uuid(), $1, 'revisor', now(), 'talento', 'panel', $2)`;
const ACEPTADA =
  "update control.invitacion_al_equipo set situacion = 'aceptada', correo = null, nombre = null, aceptada_por = $2 where id = $1";

/** Un lugar de esa persona en Talento, de hace una hora, cerrado hace un minuto o abierto. */
async function lugar(cuenta: string, cerrado: boolean): Promise<string> {
  const id = crypto.randomUUID();
  await db.query(
    `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, vigente_hasta, sistema, origen)
       values ($1, $2, 'revisor', now() - interval '1 hour', ${cerrado ? "now() - interval '1 minute'" : "null"}, 'talento', 'piso')`,
    [id, cuenta],
  );
  return id;
}

describe("R44: el lugar que da una invitación es el de esa invitación", () => {
  it("RF-TAL-52: entra solo quien fue invitado, con el rol y en el sistema de su invitación, mientras espera", async () => {
    await enTransaccion(db, async () => {
      const lucia = await invitada();
      const otra = await cuentaDePrueba(db);
      const dar = (cuenta: string, rol: string, invitacion: string) =>
        codigoDeError(db, POR_INVITACION, [cuenta, rol, invitacion]);
      assert.equal(await dar(otra, "revisor", lucia.invitacion), "23514", "otra cuenta");
      assert.equal(await dar(lucia.cuenta, "administrador", lucia.invitacion), "23514", "otro rol");
      assert.equal(
        await dar(lucia.cuenta, "revisor", crypto.randomUUID()),
        "23514",
        "no hay invitación",
      );
      const alSistema = await invitada("cifras_de_sistema", "sistema");
      assert.equal(
        await dar(alSistema.cuenta, "revisor", alSistema.invitacion),
        "23514",
        "otro sistema",
      );
      assert.isNull(await dar(lucia.cuenta, "revisor", lucia.invitacion));
    });
  });

  it("RF-TAL-52: vencida o ya cerrada no da un lugar", async () => {
    await enTransaccion(db, async () => {
      const a = await invitada();
      await db.query(
        "update control.invitacion_al_equipo set vence_en = now() - interval '1 second' where id = $1",
        [a.invitacion],
      );
      assert.equal(
        await codigoDeError(db, POR_INVITACION, [a.cuenta, "revisor", a.invitacion]),
        "23514",
      );
      const z = await invitada();
      await db.query(
        "update control.invitacion_al_equipo set situacion = 'cancelada', correo = null, nombre = null where id = $1",
        [z.invitacion],
      );
      assert.equal(
        await codigoDeError(db, POR_INVITACION, [z.cuenta, "revisor", z.invitacion]),
        "23514",
      );
    });
  });

  it("RF-TAL-52: recibir el lugar acepta la invitación, y una aceptada sin su lugar no se confirma", async () => {
    const lucia = await invitada();
    assert.equal(await directo(db, ACEPTADA, [lucia.invitacion, lucia.cuenta]), "23514");
    assert.equal((await comoEsta(db, lucia.invitacion)).situacion, "pendiente");
    assert.isNull(await directo(db, POR_INVITACION, [lucia.cuenta, "revisor", lucia.invitacion]));
    assert.deepInclude(await comoEsta(db, lucia.invitacion), {
      situacion: "aceptada",
      aceptada_por: lucia.cuenta,
      correo: null,
      nombre: null,
    });
    // Aceptarla no se anota como cancelada.
    assert.deepStrictEqual(await anotados(db, "invitacion_id", lucia.invitacion), []);
  });
});

describe("R44: el lugar que sigue a otro es de la misma persona", () => {
  it("RF-TAL-52: sigue a uno suyo, del mismo sistema y ya cerrado", async () => {
    await enTransaccion(db, async () => {
      const lucia = await cuentaDePrueba(db);
      const ajena = await cuentaDePrueba(db);
      const abierta = await cuentaDePrueba(db);
      const cerrado = await lugar(lucia, true);
      const seguir = (cuenta: string, a: string) => codigoDeError(db, POR_LUGAR, [cuenta, a]);
      assert.equal(await seguir(ajena, cerrado), "23514", "el de otra persona");
      assert.equal(await seguir(abierta, await lugar(abierta, false)), "23514", "uno abierto");
      assert.equal(await seguir(lucia, crypto.randomUUID()), "23514", "uno que no existe");
      const enOtro = (await equipo(db, "cifras_de_sistema", false, "sistema")).cuenta;
      const { rows } = await db.query<{ id: string }>(
        "update control.equipo_coddvisor set vigente_hasta = now() where cuenta_id = $1 returning id",
        [enOtro],
      );
      assert.equal(await seguir(enOtro, rows[0]?.id as string), "23514", "uno de otro sistema");
      assert.isNull(await seguir(lucia, cerrado));
    });
  });

  it("RF-TAL-52: de dónde vino un lugar no cambia después", async () => {
    await enTransaccion(db, async () => {
      const lucia = await cuentaDePrueba(db);
      const primero = await lugar(lucia, true);
      await db.query(POR_LUGAR, [lucia, primero]);
      const cambiar = (que: string) =>
        codigoDeError(db, `update control.equipo_coddvisor set ${que} where viene_de_id = $1`, [
          primero,
        ]);
      assert.equal(
        await cambiar("viene_de_id = null, invitacion_id = gen_random_uuid()"),
        "23514",
        "de dónde viene",
      );
      assert.equal(await cambiar(`cuenta_id = '${marta}'`), "23514", "de quién es");
    });
  });
});

describe("R44: la cuenta del correo invitado puede nacer solo mientras la invitación vale", () => {
  it("RF-TAL-52, RF-TAL-01: nace con la invitación, se alarga con ella y se queda sin el correo al cerrarse", async () => {
    for (const situacion of ["vencida", "cancelada"])
      await enTransaccion(db, async () => {
        const correo = correoNuevo();
        assert.isFalse(await puedeNacer(db, correo));
        const id = await pendiente(correo);
        assert.isTrue(await puedeNacer(db, correo));
        await db.query(
          "update control.invitacion_al_equipo set vence_en = now() + interval '9 days', huella_del_enlace = repeat('b', 64), numero_de_envio = 2 where id = $1",
          [id],
        );
        const { rows } = await db.query<{ igual: boolean }>(
          "select a.vigente_hasta = i.vence_en as igual from control.alta_permitida a join control.invitacion_al_equipo i on i.id = a.id where i.id = $1",
          [id],
        );
        assert.isTrue(rows[0]?.igual, "vence con la invitación");
        await db.query(
          "update control.invitacion_al_equipo set situacion = $2, correo = null, nombre = null where id = $1",
          [id, situacion],
        );
        assert.isFalse(await puedeNacer(db, correo), situacion);
        assert.deepInclude(await altaDe(db, id), {
          correo: `${situacion}:${id}`,
          estado: "inactivo",
        });
      });
  });

  it("RF-TAL-25: el alta no dice quién invitó ni quién cerró: eso vive solo en el historial, que se vacía", async () => {
    const lucia = await invitada();
    await enPersona(db, marta, async () => {
      await db.exec("set local role coddvisor_puertas_identidad");
      await db.query(
        "update control.invitacion_al_equipo set situacion = 'cancelada', correo = null, nombre = null where id = $1",
        [lucia.invitacion],
      );
      // Y la persona abierta sigue siendo la misma después de sellar como el sistema.
      const { rows } = await db.query<{ c: string }>("select nucleo.cuenta_actual() as c");
      assert.equal(rows[0]?.c, marta);
    });
    assert.deepInclude(await altaDe(db, lucia.invitacion), {
      creado_por: null,
      actualizado_por: null,
    });
  });

  it("RF-TAL-52: el correo que esperaba en la bandeja ya no sale si la invitación se cerró o se envió otra vez", async () => {
    await enTransaccion(db, async () => {
      const envios = async (id: string) =>
        (
          await db.query<{ n: number; s: string }>(
            "select numero_de_envio as n, situacion as s from control.envio_de_correo where invitacion_id = $1 order by 1",
            [id],
          )
        ).rows;
      const { invitacion: id } = await invitada();
      await db.query(
        "update control.invitacion_al_equipo set huella_del_enlace = repeat('b', 64), numero_de_envio = 2 where id = $1",
        [id],
      );
      await db.query(
        "insert into control.envio_de_correo (id, motivo, invitacion_id, numero_de_envio) values (gen_random_uuid(), 'invitacion_al_equipo', $1, 2)",
        [id],
      );
      assert.deepStrictEqual(await envios(id), [
        { n: 1, s: "sin_efecto" },
        { n: 2, s: "pendiente" },
      ]);
      await db.query(
        "update control.invitacion_al_equipo set situacion = 'vencida', correo = null, nombre = null where id = $1",
        [id],
      );
      assert.deepStrictEqual(await envios(id), [
        { n: 1, s: "sin_efecto" },
        { n: 2, s: "sin_efecto" },
      ]);
    });
  });
});

describe("R44: sumar a alguien por otro camino deja sin efecto su invitación", () => {
  const CANCELADA = { situacion: "cancelada", correo: null, nombre: null };

  it("RF-TAL-52, RF-TAL-06: con el flujo revisado, que corre sin una cuenta", async () => {
    await enTransaccion(db, async () => {
      const lucia = await invitada();
      const enElOtro = await pendiente(lucia.correo, "cifras_de_sistema", "sistema");
      const deOtra = await invitada();
      await lugar(lucia.cuenta, false);
      assert.deepInclude(await comoEsta(db, lucia.invitacion), CANCELADA);
      assert.equal((await altaDe(db, lucia.invitacion))?.correo, `cancelada:${lucia.invitacion}`);
      assert.deepStrictEqual(await anotados(db, "invitacion_id", lucia.invitacion), [
        {
          tipo: "invitacion_sin_efecto",
          origen: "base",
          actor_id: null,
          cuenta_id: null,
          rol_antes: null,
          rol_despues: null,
        },
      ]);
      assert.equal((await comoEsta(db, enElOtro)).situacion, "pendiente", "la de otro sistema");
      assert.equal((await comoEsta(db, deOtra.invitacion)).situacion, "pendiente", "la de otra");
    });
  });

  it("RF-TAL-52, RF-NEG-12: con un pedido de acceso que la persona acepta", async () => {
    const lucia = await equipo(db, "cifras_de_sistema", true, "sistema");
    const pidio = await equipo(db, "administrador");
    const { rows } = await db.query<{ correo: string }>(
      "select correo from control.cuenta where id = $1",
      [lucia.cuenta],
    );
    const id = await pendiente(rows[0]?.correo as string);
    const pedido = await pedidoDePrueba(db, {
      cuenta: lucia.cuenta,
      pidio: pidio.cuenta,
      origen: "sistema",
      destino: "talento",
      situacion: "pendiente_persona",
      rol: "revisor",
    });
    const quedo = await enPersona(db, lucia.cuenta, async () => {
      const r = await db.query<{ s: string }>(
        "select identidad.responder_pedido($1, $2, true, $3, null) as s",
        [crypto.randomUUID(), pedido.id, lucia.sesion],
      );
      return r.rows[0]?.s;
    });
    assert.equal(quedo, "aceptado");
    assert.deepInclude(await comoEsta(db, id), CANCELADA);
    assert.lengthOf(await anotados(db, "invitacion_id", id), 1);
  });
});
