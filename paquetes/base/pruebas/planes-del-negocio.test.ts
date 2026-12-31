// R55, T1: los planes y lo que trae cada uno, leídos por una función de configuracion (RF-TAL-62, RF-PLA-02).
// Se llama como el servidor: con coddvisor_app y el negocio que abre el portero.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion, MIGRADOR } from "./apoyo.ts";
import { LLAVE, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";

const CLAVES = ["talento.publicaciones_al_mes", "identidad.integrantes_por_negocio"];

interface Plan {
  codigo: string;
  clave_de_texto: string;
  es_el_suyo: boolean;
  vigente_hasta: Date | null;
  derechos: Record<string, number>;
}

let db: PGlite;
let g: Negocio;
let otro: Negocio;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  g = await negocioNuevo(db);
  otro = await negocioNuevo(db);
}, 120_000);
afterAll(async () => {
  await db?.close();
});

/** Prepara algo como quien migra, lee los planes de ese negocio como la aplicación y deshace todo. */
async function planes(n: Negocio, preparar: () => Promise<unknown> = async () => {}) {
  let filas: Plan[] = [];
  await enTransaccion(db, async () => {
    await comoRol(db, MIGRADOR);
    await preparar();
    await db.query("reset role");
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_negocio($1, $2, $3)", [LLAVE, n.cuenta, n.negocio]);
    filas = (await db.query<Plan>("select * from configuracion.planes_del_negocio($1)", [CLAVES]))
      .rows;
  });
  return filas;
}
const suyo = (filas: Plan[]) => filas.filter((p) => p.es_el_suyo);

const tramo = (n: Negocio, plan: string, desde: string, hasta: string | null) =>
  db.query(
    `insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde, vigente_hasta)
     values ($1, gen_random_uuid(), $2, now() + $3::interval, case when $4 = 'infinity' then 'infinity'::timestamptz else now() + $4::interval end)`,
    [n.negocio, plan, desde, hasta],
  );
/** Los días que faltan para esa fecha, redondeados. */
const enDias = (d: Date | null | undefined) =>
  d ? Math.round((d.getTime() - Date.now()) / 86_400_000) : null;

