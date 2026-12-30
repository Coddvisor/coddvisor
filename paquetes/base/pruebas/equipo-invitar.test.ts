// R44, T6 y T7 (RF-TAL-52): invitar al equipo de Coddvisor desde el panel,
// enviar la invitación otra vez y cancelarla. Por sus puertas, como las llama el
// servidor.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, cuentaDePrueba } from "./apoyo.ts";
import {
  aceptar,
  administra,
  altaDe,
  anotados,
  cancelar,
  comoEsta,
  correoNuevo,
  encender,
  enviarOtraVez,
  falla,
  invitar,
  pasoNuevo,
  personaCon,
  puedeNacer,
  sinOfrecer,
  vencer,
} from "./equipo-apoyo.ts";
import { type Equipo, equipo, resumen, sembrarTalento } from "./talento.ts";

/** Las invitaciones de ayer no cuentan para el tope de hoy: cada caso empieza con el día limpio. */
async function otroDia(db: PGlite) {
  await db.exec(`
    alter table control.cambio_del_equipo disable trigger user;
    update control.cambio_del_equipo set creado_en = creado_en - interval '25 hours';
    alter table control.cambio_del_equipo enable always trigger sello;
    alter table control.cambio_del_equipo enable always trigger solo_vacia_la_persona;
    alter table control.cambio_del_equipo enable always trigger sin_borrar;
    alter table control.cambio_del_equipo enable always trigger sin_vaciar;`);
}
const envios = async (db: PGlite, id: string) =>
  (
    await db.query<{ n: number; s: string; m: string }>(
      "select numero_de_envio as n, situacion as s, motivo as m from control.envio_de_correo where invitacion_id = $1 order by 1",
      [id],
    )
  ).rows;

describe("R44: mientras está apagada, nadie invita", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-TAL-52: ni quien administra, aunque se lo pida directo a la base", async () => {
    const marta = await administra(db);
    assert.equal((await falla(invitar(db, marta))).codigo, "CV052");
  });
});

