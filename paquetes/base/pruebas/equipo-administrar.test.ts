// R44, T10 y T11 (RF-TAL-52, RF-TAL-25): quien administra corrige un nombre,
// cambia un rol, quita el acceso y lo devuelve. Nadie se mueve a sí mismo y el
// piso no se mueve desde aquí.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  aceptar,
  administra,
  anotados,
  correoNuevo,
  encender,
  falla,
  invitar,
  pasoNuevo,
  personaCon,
  sinOfrecer,
} from "./equipo-apoyo.ts";
import { copiar, listaDe, restaurar, volverAOlvidar } from "./restaurar.ts";
import { type Equipo, enEquipo, equipo, LLAVE, sembrarTalento } from "./talento.ts";

/** El último lugar de una persona en Talento. */
async function lugar(db: PGlite, cuenta: string): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    "select id from control.equipo_coddvisor where cuenta_id = $1 and sistema = 'talento' order by vigente_desde desc limit 1",
    [cuenta],
  );
  return rows[0]?.id as string;
}
/** Lo que el panel puede abrir con esa sesión en su pedido siguiente. */
async function abreElPanel(db: PGlite, quien: Equipo): Promise<boolean> {
  await db.exec("begin; set local role coddvisor_app");
  try {
    const { rows } = await db.query<{ ok: boolean }>(
      "select portero.abrir_equipo($1, $2, $3) as ok",
      [LLAVE, quien.cuenta, quien.sesion],
    );
    return rows[0]?.ok === true;
  } finally {
    await db.exec("rollback");
  }
}
const una = <T>(db: PGlite, quien: Equipo, sql: string, datos: unknown[]): Promise<T> =>
  enEquipo(db, quien, async () => (await db.query<{ v: T }>(sql, datos)).rows[0]?.v as T);

const nombrar = (
  db: PGlite,
  quien: Equipo,
  p: { lugar: string; visto?: string | null; nombre: string; op?: string },
) =>
  una<string>(db, quien, "select identidad.corregir_nombre_del_equipo($1, $2, $3, $4) as v", [
    p.op ?? crypto.randomUUID(),
    p.lugar,
    p.visto ?? null,
    p.nombre,
  ]);
interface Mover {
  op?: string;
  paso?: number | null;
}
const cambiarRol = async (
  db: PGlite,
  quien: Equipo,
  donde: string,
  rol: string,
  p: Mover = {},
): Promise<string> => {
  const paso = p.paso === undefined ? await pasoNuevo(db, quien.cuenta) : p.paso;
  return una(db, quien, "select identidad.cambiar_rol_del_equipo($1, $2, $3, $4) as v", [
    p.op ?? crypto.randomUUID(),
    paso,
    donde,
    rol,
  ]);
};
const quitar = (db: PGlite, quien: Equipo, donde: string, op: string = crypto.randomUUID()) =>
  una<null>(db, quien, "select identidad.quitar_del_equipo($1, $2) as v", [op, donde]);
const devolver = async (
  db: PGlite,
  quien: Equipo,
  donde: string,
  p: Mover = {},
): Promise<string> => {
  const paso = p.paso === undefined ? await pasoNuevo(db, quien.cuenta) : p.paso;
  return una(db, quien, "select identidad.devolver_al_equipo($1, $2, $3) as v", [
    p.op ?? crypto.randomUUID(),
    paso,
    donde,
  ]);
};

/** Alguien que entró por una invitación, hace un momento. */
async function invitada(db: PGlite, por: Equipo, rol = "revisor") {
  const correo = correoNuevo();
  const i = await invitar(db, por, { correo, rol });
  const quien = await personaCon(db, correo);
  const donde = await aceptar(db, quien, i);
  // El reloj de PGlite va de milisegundo en milisegundo: un lugar no termina en el instante en que empieza.
  await new Promise((r) => setTimeout(r, 5));
  return { ...quien, lugar: donde };
}

