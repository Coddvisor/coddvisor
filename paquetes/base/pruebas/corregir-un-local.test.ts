// R60 de Talento, solicitud 1 (T1 a T4): quien administra todo el negocio corrige un
// local o suma otro desde Mi negocio (RF-TAL-32). Lo que pasa a la vez va en las
// carreras del servidor; las rutas, en aplicaciones/servidor.
import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion } from "./apoyo.ts";
import {
  aceptar,
  avisoVisible,
  direccionVerificada,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  huellaDeHoy,
  integrante,
  type Negocio,
  negocioNuevo,
  otroLocal,
  personaConPerfil,
  postularComo,
  proponer,
  responder,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  await db.query(
    `insert into nucleo.division_territorial (pais_codigo, codigo, nombre, nombre_a_la_vista, fuente, fecha_de_la_fuente) values
       ('XA', 'XA-01', 'Distrito', 'Distrito, Provincia', 'prueba', '2026-01-01'),
       ('XA', 'XA-02', 'Comas', 'Comas, Provincia', 'prueba', '2026-01-01'),
       ('XA', 'XA-03', 'Ate', 'Ate, Provincia', 'prueba', '2026-01-01')`,
  );
});
afterAll(async () => {
  await db.close();
});

interface Local {
  id: string;
  version: number;
  nombre: string;
  direccion: string;
  distrito: string;
  divisionTerritorial: string | null;
}
const locales = (g: Negocio, cuenta = g.cuenta) =>
  enNegocio(
    db,
    g,
    async () =>
      (
        await db.query<{ l: { puedeCambiar: boolean; locales: Local[] } }>(
          "select empleo.mis_locales() as l",
        )
      ).rows[0]?.l as { puedeCambiar: boolean; locales: Local[] },
    cuenta,
  );
const local = async (g: Negocio, id = g.local) =>
  (await locales(g)).locales.find((l) => l.id === id) as Local;

const GUARDAR = "select empleo.guardar_local($1, $2, $3, $4, $5, $6, $7, $8)";
interface Cambios {
  nombre?: string;
  direccion?: string;
  distrito?: string | null;
  division?: string | null;
  version?: number;
}
/** Corrige solo eso, sobre la versión de ahora. Devuelve el código de error, o null. */
async function corregir(
  g: Negocio,
  c: Cambios,
  { id = g.local, op = crypto.randomUUID() as string, cuenta = g.cuenta } = {} as {
    id?: string;
    op?: string;
    cuenta?: string;
  },
): Promise<string | null> {
  const hoy = await local(g, id);
  return enNegocio(
    db,
    g,
    () =>
      codigoDeError(db, GUARDAR, [
        op,
        id,
        c.version ?? hoy?.version ?? 1,
        c.nombre ?? hoy?.nombre ?? "L",
        c.direccion ?? hoy?.direccion ?? "D",
        c.distrito ?? null,
        c.division ?? null,
        null,
      ]),
    cuenta,
  );
}
const sumar = (g: Negocio, nombre: string, op: string = crypto.randomUUID()) =>
  enNegocio(db, g, () =>
    codigoDeError(db, GUARDAR, [op, null, null, nombre, "Calle 9", null, "XA-02", "UTC"]),
  );
const publico = async (aviso: string) =>
  (
    await db.query<Record<string, unknown>>(
      "select distrito, version, vence_en, numero_de_version, actualizado_por from empleo.aviso_publicado where id = $1",
      [aviso],
    )
  ).rows[0];
const alPostular = (cuenta: string, postulacion: string) =>
  enPersona(
    db,
    cuenta,
    async () =>
      (
        await db.query<{ d: string | null }>("select empleo.distrito_al_postular($1) as d", [
          postulacion,
        ])
      ).rows[0]?.d ?? null,
  );

/** Una persona en Me interesa de un aviso del negocio, con una entrevista en esa modalidad. */
async function conCita(modalidad: "en_local" | "por_llamada", aceptada = false) {
  const g = await negocioNuevo(db);
  const aviso = await avisoVisible(db, g, t);
  await direccionVerificada(db, g, t);
  const cuenta = await personaConPerfil(db);
  const id = await postularComo(db, cuenta, aviso);
  await enNegocio(db, g, () => responder(db, id, "me_interesa"));
  const cita = await enNegocio(db, g, () =>
    proponer(db, id, undefined, undefined, undefined, modalidad),
  );
  if (aceptada) await enPersona(db, cuenta, () => aceptar(db, cita));
  return { g, cita, cuenta, id };
}

