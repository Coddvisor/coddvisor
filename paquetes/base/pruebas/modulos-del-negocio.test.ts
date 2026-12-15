// Los módulos que cada negocio enciende o apaga (RF-REG-03), con su fecha
// (RNF-CFG-02) y solo por el dueño (RF-NEG-05). Qué módulos existen, cuáles se
// pueden apagar y cuáles trae encendidos cada plan son datos: lo que aquí se
// prueba con un módulo inventado vale para cualquiera. Lo que pasa a la vez en
// dos conexiones va en las carreras del servidor (T14).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion, MIGRADOR } from "./apoyo.ts";
import {
  enNegocio,
  enPersona,
  integrante,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;

/** Planes y módulos inventados: el plan de fábrica y tesorería no se tocan. */
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await db.exec(`
    insert into configuracion.plan (codigo, clave_de_texto) values
      ('prueba_propio', 'x'), ('prueba_cambia', 'x'), ('prueba_futuro', 'x'), ('prueba_sin_modulos', 'x'),
      ('prueba_dos', 'x'), ('prueba_hereda', 'x'), ('prueba_quita', 'x');
    insert into configuracion.modulo (codigo, clave_de_texto, permite_apagarse) values
      ('prueba_fijo', 'x', false), ('prueba_opcional', 'x', true), ('prueba_ajeno', 'x', true);
    insert into configuracion.modulo_de_fabrica (plan_codigo, modulo_codigo, vigente_desde, esta_encendido) values
      ('prueba_propio', 'prueba_fijo', '2026-01-01', true),
      ('prueba_propio', 'prueba_opcional', '2026-01-01', false),
      ('prueba_cambia', 'prueba_opcional', '2026-01-01', true),
      ('prueba_dos', 'prueba_ajeno', '2026-01-01', true),
      ('prueba_dos', 'prueba_opcional', '2026-01-01', true),
      ('prueba_quita', 'prueba_ajeno', '2026-01-01', true),
      ('prueba_quita', 'prueba_opcional', '2026-01-01', true),
      ('prueba_futuro', 'prueba_opcional', now() + interval '1 year', true);
  `);
}, 120_000);
afterAll(async () => {
  await db?.close();
});

interface Modulo {
  codigo: string;
  se_puede_apagar: boolean;
  encendido: boolean;
  version: number;
}

const sembrar = (g: Negocio) =>
  enNegocio(db, g, () => db.query("select configuracion.sembrar_modulos()"));

/** Un negocio abierto hoy con ese plan (sin plan: el de fábrica); negocioCon, además, le siembra sus módulos. */
async function sinSembrar(plan?: string): Promise<Negocio> {
  const g = await negocioNuevo(db);
  if (plan)
    await db.query(
      "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), $2, now() - interval '1 minute')",
      [g.negocio, plan],
    );
  return g;
}

async function negocioCon(plan?: string): Promise<Negocio> {
  const g = await sinSembrar(plan);
  await sembrar(g);
  return g;
}

/** Los módulos del negocio como los lee la aplicación; con fecha, los de ese momento. */
const modulos = (g: Negocio, en: string | null = null, cuenta = g.cuenta): Promise<Modulo[]> =>
  enNegocio(
    db,
    g,
    async () =>
      (
        await db.query<Modulo>(
          "select codigo, se_puede_apagar, encendido, version from configuracion.modulos_del_negocio($1::timestamptz)",
          [en],
        )
      ).rows,
    cuenta,
  );

const comoEstan = async (g: Negocio): Promise<Record<string, boolean>> =>
  Object.fromEntries((await modulos(g)).map((m) => [m.codigo, m.encendido]));

const ENCENDER = "select identidad.encender_modulo($1, $2, $3, $4) as v";

/** Enciende o apaga un módulo por su puerta y devuelve su versión nueva. */
const cambiar = (
  g: Negocio,
  modulo: string,
  encendido: boolean,
  version: number,
  op: string = crypto.randomUUID(),
): Promise<number> =>
  enNegocio(
    db,
    g,
    async () =>
      (await db.query<{ v: number }>(ENCENDER, [op, modulo, encendido, version])).rows[0]
        ?.v as number,
  );