describe("R44: con la parte apagada", () => {
  let db: PGlite;
  let marta: Equipo;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
    marta = await administra(db);
  });
  afterAll(async () => {
    await db.close();
  });
  /** Quien entró por el panel antes: su lugar sigue a uno ya cerrado. */
  async function delPanel() {
    const t = await equipo(db);
    const anterior = await lugar(db, t.cuenta);
    await db.query(
      "update control.equipo_coddvisor set vigente_hasta = now() - interval '1 minute' where id = $1",
      [anterior],
    );
    await db.query(
      `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, viene_de_id)
         values (gen_random_uuid(), $1, 'revisor', now() - interval '1 minute', 'talento', 'panel', $2)`,
      [t.cuenta, anterior],
    );
    return { ...t, lugar: await lugar(db, t.cuenta) };
  }

  it("RF-TAL-52: solo se puede quitar y corregir un nombre; ni cambiar un rol ni devolver", async () => {
    const ana = await delPanel();
    assert.equal((await falla(cambiarRol(db, marta, ana.lugar, "administrador"))).codigo, "CV052");
    await nombrar(db, marta, { lugar: ana.lugar, nombre: "Ana" });
    await quitar(db, marta, ana.lugar);
    assert.isFalse(await abreElPanel(db, ana));
    assert.equal((await falla(devolver(db, marta, ana.lugar))).codigo, "CV052");
  });
});