describe("R44: invitar al equipo", () => {
  let db: PGlite;
  let marta: Equipo;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
    await encender(db);
    // El tope tiene su propio caso: aquí no estorba.
    await db.exec(
      "update identidad.regla set valor = 1000 where clave = 'identidad.invitaciones_al_equipo_por_dia'",
    );
    marta = await administra(db);
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-TAL-52: queda pendiente 7 días, con su enlace, su correo por mandar y su anotación", async () => {
    const correo = correoNuevo();
    const i = await invitar(db, marta, { correo: `  ${correo.toUpperCase()} `, nombre: " Lucía " });
    assert.deepStrictEqual(await comoEsta(db, i.id), {
      situacion: "pendiente",
      correo,
      nombre: "Lucía",
      numero_de_envio: 1,
      aceptada_por: null,
    });
    assert.approximately(i.vence_en.getTime(), Date.now() + 7 * 86_400_000, 60_000);
    assert.match(i.enlace ?? "", /^[0-9a-f]{64}$/);
    const { rows } = await db.query<{ h: string }>(
      "select huella_del_enlace as h from control.invitacion_al_equipo where id = $1",
      [i.id],
    );
    assert.equal(rows[0]?.h, resumen(i.enlace as string), "la base guarda solo su resumen");
    assert.deepStrictEqual(await envios(db, i.id), [
      { n: 1, s: "pendiente", m: "invitacion_al_equipo" },
    ]);
    assert.deepStrictEqual(await anotados(db, "invitacion_id", i.id), [
      {
        tipo: "invitacion_enviada",
        origen: "panel",
        actor_id: marta.cuenta,
        cuenta_id: null,
        rol_antes: null,
        rol_despues: null,
      },
    ]);
  });

  it("RF-TAL-52, RF-TAL-01: una persona sin cuenta entra con el Google de ese correo mientras la invitación vale", async () => {
    const correo = correoNuevo();
    assert.isFalse(await puedeNacer(db, correo));
    const i = await invitar(db, marta, { correo });
    assert.isTrue(await puedeNacer(db, correo));
    await personaCon(db, correo, "ninguna");
    const otro = correoNuevo();
    const z = await invitar(db, marta, { correo: otro });
    await vencer(db, z.id);
    assert.isFalse(await puedeNacer(db, otro), "vencida, no");
    assert.equal((await comoEsta(db, i.id)).situacion, "pendiente", "entrar no la acepta");
  });

  it("RF-TAL-52, RF-TAL-25: quien revisa o ve cifras no invita", async () => {
    for (const rol of ["revisor", "solo_cifras"])
      assert.equal((await falla(invitar(db, await equipo(db, rol)))).codigo, "CV052", rol);
  });

  it("RF-TAL-52: sin código o con uno usado no se invita, y el que dio al entrar no alcanza", async () => {
    const correo = correoNuevo();
    assert.equal((await falla(invitar(db, marta, { correo, paso: null }))).codigo, "CV088");
    const paso = await pasoNuevo(db, marta.cuenta);
    await invitar(db, marta, { paso });
    assert.equal((await falla(invitar(db, marta, { correo, paso }))).codigo, "CV053");
    assert.isFalse(await puedeNacer(db, correo), "nada quedó escrito");
    // Un pedido que no se hace no gasta el código.
    const nuevo = await pasoNuevo(db, marta.cuenta);
    assert.equal(
      (await falla(invitar(db, marta, { paso: nuevo, rol: "no_existe" }))).codigo,
      "CV465",
    );
    await invitar(db, marta, { paso: nuevo });
  });

  it("RF-TAL-52: a un correo con una pendiente no le nace otra: dice cuál es, para enviarla de nuevo", async () => {
    const correo = correoNuevo();
    const i = await invitar(db, marta, { correo });
    const otra = await administra(db);
    assert.deepStrictEqual(await falla(invitar(db, otra, { correo, rol: "administrador" })), {
      codigo: "CV462",
      detalle: i.id,
    });
    // Vencida y todavía sin vaciar, sí nace otra, y la vieja se vacía en el momento.
    await vencer(db, i.id);
    const nueva = await invitar(db, otra, { correo });
    assert.notEqual(nueva.id, i.id);
    assert.deepInclude(await comoEsta(db, i.id), { situacion: "vencida", correo: null });
  });

  it("RF-TAL-52: a quien ya es del equipo se lo dice, y a quien estuvo, que se le puede devolver", async () => {
    const lugarDe = async (cuenta: string) =>
      (
        await db.query<{ id: string; correo: string }>(
          "select e.id, c.correo from control.equipo_coddvisor e join control.cuenta c on c.id = e.cuenta_id where c.id = $1",
          [cuenta],
        )
      ).rows[0] as { id: string; correo: string };
    const ana = await lugarDe((await equipo(db)).cuenta);
    assert.deepStrictEqual(await falla(invitar(db, marta, { correo: ana.correo })), {
      codigo: "CV461",
      detalle: ana.id,
    });
    const salir = (id: string) =>
      db.query(
        "update control.equipo_coddvisor set vigente_hasta = clock_timestamp() where id = $1",
        [id],
      );
    await salir(ana.id);
    assert.deepStrictEqual(
      await falla(invitar(db, marta, { correo: ana.correo })),
      { codigo: "CV472", detalle: ana.id },
      "si era del piso, vuelve por el flujo",
    );
    const correo = correoNuevo();
    const i = await invitar(db, marta, { correo });
    const donde = await aceptar(db, await personaCon(db, correo), i);
    await new Promise((r) => setTimeout(r, 5));
    await salir(donde);
    assert.deepStrictEqual(await falla(invitar(db, marta, { correo })), {
      codigo: "CV463",
      detalle: donde,
    });
  });

  it("RF-TAL-52: quien es del equipo en otro sistema sí se puede invitar a este", async () => {
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema) values
        ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, timestamptz '2026-12-01 00:00:00+00', 'sistema');
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
        ('cifras_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
    const alla = await equipo(db, "cifras_de_sistema", false, "sistema");
    const { rows } = await db.query<{ correo: string }>(
      "select correo from control.cuenta where id = $1",
      [alla.cuenta],
    );
    const i = await invitar(db, marta, { correo: rows[0]?.correo as string });
    assert.equal((await comoEsta(db, i.id)).situacion, "pendiente");
  });

  it("RF-TAL-52: solo se da un rol que se ofrece y que rige hoy en este sistema", async () => {
    await sinOfrecer(db, "solo_cifras", async () => {
      for (const rol of ["solo_cifras", "cifras_de_sistema", "no_existe"])
        assert.equal((await falla(invitar(db, marta, { rol }))).codigo, "CV465", rol);
    });
    const i = await invitar(db, marta, { rol: "solo_cifras" });
    assert.equal((await comoEsta(db, i.id)).situacion, "pendiente");
  });

  it("RF-TAL-52: el correo y el nombre se revisan antes de nada", async () => {
    for (const p of [
      { correo: "lucia" },
      { correo: "lu cia@example.com" },
      { correo: `${"a".repeat(250)}@example.com` },
      { nombre: "   " },
      { nombre: "Lucía\nBcc: otra@example.com" },
      { nombre: "L".repeat(121) },
    ])
      assert.equal((await falla(invitar(db, marta, p))).codigo, "22023", JSON.stringify(p));
  });

  it("RF-TAL-52: el mismo pedido dos veces da una sola invitación y el mismo enlace, sin otro código", async () => {
    const pedido = { correo: correoNuevo(), op: crypto.randomUUID() };
    const paso = await pasoNuevo(db, marta.cuenta);
    const primera = await invitar(db, marta, { ...pedido, paso });
    assert.deepStrictEqual(await invitar(db, marta, { ...pedido, paso }), primera);
    assert.lengthOf(await anotados(db, "invitacion_id", primera.id), 1);
    // Con otros datos no es el mismo pedido.
    for (const otro of [{ correo: correoNuevo() }, { nombre: "Otra" }, { rol: "administrador" }])
      assert.equal(
        (await falla(invitar(db, marta, { ...pedido, ...otro }))).codigo,
        "CV051",
        JSON.stringify(otro),
      );
    // Enviada otra vez o cancelada, el pedido viejo ya no muestra un enlace que no sirve.
    await enviarOtraVez(db, marta, primera);
    assert.deepInclude(await invitar(db, marta, pedido), { id: primera.id, enlace: null });
  });

  it("RF-TAL-52: el mismo pedido, repetido cuando la invitación ya venció, no muestra un enlace que no abre", async () => {
    const pedido = { correo: correoNuevo(), op: crypto.randomUUID() };
    const i = await invitar(db, marta, pedido);
    const op = crypto.randomUUID();
    const otra = await enviarOtraVez(db, marta, i, { op });
    await vencer(db, i.id);
    assert.deepInclude(await enviarOtraVez(db, marta, i, { op }), { id: i.id, enlace: null });
    assert.isString(otra.enlace);
    const sola = { correo: correoNuevo(), op: crypto.randomUUID() };
    await vencer(db, (await invitar(db, marta, sola)).id);
    assert.isNull((await invitar(db, marta, sola)).enlace);
  });

  it("RNF-PRI-06: la operación guardada no lleva el correo ni el nombre, ni una huella de ellos", async () => {
    const op = crypto.randomUUID();
    const a = await invitar(db, marta, { op, correo: correoNuevo(), nombre: "Uno" });
    const op2 = crypto.randomUUID();
    await invitar(db, marta, { op: op2, correo: correoNuevo(), nombre: "Dos" });
    const { rows } = await db.query<{ huella: string; resultado: Record<string, string> }>(
      "select huella, resultado from control.operacion_del_equipo where op_id = any($1::uuid[])",
      [[op, op2]],
    );
    assert.equal(rows[0]?.huella, rows[1]?.huella, "la huella no cambia con el correo");
    assert.sameMembers(Object.keys(rows[0]?.resultado ?? {}), ["id", "venceEn"]);
    assert.isDefined(a.enlace);
  });

  describe("R44, T7: enviar otra vez y cancelar", () => {
    it("RF-TAL-52: enviada otra vez vale 7 días más, con otro enlace; el anterior no sirve y su correo ya no sale", async () => {
      const i = await invitar(db, marta);
      await db.query(
        "update control.invitacion_al_equipo set vence_en = now() + interval '1 day' where id = $1",
        [i.id],
      );
      const otra = await enviarOtraVez(db, marta, i);
      assert.equal(otra.id, i.id);
      assert.equal(otra.numero_de_envio, 2);
      assert.notEqual(otra.enlace, i.enlace);
      assert.approximately(otra.vence_en.getTime(), Date.now() + 7 * 86_400_000, 60_000);
      const { rows } = await db.query<{ h: string; a: Date }>(
        "select i.huella_del_enlace as h, a.vigente_hasta as a from control.invitacion_al_equipo i join control.alta_permitida a on a.id = i.id where i.id = $1",
        [i.id],
      );
      assert.equal(rows[0]?.h, resumen(otra.enlace as string));
      assert.equal(rows[0]?.a.getTime(), otra.vence_en.getTime(), "el alta también se alarga");
      assert.deepStrictEqual(
        (await envios(db, i.id)).map((e) => [e.n, e.s]),
        [
          [1, "sin_efecto"],
          [2, "pendiente"],
        ],
      );
      assert.deepStrictEqual(
        (await anotados(db, "invitacion_id", i.id)).map((c) => c.tipo),
        ["invitacion_enviada", "invitacion_reenviada"],
      );
    });

    it("RF-TAL-52: enviar otra vez pide un código nuevo y la parte; repetirlo da lo mismo", async () => {
      const i = await invitar(db, marta);
      assert.equal(
        (await falla(enviarOtraVez(db, marta, i, { paso: null }))).codigo,
        "CV088",
        "sin código",
      );
      assert.equal((await falla(enviarOtraVez(db, await equipo(db), i))).codigo, "CV052");
      const op = crypto.randomUUID();
      const paso = await pasoNuevo(db, marta.cuenta);
      const una = await enviarOtraVez(db, marta, i, { op, paso });
      assert.deepStrictEqual(await enviarOtraVez(db, marta, i, { op, paso }), una);
      assert.equal((await comoEsta(db, i.id)).numero_de_envio, 2);
    });

    it("RF-TAL-52: con el envío que ya cambió responde que cambió, al enviarla y al cancelarla", async () => {
      const i = await invitar(db, marta);
      await enviarOtraVez(db, marta, i);
      assert.equal((await falla(enviarOtraVez(db, marta, i))).codigo, "CV466");
      assert.equal((await falla(cancelar(db, marta, i))).codigo, "CV466");
      assert.equal((await comoEsta(db, i.id)).situacion, "pendiente");
    });

    it("RF-TAL-52: cancelar no pide código, vacía a la persona y le quita el permiso de crear su cuenta", async () => {
      const correo = correoNuevo();
      const i = await invitar(db, marta, { correo });
      // Quien administra y cambió de celular también puede cancelar: sacar no espera.
      const sinCodigo = await administra(db);
      await cancelar(db, sinCodigo, i);
      assert.deepInclude(await comoEsta(db, i.id), {
        situacion: "cancelada",
        correo: null,
        nombre: null,
      });
      assert.isFalse(await puedeNacer(db, correo));
      assert.equal((await altaDe(db, i.id))?.correo, `cancelada:${i.id}`);
      assert.deepStrictEqual(
        (await anotados(db, "invitacion_id", i.id)).map((c) => [c.tipo, c.actor_id, c.cuenta_id]),
        [
          ["invitacion_enviada", marta.cuenta, null],
          ["invitacion_cancelada", sinCodigo.cuenta, null],
        ],
      );
      // Y se puede invitar otra vez a ese correo.
      await invitar(db, marta, { correo });
    });

    it("RF-TAL-52: cancelar dos veces el mismo pedido da lo mismo; quien revisa no cancela", async () => {
      const i = await invitar(db, marta);
      assert.equal((await falla(cancelar(db, await equipo(db), i))).codigo, "CV052");
      const op = crypto.randomUUID();
      await cancelar(db, marta, i, op);
      await cancelar(db, marta, i, op);
      assert.lengthOf(await anotados(db, "invitacion_id", i.id), 2);
    });

    it("RF-TAL-52: una que ya se cerró o venció dice cómo quedó, y una que no existe, que no existe", async () => {
      const cerrada = await invitar(db, marta);
      await cancelar(db, marta, cerrada);
      const vencida = await invitar(db, marta);
      await vencer(db, vencida.id);
      for (const [i, detalle] of [
        [cerrada, "cancelada"],
        [vencida, "vencida"],
      ] as const) {
        assert.deepStrictEqual(await falla(enviarOtraVez(db, marta, i)), {
          codigo: "CV467",
          detalle,
        });
        assert.deepStrictEqual(await falla(cancelar(db, marta, i)), { codigo: "CV467", detalle });
      }
      const ninguna = { id: crypto.randomUUID(), numero_de_envio: 1 };
      assert.equal((await falla(enviarOtraVez(db, marta, ninguna))).codigo, "CV460");
      assert.equal((await falla(cancelar(db, marta, ninguna))).codigo, "CV460");
    });

    it("RF-TAL-52: la invitación de otro sistema no existe para quien administra este", async () => {
      const id = crypto.randomUUID();
      await db.query(
        `insert into control.invitacion_al_equipo (id, sistema, correo, nombre, rol_del_equipo, huella_del_enlace, vence_en, invitada_por)
           values ($1, 'sistema', $2, 'Lucía', 'cifras_de_sistema', repeat('a', 64), now() + interval '7 days', $3)`,
        [id, correoNuevo(), marta.cuenta],
      );
      const i = { id, numero_de_envio: 1 };
      assert.equal((await falla(enviarOtraVez(db, marta, i))).codigo, "CV460");
      assert.equal((await falla(cancelar(db, marta, i))).codigo, "CV460");
    });
  });
});

