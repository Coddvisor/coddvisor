// RF-TAL-54: la ficha del negocio (R46, T3 a T8): quién la guarda, qué se ve al
// momento, qué espera al equipo y qué llega a sus avisos. Lo del equipo va en
// ficha-del-negocio-equipo.test.ts, y dos a la vez, en las carreras del servidor.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import {
  cambiosDe,
  cancelar,
  enElAviso,
  GUARDAR,
  guardar,
  miFicha,
  resolverElQueEspera,
  VACIA,
} from "./ficha.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  equipo,
  integrante,
  LLAVE,
  type Negocio,
  negocioNuevo,
  retirarAviso,
  rucConsultado,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
});
afterAll(async () => {
  await db.close();
});

const NOMBRE = "Ferreteria El Tornilo";
const conNombre = (nombre = NOMBRE) =>
  negocioNuevo(db, { nombre, ruc: `ruc-${crypto.randomUUID()}`, direccion: "D" });
/** Un negocio de empresa con su primer aviso aprobado y a la vista. */
const aprobado = async (nombre = NOMBRE): Promise<[Negocio, string]> => {
  const g = await conNombre(nombre);
  return [g, await avisoVisible(db, g, t)];
};
const TODO = {
  giro: "ferreteria",
  desdeAnio: 2014,
  tamano: "de_uno_a_tres",
} as const;
const FRASE = "Ferretería de barrio con diez años en la zona.";
const cerrar = (g: Negocio, aviso: string) =>
  enNegocio(db, g, () =>
    db.query("select empleo.cerrar_aviso($1, $2, 'termino', 'publicado')", [
      crypto.randomUUID(),
      aviso,
    ]),
  );
const detalle = async (g: Negocio, cambios: Parameters<typeof guardar>[2]) => {
  const hoy = await miFicha(db, g);
  const f = { nombre: hoy.nombre, ...VACIA, ...cambios };
  let dicho: unknown = null;
  await enNegocio(db, g, () =>
    db.query(GUARDAR, [
      crypto.randomUUID(),
      hoy.version,
      f.nombre,
      f.giro,
      f.desdeAnio,
      f.tamano,
      f.frase,
    ]),
  ).catch((e: { code?: string; detail?: string }) => {
    dicho = [e.code, e.detail];
  });
  return dicho;
};

