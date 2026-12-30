// R44, T8 y T9 (RF-TAL-52, RF-TAL-55): ver la invitación al equipo y aceptarla.
// Tener el enlace no alcanza: manda el correo invitado, y se entra con Google.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import { quitarSuApp } from "./app-apoyo.ts";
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
  type Invitacion,
  invitar,
  personaCon,
  vencer,
} from "./equipo-apoyo.ts";
import {
  type Equipo,
  enEquipo,
  enPersona,
  equipo,
  LLAVE,
  resumen,
  sembrarTalento,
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
  marta = await administra(db);
});
afterAll(async () => {
  await db.close();
});

interface Vista {
  situacion: string;
  es_suya: boolean;
  rol: string | null;
  nombre: string | null;
  invita: string | null;
  vence_en: Date | null;
}
const VER = "select * from identidad.ver_invitacion_al_equipo($1, $2)";
const datos = (i: { id: string; enlace: string | null }) => [i.id, resumen(i.enlace ?? "")];
/** Lo que ve quien abre el enlace sin haber entrado. */
async function sinSesion(i: { id: string; enlace: string | null }): Promise<Vista> {
  await db.exec("begin; set local role coddvisor_app");
  try {
    return (await db.query<Vista>(VER, datos(i))).rows[0] as Vista;
  } finally {
    await db.exec("rollback");
  }
}
const verComo = (cuenta: string, i: { id: string; enlace: string | null }) =>
  enPersona(db, cuenta, async () => (await db.query<Vista>(VER, datos(i))).rows[0] as Vista);
const CALLADA = { es_suya: false, rol: null, nombre: null, invita: null, vence_en: null };

/** Una invitación y su persona, que ya entró con el Google de ese correo. */
async function lucia(
  p: { rol?: string; conApp?: "nueva" | "de_antes" | "ninguna"; de?: Equipo } = {},
) {
  const correo = correoNuevo();
  const i = await invitar(db, p.de ?? marta, { correo, rol: p.rol ?? "revisor" });
  return { i, quien: await personaCon(db, correo, p.conApp) };
}
const cuentaDe = async (e: Equipo) => e.cuenta;

describe("R44: ver la invitación", () => {
  it("RF-TAL-52: sin sesión dice solo cómo está", async () => {
    const i = await invitar(db, marta);
    assert.deepStrictEqual(await sinSesion(i), { situacion: "pendiente", ...CALLADA });
    await cancelar(db, marta, i);
    assert.deepStrictEqual(await sinSesion(i), { situacion: "cancelada", ...CALLADA });
    const v = await invitar(db, marta);
    await vencer(db, v.id);
    assert.deepStrictEqual(await sinSesion(v), { situacion: "vencida", ...CALLADA });
  });

  it("RF-TAL-52: a quien fue invitado le dice quién lo invita, con qué rol y hasta cuándo", async () => {
    const { i, quien } = await lucia({ rol: "administrador" });
    assert.deepStrictEqual(await verComo(quien.cuenta, i), {
      situacion: "pendiente",
      es_suya: true,
      rol: "administrador",
      nombre: "Lucía",
      invita: "Persona de Prueba",
      vence_en: i.vence_en,
    });
  });

  it("RF-TAL-52: con otra cuenta dice que es para otro correo, y no cuál ni quién invita", async () => {
    const { i } = await lucia();
    const otra = await equipo(db);
    const vista = await verComo(await cuentaDe(otra), i);
    assert.deepStrictEqual(vista, { situacion: "de_otro_correo", ...CALLADA });
  });

  it("RF-TAL-52: el enlace de antes, uno inventado o el de otra invitación no abren nada", async () => {
    const i = await invitar(db, marta);
    const otra = await enviarOtraVez(db, marta, i);
    for (const falso of [
      i,
      { id: i.id, enlace: "f".repeat(64) },
      { id: crypto.randomUUID(), enlace: otra.enlace },
    ])
      assert.equal((await falla(sinSesion(falso))).codigo, "CV460");
    assert.equal((await sinSesion(otra)).situacion, "pendiente");
  });

  it("RF-TAL-52: ya aceptada, se la dice a quien la aceptó; a los demás, solo que se usó", async () => {
    const { i, quien } = await lucia();
    await aceptar(db, quien, i);
    assert.deepInclude(await verComo(quien.cuenta, i), {
      situacion: "aceptada",
      es_suya: true,
      rol: "revisor",
    });
    assert.deepStrictEqual(await sinSesion(i), { situacion: "aceptada", ...CALLADA });
    assert.deepStrictEqual(await verComo(marta.cuenta, i), { situacion: "aceptada", ...CALLADA });
  });
});

