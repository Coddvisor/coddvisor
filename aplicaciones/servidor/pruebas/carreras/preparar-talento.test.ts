// RNF-PRO-05 y RNF-SEG-05 (R9, T41), en la imagen de Supabase de la base real
// (17.12) y con el «postgres» de la imagen, que no es superusuario: lo que
// PGlite no puede dar. Los roles de entrada entran de verdad, con la clave que
// el preparador puso, y el portero abre con la llave que guardó. Y dos
// corridas a la vez no duplican una invitación.
//
// La base es la de un contenedor que se tira al terminar: nada de esto toca una
// base real.
import { migracionesDe } from "@coddvisor/base";
import postgres from "postgres";
import { GenericContainer, type StartedTestContainer, Wait } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { abrirConexion, ejecutorDe } from "../../src/conexion-de-talento.ts";
import { migrarTalento } from "../../src/migrar-talento.ts";
import {
  prepararClaves,
  prepararCuentas,
  prepararRolesDeLosFlujos,
  ROLES_DE_ENTRADA,
  ROLES_DE_LOS_FLUJOS,
  SECRETO_DE_LA_LLAVE,
} from "../../src/preparar-talento.ts";
import { conectar, IMAGEN } from "./supabase.ts";

let contenedor: StartedTestContainer;
let conexion: string;
let dueno: postgres.Sql;

beforeAll(async () => {
  contenedor = await new GenericContainer(IMAGEN)
    .withEnvironment({ POSTGRES_PASSWORD: "postgres" })
    .withExposedPorts(5432)
    .withCommand(["postgres", "-c", "config_file=/etc/postgresql/postgresql.conf"])
    .withWaitStrategy(Wait.forLogMessage(/database system is ready to accept connections/, 2))
    .withStartupTimeout(180_000)
    .start();
  const base = `${contenedor.getHost()}:${contenedor.getMappedPort(5432)}/postgres`;
  conexion = `postgres://postgres:postgres@${base}?sslmode=disable`;
  dueno = await conectar(`postgres://supabase_admin:postgres@${base}`);
  await migrarTalento({ conexion, ensayo: true, soloMirar: false }, () => {});
  expect((await migracionesDe("talento-comunidad")).length).toBeGreaterThan(0);
}, 400_000);

afterAll(async () => {
  await dueno?.end();
  await contenedor?.stop();
});

/** Corre algo con el ejecutor de «postgres», el que migra, y cierra su conexión. */
async function conElQueMigra<T>(fn: (e: ReturnType<typeof ejecutorDe>) => Promise<T>): Promise<T> {
  const sql = await abrirConexion({ conexion, ensayo: true });
  try {
    return await fn(ejecutorDe(sql));
  } finally {
    await sql.end();
  }
}

const guardados: Record<string, string>[] = [];
const dicho: string[] = [];
const opciones = (modo: "crear" | "rotar") => ({
  modo,
  conexion,
  proyecto: undefined,
  cifrado: "require" as const,
  guardarSecretos: async (s: Record<string, string>) => {
    guardados.push(s);
  },
});
const ultimo = (nombre: string) =>
  [...guardados].reverse().find((g) => nombre in g)?.[nombre] ?? "";

