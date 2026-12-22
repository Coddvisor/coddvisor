// RNF-SEG-01 por el servidor, sobre PostgreSQL 17 de verdad en Docker
// (Testcontainers), con un rol que no es superusuario: la seguridad por fila
// corre como en la base real. No cuenta como cumplido para abrir Talento hasta
// correr en un proyecto real (plan de la ola 5, sección 2).
//
// R9, T46: la misma comprobación contra la base de Talento. Se ensaya siempre en
// la imagen de Supabase; con BASE_REAL_DE_TALENTO=ensayo o =real (el flujo
// aislamiento-talento.yml) corre solo ella, contra la base que diga
// TALENTO_MIGRAR_CONEXION.
import { createHash } from "node:crypto";
import { aplicarMigraciones, migracionesDe } from "@coddvisor/base";
import { MIGRADOR, sqlDelMigrador } from "@coddvisor/base/pruebas";
import {
  avisoVisible,
  equipo,
  LLAVE,
  negocioNuevo,
  personaConPerfil,
  postularComo,
  sembrarTalento,
} from "@coddvisor/base/pruebas/talento";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.ts";
import { type Conexion, conexionPostgres } from "../src/conexion.ts";
import { conexionDeTalento } from "../src/conexion-de-talento.ts";
import { comprobarAislamiento, contraQueBase } from "./aislamiento-en-talento.ts";
import {
  entornoDePrueba,
  IDENTIFICADORES_DE_PRUEBA,
  Navegador,
  negocioDePrueba,
  perfil,
  permitirAlta,
} from "./apoyo.ts";
import { type BaseComoPglite, baseComoPglite } from "./carreras/base-como-pglite.ts";
import { type BaseDeSupabase, baseDeSupabase, migrarComoPostgres } from "./carreras/supabase.ts";

const IMAGEN = "postgres:17.12";

// Vacío: las pruebas de siempre. Con un modo, solo la de la base de Talento.
const contra = contraQueBase(process.env);

let contenedor: StartedPostgreSqlContainer;
let dueno: postgres.Sql;
let conexion: Conexion;
let google: GoogleFalso;
let app: ReturnType<typeof crearApp>;

async function duenaDeUnNegocio(nombre: string) {
  const p = perfil();
  await permitirAlta((q, v) => dueno.unsafe(q, v as never[]), p.email);
  const n = new Navegador(app);
  await n.entrar(google, p);
  const r = await n.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioDePrueba(crypto.randomUUID(), nombre)),
  });
  expect(r.status).toBe(201);
  const { negocioId } = (await r.json()) as { negocioId: string };
  return { n, negocioId };
}

