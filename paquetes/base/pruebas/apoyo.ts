// Lo que comparten las pruebas de la base. PGlite corre como superusuario y se
// salta la seguridad por fila: toda prueba de permisos o de aislamiento pasa
// por comoRol(), que cambia a un rol de la aplicación dentro de la transacción.
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { aplicarMigraciones, type Base, migracionesDe } from "../publico.ts";

/** El retiro de Talento, el primer archivo de migraciones-gestion/ (plan del paso 7, D1). */
export { RETIRO } from "./retiro.ts";

/**
 * El rol que aplica las migraciones en las pruebas. Como el «postgres» de
 * Supabase, no es superusuario y se salta la seguridad por fila: así una puerta
 * que quedara a su nombre se la saltaría también, como en la base real (BD-14).
 */
export const MIGRADOR = "prueba_migrador";

/**
 * El único lugar que crea una base de prueba en PGlite, vacía o desde una
 * copia guardada. Carga las extensiones que la base real tiene disponibles
 * (btree_gist, en Supabase), para que ninguna prueba arme su base de otra forma.
 */
export async function baseVacia(copia?: Blob): Promise<PGlite> {
  return PGlite.create({ extensions: { btree_gist }, ...(copia ? { loadDataDir: copia } : {}) });
}

/**
 * Lo que crea el rol que migra, en PGlite o en Testcontainers: con los
 * permisos del «postgres» de Supabase que importan aquí (crea roles, se salta
 * la seguridad por fila, no es superusuario y es el dueño de la base, así que
 * le quita TEMPORARY a PUBLIC; BD-05). Las carreras, en la imagen de
 * Supabase, migran con su propio «postgres». `base` es la base donde puede
 * crear esquemas.
 */
export function sqlDelMigrador(base: string): string {
  return `create role ${MIGRADOR} login createrole nosuperuser bypassrls; alter database ${base} owner to ${MIGRADOR};`;
}

/**
 * Una base nueva con todas las migraciones aplicadas por un rol sin superusuario.
 *
 * Migrar en cada archivo de prueba pesaba: con varios paquetes a la vez, la
 * máquina se saturaba y las pruebas pasaban de 30 s. Por eso la primera llamada
 * migra y guarda la base en una carpeta temporal, y las demás la cargan (unas
 * seis veces más rápido). La copia se reconoce por una huella de las
 * migraciones, de cómo se aplican, de la versión de PGlite y del día UTC: si
 * cambia cualquiera, se migra de nuevo. plantilla.test.ts exige que la copia
 * sea la misma base que migrar de cero, en cada base.
 *
 * `base` es la base que se arma (plan del paso 7, D6): la pública,
 * coddvisor-talento-comunidad, si no se dice otra, o la del ERP, gestion, cada
 * una con sus migraciones y su copia. `carpeta` es donde se guardan las copias;
 * solo una prueba que necesita empezar sin copias la cambia.
 */
export async function baseMigrada(
  base: Base = "talento-comunidad",
  carpeta = join(tmpdir(), "coddvisor-pruebas"),
): Promise<PGlite> {
  const migraciones = await migracionesDe(base);
  const archivo = join(carpeta, `base-${base}-${await huella(migraciones)}.tar.gz`);
  const guardada = await readFile(archivo).catch(() => null);
  if (guardada) return baseVacia(new Blob([guardada]));

  const db = await baseVacia();
  await crearMigrador(db);
  await aplicarMigraciones((sql) => db.exec(sql), migraciones, MIGRADOR);
  const copia = Buffer.from(await (await db.dumpDataDir("gzip")).arrayBuffer());
  await mkdir(carpeta, { recursive: true });
  // Otro archivo puede estar guardando la misma copia: se escribe aparte y se
  // renombra, así nadie lee una copia a medias.
  const temporal = `${archivo}.${process.pid}.${Date.now()}`;
  await writeFile(temporal, copia);
  await rename(temporal, archivo);
  return db;
}

