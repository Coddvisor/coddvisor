// RF-TAL-32 y RF-TAL-02 (R20, T19): la lista oficial de distritos del Perú, con
// su fuente y su fecha, y cómo llega a la base. La búsqueda sobre esta misma
// lista se prueba donde vive, en aplicaciones/talento/src/distritos.test.ts.
import { baseMigrada } from "@coddvisor/base/pruebas";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { LISTA_DE_DISTRITOS, sembrarDistritos } from "../distritos.ts";
import { PAIS, sembrarPeru } from "../publico.ts";

const { distritos: DISTRITOS } = LISTA_DE_DISTRITOS;

const plegar = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

describe("RF-TAL-32: la lista oficial de distritos del Perú", () => {
  it("RF-TAL-32: dice de dónde sale y de qué fecha es", () => {
    assert.match(LISTA_DE_DISTRITOS.fuente, /INEI/);
    assert.match(LISTA_DE_DISTRITOS.fecha, /^\d{4}-\d{2}-\d{2}$/);
  });

  it("RF-TAL-32: cada distrito tiene su ubigeo de seis cifras, una vez y en orden", () => {
    const codigos = DISTRITOS.map((d) => d.codigo);
    for (const codigo of codigos) assert.match(codigo, /^\d{6}$/);
    assert.deepEqual(codigos, [...new Set(codigos)].sort());
    // Los del directorio del 03/12/2026. Si una lista nueva trae otra cantidad, la solicitud lo dice.
    assert.lengthOf(codigos, 1893);
    assert.strictEqual(LISTA_DE_DISTRITOS.cuantos, 1893);
  });

  it("RF-TAL-32: ningún nombre trae las notas al pie, los espacios ni las mayúsculas de más de la fuente", () => {
    for (const { codigo, nombre, provincia } of DISTRITOS)
      for (const t of [nombre, provincia]) {
        assert.match(t, /^\p{Lu}[\p{L}'-]*( [\p{L}'-]+)*$/u, `${codigo}: «${t}»`);
        assert.notMatch(t, / (Del|De) /, `${codigo}: «${t}»`);
        assert.strictEqual(t, t.normalize("NFC"), codigo);
      }
  });

  it("RF-TAL-32: con su provincia ninguno se repite, ni mirando sin tildes ni mayúsculas", () => {
    const vistos = DISTRITOS.map((d) => plegar(`${d.nombre}, ${d.provincia}`));
    assert.lengthOf(new Set(vistos), DISTRITOS.length);
  });

  it("RF-TAL-32: las primeras cuatro cifras son de una sola provincia", () => {
    const provincias = new Map<string, string>();
    for (const { codigo, provincia } of DISTRITOS) {
      const p = codigo.slice(0, 4);
      assert.strictEqual(provincias.get(p) ?? provincia, provincia, p);
      provincias.set(p, provincia);
    }
  });

  it("RF-TAL-32: cada nombre conocido lleva a un distrito de la lista y a uno solo", () => {
    const codigos = new Set(DISTRITOS.map((d) => d.codigo));
    const { nombresConocidos } = LISTA_DE_DISTRITOS;
    for (const n of nombresConocidos) assert.isTrue(codigos.has(n.codigo), n.nombre);
    const nombres = nombresConocidos.map((n) => plegar(n.nombre));
    assert.lengthOf(new Set(nombres), nombres.length);
  });
});