describe("R44: aceptar", () => {
  const lugarDe = async (id: string) =>
    (
      await db.query<Record<string, unknown>>(
        "select cuenta_id, rol_del_equipo, sistema, origen, invitacion_id, vigente_hasta from control.equipo_coddvisor where id = $1",
        [id],
      )
    ).rows[0];
  const abreElPanel = async (quien: Equipo) => {
    await db.exec("begin; set local role coddvisor_app");
    try {
      const { rows } = await db.query<{ ok: boolean }>(
        "select portero.abrir_equipo($1, $2, $3) as ok",
        [LLAVE, quien.cuenta, quien.sesion],
      );
      return rows[0]?.ok;
    } finally {
      await db.exec("rollback");
    }
  };

  it.each(["nueva", "de_antes"] as const)(
    "RF-TAL-52: con su app %s recibe su lugar, con el rol de la invitación y el nombre que le pusieron",
    async (conApp) => {
      const { i, quien } = await lucia({ conApp });
      assert.isFalse(await abreElPanel(quien));
      const lugar = await aceptar(db, quien, i);
      assert.deepStrictEqual(await lugarDe(lugar), {
        cuenta_id: quien.cuenta,
        rol_del_equipo: "revisor",
        sistema: "talento",
        origen: "panel",
        invitacion_id: i.id,
        vigente_hasta: null,
      });
      assert.deepInclude(await comoEsta(db, i.id), {
        situacion: "aceptada",
        correo: null,
        nombre: null,
        aceptada_por: quien.cuenta,
      });
      assert.deepInclude(await altaDe(db, i.id), {
        correo: `aceptada:${i.id}`,
        estado: "inactivo",
        actualizado_por: null,
      });
      const { rows } = await db.query(
        "select nombre, vigente_hasta from control.nombre_del_equipo where cuenta_id = $1",
        [quien.cuenta],
      );
      assert.deepStrictEqual(rows, [{ nombre: "Lucía", vigente_hasta: null }]);
      assert.deepStrictEqual((await anotados(db, "cuenta_id", quien.cuenta)).at(-1), {
        tipo: "invitacion_aceptada",
        origen: "panel",
        actor_id: quien.cuenta,
        cuenta_id: quien.cuenta,
        rol_antes: null,
        rol_despues: "revisor",
      });
      assert.isTrue(
        await abreElPanel(quien),
        "con el código de esta sesión; que otra persona confirme su app llega con RF-NEG-15",
      );
    },
  );

  it("RF-TAL-52: repetirlo da lo mismo, y cuando ya le quitaron el acceso, no se lo devuelve", async () => {
    const { i, quien } = await lucia();
    const lugar = await aceptar(db, quien, i);
    assert.equal(await aceptar(db, quien, i), lugar);
    assert.lengthOf(await anotados(db, "cuenta_id", quien.cuenta), 1);
    await db.query("update control.equipo_coddvisor set vigente_hasta = now() where id = $1", [
      lugar,
    ]);
    assert.deepStrictEqual(await falla(aceptar(db, quien, i)), {
      codigo: "CV467",
      detalle: "aceptada",
    });
  });

  it("RF-TAL-52: vencida, cancelada, usada por otra persona o con el enlace de antes, no", async () => {
    const vencida = await lucia();
    await vencer(db, vencida.i.id);
    assert.deepStrictEqual(await falla(aceptar(db, vencida.quien, vencida.i)), {
      codigo: "CV467",
      detalle: "vencida",
    });
    const cancelada = await lucia();
    await cancelar(db, marta, cancelada.i);
    assert.deepStrictEqual(await falla(aceptar(db, cancelada.quien, cancelada.i)), {
      codigo: "CV467",
      detalle: "cancelada",
    });
    const usada = await lucia();
    await aceptar(db, usada.quien, usada.i);
    assert.deepStrictEqual(await falla(aceptar(db, cancelada.quien, usada.i)), {
      codigo: "CV467",
      detalle: "aceptada",
    });
    const reenviada = await lucia();
    const nueva = await enviarOtraVez(db, marta, reenviada.i);
    assert.equal((await falla(aceptar(db, reenviada.quien, reenviada.i))).codigo, "CV460");
    await aceptar(db, reenviada.quien, nueva);
  });

  it("RF-TAL-52: con otra cuenta no entra, y el error no dice el correo", async () => {
    const { i, quien } = await lucia();
    const otra = await personaCon(db, correoNuevo());
    const f = await aceptar(db, otra, i).then(
      () => null,
      (e: Error & { code?: string; detail?: string }) => e,
    );
    assert.equal(f?.code, "CV468");
    assert.notInclude(`${f?.message} ${f?.detail}`, quien.correo);
  });

  it("RF-TAL-55: se acepta con una sesión que nació con Google, no con un código al correo", async () => {
    const { i, quien } = await lucia();
    const conCodigo = crypto.randomUUID();
    await db.query(
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', 'codigo')",
      [conCodigo, quien.cuenta, resumen(conCodigo)],
    );
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [quien.cuenta, conCodigo],
    );
    assert.equal((await falla(aceptar(db, { ...quien, sesion: conCodigo }, i))).codigo, "CV469");
    // Ni con la sesión de otra persona.
    assert.equal((await falla(aceptar(db, { ...quien, sesion: marta.sesion }, i))).codigo, "CV469");
  });

  it("RF-TAL-52, RF-NEG-15: pide su propia app, con su primer código dado, y el código de esta sesión", async () => {
    const { i, quien } = await lucia({ conApp: "ninguna" });
    assert.equal((await falla(aceptar(db, quien, i))).codigo, "CV111", "sin app");
    await db.query(
      "insert into control.segundo_paso (id, cuenta_id, secreto_cifrado) values (gen_random_uuid(), $1, 'cifrado')",
      [quien.cuenta],
    );
    assert.equal((await falla(aceptar(db, quien, i))).codigo, "CV112", "sin su primer código");
    await db.query(
      "update control.segundo_paso set situacion = 'activo', confirmada_en = now() where cuenta_id = $1",
      [quien.cuenta],
    );
    assert.equal((await falla(aceptar(db, quien, i))).codigo, "CV088", "sin el de esta sesión");
    await db.query(
      "update control.segundo_paso set bloqueado_hasta = now() + interval '10 minutes' where cuenta_id = $1",
      [quien.cuenta],
    );
    assert.equal((await falla(aceptar(db, quien, i))).codigo, "CV056", "bloqueada");
  });

  describe("RF-TAL-52, RF-NEG-15: si quien la mandó ya no puede sumar, no da acceso, y al verla ya lo dice", () => {
    const noSirve = async (i: Invitacion, quien: Equipo) => {
      assert.deepStrictEqual(await falla(aceptar(db, quien, i)), {
        codigo: "CV467",
        detalle: "sin_efecto",
      });
      assert.deepStrictEqual(await sinSesion(i), { situacion: "sin_efecto", ...CALLADA });
      assert.equal((await verComo(quien.cuenta, i)).situacion, "sin_efecto");
    };

    it("RF-TAL-52: porque le quitaron el acceso; si otra persona la envía otra vez, sí", async () => {
      const ana = await administra(db);
      const { i, quien } = await lucia({ de: ana });
      await db.query(
        "update control.equipo_coddvisor set vigente_hasta = now() where cuenta_id = $1",
        [ana.cuenta],
      );
      await noSirve(i, quien);
      const deMarta = await enviarOtraVez(db, marta, i);
      assert.isString(await aceptar(db, quien, deMarta));
    });

    it("RF-NEG-15: porque se quitó la app con que la mandó, aunque ya tenga otra", async () => {
      const ana = await administra(db);
      const { i, quien } = await lucia({ de: ana });
      await quitarSuApp(db, ana.cuenta);
      await db.query(
        `insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, confirmada_en, vale_desde)
           values (gen_random_uuid(), $1, 'cifrado', 'activo', clock_timestamp(), clock_timestamp())`,
        [ana.cuenta],
      );
      await noSirve(i, quien);
    });

    it("RF-TAL-52: porque el rol de quien la mandó ya no rige", async () => {
      const ana = await administra(db);
      const { i, quien } = await lucia({ de: ana });
      await db.exec(
        "update control.rol_del_equipo set estado = 'inactivo' where codigo = 'administrador'",
      );
      try {
        await noSirve(i, quien);
      } finally {
        await db.exec(
          "update control.rol_del_equipo set estado = 'activo' where codigo = 'administrador'",
        );
      }
    });

    it("RF-TAL-52: porque el rol dejó de ofrecerse", async () => {
      const { i, quien } = await lucia({ rol: "administrador" });
      await db.exec(
        "update control.rol_del_equipo set es_ofrecible_al_invitar = false where codigo = 'administrador'",
      );
      try {
        await noSirve(i, quien);
      } finally {
        await db.exec(
          "update control.rol_del_equipo set es_ofrecible_al_invitar = true where codigo = 'administrador'",
        );
      }
    });
  });

  it("RF-TAL-52: quien ya es del equipo no usa la invitación de otra persona", async () => {
    const { i, quien } = await lucia();
    await aceptar(db, quien, i);
    const otra = await invitar(db, marta);
    const codigo = await falla(
      enEquipo(db, marta, () =>
        db.query("select identidad.aceptar_invitacion_al_equipo($1, $2, $3)", [
          ...datos(otra),
          marta.sesion,
        ]),
      ),
    );
    assert.equal(codigo.codigo, "CV468");
  });

  it("RF-TAL-52: una cuenta que se suspendió mientras tanto no recibe un lugar", async () => {
    const { i, quien } = await lucia();
    const f = await falla(
      enPersona(db, quien.cuenta, async () => {
        await db.exec("reset role");
        await db.query("update control.cuenta set situacion = 'suspendida' where id = $1", [
          quien.cuenta,
        ]);
        await db.exec("set local role coddvisor_app");
        await db.query("select identidad.aceptar_invitacion_al_equipo($1, $2, $3)", [
          ...datos(i),
          quien.sesion,
        ]);
      }),
    );
    assert.equal(f.codigo, "CV100");
  });
});