async function huella(migraciones: readonly { nombre: string; sql: string }[]): Promise<string> {
  const h = createHash("sha256");
  h.update(MIGRADOR);
  // La ruta de PGlite lleva su versión (pnpm la guarda en @electric-sql+pglite@x.y.z).
  h.update(import.meta.resolve("@electric-sql/pglite"));
  h.update(await readFile(new URL("../aplicar.ts", import.meta.url)));
  h.update(await readFile(new URL(import.meta.url)));
  for (const { nombre, sql } of migraciones) h.update(`${nombre}\0${sql}\0`);
  // Una migración puede guardar la fecha del día en lo que siembra (los sellos
  // de cada fila): una copia de otro día no es la de migrar hoy. Hasta R9
  // (T18), además, pg-boss creaba particiones con la fecha UTC en el nombre.
  h.update(new Date().toISOString().slice(0, 10));
  return h.digest("hex").slice(0, 24);
}

export async function crearMigrador(db: PGlite): Promise<void> {
  await db.exec(sqlDelMigrador("postgres"));
}

/** Corre fn dentro de una transacción que siempre se deshace: cada prueba deja la base como estaba. */
export async function enTransaccion<T>(db: PGlite, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    return await fn();
  } finally {
    await db.exec("rollback");
  }
}

/** Cambia de rol hasta el final de la transacción en curso. */
export async function comoRol(
  db: PGlite,
  rol: "coddvisor_app" | "coddvisor_libros" | typeof MIGRADOR,
): Promise<void> {
  await db.exec(`set local role ${rol}`);
}

/** Vuelve al superusuario de PGlite dentro de la transacción en curso. */
export async function comoSuperusuario(db: PGlite): Promise<void> {
  await db.exec("reset role");
}

/**
 * Corre una sentencia que debe fallar y devuelve su código (SQLSTATE o CVxxx),
 * o null si no falló. Usa un punto de guardado para que la transacción siga viva.
 */
export async function codigoDeError(
  db: PGlite,
  sql: string,
  params?: unknown[],
): Promise<string | null> {
  await db.exec("savepoint intento");
  try {
    await db.query(sql, params);
    await db.exec("release savepoint intento");
    return null;
  } catch (e) {
    await db.exec("rollback to savepoint intento");
    const codigo = (e as { code?: unknown }).code;
    if (typeof codigo !== "string") throw e;
    return codigo;
  }
}

/** Monedas de prueba: ninguna es de un país (el núcleo no conoce países). */
export async function monedasDePrueba(db: PGlite): Promise<void> {
  await db.exec(
    `insert into nucleo.moneda (codigo, simbolo, decimales) values ('XAA', 'A', 2), ('XBB', 'B', 0)`,
  );
}

/** Una tabla de negocio con un importe, creada como la crearía un módulo. */
export async function tablaDeCobros(db: PGlite): Promise<void> {
  await db.exec(`
    create schema if not exists prueba;
    grant usage on schema prueba to coddvisor_app, coddvisor_libros;
    create table prueba.cobro (
      tenant_id uuid not null,
      id uuid not null,
      monto nucleo.importe not null,
      moneda_codigo text not null,
      moneda_decimales smallint not null,
      creado_en timestamptz not null,
      creado_por uuid,
      actualizado_en timestamptz not null,
      actualizado_por uuid,
      version integer not null,
      constraint cobro_pkey primary key (tenant_id, id)
    );
    select nucleo.preparar_tabla('prueba.cobro', 'negocio');
  `);
}

/** Dos identificadores nuevos en cada corrida: ninguna prueba depende de un id escrito a mano. */
export const UNO = crypto.randomUUID();
export const DOS = crypto.randomUUID();

/**
 * Una cuenta nueva, como la deja Better Auth al entrar: con su alta permitida
 * vigente y el correo verificado (sin eso la base no la deja nacer, RF-TAL-01).
 * Corre como el dueño de la base.
 */