describe("RF-TAL-54: lo que la base no deja guardar", () => {
  const insertar = (g: Negocio, columnas: string, valores: string) =>
    codigoDeError(
      db,
      `insert into control.cambio_de_ficha (id, negocio_id, pais_codigo, ${columnas}) values (gen_random_uuid(), $1, 'XA', ${valores})`,
      [g.negocio],
    );

  it("RF-TAL-54: dos cambios pendientes del mismo negocio no caben", async () => {
    const g = await conNombre();
    await enTransaccion(db, async () => {
      assert.isNull(await insertar(g, "nombre", "'Uno'"));
      assert.strictEqual(await insertar(g, "nombre", "'Dos'"), "23505");
    });
  });

  it("RF-TAL-54: un rechazo lleva su motivo, uno pendiente trae algo y uno cancelado no guarda el texto", async () => {
    const g = await conNombre();
    await enTransaccion(db, async () => {
      assert.strictEqual(
        await insertar(g, "nombre, situacion, resuelto_en", "'Uno', 'no_aprobado', now()"),
        "23514",
      );
      assert.strictEqual(await insertar(g, "situacion", "'pendiente'"), "23514");
      assert.strictEqual(
        await insertar(g, "nombre, situacion, resuelto_en", "'Uno', 'cancelado', now()"),
        "23514",
      );
    });
  });

  it("RF-TAL-54: un aviso cerrado, o que no muestra el nombre, no guarda una frase", async () => {
    const [, aviso] = await aprobado();
    const poner = (que: string) =>
      codigoDeError(db, `update empleo.aviso_publicado set ${que} where id = $1`, [aviso]);
    await enTransaccion(db, async () => {
      assert.strictEqual(await poner("nombre_publico = null, frase = 'Hola'"), "23514");
      assert.isNull(await poner("frase = 'Hola'"));
      // Al cerrarse, la frase se va sola.
      assert.isNull(await poner("situacion = 'cerrado'"));
      assert.isNull((await enElAviso(db, aviso)).frase);
      assert.strictEqual(await poner("frase = 'Hola'"), "23514");
    });
  });

  it("RF-TAL-54: un cambio resuelto ya no cambia, y resolver no toca el texto", async () => {
    const g = await conNombre();
    const cambiar = (que: string) =>
      codigoDeError(db, `update control.cambio_de_ficha set ${que} where negocio_id = $1`, [
        g.negocio,
      ]);
    await enTransaccion(db, async () => {
      assert.isNull(await insertar(g, "nombre", "'Uno'"));
      assert.strictEqual(
        await cambiar("nombre = 'Otro', situacion = 'aprobado', resuelto_en = now()"),
        "CV002",
      );
      assert.isNull(await cambiar("situacion = 'aprobado', resuelto_en = now()"));
      assert.strictEqual(await cambiar("nombre = 'Otro'"), "CV002");
      assert.strictEqual(await cambiar("situacion = 'pendiente', resuelto_en = null"), "CV002");
      assert.isNull(await cambiar("nombre = null, vaciado_en = now()"));
      assert.strictEqual(await cambiar("vaciado_en = null, nombre = 'Uno'"), "CV002");
    });
  });

  it("RF-TAL-54: un negocio no lee la ficha de otro, y la aplicación no lee lo que espera", async () => {
    const [uno] = await aprobado();
    const otro = await conNombre();
    assert.isNull(await guardar(db, uno, { ...TODO, nombre: "Otro nombre" }));
    await enNegocio(db, otro, async () => {
      assert.isEmpty((await db.query("select * from empleo.ficha_del_negocio")).rows);
      assert.strictEqual(await codigoDeError(db, "select * from control.cambio_de_ficha"), "42501");
      for (const sql of [
        "update empleo.ficha_del_negocio set giro_codigo = 'taller'",
        "select empleo.poner_ficha_en_avisos()",
        "select empleo.vaciar_huellas_de_la_ficha(now())",
        "select empleo.vaciar_ficha()",
        "select identidad.cambiar_nombre_del_negocio('Otro')",
      ])
        assert.strictEqual(await codigoDeError(db, sql), "42501", sql);
    });
  });

  it("RF-TAL-54: solo una puerta escribe el nombre de un negocio que ya existe", async () => {
    const { rows } = await db.query<{ f: string }>(
      `select n.nspname || '.' || p.proname as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname not in ('pg_catalog', 'information_schema') and p.prokind = 'f'
          and pg_get_functiondef(p.oid) ~* 'update\\s+(only\\s+)?nucleo\\.tenant\\s'`,
    );
    assert.deepStrictEqual(
      rows.map((r) => r.f),
      ["identidad.cambiar_nombre_del_negocio"],
      "otra función escribe nucleo.tenant: el nombre de un negocio que publica en Talento espera al equipo (plan de R46, decisión 2)",
    );
    const { rows: roles } = await db.query<{ rol: string; columna: string }>(
      `select grantee as rol, column_name as columna from information_schema.column_privileges
        where table_schema = 'nucleo' and table_name = 'tenant' and privilege_type = 'UPDATE' and grantee like 'coddvisor%'`,
    );
    assert.deepStrictEqual(roles, [{ rol: "coddvisor_puertas_identidad", columna: "nombre" }]);
  });
});