describe.skipIf(contra)("RNF-SEG-01: un negocio nunca ve datos de otro", () => {
  beforeAll(async () => {
    google = await iniciarGoogleFalso();
    vi.stubGlobal("fetch", google.fetch);
    contenedor = await new PostgreSqlContainer(IMAGEN).start();
    dueno = postgres(contenedor.getConnectionUri(), { prepare: false, onnotice: () => {} });
    // Quien migra, como el «postgres» de Supabase: sin superusuario.
    await dueno.unsafe(sqlDelMigrador("test"));
    const migrar = postgres(contenedor.getConnectionUri(), {
      prepare: false,
      max: 1,
      onnotice: () => {},
    });
    await aplicarMigraciones(
      (sql) => migrar.unsafe(sql),
      await migracionesDe("talento-comunidad"),
      MIGRADOR,
    );
    await migrar.end();
    const entorno = entornoDePrueba();
    await dueno.unsafe("select portero.poner_llave($1)", [
      createHash("sha256").update(entorno.PORTERO_LLAVE).digest("hex"),
    ]);
    // El servidor entra con un rol propio, sin superusuario, que solo puede
    // tomar el rol de la aplicación.
    await dueno.unsafe(
      "create role prueba_servidor login password 'prueba' nosuperuser nobypassrls; grant coddvisor_app to prueba_servidor",
    );
    // Better Auth entra con su propia credencial, que hereda su rol.
    await dueno.unsafe(
      "create role prueba_autenticacion login password 'prueba' nosuperuser nobypassrls inherit; grant coddvisor_autenticacion to prueba_autenticacion",
    );
    const url = new URL(contenedor.getConnectionUri());
    url.username = "prueba_servidor";
    url.password = "prueba";
    const urlAutenticacion = new URL(url);
    urlAutenticacion.username = "prueba_autenticacion";
    conexion = await conexionPostgres(url.toString(), urlAutenticacion.toString());
    app = crearApp({
      identificadores: IDENTIFICADORES_DE_PRUEBA,
      entorno: {
        ...entorno,
        BASE_DE_DATOS_URL: url.toString(),
        BASE_DE_DATOS_URL_AUTENTICACION: urlAutenticacion.toString(),
      },
      conexion,
    });
  });

  afterAll(async () => {
    vi.unstubAllGlobals();
    await conexion?.cerrar();
    await dueno?.end();
    await contenedor?.stop();
    await google?.cerrar();
  });

  it("RNF-SEG-01: dos negocios por el servidor no se ven entre sí", async () => {
    const a = await duenaDeUnNegocio("Negocio A");
    const b = await duenaDeUnNegocio("Negocio B");
    // Cada una ve solo el suyo.
    const deA = (await (await a.n.pedir("/api/negocio")).json()) as { id: string; nombre: string };
    const deB = (await (await b.n.pedir("/api/negocio")).json()) as { id: string; nombre: string };
    expect(deA).toMatchObject({ id: a.negocioId, nombre: "Negocio A" });
    expect(deB).toMatchObject({ id: b.negocioId, nombre: "Negocio B" });
    // Pedir el de la otra responde 404, igual que uno que no existe.
    for (const [quien, ajeno] of [
      [a.n, b.negocioId],
      [b.n, a.negocioId],
      [a.n, crypto.randomUUID()],
    ] as const) {
      const r = await quien.pedir("/api/sesion/negocio", {
        method: "POST",
        body: JSON.stringify({ negocioId: ajeno }),
      });
      expect(r.status).toBe(404);
    }
    // Y sigue viendo solo el suyo.
    expect(((await (await a.n.pedir("/api/negocio")).json()) as { id: string }).id).toBe(
      a.negocioId,
    );
    // El rol del servidor, sin negocio abierto, no ve ninguna fila.
    const vacio = await conexion.enTransaccion((tx) =>
      tx.consultar<{ n: string }>(
        "select (select count(*) from nucleo.tenant) + (select count(*) from nucleo.empresa) + (select count(*) from identidad.membresia) as n",
      ),
    );
    expect(Number(vacio[0]?.n)).toBe(0);
  });
});

// R11 de Talento, en la imagen de Supabase (la de la base real), migrada por
// su «postgres», que se salta la seguridad por fila como allá. La base nace
// sin la migración de R11 para ver el hueco que cierra; después se aplica.
// Los datos se arman solo con SQL, con las ayudas de la base: el servidor de
// hoy lee los nombres de columna de hoy, que una base de antes de R11 no tiene
// (BD-08, R10). Las lecturas de después son las mismas puertas que llaman las
// rutas, con el rol y el portero del servidor.
const R11 = "20261216090000_puerta_del_negocio.sql";