describe("RF-TAL-32: corregir un local", () => {
  it("RF-TAL-32: cambia el nombre, la dirección y el distrito, que queda como lo dice la lista", async () => {
    const g = await negocioNuevo(db);
    assert.isNull(
      await corregir(g, { nombre: " Tienda  ", direccion: "Av. Nueva 12", division: "XA-02" }),
    );
    const { id, version, ...l } = await local(g);
    assert.deepStrictEqual(l, {
      nombre: "Tienda",
      direccion: "Av. Nueva 12",
      distrito: "Comas, Provincia",
      divisionTerritorial: "XA-02",
    });
    assert.strictEqual(id, g.local);
    assert.strictEqual(version, 2);
  });

  it("RF-TAL-32: un local anterior a la lista se corrige sin perder su distrito escrito", async () => {
    const g = await negocioNuevo(db);
    const otro = await otroLocal(db, g);
    assert.isNull(await corregir(g, { nombre: "Taller" }, { id: otro }));
    const l = await local(g, otro);
    assert.strictEqual(l.distrito, "Distrito 2");
    assert.isNull(l.divisionTerritorial);
  });

  it("RF-TAL-32: la segunda persona no pisa a la primera, y el mismo pedido no lo hace dos veces", async () => {
    const g = await negocioNuevo(db);
    const op = crypto.randomUUID();
    assert.isNull(await corregir(g, { nombre: "Uno", version: 1 }, { op }));
    assert.isNull(await corregir(g, { nombre: "Uno", version: 1 }, { op }));
    assert.strictEqual((await local(g)).version, 2);
    assert.strictEqual(await corregir(g, { nombre: "Dos", version: 1 }), "CV057");
    assert.strictEqual(await corregir(g, { nombre: "Dos" }, { op }), "CV051");
    assert.strictEqual((await local(g)).nombre, "Uno");
  });

  it("RF-TAL-32: un distrito que no está en la lista, o un dato vacío, no se guarda", async () => {
    const g = await negocioNuevo(db);
    assert.strictEqual(await corregir(g, { division: "XA-99" }), "CV192");
    assert.strictEqual(await corregir(g, { nombre: " \u200b " }), "CV400");
    assert.strictEqual(await corregir(g, { direccion: "  " }), "CV400");
    assert.strictEqual((await local(g)).version, 1);
  });

  it("RF-TAL-18, RF-TAL-32: el encargado y el vendedor lo leen y no lo corrigen; el de otro negocio no existe", async () => {
    const g = await negocioNuevo(db);
    for (const rol of ["encargado", "vendedor"]) {
      const cuenta = await integrante(db, g, rol);
      assert.strictEqual(await corregir(g, { nombre: "X" }, { cuenta }), "CV044", rol);
      const l = await locales(g, cuenta);
      assert.isFalse(l.puedeCambiar);
      assert.lengthOf(l.locales, 1);
    }
    const ajeno = await negocioNuevo(db);
    assert.strictEqual(await corregir(g, { nombre: "X" }, { id: ajeno.local }), "CV043");
  });

  it("RF-TAL-32: uno quitado u olvidado no se corrige", async () => {
    const g = await negocioNuevo(db);
    const otro = await otroLocal(db, g);
    await db.query("update nucleo.establecimiento set estado = 'inactivo' where id = $1", [otro]);
    assert.strictEqual(await corregir(g, { nombre: "X" }, { id: otro }), "CV043");
    assert.lengthOf((await locales(g)).locales, 1);
  });

  it("RF-TAL-32: la aplicación no llama a la puerta interna ni escribe el local", async () => {
    const g = await negocioNuevo(db);
    const codigos = await enNegocio(db, g, async () => [
      await codigoDeError(db, "select identidad.corregir_local_de($1, 1, 'X', 'Y', null, null)", [
        g.local,
      ]),
      await codigoDeError(db, "select empleo.poner_distrito_en_avisos($1)", [g.local]),
    ]);
    assert.deepStrictEqual(codigos, ["42501", "42501"]);
  });
});

