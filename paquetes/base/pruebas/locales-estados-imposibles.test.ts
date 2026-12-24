// R21 de Talento, T30 a T32 (RF-TAL-16, RF-TAL-32): lo que la base no deja
// existir en un local olvidado. Cada prueba escribe directo en la tabla, como
// el dueño de la base y sin pasar por ninguna puerta: lo que la tabla acepta
// así, lo acepta de una migración mal escrita y de cualquier puerta futura. La
// forma del local es de las dos bases (plan de R21, decisión 22).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { NOMBRES_DE_BASES } from "../bases.ts";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  avisoVisible,
  direccionVerificada,
  type Equipo,
  equipo,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

interface LocalDePrueba {
  tenant: string;
  empresa: string;
  local: string;
}

const LOCAL = `insert into nucleo.establecimiento
    (tenant_id, id, empresa_id, nombre, direccion, distrito, division_territorial, zona_horaria, estado, olvidado_en)
  values ($1, $2, $3, $4, $5, $6, $7, 'UTC', $8, $9)`;
const VACIAR = `nombre = null, direccion = null, distrito = null, division_territorial = null,
  estado = 'eliminado', olvidado_en = now()`;

for (const base of NOMBRES_DE_BASES) {
  describe(`RF-TAL-16, RF-TAL-32: el local olvidado en la base ${base}`, () => {
    let db: PGlite;
    beforeAll(async () => {
      db = await baseMigrada(base);
    });
    afterAll(async () => {
      await db?.close();
    });

    /** Corre fn con un negocio, su empresa y un local activo, en una transacción que se deshace. */
    async function conLocal(fn: (l: LocalDePrueba) => Promise<void>): Promise<void> {
      const l = {
        tenant: crypto.randomUUID(),
        empresa: crypto.randomUUID(),
        local: crypto.randomUUID(),
      };
      await db.exec("begin");
      try {
        await db.query("insert into nucleo.tenant (id, nombre) values ($1, 'Bodega')", [l.tenant]);
        await db.query(
          "insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo) values ($1, $2, $3, 'XA')",
          [l.tenant, l.empresa, `ruc-${l.empresa}`],
        );
        await db.query(
          `insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, division_territorial, zona_horaria)
             values ($1, $2, $3, 'Bodega de Rosa', 'Jr. Las Flores 123', 'Comas', 'XA-01', 'UTC')`,
          [l.tenant, l.local, l.empresa],
        );
        // Con su negocio abierto, como lo deja el núcleo: en la base pública, un
        // disparador de empleo hace lo suyo y sin negocio no puede (CV098).
        await db.query("select nucleo.firmar_contexto($1, null)", [l.tenant]);
        await fn(l);
      } finally {
        await db.exec("rollback");
      }
    }
    const cambiar = (l: LocalDePrueba, sql: string) =>
      codigoDeError(db, `update nucleo.establecimiento set ${sql} where id = $1`, [l.local]);
    /** El código al insertar un local con esos datos: [nombre, dirección, distrito, código, estado, olvidado_en]. */
    const insertar = (l: LocalDePrueba, datos: (string | null)[]) =>
      codigoDeError(db, LOCAL, [l.tenant, crypto.randomUUID(), l.empresa, ...datos]);

    it("RF-TAL-16: un local se olvida vacío, eliminado y con su fecha, y puede nacer así", async () => {
      await conLocal(async (l) => {
        assert.isNull(await cambiar(l, VACIAR));
        const r = await db.query(
          `select nombre, direccion, distrito, division_territorial, estado, olvidado_en is not null as olvidado
             from nucleo.establecimiento where id = $1`,
          [l.local],
        );
        assert.deepStrictEqual(r.rows, [
          {
            nombre: null,
            direccion: null,
            distrito: null,
            division_territorial: null,
            estado: "eliminado",
            olvidado: true,
          },
        ]);
        // Como viaja en la ficha al ERP (paso 12 de las bases).
        assert.isNull(await insertar(l, [null, null, null, null, "eliminado", "2026-12-24"]));
      });
    });

    it("RF-TAL-16: un local olvidado no guarda la calle, el distrito, su código ni el nombre, ni sigue sin eliminar", async () => {
      await conLocal(async (l) => {
        const vacio: (string | null)[] = [null, null, null, null, "eliminado", "2026-12-24"];
        for (const [i, valor] of [
          [0, "Bodega de Rosa"],
          [1, "Jr. Las Flores 123"],
          [2, "Comas"],
          [3, "XA-01"],
          [4, "activo"],
          [4, "inactivo"],
        ] as const) {
          const datos = vacio.with(i, valor);
          assert.strictEqual(await insertar(l, datos), "23514", JSON.stringify(datos));
        }
      });
    });

    it("RF-TAL-16, RF-TAL-32: sin su fecha de olvido, un local no queda vacío", async () => {
      await conLocal(async (l) => {
        const lleno: (string | null)[] = [
          "Bodega",
          "Jr. Las Flores",
          "Comas",
          null,
          "activo",
          null,
        ];
        assert.isNull(await insertar(l, lleno), "la tabla rechazó un local lleno");
        for (const estado of ["activo", "inactivo", "eliminado"]) {
          for (const i of [0, 1, 2]) {
            const datos = lleno.with(i, null).with(4, estado);
            assert.strictEqual(await insertar(l, datos), "23514", JSON.stringify(datos));
          }
        }
        assert.strictEqual(await insertar(l, lleno.with(0, "  ")), "23514", "un nombre en blanco");
      });
    });

    it("RF-TAL-16, RF-TAL-32: lo olvidado no cambia: ni pierde su fecha, ni se vuelve a llenar, ni a activar", async () => {
      await conLocal(async (l) => {
        await cambiar(l, VACIAR);
        const lleno =
          "nombre = 'B', direccion = 'C', distrito = 'D', division_territorial = 'XA-01'";
        for (const sql of [
          "olvidado_en = null",
          "olvidado_en = now() + interval '1 day'",
          `olvidado_en = null, estado = 'activo', ${lleno}`,
          `olvidado_en = null, ${lleno}`,
          "nombre = 'Bodega de Rosa'",
          "direccion = 'Jr. Las Flores 123'",
          "distrito = 'Comas'",
          "estado = 'activo'",
          "zona_horaria = 'America/Lima'",
        ]) {
          assert.strictEqual(await cambiar(l, sql), "CV004", sql);
          await db.exec("set local session_replication_role = replica");
          assert.strictEqual(await cambiar(l, sql), "CV004", `${sql}, en modo réplica`);
          await db.exec("set local session_replication_role = origin");
        }
      });
    });

    it("RF-TAL-32: un local que no se olvidó sigue cambiando como antes", async () => {
      await conLocal(async (l) => {
        for (const sql of ["nombre = 'Otro'", "estado = 'inactivo'", "estado = 'activo'"])
          assert.isNull(await cambiar(l, sql), sql);
      });
    });
  });
}