describe.skipIf(contra)(
  "RNF-SEG-01: la puerta del negocio, en la imagen de Supabase (R11 de Talento)",
  () => {
    let b: BaseDeSupabase;
    let base: BaseComoPglite;
    let todas: Awaited<ReturnType<typeof migracionesDe>>;
    beforeAll(async () => {
      todas = await migracionesDe("talento-comunidad");
      expect(todas.some((m) => m.nombre === R11)).toBe(true);
      b = await baseDeSupabase(
        entornoDePrueba(),
        undefined,
        todas.filter((m) => m.nombre < R11),
      );
      base = baseComoPglite(b.base);
      await sembrarTalento(base.db);
    }, 300_000);
    afterAll(async () => {
      await base?.cerrar();
      await b?.dueno.end();
      await b?.contenedor.stop();
    });

    /** Lo que hace una ruta: el rol de la aplicación, el portero abre y llama a la puerta. */
    const comoLaApp = async <T>(
      abrir: string,
      deQuien: unknown[],
      puerta: string,
      datos: unknown[] = [],
    ): Promise<T[]> => {
      const sql = postgres(`postgres://prueba_servidor:prueba@${b.base}`, {
        prepare: false,
        max: 1,
        onnotice: () => {},
      });
      try {
        return (await sql.begin(async (tx) => {
          await tx.unsafe("set local role coddvisor_app");
          await tx.unsafe(abrir, deQuien as never[]);
          return [...(await tx.unsafe(puerta, datos as never[]))];
        })) as T[];
      } finally {
        await sql.end();
      }
    };

    it("RNF-SEG-01: la puerta sin filtro de A no entrega lo de B (antes de R11 sí), y las lecturas de siempre no reciben 42501", async () => {
      const { db } = base;
      const revisor = await equipo(db);
      const a = await negocioNuevo(db);
      const avisoA = await avisoVisible(db, a, revisor);
      const otro = await negocioNuevo(db);
      const avisoB = await avisoVisible(db, otro, revisor);
      const deA = await postularComo(db, await personaConPerfil(db), avisoA);
      const quienPostulaAB = await personaConPerfil(db);
      const deB = await postularComo(db, quienPostulaAB, avisoB);
      // Una puerta como las de verdad, de coddvisor_puertas_empleo, que abre la
      // puerta firmada y no filtra por negocio. Con el search_path vacío, el que
      // pedía preparar_puerta en esta base, migrada solo hasta antes de R11; la
      // migración 20261223090000 la pasa después a pg_catalog, pg_temp.
      await b.dueno.unsafe(`
      create function empleo.prueba_sin_filtro() returns setof uuid language plpgsql security definer
      set search_path = '' as $$
      begin
        perform nucleo.abrir_puerta('empleo.prueba_sin_filtro');
        return query select p.id from empleo.postulacion p;
        perform nucleo.cerrar_puerta();
      end $$`);
      await b.dueno.unsafe("select nucleo.preparar_puerta('empleo.prueba_sin_filtro()')");
      await b.dueno.unsafe("grant execute on function empleo.prueba_sin_filtro() to coddvisor_app");
      // La llama la aplicación con A abierto por el portero, como el servidor.
      const veA = async () =>
        (
          await comoLaApp<{ id: string }>(
            "select portero.abrir_negocio($1, $2, $3)",
            [LLAVE, a.cuenta, a.negocio],
            "select x as id from empleo.prueba_sin_filtro() x",
          )
        ).map((f) => f.id);
      // Control de la prueba: antes de R11, la puerta de A entregaba lo de B.
      expect(await veA()).toEqual(expect.arrayContaining([deA, deB]));

      await migrarComoPostgres(
        b.base,
        todas.filter((m) => m.nombre >= R11),
      );
      const despues = await veA();
      expect(despues).toContain(deA);
      expect(despues).not.toContain(deB);

      // Las lecturas de siempre, con las puertas de las rutas: la persona ve lo
      // suyo y el negocio, lo de su aviso. Ninguna recibe 42501 por las políticas nuevas.
      const mias = await comoLaApp<{ id: string }>(
        "select portero.abrir_persona($1, $2)",
        [LLAVE, quienPostulaAB],
        "select * from empleo.mis_postulaciones(null, 50)",
      );
      expect(mias.map((f) => f.id)).toContain(deB);
      const delAviso = (
        await comoLaApp<{ id: string }>(
          "select portero.abrir_negocio($1, $2, $3)",
          [LLAVE, a.cuenta, a.negocio],
          "select * from empleo.postulaciones_del_aviso($1, null, 50)",
          [avisoA],
        )
      ).map((f) => f.id);
      expect(delAviso).toContain(deA);
      expect(delAviso).not.toContain(deB);
    });
  },
);

/** Las filas de cada tabla de la base, mirando como su superusuario. */
async function filasPorTabla(como: postgres.Sql): Promise<Record<string, number>> {
  const tablas = await como.unsafe<{ t: string }[]>(
    `select format('%I.%I', n.nspname, c.relname) as t
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where c.relkind = 'r' and n.nspname not in ('pg_catalog', 'information_schema')
      order by 1`,
  );
  const filas: Record<string, number> = {};
  for (const { t } of tablas) {
    const [r] = await como.unsafe<{ n: string }[]>(`select count(*) as n from ${t}`);
    filas[t] = Number(r?.n);
  }
  return filas;
}

/** Si quien prepara puede ponerse el papel de la aplicación: después de comprobar, no. */
const puedeSerLaApp = async (como: postgres.Sql) =>
  (
    await como.unsafe<{ si: boolean }[]>(
      "select pg_has_role('postgres', 'coddvisor_app', 'set') as si",
    )
  )[0]?.si;

/** Dos negocios que sí quedan escritos, como los del equipo en la base real. */
async function dosNegociosDeVerdad(base: string) {
  const b = baseComoPglite(base);
  try {
    await sembrarTalento(b.db);
    await negocioNuevo(b.db);
    await negocioNuevo(b.db);
    // La llave de las ayudas se retira: la comprobación pone la suya.
    await b.db.exec("alter table control.llave_del_portero disable trigger all");
    await b.db.query("delete from control.llave_del_portero where resumen = $1", [
      createHash("sha256").update(LLAVE).digest("hex"),
    ]);
    await b.db.exec("alter table control.llave_del_portero enable trigger all");
  } finally {
    await b.cerrar();
  }
}