describe("R44: el tope del día", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
    await encender(db);
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-TAL-52: diez en total, contando las que se envían otra vez, y dice desde cuándo se puede", async () => {
    const marta = await administra(db);
    const ana = await administra(db);
    const primera = await invitar(db, marta);
    const { rows } = await db.query<{ libre: Date }>(
      "select creado_en + interval '24 hours' as libre from control.cambio_del_equipo where invitacion_id = $1",
      [primera.id],
    );
    let ultima = primera;
    for (let n = 2; n <= 10; n++)
      ultima =
        n % 3 === 0
          ? await enviarOtraVez(db, ana, ultima)
          : await invitar(db, n % 2 === 0 ? marta : ana);
    for (const pedir of [
      () => invitar(db, marta),
      () => invitar(db, ana),
      () => enviarOtraVez(db, ana, ultima),
    ]) {
      const f = await falla(pedir());
      assert.equal(f.codigo, "CV464");
      assert.match(f.detalle ?? "", /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
      const libre = rows[0]?.libre.getTime() as number;
      assert.approximately(Date.parse(f.detalle as string), libre, 1000, "cuando sale la primera");
      assert.isAtLeast(Date.parse(f.detalle as string), libre, "ni un segundo antes");
    }
    // Cancelar no cuenta ni espera, y al día siguiente se puede otra vez.
    await cancelar(db, marta, ultima);
    await otroDia(db);
    await invitar(db, marta);
  });

  it("RF-TAL-52: el tope es un dato: cambiarlo no toca el programa", async () => {
    await otroDia(db);
    const marta = await administra(db);
    await db.exec(
      "update identidad.regla set valor = 1 where clave = 'identidad.invitaciones_al_equipo_por_dia'",
    );
    await invitar(db, marta);
    assert.equal((await falla(invitar(db, marta))).codigo, "CV464");
  });

  it("RF-TAL-52: con el tope cumplido, primero dice que ese correo ya tiene una pendiente", async () => {
    await otroDia(db);
    const suya = await cuentaDePrueba(db);
    const { rows } = await db.query<{ correo: string }>(
      "select correo from control.cuenta where id = $1",
      [suya],
    );
    const marta = await administra(db);
    await invitar(db, marta, { correo: rows[0]?.correo as string });
    assert.equal(
      (await falla(invitar(db, marta, { correo: rows[0]?.correo as string }))).codigo,
      "CV462",
      "se dice que ya hay una antes que el tope",
    );
  });
});