describe("RF-TAL-32: la lista de distritos no repone el de un local olvidado", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
  });
  afterAll(async () => {
    await db?.close();
  });

  it("RF-TAL-32: nucleo.distrito_de_la_lista deja vacío lo que se vacía con su código", async () => {
    // Llama al disparador de los distritos sobre una tabla igual a la del
    // local sin sus reglas: así dice qué hace él, y no qué frenan las demás.
    await db.exec("begin");
    try {
      await db.exec(`
        insert into nucleo.division_territorial (pais_codigo, codigo, nombre, nombre_a_la_vista, fuente, fecha_de_la_fuente)
          values ('XA', 'XA-01', 'Comas', 'Comas, Lima', 'prueba', '2026-12-01');
        insert into nucleo.tenant (id, nombre) values ('00000000-0000-4000-8000-000000000001', 'Bodega');
        insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo)
          values ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'ruc-lista', 'XA');
        create table public.local_sin_reglas (like nucleo.establecimiento including defaults);
        create trigger distrito_de_la_lista before insert or update of division_territorial, distrito
          on public.local_sin_reglas for each row execute function nucleo.distrito_de_la_lista();
        alter table public.local_sin_reglas alter column nombre drop not null, alter column direccion drop not null;
        insert into public.local_sin_reglas (tenant_id, id, empresa_id, nombre, direccion, division_territorial,
            zona_horaria, creado_en, actualizado_en, version)
          values ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000003',
                  '00000000-0000-4000-8000-000000000002', 'B', 'C', 'XA-01', 'UTC', now(), now(), 1);
      `);
      const distritos = async () =>
        (await db.query("select distrito, division_territorial from public.local_sin_reglas")).rows;
      assert.deepStrictEqual(await distritos(), [
        { distrito: "Comas, Lima", division_territorial: "XA-01" },
      ]);
      await db.exec(
        "update public.local_sin_reglas set distrito = null, division_territorial = null",
      );
      assert.deepStrictEqual(await distritos(), [{ distrito: null, division_territorial: null }]);
    } finally {
      await db.exec("rollback");
    }
  });
});