describe("RF-TAL-54: la ficha en sus avisos", () => {
  it("RF-TAL-54: un negocio que no llenó nada se ve igual que antes", async () => {
    const [, aviso] = await aprobado();
    assert.deepStrictEqual(await enElAviso(db, aviso), {
      nombre: NOMBRE,
      giro: null,
      desde: null,
      tamano: null,
      frase: null,
    });
  });

  it("RF-TAL-54: el dato de lista se ve al momento y la frase del mismo pedido espera", async () => {
    const [g, aviso] = await aprobado();
    assert.isNull(await guardar(db, g, { ...TODO, frase: FRASE }));
    assert.deepStrictEqual(await enElAviso(db, aviso), {
      nombre: NOMBRE,
      giro: "ferreteria",
      desde: 2014,
      tamano: "de_uno_a_tres",
      frase: null,
    });
    const f = await miFicha(db, g);
    assert.isNull(f.frase);
    assert.strictEqual(f.enEspera?.frase, FRASE);
    assert.isNull(f.enEspera?.nombre);
    assert.isTrue(f.loNuevoEspera);
  });

  it("RF-TAL-54: llega a lo visible y a lo pausado, no a lo cerrado, sin gastar publicación ni cambiar vencimiento ni versión", async () => {
    const [g, visible] = await aprobado();
    const pausado = await avisoVisible(db, g, t);
    const cerrado = await avisoVisible(db, g, t);
    await cerrar(g, cerrado);
    await db.query("update empleo.aviso_publicado set situacion = 'pausado' where id = $1", [
      pausado,
    ]);
    const foto = async () =>
      (
        await db.query<{ id: string; actualizado_en: Date }>(
          "select id, vence_en, publicado_en, numero_de_version, situacion from empleo.aviso_publicado where id = any($1) order by id",
          [[visible, pausado, cerrado]],
        )
      ).rows;
    const usadas = async () =>
      (
        await db.query<{ n: number }>(
          "select count(*)::int as n from empleo.publicacion_usada where tenant_id = $1",
          [g.negocio],
        )
      ).rows[0]?.n;
    const cambioDelCerrado = async () =>
      (
        await db.query<{ v: number }>(
          "select version as v from empleo.aviso_publicado where id = $1",
          [cerrado],
        )
      ).rows[0]?.v;
    const [antes, gastadas, version] = [await foto(), await usadas(), await cambioDelCerrado()];
    assert.isNull(await guardar(db, g, TODO));
    assert.strictEqual((await enElAviso(db, visible)).giro, "ferreteria");
    assert.strictEqual((await enElAviso(db, pausado)).giro, "ferreteria");
    assert.isNull((await enElAviso(db, cerrado)).giro);
    assert.deepStrictEqual(await foto(), antes);
    assert.strictEqual(await usadas(), gastadas);
    assert.strictEqual(await cambioDelCerrado(), version, "el cerrado ni se toca");
  });

  it("RNF-SEG-01: guardar la ficha no deja en el aviso, que ve cualquiera, la cuenta de quien la guardó ni la de quien la aprobó", async () => {
    const [g, aviso] = await aprobado();
    const quien = async () =>
      (
        await db.query<{ q: string | null }>(
          "select actualizado_por as q from empleo.aviso_publicado where id = $1",
          [aviso],
        )
      ).rows[0]?.q;
    assert.isNull(await guardar(db, g, { ...TODO, frase: FRASE }));
    assert.strictEqual((await enElAviso(db, aviso)).giro, "ferreteria");
    assert.isNull(await quien());
    await resolverElQueEspera(db, g, t);
    assert.strictEqual((await enElAviso(db, aviso)).frase, FRASE);
    assert.isNull(await quien());
  });

  it("RF-TAL-54: publicar y volver de la pausa copian la ficha de ese día", async () => {
    const [g, aviso] = await aprobado();
    assert.isNull(await guardar(db, g, { ...TODO, frase: FRASE }));
    await resolverElQueEspera(db, g, t);
    const nuevo = await avisoVisible(db, g, t);
    const todo = {
      nombre: NOMBRE,
      giro: "ferreteria",
      desde: 2014,
      tamano: "de_uno_a_tres",
      frase: FRASE,
    };
    assert.deepStrictEqual(await enElAviso(db, nuevo), todo);
    // Un aviso pausado que perdió su copia la recupera al volver a la vista.
    await db.query(
      "update empleo.aviso_publicado set situacion = 'pausado', giro_codigo = null, frase = null where id = $1",
      [aviso],
    );
    await db.query("update empleo.aviso set situacion = 'pausado' where id = $1", [aviso]);
    await enNegocio(db, g, () =>
      db.query("select empleo.publicar_aviso($1, $2, 'pausado')", [crypto.randomUUID(), aviso]),
    );
    assert.deepStrictEqual(await enElAviso(db, aviso), todo);
  });

  it("RF-TAL-54: quien elige «Otro» lo guarda, y su aviso no dice a qué se dedica", async () => {
    const [g, aviso] = await aprobado();
    assert.isNull(await guardar(db, g, { ...TODO, giro: "otro" }));
    assert.strictEqual((await miFicha(db, g)).giro, "otro");
    assert.isNull((await enElAviso(db, aviso)).giro);
    assert.isNull((await enElAviso(db, await avisoVisible(db, g, t))).giro);
  });
});