/** El código con que la puerta rechaza el cambio, o null si lo hace. */
const rechazo = (
  g: Negocio,
  modulo: string | null,
  encendido: boolean | null,
  version: number | null,
  cuenta = g.cuenta,
  op: string | null = crypto.randomUUID(),
): Promise<string | null> =>
  enNegocio(db, g, () => codigoDeError(db, ENCENDER, [op, modulo, encendido, version]), cuenta);

/** Los tramos guardados de un módulo, en orden, con su fecha exacta como texto. */
const tramos = async (g: Negocio, modulo: string) =>
  (
    await db.query<{
      numero: number;
      encendido: boolean;
      desde: string;
      abierto: boolean;
      creado_por: string;
    }>(
      `select numero, esta_encendido as encendido, vigente_desde::text as desde, vigente_hasta is null as abierto, creado_por
         from configuracion.modulo_del_negocio where tenant_id = $1 and modulo_codigo = $2 order by numero`,
      [g.negocio, modulo],
    )
  ).rows;

const TESORERIA = "tesoreria";
const encendida = (version: number): Modulo[] => [
  { codigo: TESORERIA, se_puede_apagar: true, encendido: true, version },
];
const apagada = (version: number): Modulo[] => [
  { codigo: TESORERIA, se_puede_apagar: true, encendido: false, version },
];

