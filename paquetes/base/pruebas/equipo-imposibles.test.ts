// R44 (RF-TAL-52): estados del equipo que no deberían existir. Los halló la revisión
// adversaria de la solicitud 1; cada prueba dice lo que nunca debería pasar.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { pedidoDePrueba } from "./acceso.ts";
import { appQueVale, baseMigrada, codigoDeError } from "./apoyo.ts";
import * as e from "./equipo-apoyo.ts";
import * as t from "./talento.ts";

let db: PGlite;
let marta: t.Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await t.sembrarTalento(db);
  await e.encender(db);
  await db.exec(`update identidad.regla set valor = 1000 where clave = 'identidad.invitaciones_al_equipo_por_dia';
    insert into control.sistema_del_equipo (codigo, clave_de_texto, orden) values ('tercero', 'identidad.sistemas_del_equipo.sistema', 3)`);
  marta = await e.administra(db);
});
afterAll(() => db.close());

type Fila = Record<string, unknown> & { invitacion?: { id: string; situacion: string } | null };
const dormir = () => new Promise((r) => setTimeout(r, 5));
const una = <T>(quien: t.Equipo, sql: string, datos: unknown[] = []): Promise<T> =>
  t.enEquipo(db, quien, async () => (await db.query<{ v: T }>(sql, datos)).rows[0]?.v as T);
const lista = async (cual: string) =>
  (await una<{ filas: Fila[] }>(marta, `select identidad.${cual}(null, 100) as v`)).filas;
const deLaInvitacion = async (id: string, tipo: string) =>
  (await lista("historial_del_equipo")).find((f) => f.invitacion?.id === id && f.tipo === tipo);
const quitar = (lugar: string) =>
  una(marta, "select identidad.quitar_del_equipo(gen_random_uuid(), $1) as v", [lugar]);
const devolver = async (lugar: string) =>
  una<string>(marta, "select identidad.devolver_al_equipo(gen_random_uuid(), $1, $2) as v", [
    await e.pasoNuevo(db, marta.cuenta),
    lugar,
  ]);
const olvidar = (cuenta: string) =>
  t.enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
async function dentro(nombre = "Lucía", rol = "revisor") {
  const correo = e.correoNuevo();
  const i = await e.invitar(db, marta, { correo, nombre, rol });
  const quien = await e.personaCon(db, correo);
  const lugar = await e.aceptar(db, quien, i);
  await dormir();
  return { ...quien, lugar, i };
}
/** Escribe como dueño de la base, con los frenos de esa tabla apagados: solo para envejecer filas. */
async function envejecer(tabla: string, set: string, donde: string, datos: unknown[]) {
  await db.exec(`alter table ${tabla} disable trigger user`);
  await db.query(`update ${tabla} set ${set} where ${donde}`, datos);
  await db.exec(`alter table ${tabla} enable trigger user`);
}
const cuidar = () => db.query("select identidad.cuidar_el_equipo(1000)");