describe("RF-TAL-32 y RF-TAL-02: la lista en la base", () => {
  let db: Awaited<ReturnType<typeof baseMigrada>>;
  const sembrar = () => sembrarPeru((q, v) => db.query(q, [...v]));
  const uno = async <T>(sql: string, v: unknown[] = []) => (await db.query<T>(sql, v)).rows[0] as T;
  const cuenta = (estado: string) =>
    uno<{ n: number }>(
      "select count(*)::int as n from nucleo.division_territorial where pais_codigo = $1 and estado = $2",
      [PAIS, estado],
    );

  beforeAll(async () => {
    db = await baseMigrada();
    await sembrar();
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-TAL-32: la siembra del Perú la carga entera, con su provincia, su fuente y su fecha", async () => {
    assert.strictEqual((await cuenta("activo")).n, DISTRITOS.length);
    const fila = await uno<Record<string, unknown>>(
      `select nombre, nombre_a_la_vista, fuente, fecha_de_la_fuente::text as fecha
         from nucleo.division_territorial where pais_codigo = $1 and codigo = '150132'`,
      [PAIS],
    );
    assert.deepEqual(fila, {
      nombre: "San Juan de Lurigancho",
      nombre_a_la_vista: "San Juan de Lurigancho, Lima",
      fuente: LISTA_DE_DISTRITOS.fuente,
      fecha: LISTA_DE_DISTRITOS.fecha,
    });
  });

  it("RF-TAL-32: «Gamarra» lleva a La Victoria", async () => {
    const fila = await uno<{ v: string }>(
      `select nombre_a_la_vista as v from nucleo.division_territorial
        where pais_codigo = $1 and 'Gamarra' = any (otros_nombres)`,
      [PAIS],
    );
    assert.strictEqual(fila.v, "La Victoria, Lima");
  });

  it("RF-TAL-32: correrla otra vez no duplica nada ni reescribe ninguna fila", async () => {
    const huella = () =>
      uno<{ n: number; h: string }>(
        `select count(*)::int as n, md5(string_agg(codigo || xmin::text, ',' order by codigo)) as h
           from nucleo.division_territorial where pais_codigo = $1`,
        [PAIS],
      );
    const antes = await huella();
    await sembrar();
    assert.deepEqual(await huella(), antes);
  });

  it("RF-TAL-32: lo que sale de la lista queda inactivo, nunca borrado, y vuelve si la lista lo trae otra vez", async () => {
    const [primero, ...resto] = DISTRITOS;
    await sembrarDistritos(ejecutar, {
      ...LISTA_DE_DISTRITOS,
      cuantos: resto.length,
      distritos: resto,
    });
    const estado = () =>
      uno<{ estado: string }>(
        "select estado from nucleo.division_territorial where pais_codigo = $1 and codigo = $2",
        [PAIS, primero?.codigo],
      );
    assert.strictEqual((await estado()).estado, "inactivo");
    assert.strictEqual((await cuenta("activo")).n, DISTRITOS.length - 1);
    await sembrar();
    assert.strictEqual((await estado()).estado, "activo");
  });

  it("RF-TAL-32: la lista del Perú no toca la de otro país", async () => {
    await db.query(
      `insert into nucleo.division_territorial (pais_codigo, codigo, nombre, nombre_a_la_vista, fuente, fecha_de_la_fuente)
       values ('XA', '1', 'Otro', 'Otro, Otra', 'Lista de prueba', '2026-01-01')`,
    );
    await sembrar();
    assert.strictEqual(
      (
        await uno<{ estado: string }>(
          "select estado from nucleo.division_territorial where pais_codigo = 'XA'",
        )
      ).estado,
      "activo",
    );
  });

  // Lo que sigue lo halló la revisión de la base (T19): cada caso dejaba mal la lista o frenaba la publicación.
  const conNombres = (cambios: Readonly<Record<string, string>>) => ({
    ...LISTA_DE_DISTRITOS,
    distritos: DISTRITOS.map((d) => ({ ...d, nombre: cambios[d.codigo] ?? d.nombre })),
  });
  const vista = async (codigo: string) =>
    (
      await uno<{ v: string }>(
        "select nombre_a_la_vista as v from nucleo.division_territorial where pais_codigo = $1 and codigo = $2",
        [PAIS, codigo],
      )
    ).v;
  const ejecutar = (q: string, v: readonly unknown[]) => db.query(q, [...v]);

  it("RF-TAL-32: una lista nueva que mueve un nombre de un código a otro se siembra igual", async () => {
    // 150121 es Pueblo Libre y 150122, Miraflores: los dos de Lima.
    await sembrarDistritos(
      ejecutar,
      conNombres({ "150121": "Miraflores", "150122": "Pueblo Libre" }),
    );
    assert.strictEqual(await vista("150121"), "Miraflores, Lima");
    assert.strictEqual(await vista("150122"), "Pueblo Libre, Lima");
    await sembrar();
    await sembrarDistritos(
      ejecutar,
      conNombres({ "150121": "Miraflores", "150122": "Nombre Nuevo" }),
    );
    assert.strictEqual(await vista("150122"), "Nombre Nuevo, Lima");
    await sembrar();
    assert.strictEqual((await cuenta("activo")).n, DISTRITOS.length);
  });

  it("RF-TAL-32: una lista vacía o cortada se niega y no desactiva nada", async () => {
    for (const distritos of [[], DISTRITOS.slice(0, 900)]) {
      let dijo = "";
      await sembrarDistritos(ejecutar, { ...LISTA_DE_DISTRITOS, distritos }).catch((e: Error) => {
        dijo = e.message;
      });
      assert.match(dijo, /dice traer 1893 distritos y trae/);
      assert.strictEqual((await cuenta("activo")).n, DISTRITOS.length);
    }
  });

  it("BD-18: un distrito que una migración dejó «eliminado» no vuelve con la siembra", async () => {
    await db.query(
      "update nucleo.division_territorial set estado = 'eliminado' where pais_codigo = $1 and codigo = '150121'",
      [PAIS],
    );
    await sembrar();
    assert.strictEqual((await cuenta("eliminado")).n, 1);
    assert.strictEqual((await cuenta("activo")).n, DISTRITOS.length - 1);
  });
});