describe("RF-REG-03: los módulos con que nace un negocio", () => {
  it("RF-REG-03: un negocio nuevo del plan de fábrica, el Básico, tiene tesorería encendida", async () => {
    const g = await negocioCon();
    assert.deepEqual(await modulos(g), encendida(1));
    assert.deepInclude((await tramos(g, TESORERIA))[0], { numero: 1, creado_por: g.cuenta });
  });

  it("RF-REG-03: un plan sin módulos propios toma los del plan de fábrica", async () => {
    assert.deepEqual(await modulos(await negocioCon("prueba_sin_modulos")), encendida(1));
  });

  it("RF-REG-03: lo que el plan trae más adelante todavía no cuenta", async () => {
    assert.deepEqual(await modulos(await negocioCon("prueba_futuro")), encendida(1));
  });

  it("RF-REG-03: un plan con módulos propios trae los suyos, cada uno encendido o apagado", async () => {
    assert.deepEqual(await modulos(await negocioCon("prueba_propio")), [
      { codigo: "prueba_fijo", se_puede_apagar: false, encendido: true, version: 1 },
      { codigo: "prueba_opcional", se_puede_apagar: true, encendido: false, version: 1 },
    ]);
  });

  it("RF-REG-03: sembrar otra vez no agrega filas ni vuelve a encender lo apagado", async () => {
    const g = await negocioCon();
    await sembrar(g);
    assert.lengthOf(await tramos(g, TESORERIA), 1);
    await cambiar(g, TESORERIA, false, 1);
    await sembrar(g);
    assert.deepEqual(await modulos(g), apagada(2));
  });

  it("RF-REG-03: cambiar lo de fábrica de un plan cambia los negocios nuevos y no los de antes", async () => {
    const antes = await negocioCon("prueba_cambia");
    await db.query(
      `insert into configuracion.modulo_de_fabrica (plan_codigo, modulo_codigo, vigente_desde, esta_encendido) values
         ('prueba_cambia', 'prueba_opcional', now() - interval '1 second', false),
         ('prueba_cambia', 'prueba_fijo', now() - interval '1 second', true)`,
    );
    const despues = await negocioCon("prueba_cambia");
    const opcional = async (g: Negocio) =>
      (await modulos(g)).find((m) => m.codigo === "prueba_opcional")?.encendido;
    assert.isFalse(await opcional(despues));
    assert.isTrue(await opcional(antes));
    // Tampoco al sembrar otra vez.
    await sembrar(antes);
    assert.isTrue(await opcional(antes));
    assert.lengthOf(await tramos(antes, "prueba_fijo"), 0);
  });

  it("RF-REG-03: un negocio sin sembrar ve sus módulos como nacerán", async () => {
    assert.deepEqual(await modulos(await negocioNuevo(db)), encendida(0));
  });

  it("RF-REG-03: lo que el dueño apaga antes de la siembra sigue apagado después, y recibe los demás módulos", async () => {
    const g = await sinSembrar("prueba_dos");
    assert.equal(await cambiar(g, "prueba_opcional", false, 0), 2);
    await sembrar(g);
    assert.deepEqual(await comoEstan(g), { prueba_ajeno: true, prueba_opcional: false });
    assert.lengthOf(await tramos(g, "prueba_ajeno"), 1);
  });

  it("RF-REG-03: encender un módulo antes de la siembra no deja apagados a los demás", async () => {
    const g = await sinSembrar("prueba_dos");
    assert.equal(await cambiar(g, "prueba_opcional", true, 0), 1);
    assert.deepEqual(await comoEstan(g), { prueba_ajeno: true, prueba_opcional: true });
  });

  it("RF-REG-03: darle a un plan su primer módulo propio no les quita a los de antes los que heredaron", async () => {
    const antes = await negocioCon("prueba_hereda");
    await db.query(
      "insert into configuracion.modulo_de_fabrica (plan_codigo, modulo_codigo, vigente_desde, esta_encendido) values ('prueba_hereda', 'prueba_opcional', now() - interval '1 second', true)",
    );
    assert.deepEqual(await comoEstan(antes), { prueba_opcional: false, tesoreria: true });
    assert.equal(await cambiar(antes, TESORERIA, false, 1), 2);
    assert.deepEqual(await comoEstan(await negocioCon("prueba_hereda")), { prueba_opcional: true });
  });

  it("RF-REG-03: una fila inactiva quita el módulo a los negocios nuevos del plan, y no a los de antes", async () => {
    const antes = await negocioCon("prueba_quita");
    await db.query(
      "insert into configuracion.modulo_de_fabrica (plan_codigo, modulo_codigo, vigente_desde, esta_encendido, estado) values ('prueba_quita', 'prueba_opcional', now() - interval '1 second', true, 'inactivo')",
    );
    assert.deepEqual(await comoEstan(antes), { prueba_ajeno: true, prueba_opcional: true });
    assert.deepEqual(await comoEstan(await negocioCon("prueba_quita")), { prueba_ajeno: true });
  });

  it("RF-PLA-02: al pasar a otro plan, el negocio deja de ver lo que ese plan no trae", async () => {
    const g = await negocioCon("prueba_dos");
    await db.query(
      "update configuracion.plan_del_negocio set vigente_hasta = now() where tenant_id = $1",
      [g.negocio],
    );
    await db.query(
      "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), 'prueba_propio', now())",
      [g.negocio],
    );
    assert.deepEqual(Object.keys(await comoEstan(g)), ["prueba_fijo", "prueba_opcional"]);
  });

  it("RF-REG-03: sin un negocio abierto no se siembra ni se lee: CV090", async () => {
    const g = await negocioNuevo(db);
    await enPersona(db, g.cuenta, async () => {
      assert.equal(await codigoDeError(db, "select configuracion.sembrar_modulos()"), "CV090");
      assert.equal(
        await codigoDeError(db, "select * from configuracion.modulos_del_negocio()"),
        "CV090",
      );
    });
  });
});