export async function cuentaDePrueba(db: PGlite, correo?: string): Promise<string> {
  const id = crypto.randomUUID();
  const c = correo ?? `persona-${id}@example.com`;
  await db.query(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [c],
  );
  const verificado = await columnaVigente(
    db,
    "control.cuenta",
    "tiene_correo_verificado",
    "correo_verificado",
  );
  await db.query(
    `insert into control.cuenta (id, nombre, correo, ${verificado}) values ($1, 'Persona de Prueba', $2, true)`,
    [id, c],
  );
  return id;
}

/**
 * El nombre que tiene hoy una columna en la base que se le pasa: el nuevo o el
 * de antes de 20261228110000 (BD-08, R10). Las pruebas de una migración usan
 * las ayudas compartidas sobre una base que todavía no llegó a esa migración.
 */
export async function columnaVigente(
  db: PGlite,
  tabla: string,
  nueva: string,
  anterior: string,
): Promise<string> {
  const [c] = (
    await db.query<{ nombre: string }>(
      `select attname as nombre from pg_attribute
        where attrelid = $1::regclass and attname in ($2, $3) and not attisdropped`,
      [tabla, nueva, anterior],
    )
  ).rows;
  if (!c) throw new Error(`${tabla} no tiene ${nueva} ni ${anterior}`);
  return c.nombre;
}

/**
 * Lo que hace cada día la carga del padrón, dicho a mano: la razón social de
 * cada empresa ya consultada queda mirada. Sin eso, el equipo no aprueba el
 * primer aviso de una empresa (RF-TAL-06). Se corre como dueño de la base; en
 * una migrada solo hasta antes de R29 no hace nada.
 */
export const MIRAR_RAZONES_SOCIALES = `do $$ begin
  if exists (select 1 from pg_catalog.pg_attribute a
              where a.attrelid = 'nucleo.empresa'::regclass and a.attname = 'razon_social_mirada_en') then
    update nucleo.empresa e set razon_social = 'EMPRESA INVENTADA S.A.C.', razon_social_mirada_en = now()
     where e.razon_social_mirada_en is null
       and exists (select 1 from control.verificacion_negocio v
                    where v.negocio_id = e.tenant_id and not v.es_persona_natural);
  end if;
end $$`;

type Consultar = <T>(sql: string, params?: unknown[]) => Promise<T[]>;

/** Si la base ya tiene «Estrenar el segundo paso» (RF-NEG-15): la del ERP no, ni una migrada solo hasta antes. */
export async function conLaEsperaDeLaApp(consultar: Consultar): Promise<boolean> {
  const [forma] = await consultar<{ n: number }>(
    "select count(*)::int as n from information_schema.columns where table_schema = 'control' and table_name = 'segundo_paso' and column_name = 'vale_desde'",
  );
  return (forma?.n ?? 0) > 0;
}

/**
 * La cuenta tiene una app de códigos que ya vale para dar accesos desde hace un
 * mes (RF-NEG-15). La base no deja mover la fecha de una app: si ya tiene una,
 * se quita y se pone otra con la misma clave y sus fechas de antes. En una base
 * sin la espera no hace nada. Corre como el dueño de la base.
 */
export async function conLaAppQueYaVale(consultar: Consultar, cuenta: string): Promise<void> {
  if (!(await conLaEsperaDeLaApp(consultar))) return;
  const [app] = await consultar<{ clave: string; paso: string }>(
    "select secreto_cifrado as clave, ultimo_paso::text as paso from control.segundo_paso where cuenta_id = $1 and estado = 'activo'",
    [cuenta],
  );
  await consultar(
    "update control.segundo_paso set estado = 'eliminado', secreto_cifrado = null, quitada_en = now(), quitada_como = 'cambio_de_celular' where cuenta_id = $1 and estado = 'activo'",
    [cuenta],
  );
  await consultar(
    `insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, ultimo_paso, confirmada_en, vale_desde, aviso_hasta)
       values (gen_random_uuid(), $1, $2, 'activo', $3, now() - interval '30 days', now() - interval '28 days', now() - interval '21 days')`,
    [cuenta, app?.clave ?? "cifrado", app?.paso ?? "1"],
  );
}
