// RNF-SEG-01 por el servidor, sobre PostgreSQL 17 de verdad en Docker
// (Testcontainers), con un rol que no es superusuario: la seguridad por fila
// corre como en la base real. No cuenta como cumplido para abrir Talento hasta
// correr en un proyecto real (plan de la ola 5, sección 2).
import { createHash } from "node:crypto";
import { aplicarMigraciones, listarMigraciones } from "@coddvisor/base";
import { MIGRADOR, sqlDelMigrador } from "@coddvisor/base/pruebas";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.ts";
import { type Conexion, conexionPostgres } from "../src/conexion.ts";
import { entornoDePrueba, Navegador, negocioDePrueba, perfil, permitirAlta } from "./apoyo.ts";
import { migrarComoPostgres } from "./carreras/supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./carreras/talento-en-supabase.ts";
import { avisoVisible, negocio, personaConPerfil, postulada } from "./postulaciones-apoyo.ts";

const IMAGEN = "postgres:17.12";

let contenedor: StartedPostgreSqlContainer;
let dueno: postgres.Sql;
let conexion: Conexion;
let google: GoogleFalso;
let app: ReturnType<typeof crearApp>;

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
  await aplicarMigraciones((sql) => migrar.unsafe(sql), await listarMigraciones(), MIGRADOR);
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

describe("RNF-SEG-01: un negocio nunca ve datos de otro", () => {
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
const R11 = "20261216090000_puerta_del_negocio.sql";

describe("RNF-SEG-01: la puerta del negocio, en la imagen de Supabase (R11 de Talento)", () => {
  let t: TalentoEnSupabase;
  let todas: Awaited<ReturnType<typeof listarMigraciones>>;
  beforeAll(async () => {
    todas = await listarMigraciones();
    expect(todas.some((m) => m.nombre === R11)).toBe(true);
    t = await talentoEnSupabase(
      google,
      todas.filter((m) => m.nombre < R11),
    );
  }, 300_000);
  afterAll(async () => {
    await t?.cerrar();
  });

  it("RNF-SEG-01: la puerta sin filtro de A no entrega lo de B (antes de R11 sí), y la aplicación no recibe 42501 en su lectura de siempre", async () => {
    // El servidor de hoy lee de la sesión dos columnas que la base de antes de
    // R11 no tiene (las de 20261222090000_acceso_al_sistema.sql). Se ponen solo
    // mientras ese servidor prepara los datos, con lo que la migración les da a
    // las sesiones de antes, y se quitan antes de migrar: la migración las trae.
    await t.dueno(
      "alter table control.sesion add column sistema_codigo text not null default 'talento', add column ultimo_uso_en timestamptz",
    );
    const a = await negocio(t);
    const avisoA = await avisoVisible(t, a);
    const b = await negocio(t);
    const avisoB = await avisoVisible(t, b);
    const deA = await postulada(t, await personaConPerfil(t), avisoA);
    const quienPostulaAB = await personaConPerfil(t);
    const deB = await postulada(t, quienPostulaAB, avisoB);
    // Una puerta como las de verdad, de coddvisor_puertas_empleo, que abre la
    // puerta firmada y no filtra por negocio. Con el search_path vacío, el que
    // pedía preparar_puerta en esta base, migrada solo hasta antes de R11; la
    // migración 20261223090000 la pasa después a pg_catalog, pg_temp.
    await t.dueno(`
      create function empleo.prueba_sin_filtro() returns setof uuid language plpgsql security definer
      set search_path = '' as $$
      begin
        perform nucleo.abrir_puerta('empleo.prueba_sin_filtro');
        return query select p.id from empleo.postulacion p;
        perform nucleo.cerrar_puerta();
      end $$`);
    await t.dueno("select nucleo.preparar_puerta('empleo.prueba_sin_filtro()')");
    await t.dueno("grant execute on function empleo.prueba_sin_filtro() to coddvisor_app");
    // La llama la aplicación con A abierto por el portero, como el servidor.
    const veA = async () => {
      const sql = postgres(`postgres://prueba_servidor:prueba@${t.b.base}`, {
        prepare: false,
        max: 1,
        onnotice: () => {},
      });
      try {
        return (await sql.begin(async (tx) => {
          await tx.unsafe("set local role coddvisor_app");
          await tx.unsafe("select portero.abrir_negocio($1, $2, $3)", [
            t.entorno.PORTERO_LLAVE,
            a.cuenta,
            a.negocioId,
          ]);
          return (
            await tx.unsafe<{ id: string }[]>("select x as id from empleo.prueba_sin_filtro() x")
          ).map((f) => f.id);
        })) as string[];
      } finally {
        await sql.end();
      }
    };
    // Control de la prueba: antes de R11, la puerta de A entregaba lo de B.
    expect(await veA()).toEqual(expect.arrayContaining([deA, deB]));
    await t.dueno(
      "alter table control.sesion drop column sistema_codigo, drop column ultimo_uso_en",
    );

    await migrarComoPostgres(
      t.b.base,
      todas.filter((m) => m.nombre >= R11),
    );
    const despues = await veA();
    expect(despues).toContain(deA);
    expect(despues).not.toContain(deB);

    // Las lecturas de siempre, por el servidor: la persona ve lo suyo y el
    // negocio, lo de su aviso. Ninguna recibe 42501 por las políticas nuevas.
    const mias = await quienPostulaAB.n.pedir("/api/talento/mis-postulaciones?pais=PE");
    const textoMias = await mias.text();
    expect(mias.status, textoMias).toBe(200);
    expect(textoMias).toContain(deB);
    const delAviso = await a.n.pedir(`/api/talento/negocio/avisos/${avisoA}/postulaciones`);
    const textoDelAviso = await delAviso.text();
    expect(delAviso.status, textoDelAviso).toBe(200);
    expect(textoDelAviso).toContain(deA);
    expect(textoDelAviso).not.toContain(deB);
  });
});