describe("RF-REG-03: encender y apagar", () => {
  it("RF-REG-03: el dueño apaga tesorería y la enciende de nuevo; cada cambio queda con quién y cuándo", async () => {
    const g = await negocioCon();
    assert.equal(await cambiar(g, TESORERIA, false, 1), 2);
    assert.deepEqual(await modulos(g), apagada(2));
    assert.equal(await cambiar(g, TESORERIA, true, 2), 3);
    assert.deepEqual(await modulos(g), encendida(3));
    const t = await tramos(g, TESORERIA);
    assert.deepEqual(
      t.map((x) => [x.numero, x.encendido, x.abierto, x.creado_por]),
      [
        [1, true, false, g.cuenta],
        [2, false, false, g.cuenta],
        [3, true, true, g.cuenta],
      ],
    );
  });

  it("RF-REG-03: encender lo encendido, o apagar lo apagado, no crea filas de más", async () => {
    const g = await negocioCon();
    assert.equal(await cambiar(g, TESORERIA, true, 1), 1);
    await cambiar(g, TESORERIA, false, 1);
    assert.equal(await cambiar(g, TESORERIA, false, 2), 2);
    assert.lengthOf(await tramos(g, TESORERIA), 2);
  });

  it("RF-REG-03: varios cambios en la misma transacción quedan en orden y se lee el último", async () => {
    const g = await negocioCon();
    await enNegocio(db, g, async () => {
      for (const [encendido, version] of [
        [false, 1],
        [true, 2],
        [false, 3],
      ])
        await db.query(ENCENDER, [crypto.randomUUID(), TESORERIA, encendido, version]);
      const r = await db.query<{ encendido: boolean }>(
        "select encendido from configuracion.modulos_del_negocio()",
      );
      assert.isFalse(r.rows[0]?.encendido);
    });
    assert.deepEqual(await modulos(g), apagada(4));
  });

  it("RF-REG-03: un módulo que no se puede apagar no se apaga, CV141, y sale así para que Ajustes no lo ofrezca", async () => {
    const g = await negocioCon("prueba_propio");
    assert.equal(await rechazo(g, "prueba_fijo", false, 1), "CV141");
    assert.deepInclude(await modulos(g), {
      codigo: "prueba_fijo",
      se_puede_apagar: false,
      encendido: true,
      version: 1,
    });
  });

  it("RF-REG-03: un módulo que deja de poder apagarse sale encendido aunque el negocio lo tuviera apagado", async () => {
    const g = await negocioCon();
    await cambiar(g, TESORERIA, false, 1);
    await db.exec(
      "update configuracion.modulo set permite_apagarse = false where codigo = 'tesoreria'",
    );
    try {
      assert.isTrue((await modulos(g))[0]?.encendido);
    } finally {
      await db.exec(
        "update configuracion.modulo set permite_apagarse = true where codigo = 'tesoreria'",
      );
    }
  });

  it("RF-REG-03: lo que el plan no trae no sale, y pedirlo responde lo mismo que un módulo que no existe: CV140", async () => {
    const g = await negocioCon("prueba_propio");
    assert.notInclude(
      (await modulos(g)).map((m) => m.codigo),
      "prueba_ajeno",
    );
    assert.equal(await rechazo(g, "prueba_ajeno", true, 0), "CV140");
    assert.equal(await rechazo(g, "no_existe", true, 0), "CV140");
  });

  it("RF-REG-03: dos dueños a la vez: quien decidió sobre lo que ya cambió recibe CV057 y no pisa nada", async () => {
    const g = await negocioCon();
    const otro = await integrante(db, g, "dueno");
    await cambiar(g, TESORERIA, false, 1);
    assert.equal(await rechazo(g, TESORERIA, false, 1, otro), "CV057");
    assert.equal(await rechazo(g, TESORERIA, true, 1, otro), "CV057");
    assert.equal(await rechazo(g, TESORERIA, true, null, otro), "CV057");
    assert.lengthOf(await tramos(g, TESORERIA), 2);
  });

  it("RF-REG-03: la misma operación dos veces se aplica una vez; con otros datos, CV051", async () => {
    const g = await negocioCon();
    const op = crypto.randomUUID();
    assert.equal(await cambiar(g, TESORERIA, false, 1, op), 2);
    await cambiar(g, TESORERIA, true, 2);
    assert.equal(await cambiar(g, TESORERIA, false, 1, op), 2);
    assert.deepEqual(await modulos(g), encendida(3));
    assert.equal(await rechazo(g, TESORERIA, true, 1, g.cuenta, op), "CV051");
  });

  it("RF-REG-03: un pedido sin su operación, sin módulo o sin decir si enciende no se hace: 22004", async () => {
    const g = await negocioCon();
    assert.equal(await rechazo(g, TESORERIA, false, 1, g.cuenta, null), "22004");
    assert.equal(await rechazo(g, null, false, 1), "22004");
    assert.equal(await rechazo(g, TESORERIA, null, 1), "22004");
  });
});