describe("RF-TAL-54: lo que espera al equipo", () => {
  it("RF-TAL-54: el nombre nuevo de un negocio aprobado espera, y nadie más lo lee", async () => {
    const [g, aviso] = await aprobado();
    assert.isNull(await guardar(db, g, { nombre: "Ferretería El Tornillo" }));
    assert.strictEqual((await enElAviso(db, aviso)).nombre, NOMBRE);
    const f = await miFicha(db, g);
    assert.strictEqual(f.nombre, NOMBRE);
    assert.strictEqual(f.enEspera?.nombre, "Ferretería El Tornillo");
    const { rows } = await db.query<{ nombre: string }>(
      "select nombre from nucleo.tenant where id = $1",
      [g.negocio],
    );
    assert.strictEqual(rows[0]?.nombre, NOMBRE, "el nombre del negocio es siempre el vigente");
  });

  it("RF-TAL-54: antes de su primer aviso aprobado no espera; con el aprobado cerrado o retirado, sí", async () => {
    const nuevo = await conNombre();
    assert.isNull(await guardar(db, nuevo, { nombre: "Ferretería El Tornillo", frase: FRASE }));
    const f = await miFicha(db, nuevo);
    assert.deepInclude(f, {
      nombre: "Ferretería El Tornillo",
      frase: FRASE,
      enEspera: null,
      loNuevoEspera: false,
    });
    assert.isEmpty(await cambiosDe(db, nuevo));

    const [cerro, uno] = await aprobado();
    await cerrar(cerro, uno);
    const [retirado, otro] = await aprobado();
    await retirarAviso(db, t, otro);
    for (const g of [cerro, retirado]) {
      assert.isNull(await guardar(db, g, { nombre: "Panadería Ajena" }));
      assert.strictEqual((await miFicha(db, g)).enEspera?.nombre, "Panadería Ajena");
    }
  });

  it("RF-TAL-54: guardar otro reemplaza al anterior, y guardar lo mismo no lo toca", async () => {
    const [g] = await aprobado();
    assert.isNull(await guardar(db, g, { nombre: "Uno" }));
    const primero = (await miFicha(db, g)).enEspera;
    const version = async () =>
      (
        await db.query<{ v: number }>(
          "select version as v from control.cambio_de_ficha where negocio_id = $1",
          [g.negocio],
        )
      ).rows[0]?.v;
    // Solo cambia un dato de lista: lo que espera sigue igual, para quien ya lo leyó.
    assert.isNull(await guardar(db, g, { giro: "taller" }));
    assert.strictEqual(await version(), 1);
    assert.isNull(await guardar(db, g, { nombre: "Dos", frase: FRASE }));
    assert.strictEqual(await version(), 2);
    const cambios = await cambiosDe(db, g);
    assert.deepStrictEqual(cambios, [
      { id: primero?.id as string, situacion: "pendiente", nombre: "Dos", frase: FRASE },
    ]);
  });

  it("RF-TAL-54: solo una tilde, una mayúscula o un espacio de más también espera; los de los bordes no cuentan", async () => {
    for (const nombre of [
      "Ferretería El Tornilo",
      "FERRETERIA EL TORNILO",
      "Ferreteria  El Tornilo",
    ]) {
      const [g] = await aprobado();
      assert.isNull(await guardar(db, g, { nombre }));
      assert.strictEqual((await miFicha(db, g)).enEspera?.nombre, nombre);
    }
    const [g] = await aprobado();
    assert.isNull(await guardar(db, g, { nombre: `  ${NOMBRE}\n` }));
    assert.isNull((await miFicha(db, g)).enEspera);
  });

  it("RF-TAL-54: quitar la frase o volver a lo que ya se ve no espera, y cancela lo que esperaba", async () => {
    const [g, aviso] = await aprobado();
    assert.isNull(await guardar(db, g, { frase: FRASE }));
    await resolverElQueEspera(db, g, t);
    assert.strictEqual((await enElAviso(db, aviso)).frase, FRASE);
    assert.isNull(await guardar(db, g, { nombre: "Otro nombre", frase: "Otra frase." }));
    // Vuelve al nombre de siempre y quita la frase.
    assert.isNull(await guardar(db, g, { nombre: NOMBRE, frase: null }));
    const f = await miFicha(db, g);
    assert.isNull(f.enEspera);
    assert.isNull(f.frase);
    assert.isNull((await enElAviso(db, aviso)).frase);
    assert.deepInclude((await cambiosDe(db, g)).at(-1), {
      situacion: "cancelado",
      nombre: null,
      frase: null,
    });
  });

  it("RF-TAL-54: cancelar vacía el texto y lo público no cambia", async () => {
    const [g, aviso] = await aprobado();
    assert.isNull(await guardar(db, g, { nombre: "Otro nombre", frase: FRASE }));
    const antes = await miFicha(db, g);
    const op = crypto.randomUUID();
    assert.isNull(await cancelar(db, g, antes.enEspera?.id as string, op, antes.version));
    assert.isNull(
      await cancelar(db, g, antes.enEspera?.id as string, op, antes.version),
      "el mismo pedido",
    );
    assert.isNull(await cancelar(db, g, antes.enEspera?.id as string), "uno ya cancelado");
    const f = await miFicha(db, g);
    assert.isNull(f.enEspera);
    assert.isAbove(f.version, antes.version);
    assert.deepInclude(await enElAviso(db, aviso), { nombre: NOMBRE, frase: null });
    assert.deepInclude((await cambiosDe(db, g))[0], {
      situacion: "cancelado",
      nombre: null,
      frase: null,
    });
    const { rows } = await db.query(
      "select 1 from empleo.operacion where tenant_id = $1 and tipo = 'guardar_ficha' and huella is not null",
      [g.negocio],
    );
    assert.isEmpty(rows, "la huella del texto cancelado tampoco queda");
  });

  it("RF-TAL-54: cancelar el de otro negocio no se puede, ni uno que el equipo ya resolvió", async () => {
    const [g] = await aprobado();
    const [otro] = await aprobado();
    assert.isNull(await guardar(db, g, { nombre: "Otro nombre" }));
    const id = (await miFicha(db, g)).enEspera?.id as string;
    assert.strictEqual(await cancelar(db, otro, id), "CV043");
    await resolverElQueEspera(db, g, t);
    assert.strictEqual(await cancelar(db, g, id), "CV054");
  });
});