describe("RF-TAL-62, RF-PLA-02: los planes del negocio", () => {
  it("RF-TAL-62: sin plan propio, el suyo es el de fábrica, sin fecha de fin, y los demás salen con lo que traen", async () => {
    const filas = await planes(g);
    assert.sameMembers(
      filas.map((p) => p.codigo),
      ["gratis", "contrata_seguido", "varias_sedes"],
    );
    assert.deepStrictEqual(
      suyo(filas).map((p) => [p.codigo, p.clave_de_texto, p.vigente_hasta]),
      [["gratis", "talento.planes.gratis", null]],
    );
    assert.deepStrictEqual(filas.find((p) => p.codigo === "contrata_seguido")?.derechos, {
      "talento.publicaciones_al_mes": 12,
      "identidad.integrantes_por_negocio": 3,
    });
  });

  it("RF-TAL-62: uno vigente con fin es el suyo y dice hasta cuándo; vencido, vuelve el de fábrica", async () => {
    const vigente = suyo(
      await planes(g, () => tramo(g, "contrata_seguido", "-10 days", "20 days")),
    );
    assert.deepStrictEqual(
      vigente.map((p) => [p.codigo, enDias(p.vigente_hasta)]),
      [["contrata_seguido", 20]],
    );
    const vencido = suyo(
      await planes(g, () => tramo(g, "contrata_seguido", "-40 days", "-10 days")),
    );
    assert.deepStrictEqual(
      vencido.map((p) => [p.codigo, p.vigente_hasta]),
      [["gratis", null]],
    );
  });

  it("RF-TAL-62: dos tramos seguidos del mismo plan dicen el último fin; con un hueco, u otro plan después, el del primero", async () => {
    const con = async (...tramos: [string, string, string | null][]) =>
      enDias(
        suyo(
          await planes(g, async () => {
            for (const [plan, desde, hasta] of tramos) await tramo(g, plan, desde, hasta);
          }),
        )[0]?.vigente_hasta,
      );
    const primero: [string, string, string] = ["contrata_seguido", "-10 days", "20 days"];
    assert.strictEqual(await con(primero, ["contrata_seguido", "20 days", "50 days"]), 50);
    assert.strictEqual(await con(primero, ["contrata_seguido", "20 days", null]), null);
    assert.strictEqual(await con(primero, ["contrata_seguido", "25 days", "50 days"]), 20);
    assert.strictEqual(await con(primero, ["varias_sedes", "20 days", "50 days"]), 20);
  });

  it("RF-TAL-62: el de fábrica no vence aunque su tramo tenga fin, y un fin infinito es no tener fecha", async () => {
    const gratis = suyo(await planes(g, () => tramo(g, "gratis", "-10 days", "20 days")));
    assert.deepStrictEqual(
      gratis.map((p) => [p.codigo, p.vigente_hasta]),
      [["gratis", null]],
    );
    const infinito = suyo(await planes(g, () => tramo(g, "varias_sedes", "-1 day", "infinity")));
    assert.deepStrictEqual(
      infinito.map((p) => [p.codigo, p.vigente_hasta]),
      [["varias_sedes", null]],
    );
  });

  it("RF-TAL-62: el suyo sale aunque no tenga ninguno de los derechos pedidos; sin un plan de fábrica, falla como al publicar", async () => {
    const quitar =
      "update configuracion.derecho set estado = 'inactivo' where plan_codigo = 'gratis'";
    assert.deepStrictEqual(
      suyo(await planes(g, () => db.query(quitar))).map((p) => [p.codigo, p.derechos]),
      [["gratis", {}]],
    );
    const sinFabrica = "update configuracion.plan set estado = 'inactivo' where es_de_fabrica";
    let codigo: unknown;
    try {
      await planes(g, () => db.query(sinFabrica));
    } catch (e) {
      codigo = (e as { code?: string }).code;
    }
    assert.strictEqual(codigo, "CV041");
  });

  it("RF-TAL-62, RF-PLA-02: cuál es el de fábrica lo dice su dato, no su nombre ni lo que trae", async () => {
    let dice: (string | null)[] = [];
    await enTransaccion(db, async () => {
      const leer = async () => {
        await comoRol(db, "coddvisor_app");
        const { rows } = await db.query<{ p: string | null }>(
          "select configuracion.plan_de_fabrica() as p",
        );
        await db.query("reset role");
        dice = [...dice, rows[0]?.p ?? null];
      };
      await leer();
      await comoRol(db, MIGRADOR);
      await db.query("update configuracion.plan set es_de_fabrica = false where es_de_fabrica");
      await db.query("reset role");
      await leer();
      await comoRol(db, MIGRADOR);
      await db.query(
        "update configuracion.plan set es_de_fabrica = true where codigo = 'varias_sedes'",
      );
      await db.query("reset role");
      await leer();
    });
    assert.deepStrictEqual(dice, ["gratis", null, "varias_sedes"]);
  });

  it("RF-TAL-62: un plan inactivo no sale, salvo a quien lo tiene, que lo ve como el suyo", async () => {
    const apagar = () =>
      db.query("update configuracion.plan set estado = 'inactivo' where codigo = 'varias_sedes'");
    assert.notInclude(
      (await planes(g, apagar)).map((p) => p.codigo),
      "varias_sedes",
    );
    const conEl = await planes(g, async () => {
      await tramo(g, "varias_sedes", "-1 day", null);
      await apagar();
    });
    assert.deepStrictEqual(
      suyo(conEl).map((p) => p.codigo),
      ["varias_sedes"],
    );
  });

  it("RF-PLA-02: un derecho que cambia en la base sale con su valor nuevo, y un plan sin ninguno de los pedidos no sale", async () => {
    const filas = await planes(g, async () => {
      await db.query(
        "update configuracion.derecho set valor = 15 where plan_codigo = 'contrata_seguido' and clave = $1",
        [CLAVES[0]],
      );
      await db.query(
        "insert into configuracion.plan (codigo, clave_de_texto) values ('de_otro_producto', 'x.y')",
      );
    });
    assert.strictEqual(
      filas.find((p) => p.codigo === "contrata_seguido")?.derechos["talento.publicaciones_al_mes"],
      15,
    );
    assert.notInclude(
      filas.map((p) => p.codigo),
      "de_otro_producto",
    );
  });

  it("RF-TAL-62: el plan de un negocio no lo ve otro, y sin un negocio abierto no se lee", async () => {
    const filas = await planes(otro, () => tramo(g, "varias_sedes", "-1 day", "30 days"));
    assert.deepStrictEqual(
      suyo(filas).map((p) => p.codigo),
      ["gratis"],
    );
    assert.isTrue(filas.every((p) => p.vigente_hasta === null));
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.strictEqual(
        await codigoDeError(db, "select * from configuracion.planes_del_negocio($1)", [CLAVES]),
        "CV090",
      );
    });
  });
});