describe("RF-TAL-32: dos locales activos no llevan el mismo nombre", () => {
  it("RF-TAL-32: ni al sumar ni al corregir, sin mirar mayúsculas ni espacios de más", async () => {
    const g = await negocioNuevo(db);
    assert.isNull(await sumar(g, "Taller de Ana"));
    assert.strictEqual(await sumar(g, "taller  de ANA"), "CV480");
    assert.strictEqual(await corregir(g, { nombre: "TALLER de Ana" }), "CV480");
    assert.lengthOf((await locales(g)).locales, 2);
    const otro = await negocioNuevo(db);
    assert.isNull(await sumar(otro, "Taller de Ana"), "el nombre es de cada negocio");
  });

  it("RF-TAL-32: uno quitado no ocupa su nombre, y no vuelve mientras otro lo lleve", async () => {
    const g = await negocioNuevo(db);
    const quitado = await otroLocal(db, g);
    await db.query("update nucleo.establecimiento set estado = 'inactivo' where id = $1", [
      quitado,
    ]);
    assert.isNull(await sumar(g, "Segundo local"));
    await enTransaccion(db, async () => {
      assert.strictEqual(
        await codigoDeError(
          db,
          "update nucleo.establecimiento set estado = 'activo' where id = $1",
          [quitado],
        ),
        "23505",
      );
    });
  });

  it("RF-TAL-32: los que ya se repetían se numeran: el más antiguo conserva el suyo", async () => {
    const numerar = readFileSync(
      new URL(
        "../migraciones-talento-comunidad/20270217091000_numerar_los_locales_repetidos.sql",
        import.meta.url,
      ),
      "utf8",
    );
    const dos = await negocioNuevo(db);
    const tres = await negocioNuevo(db);
    await enTransaccion(db, async () => {
      await db.exec("drop index nucleo.establecimiento_nombre_unico");
      const poner = (g: Negocio, nombre: string, dia: string) =>
        db.query(
          `insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, zona_horaria, creado_en)
             select tenant_id, gen_random_uuid(), empresa_id, $2, 'C', 'Distrito', 'UTC', $4
               from nucleo.establecimiento where tenant_id = $1 and id = $3`,
          [g.negocio, nombre, g.local, dia],
        );
      await poner(dos, " l ", "2100-01-01");
      await poner(tres, "l", "2100-01-01");
      await poner(tres, "L (2)", "2100-01-02");
      await poner(tres, "L", "2100-01-03");
      await db.exec(numerar);
      const nombres = async (g: Negocio) =>
        (
          await db.query<{ n: string }>(
            "select nombre as n from nucleo.establecimiento where tenant_id = $1 order by creado_en, id",
            [g.negocio],
          )
        ).rows.map((f) => f.n.toLowerCase());
      const [primero, ...resto] = await nombres(dos);
      assert.strictEqual(primero, "l");
      assert.deepStrictEqual(resto, ["l (2)"]);
      const de = await nombres(tres);
      assert.strictEqual(de[0], "l");
      assert.strictEqual(new Set(de).size, 4, de.join());
      assert.include(de, "l (2)");
    });
  });
});

describe("RF-TAL-32, RF-TAL-14: corregir un local con entrevistas", () => {
  it("RF-TAL-32: con una entrevista en el local que no pasó, no cambian la dirección ni el distrito, y el nombre sí", async () => {
    for (const aceptada of [false, true]) {
      const { g } = await conCita("en_local", aceptada);
      assert.strictEqual(await corregir(g, { direccion: "Otra 5" }), "CV481");
      assert.strictEqual(await corregir(g, { division: "XA-02" }), "CV481");
      assert.isNull(await corregir(g, { nombre: "Tienda" }));
      const { direccion } = await local(g);
      assert.isNull(await corregir(g, { direccion: ` ${direccion.toLowerCase()} ` }));
    }
  });

  it("RF-TAL-32: por llamada, o una que ya pasó, no lo impide", async () => {
    const llamada = await conCita("por_llamada", true);
    assert.isNull(await corregir(llamada.g, { direccion: "Otra 5" }));
    const pasada = await conCita("en_local", true);
    await db.query(
      "update empleo.entrevista set inicia_en = now() - interval '1 hour' where id = $1",
      [pasada.cita],
    );
    assert.isNull(await corregir(pasada.g, { direccion: "Otra 5" }));
  });

  it("RF-TAL-14, RF-TAL-32: al cambiar la dirección, deja de estar revisada; al cambiar el nombre, no", async () => {
    const g = await negocioNuevo(db);
    await avisoVisible(db, g, t);
    await direccionVerificada(db, g, t);
    const revisada = async () =>
      (
        await enNegocio(db, g, () =>
          db.query<{ r: boolean }>("select esta_revisado as r from empleo.uso_del_local($1)", [
            g.local,
          ]),
        )
      ).rows[0]?.r;
    const antes = await huellaDeHoy(db, g);
    assert.isNull(await corregir(g, { nombre: "Tienda" }));
    assert.strictEqual(await huellaDeHoy(db, g), antes);
    assert.isTrue(await revisada());
    assert.isNull(await corregir(g, { direccion: "Otra 5" }));
    assert.isFalse(await revisada());
  });
});

