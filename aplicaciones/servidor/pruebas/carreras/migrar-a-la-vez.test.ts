// Revisión adversaria de R9 S4: dos migradores a la vez, y una migración que
// toma un candado mientras la aplicación consulta. Imagen de Supabase 17 con el
// «postgres» que no es superusuario; el contenedor se tira al terminar.
//
// Correr: cd aplicaciones/servidor && pnpm vitest run pruebas/carreras/revision-r9-migrar-a-la-vez.test.ts
import { leerCandado, type Migracion, migracionesDe, migrar } from "@coddvisor/base";
import { sembrarPeru } from "@coddvisor/pais-pe";
import postgres from "postgres";
import type { StartedTestContainer } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { abrirConexion, ejecutorDe } from "../../src/conexion-de-talento.ts";
import {
  arrancarSupabase,
  conPuertaAntesDeAplicar,
  nombreDespuesDe,
  puerta,
  sha,
} from "./a-la-vez-apoyo.ts";
import { conectar } from "./supabase.ts";

let contenedor: StartedTestContainer;
let conexion: string;
let dueno: postgres.Sql;
// Las migraciones inventadas: siempre después de la última real.
let carreraA: string;
let carreraB: string;
let carreraC: string;

beforeAll(async () => {
  const reales = await migracionesDe("talento-comunidad");
  carreraA = nombreDespuesDe(reales, 1, "carrera_a");
  carreraB = nombreDespuesDe(reales, 2, "carrera_b");
  carreraC = nombreDespuesDe(reales, 3, "carrera_c");
  const { contenedor: c, base } = await arrancarSupabase();
  contenedor = c;
  conexion = `postgres://postgres:postgres@${base}?sslmode=disable`;
  dueno = await conectar(`postgres://supabase_admin:postgres@${base}`);
}, 300_000);

afterAll(async () => {
  await dueno?.end();
  await contenedor?.stop();
});

const sintetica = (nombre: string, sql: string): Migracion => ({ nombre, sql });

/** Un migrador completo (como migrarTalento), con una puerta antes de aplicar y las migraciones que se le pasen. */
async function migrador(
  extra: readonly Migracion[],
  p: { llegar(): Promise<void> } | undefined,
  informar: (l: string) => void = () => {},
): Promise<string[]> {
  const sql = await abrirConexion({ conexion, ensayo: true });
  try {
    const base = ejecutorDe(sql);
    const migraciones = [...(await migracionesDe("talento-comunidad")), ...extra];
    const candado = {
      ...(await leerCandado("talento-comunidad")),
      ...Object.fromEntries(extra.map((m) => [m.nombre, sha(m.sql)])),
    };
    return await migrar({
      migraciones,
      candado,
      ejecutor: p ? conPuertaAntesDeAplicar(base, p) : base,
      sembrar: sembrarPeru,
      informar,
    });
  } finally {
    await sql.end();
  }
}

const mensaje = (r: PromiseSettledResult<unknown>) =>
  r.status === "rejected"
    ? String((r.reason as Error).message)
        .split("\n")
        .slice(0, 2)
        .join(" | ")
    : "ok";

describe("R9 S4: dos migradores a la vez", () => {
  it("base nueva: las dos corridas terminan bien y el registro queda completo", async () => {
    const todas = (await migracionesDe("talento-comunidad")).length;
    const p = puerta(2);
    const r = await Promise.allSettled([migrador([], p), migrador([], p)]);
    const [n] = await dueno.unsafe<{ n: number }[]>(
      "select count(*)::int as n from control.migracion_aplicada",
    );
    // Lo que SÍ se cumple: nada a medias.
    expect(n?.n).toBe(todas);
    // Lo que falla: la perdedora revienta en vez de ver que ya está al día.
    expect(r.map(mensaje), "ninguna de las dos debería fallar").toEqual(["ok", "ok"]);
  }, 400_000);

  it("base al día con una migración nueva: las dos terminan bien y la migración se aplica una vez", async () => {
    const preparar = sintetica(
      carreraA,
      "create schema carrera_prueba; create table carrera_prueba.hecho (n int not null);",
    );
    await migrador([preparar], undefined);
    const nueva = sintetica(carreraB, "insert into carrera_prueba.hecho (n) values (1);");
    const p = puerta(2);
    const r = await Promise.allSettled([
      migrador([preparar, nueva], p),
      migrador([preparar, nueva], p),
    ]);
    const [filas] = await dueno.unsafe<{ n: number }[]>(
      "select count(*)::int as n from carrera_prueba.hecho",
    );
    const [reg] = await dueno.unsafe<{ n: number }[]>(
      "select count(*)::int as n from control.migracion_aplicada where nombre = $1",
      [carreraB],
    );
    expect(filas?.n).toBe(1);
    expect(reg?.n).toBe(1);
    expect(r.map(mensaje), "ninguna de las dos debería fallar").toEqual(["ok", "ok"]);
  }, 200_000);
});

describe("R9 S4: una migración que espera un candado mientras la aplicación consulta", () => {
  it("la consulta de la caja no espera detrás de la migración más de unos segundos", async () => {
    const base = [
      sintetica(
        carreraA,
        "create schema carrera_prueba; create table carrera_prueba.hecho (n int not null);",
      ),
      sintetica(carreraB, "insert into carrera_prueba.hecho (n) values (1);"),
    ];
    const lenta = sintetica(carreraC, "alter table carrera_prueba.hecho add column x int;");
    // La aplicación: un informe largo que ya tiene la tabla abierta (ACCESS SHARE).
    const informe = postgres(
      `postgres://supabase_admin:postgres@${conexion.split("@")[1]?.split("?")[0]}`,
      { max: 1, onnotice: () => {} },
    );
    const caja = postgres(
      `postgres://supabase_admin:postgres@${conexion.split("@")[1]?.split("?")[0]}`,
      { max: 1, onnotice: () => {} },
    );
    let soltar: () => void = () => {};
    const suelto = new Promise<void>((r) => {
      soltar = r;
    });
    let abierto: () => void = () => {};
    const yaAbierto = new Promise<void>((r) => {
      abierto = r;
    });
    const largo = informe.begin(async (t) => {
      await t`select count(*) from carrera_prueba.hecho`;
      abierto();
      await suelto;
    });
    await yaAbierto;
    try {
      const comienzo = Date.now();
      const m = migrador([...base, lenta], undefined).then(
        () => "ok",
        (e: Error) => e.message,
      );
      // Espera a que la migración esté parada en el candado.
      for (let i = 0; i < 100; i++) {
        const [w] = await dueno.unsafe<{ n: number }[]>(
          "select count(*)::int as n from pg_stat_activity where wait_event_type = 'Lock' and query like '%carrera_c%'",
        );
        if ((w?.n ?? 0) > 0) break;
        await new Promise((r) => setTimeout(r, 100));
      }
      // La venta de la caja llega justo ahora.
      const t0 = Date.now();
      await caja`select 1 from carrera_prueba.hecho limit 1`;
      const esperoLaCaja = Date.now() - t0;
      const resultado = await m;
      console.log(
        `caja esperó ${esperoLaCaja} ms detrás de la migración; migración: ${resultado.split("\n")[0]}; total ${Date.now() - comienzo} ms`,
      );
      expect(resultado).toMatch(/lock timeout|tiempo de espera/i);
      expect(esperoLaCaja, "la caja no debería quedar encolada tanto tiempo").toBeLessThan(3000);
    } finally {
      soltar();
      await largo.catch(() => {});
      await informe.end();
      await caja.end();
    }
  }, 120_000);
});