describe.skipIf(contra)(
  "RNF-SEG-01: el aislamiento contra la base de Talento, ensayado (R9, T46)",
  () => {
    let b: BaseDeSupabase;
    let ensayo: { conexion: string; ensayo: true };
    beforeAll(async () => {
      b = await baseDeSupabase(entornoDePrueba());
      ensayo = { conexion: `postgres://postgres:postgres@${b.base}?sslmode=disable`, ensayo: true };
    }, 300_000);
    afterAll(async () => {
      await b?.dueno.end();
      await b?.contenedor.stop();
    });

    it("RNF-SEG-01: sin negocios reales pasa, y no deja ninguna fila ni ningún permiso", async () => {
      const antes = await filasPorTabla(b.dueno);
      const r = await comprobarAislamiento(ensayo);
      expect(r.negociosReales).toBe(0);
      expect(r.tablas).toBeGreaterThanOrEqual(10);
      expect(await filasPorTabla(b.dueno)).toEqual(antes);
      expect(await puedeSerLaApp(b.dueno)).toBe(false);
    }, 120_000);

    it("RNF-SEG-01: con dos negocios reales, los mira solo leyendo y no escribe nada", async () => {
      await dosNegociosDeVerdad(b.base);
      const antes = await filasPorTabla(b.dueno);
      const r = await comprobarAislamiento(ensayo);
      expect(r.negociosReales).toBe(2);
      expect(await filasPorTabla(b.dueno)).toEqual(antes);
    }, 120_000);

    it("RNF-SEG-01: una fuga que solo se da con un negocio real abierto también se nota", async () => {
      const reales = await b.dueno.unsafe<{ id: string }[]>("select id from nucleo.tenant");
      expect(reales.length).toBeGreaterThanOrEqual(2);
      const lista = reales.map((f) => `'${f.id}'`).join(", ");
      await b.dueno.unsafe(
        `create policy de_mas on identidad.membresia for select to coddvisor_app
           using (nucleo.tenant_actual() in (${lista}))`,
      );
      try {
        await expect(comprobarAislamiento(ensayo)).rejects.toThrow("Con un negocio real abierto");
      } finally {
        await b.dueno.unsafe("drop policy de_mas on identidad.membresia");
      }
    }, 120_000);

    it("RNF-SEG-01: con una fuga puesta a propósito, falla, nombra la tabla y no deja nada", async () => {
      const antes = await filasPorTabla(b.dueno);
      await b.dueno.unsafe("alter table empleo.aviso disable row level security");
      try {
        const falla = await comprobarAislamiento(ensayo).then(
          () => undefined,
          (e: Error) => e,
        );
        expect(falla?.message).toMatch(/empleo\.aviso/);
        // El registro de la corrida es público: el error no arrastra consultas ni valores.
        expect(Object.keys(falla ?? {})).toEqual([]);
      } finally {
        await b.dueno.unsafe("alter table empleo.aviso enable row level security");
      }
      expect(await filasPorTabla(b.dueno)).toEqual(antes);
      expect(await puedeSerLaApp(b.dueno)).toBe(false);
    }, 120_000);
  },
);

describe.runIf(contra)("RNF-SEG-01: la base de Talento (R9, T46)", () => {
  it("RNF-SEG-01: ningún negocio ve lo de otro, y no queda ninguna fila escrita", async () => {
    const ensayo = contra === "ensayo";
    const r = await comprobarAislamiento({
      conexion: conexionDeTalento(process.env, ensayo),
      ensayo,
    });
    // Solo cuentas: el registro de la corrida es público.
    console.log(
      `AISLAMIENTO COMPROBADO: ${r.tablas} tablas de un negocio y ${r.negociosReales} negocios reales.`,
    );
    if (r.negociosReales === 0)
      console.log(
        "AISLAMIENTO PENDIENTE: no hay ningún negocio real; se probó solo con los inventados.",
      );
    if (r.negociosReales === 1)
      console.log(
        "AISLAMIENTO PENDIENTE: falta un segundo negocio real para la prueba entre transacciones.",
      );
    // La siembra son unas 800 sentencias en una transacción: desde GitHub hasta
    // la base, con su ida y vuelta cada una, son minutos.
  }, 900_000);
});