describe("RF-TAL-32, RF-TAL-07: el distrito nuevo pasa a los avisos", () => {
  it("RF-TAL-32: lo muestra el aviso del local y no el de otro, sin gastar una publicación ni decir quién fue", async () => {
    const g = await negocioNuevo(db);
    const suyo = await avisoVisible(db, g, t);
    const otro = await avisoVisible(db, { ...g, local: await otroLocal(db, g) }, t);
    const antes = await publico(suyo);
    const usadas = async () =>
      (
        await db.query<{ n: number }>(
          "select count(*)::int as n from empleo.publicacion_usada where tenant_id = $1",
          [g.negocio],
        )
      ).rows[0]?.n;
    const n = await usadas();
    assert.isNull(await corregir(g, { division: "XA-02" }));
    const despues = await publico(suyo);
    assert.strictEqual(despues?.distrito, "Comas, Provincia");
    assert.deepStrictEqual(despues?.vence_en, antes?.vence_en);
    assert.strictEqual(despues?.numero_de_version, antes?.numero_de_version);
    assert.isNull(despues?.actualizado_por);
    assert.strictEqual((await publico(otro))?.distrito, "Distrito 2");
    assert.strictEqual(await usadas(), n);
  });

  it("RF-TAL-32: quien ya postuló lee cuál era; quien postula después, nada", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const ana = await personaConPerfil(db);
    const deAna = await postularComo(db, ana, aviso);
    assert.isNull(await alPostular(ana, deAna));
    assert.isNull(await corregir(g, { division: "XA-02" }));
    const luis = await personaConPerfil(db);
    const deLuis = await postularComo(db, luis, aviso);
    assert.strictEqual(await alPostular(ana, deAna), "Distrito, Provincia");
    assert.isNull(await alPostular(luis, deLuis));
    assert.isNull(await alPostular(luis, deAna), "leyó la de otra persona");
    // Otro cambio: cada quien, el que aceptó.
    assert.isNull(await corregir(g, { division: "XA-03" }));
    assert.strictEqual(await alPostular(ana, deAna), "Distrito, Provincia");
    assert.strictEqual(await alPostular(luis, deLuis), "Comas, Provincia");
  });

  it("RF-TAL-32: si vuelve al original, o es el mismo lugar escrito de otra forma, no se anuncia", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const ana = await personaConPerfil(db);
    const p = await postularComo(db, ana, aviso);
    assert.isNull(await corregir(g, { division: "XA-02" }));
    assert.isNull(await corregir(g, { division: "XA-01" }));
    assert.strictEqual((await publico(aviso))?.distrito, "Distrito, Provincia");
    assert.isNull(await alPostular(ana, p));
    const mismo = await db.query(
      `select a, b, empleo.es_el_mismo_distrito(a, b) as mismo from (values
         ('Comas', 'Comas, Lima'), ('COMAS, Lima', 'comas'), ('Comas', 'Comas'),
         ('Miraflores, Lima', 'Miraflores, Arequipa'), ('Comas', 'Ate, Lima')) x(a, b)`,
    );
    assert.deepStrictEqual(
      mismo.rows.map((f) => (f as { mismo: boolean }).mismo),
      [true, true, true, false, false],
    );
  });

  it("RF-TAL-32: si el aviso pasa a otro local, también lo lee; y al terminar la postulación, no", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const ana = await personaConPerfil(db);
    const p = await postularComo(db, ana, aviso);
    // Publicar otra vez en otro local copia su distrito a la cara pública.
    await db.query("update empleo.aviso_publicado set distrito = 'Ate, Provincia' where id = $1", [
      aviso,
    ]);
    assert.strictEqual(await alPostular(ana, p), "Distrito, Provincia");
    await enNegocio(db, g, () => responder(db, p, "esta_vez_no", "otra_persona"));
    assert.isNull(await alPostular(ana, p));
  });
});

describe("RF-TAL-16: olvidar un local no deja lo que se corrigió", () => {
  it("RF-TAL-16: la huella de la corrección y los distritos de antes quedan vacíos", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    assert.isNull(await corregir(g, { direccion: "Casa de Ana 5", division: "XA-02" }));
    assert.isNull(await corregir(g, { nombre: "Casa" }));
    const huellas = async () =>
      (
        await db.query<{ n: number }>(
          "select count(huella)::int as n from empleo.operacion where tenant_id = $1 and tipo = 'guardar_local'",
          [g.negocio],
        )
      ).rows[0]?.n;
    assert.strictEqual(await huellas(), 1, "cada corrección vacía la huella de la anterior");
    await enPersona(db, g.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    await enNegocio(db, g, () => db.query("select identidad.olvidar_locales(gen_random_uuid())"));
    assert.strictEqual(await huellas(), 0);
    const { rows } = await db.query(
      "select distrito, estado from empleo.distrito_anterior_del_aviso where aviso_publicado_id = $1",
      [aviso],
    );
    assert.deepStrictEqual(rows, [{ distrito: null, estado: "eliminado" }]);
  });

  it("RF-TAL-16: la aplicación no escribe los distritos de antes", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.strictEqual(
        await codigoDeError(db, "update empleo.distrito_anterior_del_aviso set distrito = 'X'"),
        "42501",
      );
    });
  });
});