describe("RNF-SEG-05: las claves de los roles de entrada, en la imagen de Supabase", () => {
  it("RNF-SEG-05: quien prepara no es superusuario, como en el proyecto de Talento", async () => {
    const [r] = await dueno`select rolsuper as super from pg_roles where rolname = 'postgres'`;
    expect(r?.super).toBe(false);
  });

  it("RNF-SEG-05: crea los roles y cada uno entra de verdad con su clave, y solo toma lo suyo", async () => {
    await conElQueMigra((e) => prepararClaves(e, opciones("crear"), (l) => dicho.push(l)));
    for (const { rol, toma, secreto } of ROLES_DE_ENTRADA) {
      const sql = postgres(ultimo(secreto), { prepare: false, max: 1, onnotice: () => {} });
      try {
        const [quien] = await sql`select current_user as u`;
        expect(quien?.u).toBe(rol);
        // Toma lo suyo...
        await sql.begin(async (tx) => {
          await tx.unsafe(`set local role ${toma}`);
          const [t] = await tx`select current_user as u`;
          expect(t?.u).toBe(toma);
        });
        // ...y no otra cosa: ni el dueño, ni el portero, ni el rol que migra.
        await expect(sql.unsafe("set role postgres")).rejects.toThrow();
        await expect(sql.unsafe("set role coddvisor_puertas_nucleo")).rejects.toThrow();
      } finally {
        await sql.end();
      }
    }
  });

  it("RNF-SEG-05: la llave guardada abre el portero como lo hace el servidor", async () => {
    const sql = postgres(ultimo("BASE_DE_DATOS_URL"), { prepare: false, max: 1 });
    try {
      const filas = await sql.begin(async (tx) => {
        await tx.unsafe("set local role coddvisor_app");
        return tx.unsafe("select portero.sistema_de_la_llave($1) as s", [
          ultimo(SECRETO_DE_LA_LLAVE),
        ]);
      });
      expect(filas[0]?.s).toBe("talento");
      await expect(
        sql.begin(async (tx) => {
          await tx.unsafe("set local role coddvisor_app");
          return tx.unsafe("select portero.sistema_de_la_llave($1)", ["otra-llave"]);
        }),
      ).rejects.toThrow(/llave del portero/);
    } finally {
      await sql.end();
    }
  });

  it("RNF-SEG-05: ninguna clave ni dirección sale en lo que dice la corrida", () => {
    const valores = guardados.flatMap((g) => Object.values(g));
    expect(valores.length).toBeGreaterThan(0);
    for (const l of dicho) {
      for (const v of valores) expect(l).not.toContain(v);
      expect(l).not.toMatch(/SCRAM-SHA-256|postgres(ql)?:\/\//);
    }
  });

  it("RNF-SEG-05: repetirlo no cambia nada: la clave de antes sigue entrando", async () => {
    const antes = guardados.length;
    const url = ultimo("BASE_DE_DATOS_URL");
    await conElQueMigra((e) => prepararClaves(e, opciones("crear"), () => {}));
    expect(guardados.length).toBe(antes);
    const sql = postgres(url, { prepare: false, max: 1 });
    try {
      const [q] = await sql`select current_user as u`;
      expect(q?.u).toBe("coddvisor_entrada_servidor");
    } finally {
      await sql.end();
    }
  });

  it("RNF-SEG-05: con claves nuevas, la de antes deja de entrar y la nueva entra", async () => {
    const vieja = ultimo("BASE_DE_DATOS_URL");
    await conElQueMigra((e) => prepararClaves(e, opciones("rotar"), () => {}));
    const nueva = ultimo("BASE_DE_DATOS_URL");
    expect(nueva).not.toBe(vieja);
    const conVieja = postgres(vieja, { prepare: false, max: 1, onnotice: () => {} });
    await expect(conVieja`select 1`).rejects.toThrow();
    await conVieja.end();
    const conNueva = postgres(nueva, { prepare: false, max: 1 });
    try {
      const [q] = await conNueva`select current_user as u`;
      expect(q?.u).toBe("coddvisor_entrada_servidor");
    } finally {
      await conNueva.end();
    }
  });
});

describe("RF-TAL-04: los roles de los flujos, en la imagen de Supabase", () => {
  it("RF-TAL-04: cada uno entra con la clave de su secreto, toma lo suyo y con otra no entra", async () => {
    const claves: Record<string, string> = {
      coddvisor_entrada_padron: "0123456789abcdef".repeat(4),
      coddvisor_entrada_vigia: "fedcba9876543210".repeat(4),
    };
    await conElQueMigra((e) => prepararRolesDeLosFlujos(e, claves, () => {}));
    for (const { rol, toma } of ROLES_DE_LOS_FLUJOS) {
      const clave = claves[rol] as string;
      const direccion = conexion.replace("postgres:postgres@", `${rol}:${clave}@`);
      const sql = postgres(direccion, { prepare: false, max: 1 });
      try {
        const filas = await sql.begin(async (tx) => {
          await tx.unsafe(`set local role ${toma}`);
          return tx.unsafe("select current_user as u");
        });
        expect(filas[0]?.u).toBe(toma);
      } finally {
        await sql.end();
      }
      const mala = postgres(direccion.replace(clave, "0".repeat(64)), {
        prepare: false,
        max: 1,
        onnotice: () => {},
      });
      await expect(mala`select 1`).rejects.toThrow(/password authentication failed/);
      await mala.end();
    }
  });
});

describe("RNF-PRO-05: las cuentas invitadas, en la imagen de Supabase", () => {
  it("RNF-PRO-05: dos corridas a la vez no duplican ninguna invitación", async () => {
    const lista = ["ana@example.com", "luis@example.com", "rosa@example.com"];
    await Promise.all(
      Array.from({ length: 4 }, () =>
        conElQueMigra((e) =>
          prepararCuentas(e, { invitadas: lista, cola: "rosa@example.com" }, () => {}),
        ),
      ),
    );
    const filas = await dueno.unsafe<{ correo: string; n: number }[]>(
      "select correo, count(*)::int as n from control.alta_permitida where correo in ('ana@example.com','luis@example.com','rosa@example.com') group by correo order by correo",
    );
    expect(filas.map((f) => [f.correo, f.n])).toEqual([
      ["ana@example.com", 1],
      ["luis@example.com", 1],
      ["rosa@example.com", 1],
    ]);
  });

  // Lo de arriba depende de cómo caigan las cuatro corridas. Aquí el orden va a la
  // fuerza: la corrida abre su transacción (y con ella su now()), espera el
  // candado, y la invitación se hace mientras espera.
  it("RNF-PRO-05: una corrida que esperó el candado no repite la invitación hecha mientras esperaba", async () => {
    const correo = "eva@example.com";
    const candado = "pg_catalog.hashtext('preparar-talento:cuentas')";
    const otra = await dueno.reserve();
    try {
      await otra.unsafe(`select pg_catalog.pg_advisory_lock(${candado})`);
      const corrida = conElQueMigra((e) => prepararCuentas(e, { invitadas: [correo] }, () => {}));
      await expect
        .poll(
          async () =>
            (
              await otra.unsafe<{ n: number }[]>(
                "select count(*)::int as n from pg_catalog.pg_locks where locktype = 'advisory' and not granted",
              )
            )[0]?.n,
          { timeout: 30_000 },
        )
        .toBe(1);
      await otra.unsafe(
        `insert into control.alta_permitida (id, correo, vigente_desde)
         select nucleo.uuid_nuevo(), '${correo}', pg_catalog.clock_timestamp()`,
      );
      await otra.unsafe(`select pg_catalog.pg_advisory_unlock(${candado})`);
      await corrida;
    } finally {
      otra.release();
    }
    const [fila] = await dueno.unsafe<{ n: number }[]>(
      `select count(*)::int as n from control.alta_permitida where correo = '${correo}'`,
    );
    expect(fila?.n).toBe(1);
  });
});