describe("RF-TAL-54: quién guarda y sobre qué", () => {
  it("RF-TAL-54: el mismo pedido dos veces deja un cambio; con otros datos se rechaza", async () => {
    const [g] = await aprobado();
    const op = crypto.randomUUID();
    const version = (await miFicha(db, g)).version;
    assert.isNull(await guardar(db, g, { nombre: "Uno" }, { op, version }));
    const despues = await miFicha(db, g);
    assert.isNull(await guardar(db, g, { nombre: "Uno" }, { op, version }));
    assert.deepStrictEqual(await miFicha(db, g), despues);
    assert.strictEqual(await guardar(db, g, { nombre: "Dos" }, { op, version }), "CV051");
    assert.lengthOf(await cambiosDe(db, g), 1);
  });

  it("RF-TAL-54: la segunda persona lee que cambió y no pisa a la primera", async () => {
    const [g] = await aprobado();
    const { version } = await miFicha(db, g);
    assert.isNull(await guardar(db, g, { giro: "taller" }, { version }));
    assert.strictEqual(await guardar(db, g, { giro: "botica" }, { version }), "CV057");
    assert.strictEqual((await miFicha(db, g)).giro, "taller");
  });

  it("RF-TAL-54: el encargado y el vendedor la leen y no la cambian; dado de baja, ni la lee", async () => {
    const [g] = await aprobado();
    assert.isNull(await guardar(db, g, { nombre: "Otro nombre" }));
    const cambio = (await miFicha(db, g)).enEspera?.id;
    for (const rol of ["encargado", "vendedor"]) {
      const cuenta = await integrante(db, g, rol);
      const f = await miFicha(db, g, cuenta);
      assert.isFalse(f.puedeCambiar, rol);
      assert.strictEqual(await guardar(db, g, { giro: "taller" }, { cuenta }), "CV044", rol);
      await enNegocio(
        db,
        g,
        async () => {
          assert.strictEqual(
            await codigoDeError(db, "select empleo.cancelar_cambio_de_ficha($1, $2, $3)", [
              crypto.randomUUID(),
              cambio,
              f.version,
            ]),
            "CV044",
          );
        },
        cuenta,
      );
    }
    // De baja con el pedido ya abierto: el negocio responde como uno ajeno.
    const cuenta = await integrante(db, g, "encargado");
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_app");
      await db.query("select portero.abrir_negocio($1, $2, $3)", [LLAVE, cuenta, g.negocio]);
      await db.exec("reset role");
      await db.query(
        "update identidad.membresia set situacion = 'de_baja' where tenant_id = $1 and cuenta_id = $2",
        [g.negocio, cuenta],
      );
      await db.exec("set local role coddvisor_app");
      assert.strictEqual(await codigoDeError(db, "select empleo.mi_ficha()"), "CV042");
      assert.strictEqual(
        await codigoDeError(db, GUARDAR, [crypto.randomUUID(), 0, "X", null, null, null, null]),
        "CV042",
      );
    });
  });

  it("RF-TAL-54: cada dato que no sirve dice su campo y por qué", async () => {
    const [g] = await aprobado();
    const casos: [Parameters<typeof guardar>[2], string][] = [
      [{ nombre: "   " }, "nombre,vacio"],
      [{ nombre: "\u200b\u200b" }, "nombre,vacio"],
      [{ nombre: "a".repeat(121) }, "nombre,largo,120"],
      [{ giro: "banco" }, "giro,no_existe"],
      [{ tamano: "miles" }, "tamano,no_existe"],
      [{ desdeAnio: new Date().getUTCFullYear() + 1 }, "desdeAnio,no_llega"],
      [{ desdeAnio: 14 }, "desdeAnio,no_existe"],
      [{ frase: "a".repeat(161) }, "frase,largo,160"],
      [{ frase: "Llámenos al 987 654 321" }, "frase,contacto"],
      [{ frase: "Escriba a hola@tornillo.pe" }, "frase,contacto"],
      [{ frase: "Vea www.tornillo.pe" }, "frase,contacto"],
    ];
    for (const [cambios, dice] of casos)
      assert.deepStrictEqual(await detalle(g, cambios), ["CV400", dice], JSON.stringify(cambios));
    assert.strictEqual((await miFicha(db, g)).version, 0, "nada se guardó");
    assert.isNull(await guardar(db, g, { nombre: "a".repeat(120), frase: "b".repeat(160) }));
  });

  it("RF-TAL-54: un negocio con un nombre más largo que el tope guarda lo demás sin tocarlo", async () => {
    const largo = `Ferretería ${"muy ".repeat(35)}larga`;
    const g = await conNombre(largo);
    assert.isAbove(largo.length, 120);
    assert.isNull(await guardar(db, g, TODO));
    assert.deepInclude(await miFicha(db, g), { nombre: largo, ...TODO });
  });
});