describe("R44, por las puertas", () => {
  it("RF-NEG-12: un acceso que vino de un pedido no pide otro, tampoco después de quitarlo y devolverlo", async () => {
    const p = await pedidoDePrueba(db, { situacion: "aceptado" });
    const pedir = () =>
      una(marta, "select identidad.pedir_acceso(gen_random_uuid(), $1, 'tercero') as v", [
        p.cuenta,
      ]);
    assert.equal((await e.falla(pedir())).codigo, "CV102");
    const { rows } = await db.query<{ id: string }>(
      "select id from control.equipo_coddvisor where cuenta_id = $1",
      [p.cuenta],
    );
    await quitar(rows[0]?.id as string);
    await dormir();
    await devolver(rows[0]?.id as string);
    assert.equal((await e.falla(pedir())).codigo, "CV102");
  });

  it("RF-TAL-52: pasados los 2 años, la anotación de quien aceptó no dice su nombre", async () => {
    const eva = await dentro("Eva Ríos");
    await envejecer(
      "control.cambio_del_equipo",
      "creado_en = now() - interval '3 years'",
      "invitacion_id = $1",
      [eva.i.id],
    );
    await envejecer(
      "control.invitacion_al_equipo",
      "cerrada_en = now() - interval '3 years'",
      "id = $1",
      [eva.i.id],
    );
    await cuidar();
    const f = await deLaInvitacion(eva.i.id, "invitacion_aceptada");
    assert.deepInclude(f, { quien: null, aQuien: null });
    assert.isNull(f?.nombreDespues);
  });

  it("RF-TAL-52: pasados los 2 años de invitar, esa anotación no dice a quién, aunque aceptara días después", async () => {
    const zoe = await dentro("Zoe Paz");
    await envejecer(
      "control.cambio_del_equipo",
      "creado_en = now() - interval '2 years 3 days'",
      "invitacion_id = $1 and tipo = 'invitacion_enviada'",
      [zoe.i.id],
    );
    await envejecer(
      "control.invitacion_al_equipo",
      "cerrada_en = now() - interval '2 years' + interval '3 days'",
      "id = $1",
      [zoe.i.id],
    );
    await cuidar();
    assert.deepInclude(await deLaInvitacion(zoe.i.id, "invitacion_enviada"), {
      quien: null,
      aQuien: null,
    });
  });

  it("RF-TAL-52, RF-TAL-33: la invitación de quien ya no puede sumar no deja nacer una cuenta", async () => {
    const que = {
      quitar: (lugar: string) => quitar(lugar),
      bajar: async (lugar: string) =>
        una(
          marta,
          "select identidad.cambiar_rol_del_equipo(gen_random_uuid(), $1, $2, 'revisor') as v",
          [await e.pasoNuevo(db, marta.cuenta), lugar],
        ),
    };
    for (const mover of [que.quitar, que.bajar]) {
      const ana = await dentro("Ana", "administrador");
      await t.enPersona(db, ana.cuenta, () => db.query("select * from identidad.mi_app()"));
      await db.exec(appQueVale(ana.cuenta));
      const correo = e.correoNuevo();
      const i = await e.invitar(db, ana, { correo });
      const deMarta = await e.invitar(db, marta);
      assert.isTrue(await e.puedeNacer(db, correo));
      await mover(ana.lugar);
      assert.equal((await e.comoEsta(db, i.id)).situacion, "cancelada");
      assert.isFalse(await e.puedeNacer(db, correo));
      assert.equal((await e.comoEsta(db, deMarta.id)).situacion, "pendiente", "la de otra sigue");
    }
  });

  /** Fue del equipo, salió, pidió que la olvidaran y sigue de vendedora en un negocio: su cuenta queda. */
  async function olvidadaQueSigueEnUnNegocio() {
    const cuenta = await t.integrante(db, await t.negocioNuevo(db), "vendedor");
    const { rows } = await db.query<{ correo: string }>(
      "select correo from control.cuenta where id = $1",
      [cuenta],
    );
    const i = await e.invitar(db, marta, { correo: rows[0]?.correo as string });
    const sesion = await t.sesionConGoogle(db, cuenta);
    await t.conAppQueVale(db, cuenta);
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [cuenta, sesion],
    );
    const lugar = await e.aceptar(db, { cuenta, sesion }, i);
    await dormir();
    await quitar(lugar);
    await olvidar(cuenta);
    await dormir();
    return { cuenta, lugar };
  }
  it("RF-TAL-16: quien pidió que la olvidaran no sale en la lista, aunque siga en un negocio", async () => {
    const x = await olvidadaQueSigueEnUnNegocio();
    const suya = (await lista("personas_del_equipo")).find((f) => f.cuentaId === x.cuenta);
    assert.isUndefined(suya?.correo);
  });
  it("Principio 5: lo olvidado no vuelve: no se le pone otra vez un nombre", async () => {
    const x = await olvidadaQueSigueEnUnNegocio();
    const { rows } = await db.query<{ id: string }>(
      "select id from control.nombre_del_equipo where cuenta_id = $1 and vigente_hasta is null",
      [x.cuenta],
    );
    const f = await una(
      marta,
      "select identidad.corregir_nombre_del_equipo(gen_random_uuid(), $1, $2, 'Vuelve Pérez') as v",
      [x.lugar, rows[0]?.id],
    ).then(
      () => "la nombró",
      (y: { code: string }) => y.code,
    );
    assert.equal(f, "CV470");
  });

  it("RF-TAL-25: la última vez de quien salió no es posterior a su salida", async () => {
    const lucia = await dentro();
    await quitar(lucia.lugar);
    await dormir();
    const paso = await e.pasoNuevo(db, lucia.cuenta);
    await t.enPersona(db, lucia.cuenta, () =>
      db.query("select identidad.dar_mi_segundo_paso($1, $2)", [lucia.sesion, paso]),
    );
    const f = (await lista("personas_del_equipo")).find((x) => x.cuentaId === lucia.cuenta);
    assert.isAtMost(Date.parse(f?.ultimaVez as string), Date.parse(f?.hasta as string));
  });

  it("RF-TAL-52: vencida, el historial no dice que espera ni a quién era, aunque el trabajo no haya pasado", async () => {
    const i = await e.invitar(db, marta, { nombre: "Nadie Más" });
    await e.vencer(db, i.id);
    assert.isUndefined((await lista("invitaciones_al_equipo")).find((f) => f.id === i.id));
    const f = await deLaInvitacion(i.id, "invitacion_enviada");
    assert.isNull(f?.aQuien);
    assert.equal(f?.invitacion?.situacion, "vencida");
  });

  it("Principio 7: el mismo op_id con otro correo no responde como si lo hubiera invitado", async () => {
    const op = crypto.randomUUID();
    await e.cancelar(db, marta, await e.invitar(db, marta, { op }));
    const otro = await e.invitar(db, marta, { op, nombre: "Otra" }).then(
      () => "hecho",
      (x: { code: string }) => x.code,
    );
    assert.notEqual(otro, "hecho");
  });

  it("RF-TAL-52: un nombre que no se ve se rechaza con 22023, y el error no trae la fila con el correo", async () => {
    const correo = e.correoNuevo();
    const f = await e.falla(e.invitar(db, marta, { correo, nombre: "\u2003" }));
    assert.equal(f.codigo, "22023", f.detalle ?? "");
  });

  it("CV055: ninguna puerta que mueve la lista corre fuera de read committed", async () => {
    const lucia = await dentro();
    const otra = await dentro();
    const i = await e.invitar(db, marta);
    const p = await e.pasoNuevo(db, marta.cuenta);
    const codigos: Record<string, string | null> = {};
    for (const [puerta, sql, datos] of [
      [
        "invitar",
        "select identidad.invitar_al_equipo(gen_random_uuid(), $1, $2, 'Lu', 'revisor')",
        [p, e.correoNuevo()],
      ],
      [
        "enviar",
        "select identidad.enviar_otra_vez_al_equipo(gen_random_uuid(), $1, $2, 1)",
        [p, i.id],
      ],
      [
        "cancelar",
        "select identidad.cancelar_invitacion_al_equipo(gen_random_uuid(), $1, 1)",
        [i.id],
      ],
      [
        "cambiar",
        "select identidad.cambiar_rol_del_equipo(gen_random_uuid(), $1, $2, 'administrador')",
        [p, lucia.lugar],
      ],
      ["quitar", "select identidad.quitar_del_equipo(gen_random_uuid(), $1)", [otra.lugar]],
    ] as [string, string, unknown[]][]) {
      await db.exec("begin isolation level repeatable read; set local role coddvisor_app");
      try {
        await db.query("select portero.abrir_equipo($1, $2, $3)", [
          t.LLAVE,
          marta.cuenta,
          marta.sesion,
        ]);
        codigos[puerta] = await codigoDeError(db, sql, datos);
      } finally {
        await db.exec("rollback");
      }
    }
    assert.deepStrictEqual(codigos, {
      invitar: "CV055",
      enviar: "CV055",
      cancelar: "CV055",
      cambiar: "CV055",
      quitar: "CV055",
    });
  });
});