describe("RF-NEG-05: solo el dueño enciende y apaga módulos", () => {
  it("RF-NEG-05: el permiso configuracion.modulos lo lleva solo el rol dueño", async () => {
    const r = await db.query(
      "select rol_codigo, es_solo_de_su_local from identidad.permiso_de_rol where permiso_codigo = 'configuracion.modulos' and estado = 'activo'",
    );
    assert.deepEqual(r.rows, [{ rol_codigo: "dueno", es_solo_de_su_local: false }]);
  });

  for (const rol of ["encargado", "vendedor", "contador"])
    it(`RF-REG-03: el ${rol} ve qué está encendido y no lo cambia: CV044`, async () => {
      const g = await negocioCon();
      const cuenta = await integrante(db, g, rol);
      assert.deepEqual(await modulos(g, null, cuenta), encendida(1));
      assert.equal(await rechazo(g, TESORERIA, false, 1, cuenta), "CV044");
      assert.lengthOf(await tramos(g, TESORERIA), 1);
    });

  it("RF-NEG-05: la aplicación no ejecuta configuracion.anotar_modulo: solo el rol de puertas de identidad", async () => {
    const r = await db.query<{ rol: string }>(
      `select rolname as rol from pg_roles
        where not rolsuper and rolname not in ($1, 'coddvisor_puertas_configuracion') and rolname !~ '^pg_'
          and has_function_privilege(oid, 'configuracion.anotar_modulo(text, boolean, integer)', 'execute')`,
      [MIGRADOR],
    );
    assert.deepEqual(
      r.rows.map((f) => f.rol),
      ["coddvisor_puertas_identidad"],
    );
    const g = await negocioCon();
    await enNegocio(db, g, async () =>
      assert.equal(
        await codigoDeError(db, "select configuracion.anotar_modulo('tesoreria', false, 1)"),
        "42501",
      ),
    );
  });

  it("RF-NEG-05: la aplicación no escribe las tablas de los módulos", async () => {
    const g = await negocioCon();
    await enNegocio(db, g, async () => {
      for (const sql of [
        "update configuracion.modulo_del_negocio set esta_encendido = false",
        "insert into configuracion.modulo_del_negocio (tenant_id, id, modulo_codigo, numero, esta_encendido, vigente_desde) values (nucleo.tenant_actual(), gen_random_uuid(), 'tesoreria', 9, true, now())",
        "update configuracion.modulo set permite_apagarse = false",
        "update configuracion.modulo_de_fabrica set esta_encendido = false",
      ])
        assert.equal(await codigoDeError(db, sql), "42501", sql);
    });
  });

  it("RF-REG-03: un negocio no ve ni cambia los módulos de otro", async () => {
    const a = await negocioCon();
    const b = await negocioCon();
    await cambiar(a, TESORERIA, false, 1);
    assert.deepEqual(await modulos(b), encendida(1));
    const ajenas = await enNegocio(db, b, () =>
      db.query("select 1 from configuracion.modulo_del_negocio where tenant_id = $1", [a.negocio]),
    );
    assert.lengthOf(ajenas.rows, 0);
  });
});

describe("RNF-CFG-02: cada cambio de un módulo tiene su fecha", () => {
  it("RNF-CFG-02: una fecha a cada lado de apagar tesorería: cada una lee la suya", async () => {
    const g = await negocioCon();
    await cambiar(g, TESORERIA, false, 1);
    const [alta, baja] = await tramos(g, TESORERIA);
    const justoAntes = (
      await db.query<{ t: string }>(
        "select ($1::timestamptz - interval '1 microsecond')::text as t",
        [baja?.desde],
      )
    ).rows[0]?.t as string;
    assert.deepEqual(await modulos(g, alta?.desde), encendida(1));
    assert.deepEqual(await modulos(g, justoAntes), encendida(1));
    assert.deepEqual(await modulos(g, baja?.desde), apagada(2));
  });

  it("RNF-CFG-02: dos tramos del mismo módulo no se cruzan, aunque los escriba otro camino", async () => {
    const g = await negocioCon();
    await enTransaccion(db, async () =>
      assert.equal(
        await codigoDeError(
          db,
          "insert into configuracion.modulo_del_negocio (tenant_id, id, modulo_codigo, numero, esta_encendido, vigente_desde) values ($1, gen_random_uuid(), 'tesoreria', 2, false, now())",
          [g.negocio],
        ),
        "23P01",
      ),
    );
  });
});
