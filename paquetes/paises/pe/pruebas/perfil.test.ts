// RF-TAL-53 y RF-TAL-30 (R45, T4): las listas del perfil y los requisitos del
// Perú, y cómo llegan a la base.
import { baseMigrada } from "@coddvisor/base/pruebas";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import cv from "../cv.json" with { type: "json" };
import {
  LISTAS_DEL_PERFIL,
  PAIS,
  REQUISITOS,
  type Requisito,
  sembrarPerfilPeru,
  sembrarPeru,
} from "../publico.ts";

type Opciones = { codigo: string; texto: string }[];
const delCv = (l: Opciones) => l.map((o) => [o.codigo, o.texto]);

describe("RF-TAL-53: las listas del perfil del Perú", () => {
  it("RF-TAL-53: los estudios, los tiempos y los horarios son los del CV, con sus códigos y sus palabras", () => {
    assert.deepEqual(LISTAS_DEL_PERFIL.estudios, delCv(cv.estudios) as never);
    assert.deepEqual(LISTAS_DEL_PERFIL.tiempo, delCv(cv.tiempos) as never);
    assert.deepEqual(LISTAS_DEL_PERFIL.horario, delCv(cv.horarios) as never);
  });

  it("RF-TAL-53: están las seis listas, y ninguna repite un código ni un nombre", () => {
    assert.sameMembers(Object.keys(LISTAS_DEL_PERFIL), [
      "estudios",
      "anios_de_experiencia",
      "tiempo",
      "tipo_de_negocio",
      "horario",
      "jornada",
    ]);
    for (const [lista, opciones] of Object.entries(LISTAS_DEL_PERFIL)) {
      assert.isNotEmpty(opciones, lista);
      for (const i of [0, 1] as const)
        assert.lengthOf(new Set(opciones.map((o) => o[i])), opciones.length, lista);
    }
    // El código que la base reconoce: con él, los trabajos anteriores no viajan.
    assert.strictEqual(LISTAS_DEL_PERFIL.anios_de_experiencia?.[0]?.[0], "sin_experiencia");
  });
});

describe("RF-TAL-30: la lista de requisitos del Perú", () => {
  const deOficio = (o: string, l: readonly Requisito[] = REQUISITOS) =>
    l.filter((r) => r.oficios.length === 0 || r.oficios.includes(o));

  it("RF-TAL-30: 32 requisitos sin códigos ni nombres repetidos, y de 7 a 9 en cada oficio", () => {
    assert.lengthOf(REQUISITOS, 32);
    for (const que of ["codigo", "nombre"] as const)
      assert.lengthOf(new Set(REQUISITOS.map((r) => r[que])), REQUISITOS.length, que);
    const oficios = Object.keys(cv.nombres);
    assert.includeMembers(oficios, [...new Set(REQUISITOS.flatMap((r) => r.oficios))]);
    for (const o of oficios.filter((x) => x !== "otro")) {
      assert.isAtLeast(deOficio(o).length, 7, o);
      assert.isAtMost(deOficio(o).length, 9, o);
    }
    assert.lengthOf(deOficio("otro"), 4);
  });

  it("RF-TAL-30: ninguno habla de edad, sexo, aspecto, salud, familia ni dónde vive (Ley 26772)", () => {
    for (const r of REQUISITOS)
      assert.notMatch(
        `${r.nombre} ${r.dejaFuera}`.toLowerCase(),
        /edad| años|joven|mujer|hombre|señorita|presencia|embaraz|hijos|discapacidad|peso|vive|solter|casad|religi/,
        r.codigo,
      );
  });

  it("RF-TAL-53: al perfil no van los productos de un local que no se nombra ni los días que ya dicen los horarios", () => {
    assert.sameMembers(
      REQUISITOS.filter((r) => !r.vaEnElPerfil).map((r) => r.codigo),
      ["conocer_los_productos", "fines_de_semana"],
    );
  });
});

describe("RF-TAL-53 y RF-TAL-30: la siembra", () => {
  let db: Awaited<ReturnType<typeof baseMigrada>>;
  const ejecutar = (sql: string, params: readonly unknown[]) => db.query(sql, [...params]);
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarPeru(ejecutar);
  });
  afterAll(async () => {
    await db?.close();
  });
  /** Todo lo sembrado, con la fila física: si repetir reescribiera una fila, cambiaría. */
  const foto = async () =>
    (
      await db.query<{ t: string }>(`
        select 'o' || lista || codigo || nombre || orden || estado || ctid::text as t from empleo.opcion_de_perfil
        union all select 'r' || codigo || nombre || orden || estado || ctid::text from empleo.requisito
        union all select 'd' || requisito_codigo || oficio_codigo || estado || ctid::text from empleo.requisito_de_oficio
        order by 1`)
    ).rows.map((f) => f.t);
  const estado = async (tabla: string, codigo: string) =>
    (
      await db.query<{ e: string }>(
        `select estado as e from empleo.${tabla} where pais_codigo = $1 and codigo = $2`,
        [PAIS, codigo],
      )
    ).rows[0]?.e;

  it("RF-TAL-53: llegan todas las opciones y todos los requisitos, y repetirla no reescribe ninguna fila", async () => {
    const antes = await foto();
    const cuantas = Object.values(LISTAS_DEL_PERFIL).flat().length;
    const deOficios = REQUISITOS.flatMap((r) => r.oficios).length;
    assert.lengthOf(antes, cuantas + REQUISITOS.length + deOficios);
    await sembrarPerfilPeru(ejecutar);
    assert.deepEqual(await foto(), antes);
  });

  it("RF-TAL-53: lo que sale de la lista queda inactivo, nunca borrado, y si vuelve, activo", async () => {
    const listas = {
      ...LISTAS_DEL_PERFIL,
      jornada: (LISTAS_DEL_PERFIL.jornada ?? []).filter(([c]) => c !== "por_turnos"),
    };
    await sembrarPerfilPeru(
      ejecutar,
      listas,
      REQUISITOS.filter((r) => r.codigo !== "servir_mesas"),
    );
    assert.strictEqual(await estado("opcion_de_perfil", "por_turnos"), "inactivo");
    assert.strictEqual(await estado("requisito", "servir_mesas"), "inactivo");
    const activos = await db.query(
      "select 1 from empleo.requisito_de_oficio where requisito_codigo = 'servir_mesas' and estado = 'activo'",
    );
    assert.lengthOf(activos.rows, 0);
    await sembrarPerfilPeru(ejecutar);
    assert.strictEqual(await estado("opcion_de_perfil", "por_turnos"), "activo");
    assert.strictEqual(await estado("requisito", "servir_mesas"), "activo");
  });

  it("RF-TAL-53: una lista vacía, o que no llega, se niega y no apaga nada", async () => {
    const antes = await foto();
    for (const [l, r] of [
      [{ ...LISTAS_DEL_PERFIL, horario: [] }, REQUISITOS],
      [LISTAS_DEL_PERFIL, []],
      [{}, REQUISITOS],
    ] as const) {
      const error = await sembrarPerfilPeru(ejecutar, l, r).then(
        () => null,
        (e: Error) => e,
      );
      assert.match(error?.message ?? "", /vacía/);
    }
    assert.deepEqual(await foto(), antes);
  });

  it("RF-TAL-53: los oficios de los requisitos son los del catálogo de la base", async () => {
    const { rows } = await db.query<{ codigo: string }>("select codigo from empleo.oficio");
    assert.includeMembers(
      rows.map((f) => f.codigo),
      [...new Set(REQUISITOS.flatMap((r) => r.oficios))],
    );
  });
});