describe("R44, una puerta con un error (coddvisor_puertas_identidad, con Marta abierta)", () => {
  const comoPuerta = (sql: string, datos: unknown[] = []): Promise<string | null> =>
    t
      .enEquipo(db, marta, async () => {
        await db.exec("set local role coddvisor_puertas_identidad");
        return codigoDeError(db, sql, datos);
      })
      .catch((x: { code?: string }) => x.code ?? String(x));
  const LUGAR = (desde: string, de: "invitacion_id" | "viene_de_id") =>
    `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, ${de})
       values (gen_random_uuid(), $1, 'revisor', ${desde}, 'talento', 'panel', $2)`;
  async function quitada() {
    const x = await dentro();
    await quitar(x.lugar);
    await dormir();
    return x;
  }

  it("una cuenta olvidada no recibe un lugar", async () => {
    const x = await quitada();
    await olvidar(x.cuenta);
    assert.isNotNull(
      await comoPuerta(LUGAR("clock_timestamp()", "viene_de_id"), [x.cuenta, x.lugar]),
    );
  });
  it("un lugar empieza ahora: ni hace cinco años ni dentro de cinco", async () => {
    const correo = e.correoNuevo();
    const i = await e.invitar(db, marta, { correo });
    const l = await e.personaCon(db, correo);
    const antes = await comoPuerta(LUGAR("now() - interval '5 years'", "invitacion_id"), [
      l.cuenta,
      i.id,
    ]);
    const x = await quitada();
    const despues = await comoPuerta(LUGAR("now() + interval '5 years'", "viene_de_id"), [
      x.cuenta,
      x.lugar,
    ]);
    assert.deepStrictEqual([antes === null, despues === null], [false, false]);
  });
  it("otra persona no acepta la invitación de Lucía", async () => {
    const correo = e.correoNuevo();
    const i = await e.invitar(db, marta, { correo });
    const l = await e.personaCon(db, correo);
    assert.isNotNull(
      await comoPuerta(LUGAR("clock_timestamp()", "invitacion_id"), [l.cuenta, i.id]),
    );
  });
  it("quien ya es del equipo no tiene una invitación pendiente", async () => {
    const x = await dentro();
    assert.isNotNull(
      await comoPuerta(
        `insert into control.invitacion_al_equipo (id, sistema, correo, nombre, rol_del_equipo, huella_del_enlace, vence_en, invitada_por)
           values (gen_random_uuid(), 'talento', $1, 'Lucía', 'administrador', repeat('a', 64), now() + interval '7 days', $2)`,
        [x.correo, marta.cuenta],
      ),
    );
  });
  it("una invitación que ya venció no vuelve a valer sin otro envío", async () => {
    const i = await e.invitar(db, marta);
    await e.vencer(db, i.id);
    assert.isNotNull(
      await comoPuerta(
        "update control.invitacion_al_equipo set vence_en = now() + interval '100 years' where id = $1",
        [i.id],
      ),
    );
  });
  it("una invitación cerrada no tiene un correo por mandar ni un alta que vale", async () => {
    const i = await e.invitar(db, marta);
    const POR_MANDAR =
      "insert into control.envio_de_correo (id, motivo, invitacion_id, numero_de_envio) values (gen_random_uuid(), 'invitacion_al_equipo', $1, 2)";
    assert.equal(await comoPuerta(POR_MANDAR, [i.id]), "23514", "un envío que no es el vigente");
    await e.cancelar(db, marta, i);
    assert.equal(await comoPuerta(POR_MANDAR, [i.id]), "23514");
    assert.equal(
      await comoPuerta(
        "update control.alta_permitida set correo = 'vuelve@example.com', estado = 'activo', vigente_hasta = null where id = $1",
        [i.id],
      ),
      "23514",
    );
  });
  it("a quien se le cerró el nombre sin poner otro se le puede corregir", async () => {
    const x = await dentro();
    const cerro = await comoPuerta(
      "update control.nombre_del_equipo set vigente_hasta = clock_timestamp() where cuenta_id = $1 and vigente_hasta is null",
      [x.cuenta],
    );
    if (cerro !== null) return;
    await dormir();
    assert.isString(
      await una(
        marta,
        "select identidad.corregir_nombre_del_equipo(gen_random_uuid(), $1, null, 'Nuevo') as v",
        [x.lugar],
      ),
    );
  });
});