describe("RF-TAL-54 y RF-TAL-04: un negocio con RUC de persona natural", () => {
  /** Rosa: su RUC es de persona natural y ya tiene un aviso aprobado a la vista. */
  const rosa = async (): Promise<[Negocio, string]> => {
    const g = await conNombre("Rosa Quispe");
    const aviso = await avisoVisible(db, g, t);
    await rucConsultado(db, g, true);
    // El aviso, publicado como lo que es: sin nombre.
    await db.query(
      "update empleo.aviso_publicado set nombre_publico = null, razon_social = null where id = $1",
      [aviso],
    );
    return [g, aviso];
  };

  it("RF-TAL-54: el nombre no espera, y lo público no lo trae", async () => {
    const [g, aviso] = await rosa();
    assert.isNull(await guardar(db, g, { ...TODO, nombre: "Bodega de Rosa" }));
    const f = await miFicha(db, g);
    assert.deepInclude(f, {
      nombre: "Bodega de Rosa",
      enEspera: null,
      esDePersona: true,
      loNuevoEspera: false,
      razonSocial: null,
    });
    assert.deepStrictEqual(await enElAviso(db, aviso), {
      nombre: null,
      giro: "ferreteria",
      desde: 2014,
      tamano: "de_uno_a_tres",
      frase: null,
    });
  });

  it("RF-TAL-04: con RUC de persona no hay frase, ni la que se guardó antes de saberlo", async () => {
    const [g] = await rosa();
    assert.deepStrictEqual(await detalle(g, { frase: FRASE }), ["CV400", "frase,persona"]);
    const antes = await conNombre("Rosa Quispe");
    assert.isNull(await guardar(db, antes, { frase: FRASE }));
    await rucConsultado(db, antes, true);
    assert.isNull((await miFicha(db, antes)).frase);
    assert.isNull(await guardar(db, antes, { giro: "bodega" }));
  });
});