describe("RF-TAL-16, RF-TAL-31: lo de Talento que cuelga de un local olvidado", () => {
  let db: PGlite;
  let t: Equipo;
  let g: Negocio;
  let aviso: string;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
    t = await equipo(db);
    g = await negocioNuevo(db);
    aviso = await avisoVisible(db, g, t);
    await direccionVerificada(db, g, t);
  });
  afterAll(async () => {
    await db?.close();
  });
  /** Corre fn en una transacción que se deshace. */
  async function deshacer(fn: () => Promise<void>): Promise<void> {
    await db.exec("begin");
    try {
      await fn();
    } finally {
      await db.exec("rollback");
    }
  }
  const marcar = (huella: string | null, estado: string, olvidada: string | null) =>
    codigoDeError(
      db,
      `insert into control.direccion_verificada (id, negocio_id, establecimiento_id, huella_de_la_direccion,
          esta_verificada, fuente, verificada_por, verificada_en, estado, olvidado_en)
        values (gen_random_uuid(), $1, $2, $3, true, 'equipo', $4, now(), $5, $6)`,
      [g.negocio, g.local, huella, t.cuenta, estado, olvidada],
    );
  const cambiarMarca = (sql: string) =>
    codigoDeError(db, `update control.direccion_verificada set ${sql} where negocio_id = $1`, [
      g.negocio,
    ]);
  const VACIA = "huella_de_la_direccion = null, olvidado_en = now(), estado = 'eliminado'";

  it("RF-TAL-16: una marca de dirección sin huella dice cuándo se olvidó, y una olvidada no tiene huella ni sigue activa", async () => {
    await deshacer(async () => {
      const huella = "a".repeat(64);
      assert.isNull(await marcar(huella, "activo", null), "la tabla rechazó una marca buena");
      assert.strictEqual(await marcar(null, "activo", null), "23514");
      assert.strictEqual(await marcar(null, "eliminado", null), "23514");
      assert.strictEqual(await marcar(huella, "eliminado", "2026-12-24"), "23514");
      assert.strictEqual(await marcar(null, "activo", "2026-12-24"), "23514");
      assert.strictEqual(await marcar("no es una huella", "activo", null), "23514");
    });
  });

  it("RF-TAL-16: la huella se vacía una sola vez, y solo si el local está olvidado", async () => {
    await deshacer(async () => {
      assert.strictEqual(await cambiarMarca(VACIA), "CV002", "se vació con el local vivo");
      // El local olvidado a mano, sin su disparador de empleo, que ya la vacía.
      await db.exec("alter table nucleo.establecimiento disable trigger olvidado_en_talento");
      await db.query(
        `update nucleo.establecimiento set ${VACIAR} where tenant_id = $1 and id = $2`,
        [g.negocio, g.local],
      );
      assert.strictEqual(await cambiarMarca(`${VACIA}, esta_verificada = false`), "CV002");
      assert.isNull(await cambiarMarca(VACIA));
      for (const sql of [
        VACIA.replace("now()", "now() + interval '1 day'"),
        "olvidado_en = null, huella_de_la_direccion = repeat('a', 64), estado = 'activo'",
      ])
        assert.strictEqual(await cambiarMarca(sql), "CV002", sql);
    });
  });

  it("RF-TAL-31: las palabras de una dirección solo cambian a vacío; el código y el aviso, nunca", async () => {
    const cambiar = (sql: string) =>
      codigoDeError(db, `update empleo.direccion_de_aviso set ${sql} where id = $1`, [aviso]);
    await deshacer(async () => {
      for (const sql of [
        "palabras = 'otro-puesto'",
        "codigo = 'aaaaaa'",
        "palabras = '', codigo = 'aaaaaa'",
        "estado = 'inactivo'",
      ]) {
        assert.strictEqual(await cambiar(sql), "CV002", sql);
        await db.exec("set local session_replication_role = replica");
        assert.strictEqual(await cambiar(sql), "CV002", `${sql}, en modo réplica`);
        await db.exec("set local session_replication_role = origin");
      }
      assert.strictEqual(await cambiar("id = gen_random_uuid()"), "CV001");
      assert.isNull(await cambiar("palabras = ''"));
      assert.strictEqual(await cambiar("palabras = 'ayudante-de-cocina'"), "CV002");
    });
  });
});