describe("R44: administrar la lista", () => {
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

  describe("RF-TAL-52: corregir un nombre", () => {
    const nombres = async (cuenta: string) =>
      (
        await db.query<{ id: string; nombre: string; abierto: boolean }>(
          "select id, nombre, vigente_hasta is null as abierto from control.nombre_del_equipo where cuenta_id = $1 order by vigente_desde",
          [cuenta],
        )
      ).rows;

    it("RF-TAL-52: el nuevo se muestra y el anterior queda en el historial, por su id", async () => {
      const lucia = await invitada(db, marta);
      const [antes] = await nombres(lucia.cuenta);
      const id = await nombrar(db, marta, {
        lugar: lucia.lugar,
        visto: antes?.id as string,
        nombre: "  Lucía Torres ",
      });
      assert.deepStrictEqual(await nombres(lucia.cuenta), [
        { id: antes?.id, nombre: "Lucía", abierto: false },
        { id, nombre: "Lucía Torres", abierto: true },
      ]);
      const { rows } = await db.query(
        "select tipo, actor_id, cuenta_id, nombre_antes_id, nombre_despues_id from control.cambio_del_equipo where nombre_despues_id = $1",
        [id],
      );
      assert.deepStrictEqual(rows, [
        {
          tipo: "nombre_corregido",
          actor_id: marta.cuenta,
          cuenta_id: lucia.cuenta,
          nombre_antes_id: antes?.id,
          nombre_despues_id: id,
        },
      ]);
    });

    it("RF-TAL-52, RF-TAL-25: alguien del piso corrige el suyo, el de antes queda, y lo que ya se anotó lo muestra", async () => {
      const piso = await administra(db);
      // Lee la cola: su lectura queda anotada.
      await enEquipo(db, piso, () => db.query("select empleo.cola_del_equipo(10)"));
      const vista = () =>
        una<{ filas: { cuentaId: string; nombre: string }[] }>(
          db,
          marta,
          "select empleo.lo_anotado(null, 50) as v",
          [],
        ).then((v) => v.filas.find((f) => f.cuentaId === piso.cuenta)?.nombre);
      assert.equal(await vista(), "Persona de Prueba");
      const suyo = await lugar(db, piso.cuenta);
      await nombrar(db, piso, { lugar: suyo, nombre: "Flor" });
      assert.equal(await vista(), "Flor");
      assert.deepStrictEqual(
        (await nombres(piso.cuenta)).map((n) => [n.nombre, n.abierto]),
        [
          ["Persona de Prueba", false],
          ["Flor", true],
        ],
      );
      const { rows } = await db.query<{ nombre: string }>(
        "select nombre from control.cuenta where id = $1",
        [piso.cuenta],
      );
      assert.equal(rows[0]?.nombre, "Persona de Prueba", "su cuenta no cambia");
      const quienes = await una<{ filas?: unknown }>(
        db,
        marta,
        "select empleo.quienes_ven_el_panel() as v",
        [],
      );
      assert.include(JSON.stringify(quienes), "Flor");
    });

    it("RF-TAL-52: si otra persona lo corrigió antes, responde que ya cambió; y el mismo nombre no cambia nada", async () => {
      const lucia = await invitada(db, marta);
      const [visto] = await nombres(lucia.cuenta);
      const pedir = (nombre: string, op?: string) =>
        nombrar(db, marta, {
          lugar: lucia.lugar,
          visto: visto?.id as string,
          nombre,
          ...(op ? { op } : {}),
        });
      assert.equal(await pedir("Lucía"), visto?.id);
      assert.lengthOf(await anotados(db, "cuenta_id", lucia.cuenta), 1, "solo la de aceptar");
      const op = crypto.randomUUID();
      const nuevo = await pedir("Lucía T.", op);
      assert.equal(await pedir("Lucía T.", op), nuevo, "repetido, lo mismo");
      assert.equal((await falla(pedir("Otra", op))).codigo, "CV051");
      assert.equal((await falla(pedir("Lu"))).codigo, "CV466");
    });

    it("RF-TAL-52: un nombre vacío o con saltos no; quien revisa no corrige; y una persona que no está, no existe", async () => {
      const lucia = await invitada(db, marta);
      for (const nombre of ["  ", "Lu\ncía", "L".repeat(121)])
        assert.equal(
          (await falla(nombrar(db, marta, { lugar: lucia.lugar, nombre }))).codigo,
          "22023",
        );
      assert.equal(
        (await falla(nombrar(db, lucia, { lugar: lucia.lugar, nombre: "Lu" }))).codigo,
        "CV052",
      );
      assert.equal(
        (await falla(nombrar(db, marta, { lugar: crypto.randomUUID(), nombre: "Lu" }))).codigo,
        "CV470",
      );
    });
  });

  describe("RF-TAL-52: cambiar el rol, quitar y devolver", () => {
    it("RF-TAL-52: cambiar el rol cierra un lugar y abre otro en el mismo instante, y vale desde el pedido siguiente", async () => {
      const lucia = await invitada(db, marta);
      await db.query(
        "update control.equipo_coddvisor set intentos_del_segundo_paso = 3 where id = $1",
        [lucia.lugar],
      );
      const nuevo = await cambiarRol(db, marta, lucia.lugar, "administrador");
      const { rows } = await db.query(
        `select n.rol_del_equipo as rol, n.origen, n.viene_de_id, a.vigente_hasta = n.vigente_desde as seguido, n.intentos_del_segundo_paso as intentos
           from control.equipo_coddvisor n join control.equipo_coddvisor a on a.id = $2 where n.id = $1`,
        [nuevo, lucia.lugar],
      );
      assert.deepStrictEqual(rows, [
        {
          rol: "administrador",
          origen: "panel",
          viene_de_id: lucia.lugar,
          seguido: true,
          intentos: 3,
        },
      ]);
      const partes = await una<string[]>(
        db,
        lucia,
        "select identidad.mis_partes_del_equipo() as v",
        [],
      );
      assert.include(partes, "quienes");
      assert.deepStrictEqual((await anotados(db, "cuenta_id", lucia.cuenta)).at(-1), {
        tipo: "rol_cambiado",
        origen: "panel",
        actor_id: marta.cuenta,
        cuenta_id: lucia.cuenta,
        rol_antes: "revisor",
        rol_despues: "administrador",
      });
    });

    it("RF-TAL-52: quitar la saca en su pedido siguiente, sin código, y su cuenta y su sesión siguen", async () => {
      const lucia = await invitada(db, marta);
      assert.isTrue(await abreElPanel(db, lucia));
      await quitar(db, marta, lucia.lugar);
      assert.isFalse(await abreElPanel(db, lucia), "también con el panel abierto");
      const { rows } = await db.query(
        "select c.estado, c.situacion, s.estado as sesion from control.cuenta c join control.sesion s on s.cuenta_id = c.id where s.id = $1",
        [lucia.sesion],
      );
      assert.deepStrictEqual(rows, [{ estado: "activo", situacion: "activa", sesion: "activo" }]);
      assert.deepInclude((await anotados(db, "cuenta_id", lucia.cuenta)).at(-1), {
        tipo: "acceso_quitado",
        rol_antes: "revisor",
        rol_despues: null,
      });
    });

    it("RF-TAL-52: devolver la deja con el rol que tenía, sin otra invitación", async () => {
      const lucia = await invitada(db, marta);
      await quitar(db, marta, lucia.lugar);
      await new Promise((r) => setTimeout(r, 5));
      const nuevo = await devolver(db, marta, lucia.lugar);
      const { rows } = await db.query(
        "select rol_del_equipo as rol, viene_de_id, vigente_hasta from control.equipo_coddvisor where id = $1",
        [nuevo],
      );
      assert.deepStrictEqual(rows, [
        { rol: "revisor", viene_de_id: lucia.lugar, vigente_hasta: null },
      ]);
      assert.isTrue(await abreElPanel(db, lucia));
      assert.deepInclude((await anotados(db, "cuenta_id", lucia.cuenta)).at(-1), {
        tipo: "acceso_devuelto",
        rol_antes: null,
        rol_despues: "revisor",
      });
    });

    it("RF-TAL-52: devolver un rol que ya no se ofrece, sí; uno que ya no rige, no", async () => {
      const { lugar: suyo } = await invitada(db, marta, "solo_cifras");
      await quitar(db, marta, suyo);
      await new Promise((r) => setTimeout(r, 5));
      const nuevo = await sinOfrecer(db, "solo_cifras", () => devolver(db, marta, suyo));
      await new Promise((r) => setTimeout(r, 5));
      await quitar(db, marta, nuevo);
      await db.exec(
        "update control.rol_del_equipo set estado = 'inactivo' where codigo = 'solo_cifras'",
      );
      try {
        assert.equal((await falla(devolver(db, marta, nuevo))).codigo, "CV465");
      } finally {
        await db.exec(
          "update control.rol_del_equipo set estado = 'activo' where codigo = 'solo_cifras'",
        );
      }
    });

    it("RF-TAL-52: dar un rol y devolver piden un código nuevo; con uno usado o sin él, no se hace", async () => {
      const lucia = await invitada(db, marta);
      const paso = await pasoNuevo(db, marta.cuenta);
      assert.equal(
        (await falla(cambiarRol(db, marta, lucia.lugar, "administrador", { paso: null }))).codigo,
        "CV088",
      );
      assert.equal(
        (await falla(cambiarRol(db, marta, lucia.lugar, "administrador", { paso: paso - 1 })))
          .codigo,
        "CV053",
      );
      await quitar(db, marta, lucia.lugar);
      assert.equal((await falla(devolver(db, marta, lucia.lugar, { paso: null }))).codigo, "CV088");
      assert.equal(
        (await falla(devolver(db, marta, lucia.lugar, { paso: paso - 1 }))).codigo,
        "CV053",
      );
      assert.isFalse(await abreElPanel(db, lucia));
    });

    it("RF-TAL-52: solo se da un rol que se ofrece, y dar el que ya tiene no cambia nada", async () => {
      const lucia = await invitada(db, marta);
      await sinOfrecer(db, "solo_cifras", async () =>
        assert.equal(
          (await falla(cambiarRol(db, marta, lucia.lugar, "solo_cifras"))).codigo,
          "CV465",
        ),
      );
      assert.equal(await cambiarRol(db, marta, lucia.lugar, "revisor"), lucia.lugar);
      assert.lengthOf(await anotados(db, "cuenta_id", lucia.cuenta), 1);
    });

    it("RF-TAL-52: la segunda persona que la toca lee que ya cambió; repetir el mismo pedido da lo mismo", async () => {
      const ana = await administra(db);
      const lucia = await invitada(db, marta);
      const op = crypto.randomUUID();
      const paso = await pasoNuevo(db, marta.cuenta);
      const nuevo = await cambiarRol(db, marta, lucia.lugar, "administrador", { op, paso });
      assert.equal(
        await cambiarRol(db, marta, lucia.lugar, "administrador", { op, paso }),
        nuevo,
        "repetido, sin otro código",
      );
      assert.equal(
        (await falla(cambiarRol(db, ana, lucia.lugar, "administrador"))).codigo,
        "CV466",
      );
      assert.equal((await falla(quitar(db, ana, lucia.lugar))).codigo, "CV466");
      await new Promise((r) => setTimeout(r, 5));
      const opQuitar = crypto.randomUUID();
      await quitar(db, ana, nuevo, opQuitar);
      await quitar(db, ana, nuevo, opQuitar);
      assert.equal((await falla(quitar(db, marta, nuevo))).codigo, "CV466");
      await new Promise((r) => setTimeout(r, 5));
      assert.equal(
        (await falla(devolver(db, marta, lucia.lugar))).codigo,
        "CV466",
        "no es su último lugar",
      );
      await devolver(db, marta, nuevo);
      assert.equal((await falla(devolver(db, ana, nuevo))).codigo, "CV466");
    });

    it("RF-TAL-52, RF-TAL-06: nadie se mueve a sí mismo, y el piso fijo no se mueve desde aquí", async () => {
      const ana = await invitada(db, marta, "administrador");
      assert.equal((await falla(quitar(db, ana, ana.lugar))).codigo, "CV471");
      assert.equal((await falla(cambiarRol(db, ana, ana.lugar, "revisor"))).codigo, "CV471");
      const piso = await equipo(db);
      const suyo = await lugar(db, piso.cuenta);
      assert.equal((await falla(quitar(db, marta, suyo))).codigo, "CV472");
      assert.equal((await falla(cambiarRol(db, marta, suyo, "administrador"))).codigo, "CV472");
      assert.isTrue(await abreElPanel(db, piso));
      // Y a quien el flujo sacó del piso, el panel no lo devuelve.
      await db.query("update control.equipo_coddvisor set vigente_hasta = now() where id = $1", [
        suyo,
      ]);
      assert.equal((await falla(devolver(db, marta, suyo))).codigo, "CV472");
    });

    it("RF-TAL-52, RF-TAL-25: quien revisa no mueve a nadie, y un lugar de otro sistema no existe aquí", async () => {
      const lucia = await invitada(db, marta);
      const revisa = await equipo(db);
      assert.equal((await falla(quitar(db, revisa, lucia.lugar))).codigo, "CV052");
      assert.equal(
        (await falla(cambiarRol(db, revisa, lucia.lugar, "administrador"))).codigo,
        "CV052",
      );
      assert.equal((await falla(devolver(db, revisa, lucia.lugar))).codigo, "CV052");
      await db.exec(`
        insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema) values
          ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, timestamptz '2026-12-01 00:00:00+00', 'sistema');
        insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
          ('cifras_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
      const alla = await equipo(db, "cifras_de_sistema", false, "sistema");
      const { rows } = await db.query<{ id: string }>(
        "select id from control.equipo_coddvisor where cuenta_id = $1",
        [alla.cuenta],
      );
      const suyo = rows[0]?.id as string;
      assert.equal((await falla(quitar(db, marta, suyo))).codigo, "CV470");
      assert.equal((await falla(cambiarRol(db, marta, suyo, "revisor"))).codigo, "CV470");
      assert.equal((await falla(devolver(db, marta, suyo))).codigo, "CV470");
    });

    it("RF-TAL-52: a una cuenta que ya no está activa no se le devuelve el acceso", async () => {
      const lucia = await invitada(db, marta);
      await quitar(db, marta, lucia.lugar);
      await db.query("update control.cuenta set situacion = 'suspendida' where id = $1", [
        lucia.cuenta,
      ]);
      assert.equal((await falla(devolver(db, marta, lucia.lugar))).codigo, "CV100");
    });
  });

  describe("R44 y R21, RF-TAL-16: restaurar una copia no deshace lo que se hizo desde el panel", () => {
    it("RF-TAL-16, RF-TAL-52: a quien se quitó, o se le bajó el rol, después de la copia, restaurarla no le devuelve lo que tenía; se la invita de nuevo", async () => {
      const lucia = await invitada(db, marta);
      const rosa = await invitada(db, marta, "administrador");
      const copia = await copiar(db);
      await quitar(db, marta, lucia.lugar);
      await cambiarRol(db, marta, rosa.lugar, "revisor");
      const lista = await listaDe(db);

      const suya = await restaurar(copia);
      try {
        assert.isTrue(await abreElPanel(suya, lucia), "la copia la devolvía");
        await volverAOlvidar(suya, lista);
        assert.isFalse(await abreElPanel(suya, lucia));
        assert.isFalse(await abreElPanel(suya, rosa));
        const { rows } = await suya.query<{ correo: string }>(
          "select correo from control.cuenta where id = $1",
          [lucia.cuenta],
        );
        const correo = rows[0]?.correo as string;
        const lugar = await aceptar(suya, lucia, await invitar(suya, marta, { correo }));
        assert.isString(lugar);
        assert.isTrue(await abreElPanel(suya, lucia));
      } finally {
        await suya.close();
      }
    });
  });
});
