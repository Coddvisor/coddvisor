// R44, T23 (RF-TAL-52): la bandeja de los correos por mandar. El trabajo toma uno,
// lo manda fuera de la base y anota cómo le fue. Lo cancelado y lo reemplazado no
// salen, dos trabajadores no toman el mismo, y lo que no salió espera su próximo
// intento sin perderse. Dos a la vez de verdad, en
// aplicaciones/servidor/pruebas/carreras/equipo-a-la-vez.test.ts.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, beforeEach, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  administra,
  cancelar,
  correoNuevo,
  encender,
  enviarOtraVez,
  falla,
  type Invitacion,
  invitar,
  sinOfrecer,
  vencer,
} from "./equipo-apoyo.ts";
import { type Equipo, sembrarTalento } from "./talento.ts";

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
// Cada caso empieza con la bandeja quieta.
beforeEach(async () => {
  await db.exec(
    "update control.invitacion_al_equipo set situacion = 'cancelada', correo = null, nombre = null where situacion = 'pendiente'",
  );
});

interface PorMandar {
  readonly id: string;
  readonly intento: number;
  readonly quiza_salio: boolean;
  readonly invitacion_id: string;
  readonly correo: string;
  readonly nombre: string;
  readonly clave_del_rol: string;
  readonly invita: string;
  readonly vence_en: Date;
  readonly zona: string | null;
  readonly enlace: string;
}
/** Corre algo como el rol de los trabajos, sin nadie abierto. */
async function comoElTrabajo<T>(sql: string, datos: unknown[]): Promise<T[]> {
  await db.exec("begin; set local role coddvisor_trabajos");
  try {
    const { rows } = await db.query<T>(sql, datos);
    await db.exec("commit");
    return rows;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}
/** Cuánto recuerda una llave quien manda los correos. */
const UN_DIA = 86_400;
const tomar = async (segundos = 120, pais: string | null = "XA", sistema = "talento") =>
  (
    await comoElTrabajo<PorMandar>(
      "select * from identidad.tomar_correo_al_equipo($1, $2, $3, $4)",
      [sistema, segundos, UN_DIA, pais],
    )
  )[0];
/** Anota cómo le fue. Si queda pendiente, `quizaSalio` dice si este intento o uno anterior pudo salir. */
const anotar = async (
  c: { id: string; intento: number },
  como: string,
  espera: number | null = null,
  quizaSalio: boolean | null = como === "pendiente" ? false : null,
) =>
  (
    await comoElTrabajo<{ si: boolean }>(
      "select identidad.anotar_correo_al_equipo($1, $2, $3, $4, $5) as si",
      [c.id, c.intento, como, espera, quizaSalio],
    )
  )[0]?.si;
/** Como lo pregunta el reloj, que corre con quien migra. */
const hay = async (sistema = "talento") =>
  (await db.query<{ si: boolean }>("select identidad.hay_correos_por_mandar($1) as si", [sistema]))
    .rows[0]?.si;
/** Pasa el tiempo: lo que espera su próximo intento ya puede salir. */
const pasaElTiempo = () =>
  db.exec(
    "update control.envio_de_correo set proximo_intento_en = now() - interval '1 second' where situacion = 'pendiente'",
  );
const enLaBandeja = async (i: Invitacion) =>
  (
    await db.query<{
      numero_de_envio: number;
      situacion: string;
      intentos: number;
      enviado: boolean;
    }>(
      `select numero_de_envio, situacion, intentos, enviado_en is not null as enviado
         from control.envio_de_correo where invitacion_id = $1 order by numero_de_envio`,
      [i.id],
    )
  ).rows;

describe("RF-TAL-52: el trabajo toma un correo de la bandeja", () => {
  it("RF-TAL-52: trae a quién, quién invita, el rol, hasta cuándo y el enlace que ve quien invitó", async () => {
    const correo = correoNuevo();
    const i = await invitar(db, marta, { correo, nombre: "Lucía Ramos" });
    assert.isTrue(await hay());
    const c = await tomar();
    assert.isDefined(c);
    assert.strictEqual(c?.invitacion_id, i.id);
    assert.strictEqual(c?.correo, correo);
    assert.strictEqual(c?.nombre, "Lucía Ramos");
    assert.strictEqual(c?.clave_del_rol, "identidad.roles_del_equipo.revisor");
    assert.strictEqual(c?.enlace, i.enlace);
    assert.strictEqual(c?.vence_en.getTime(), i.vence_en.getTime());
    assert.strictEqual(c?.zona, "America/Lima");
    const { rows } = await db.query<{ n: string }>(
      "select identidad.nombre_que_se_muestra($1) as n",
      [marta.cuenta],
    );
    assert.strictEqual(c?.invita, rows[0]?.n);
  });

  it("RF-TAL-52: mientras alguien lo manda, otro no lo toma; si se cae, vuelve a salir con la misma llave", async () => {
    await invitar(db, marta);
    const primero = await tomar(120);
    assert.strictEqual(primero?.intento, 1);
    assert.isUndefined(await tomar());
    assert.isFalse(await hay());
    await pasaElTiempo();
    const segundo = await tomar();
    assert.strictEqual(segundo?.id, primero?.id);
    assert.strictEqual(segundo?.intento, 2);
    assert.strictEqual(segundo?.enlace, primero?.enlace);
  });

  it("RF-TAL-52: lo cancelado, lo vencido y lo reemplazado no salen", async () => {
    const cancelada = await invitar(db, marta);
    await cancelar(db, marta, cancelada);
    assert.isUndefined(await tomar());

    const vencida = await invitar(db, marta);
    await vencer(db, vencida.id);
    assert.isFalse(await hay());
    assert.isUndefined(await tomar());

    const vieja = await invitar(db, marta);
    const nueva = await enviarOtraVez(db, marta, vieja);
    const c = await tomar();
    assert.strictEqual(c?.enlace, nueva.enlace);
    assert.notStrictEqual(c?.enlace, vieja.enlace);
    assert.isUndefined(await tomar());
    assert.deepStrictEqual(
      (await enLaBandeja(vieja)).map((e) => e.situacion),
      ["sin_efecto", "pendiente"],
    );
  });

  it("RF-TAL-52: el correo de una invitación que hoy no da acceso espera, y sale si vuelve a darlo", async () => {
    const i = await invitar(db, marta);
    await sinOfrecer(db, "revisor", async () => {
      assert.isUndefined(await tomar());
      // No se gastó un intento, ni se pregunta otra vez a cada minuto.
      assert.isFalse(await hay());
    });
    assert.deepStrictEqual(await enLaBandeja(i), [
      { numero_de_envio: 1, situacion: "pendiente", intentos: 0, enviado: false },
    ]);
    await pasaElTiempo();
    assert.strictEqual((await tomar())?.invitacion_id, i.id);
  });

  it("RF-TAL-52: salen en orden: primero el que espera hace más", async () => {
    const uno = await invitar(db, marta);
    const dos = await invitar(db, marta);
    await db.query(
      "update control.envio_de_correo set proximo_intento_en = now() - interval '1 hour' where invitacion_id = $1",
      [dos.id],
    );
    assert.strictEqual((await tomar())?.invitacion_id, dos.id);
    assert.strictEqual((await tomar())?.invitacion_id, uno.id);
    assert.isUndefined(await tomar());
  });
});

describe("RF-TAL-52: el trabajo anota cómo le fue", () => {
  it("RF-TAL-52: enviado sale una vez; quien administra lo lee en su lista", async () => {
    const i = await invitar(db, marta);
    const c = await tomar();
    assert.isTrue(await anotar(c as PorMandar, "enviado"));
    await pasaElTiempo();
    assert.isUndefined(await tomar());
    assert.deepStrictEqual(await enLaBandeja(i), [
      { numero_de_envio: 1, situacion: "enviado", intentos: 1, enviado: true },
    ]);
    // Anotarlo otra vez no cambia nada.
    assert.isFalse(await anotar(c as PorMandar, "enviado"));
    assert.isFalse(await anotar(c as PorMandar, "fallido"));
  });

  it("RF-TAL-52: lo que no salió espera lo que se le diga; lo que no se puede repetir queda fallido", async () => {
    const i = await invitar(db, marta);
    const c = (await tomar(120)) as PorMandar;
    assert.isTrue(await anotar(c, "pendiente", 600));
    const { rows } = await db.query<{ falta: number }>(
      "select extract(epoch from proximo_intento_en - now())::int as falta from control.envio_de_correo where id = $1",
      [c.id],
    );
    assert.isAbove(rows[0]?.falta ?? 0, 590);
    assert.isAtMost(rows[0]?.falta ?? 0, 600);
    await pasaElTiempo();
    const otra = (await tomar()) as PorMandar;
    assert.isTrue(await anotar(otra, "fallido"));
    assert.deepStrictEqual(await enLaBandeja(i), [
      { numero_de_envio: 1, situacion: "fallido", intentos: 2, enviado: false },
    ]);
  });

  it("RF-TAL-52: quien llega tarde no pisa a quien lo tomó después, salvo para decir que sí salió", async () => {
    const i = await invitar(db, marta);
    const lento = (await tomar(1)) as PorMandar;
    await pasaElTiempo();
    const otro = (await tomar()) as PorMandar;
    assert.isFalse(await anotar(lento, "fallido"));
    assert.isFalse(await anotar(lento, "pendiente", 60));
    assert.strictEqual((await enLaBandeja(i))[0]?.situacion, "pendiente");
    assert.isTrue(await anotar(lento, "enviado"));
    assert.isFalse(await anotar(otro, "fallido"));
    assert.strictEqual((await enLaBandeja(i))[0]?.situacion, "enviado");
  });

  it("RF-TAL-52: si se canceló mientras salía, sigue sin efecto", async () => {
    const i = await invitar(db, marta);
    const c = (await tomar()) as PorMandar;
    await cancelar(db, marta, i);
    assert.isFalse(await anotar(c, "enviado"));
    assert.strictEqual((await enLaBandeja(i))[0]?.situacion, "sin_efecto");
  });

  it("RF-TAL-52: lo que no se entiende se rechaza, y la espera cabe en lo que dura la llave de quien manda", async () => {
    const c = { id: crypto.randomUUID(), intento: 1 };
    for (const [como, espera] of [
      ["otra_cosa", null],
      ["pendiente", null],
      ["pendiente", 0],
      ["pendiente", 12 * 3600 + 1],
      ["enviado", 60],
    ] as const)
      assert.strictEqual(
        (await falla(anotar(c, como, espera))).codigo,
        "22023",
        `${como} ${espera}`,
      );
    for (const segundos of [0, 3601])
      assert.strictEqual((await falla(tomar(segundos))).codigo, "22023");
    // Falta decir si quizá salió, o se dice donde no va.
    for (const [como, espera, quiza] of [
      ["pendiente", 60, null],
      ["enviado", null, true],
    ] as const)
      assert.strictEqual((await falla(anotar(c, como, espera, quiza))).codigo, "22023");
  });
});

describe("RF-TAL-52, RNF-PRI-06: solo el trabajo lee la bandeja", () => {
  it("RF-TAL-52: ni la aplicación ni la entrada toman, anotan ni preguntan", async () => {
    for (const rol of ["coddvisor_app", "coddvisor_autenticacion"])
      for (const orden of [
        "select * from identidad.tomar_correo_al_equipo('talento', 60, 86400, 'XA')",
        "select identidad.anotar_correo_al_equipo(gen_random_uuid(), 1, 'enviado', null, null)",
        "select identidad.hay_correos_por_mandar('talento')",
      ]) {
        await db.exec(`begin; set local role ${rol}`);
        assert.strictEqual(await codigoDeError(db, orden), "42501", `${rol}: ${orden}`);
        await db.exec("rollback");
      }
  });
});

describe("RF-TAL-52: lo que quizá salió no se repite cuando ya nadie recuerda su llave", () => {
  /** Hace como si el primer intento sin respuesta hubiera sido hace tanto. */
  const quizaSalioHace = (id: string, cuanto: string) =>
    db.query(
      "update control.envio_de_correo set pudo_salir_en = now() - $2::interval where id = $1 and pudo_salir_en is not null",
      [id, cuanto],
    );

  it("RF-TAL-52: sin respuesta se repite dentro del día; pasado el día queda fallido y no frena a los demás", async () => {
    const i = await invitar(db, marta);
    const uno = (await tomar()) as PorMandar;
    assert.isFalse(uno.quiza_salio);
    await anotar(uno, "pendiente", 60, true);
    await quizaSalioHace(uno.id, "23 hours");
    await pasaElTiempo();
    const dos = (await tomar()) as PorMandar;
    assert.strictEqual(dos.id, uno.id);
    assert.isTrue(dos.quiza_salio);
    await anotar(dos, "pendiente", 60, true);
    await quizaSalioHace(uno.id, "25 hours");
    await pasaElTiempo();
    const otra = await invitar(db, marta);
    assert.strictEqual((await tomar())?.invitacion_id, otra.id);
    assert.strictEqual((await enLaBandeja(i))[0]?.situacion, "fallido");
  });

  it("RF-TAL-52: el trabajo que se cayó sin anotar también cuenta como que quizá salió", async () => {
    const i = await invitar(db, marta);
    const caido = (await tomar()) as PorMandar;
    await quizaSalioHace(caido.id, "25 hours");
    await pasaElTiempo();
    assert.isUndefined(await tomar());
    assert.strictEqual((await enLaBandeja(i))[0]?.situacion, "fallido");
  });

  it("RF-TAL-52: lo que seguro no salió se intenta hasta que la invitación vence, aunque pase el día", async () => {
    await invitar(db, marta);
    const uno = (await tomar()) as PorMandar;
    await anotar(uno, "pendiente", 60, false);
    await quizaSalioHace(uno.id, "3 days");
    await pasaElTiempo();
    const dos = (await tomar()) as PorMandar;
    assert.strictEqual(dos.id, uno.id);
    assert.isFalse(dos.quiza_salio);
  });
});

describe("RF-TAL-52: cada sistema manda los suyos, y el reloj pregunta por lo mismo", () => {
  /** Una invitación escrita directo, con su correo de ese motivo. */
  async function escrita(sistema: string, rol: string, motivo: string) {
    const id = crypto.randomUUID();
    await db.query(
      `insert into control.invitacion_al_equipo (id, sistema, correo, nombre, rol_del_equipo, huella_del_enlace, vence_en, invitada_por)
         values ($1, $2, $3, 'Lucía', $4, repeat('a', 64), now() + interval '7 days', $5)`,
      [id, sistema, correoNuevo(), rol, marta.cuenta],
    );
    await db.query(
      "insert into control.envio_de_correo (id, motivo, invitacion_id, numero_de_envio) values (gen_random_uuid(), $1, $2, 1)",
      [motivo, id],
    );
  }

  it("RF-TAL-52: el de otro sistema no lo toma Talento: su enlace no abriría aquí", async () => {
    await db.exec(`begin;
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
        values ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, now() - interval '1 day', 'sistema') on conflict do nothing;
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
        values ('cifras_de_sistema', 'cifras', now() - interval '1 day') on conflict do nothing;
      commit;`);
    await escrita("sistema", "cifras_de_sistema", "invitacion_al_equipo");
    assert.isFalse(await hay());
    assert.isUndefined(await tomar());
    assert.isTrue(await hay("sistema"));
  });

  it("RF-TAL-52: un correo de otro motivo no despierta al trabajo, que no sabe mandarlo", async () => {
    await escrita("talento", "revisor", "otro_aviso");
    assert.isFalse(await hay());
    assert.isUndefined(await tomar());
  });

  it("RF-TAL-52: sin la zona del país, el correo se toma igual y la zona va vacía: no se frena la bandeja", async () => {
    for (const pais of ["XB", null]) {
      await invitar(db, marta);
      const c = await tomar(60, pais);
      assert.isDefined(c);
      assert.isNull(c?.zona ?? null);
    }
  });
});
