// Los datos inventados del ensayo de salida de la ola 5
// (arquitectura/talento/propuestas/talento-ensayo-de-salida.md): cinco negocios, cada
// uno con su dueño, su local y su primer aviso, y cinco personas con su
// perfil. Se siembran por las puertas de la aplicación, con el portero, como
// lo haría el servidor; solo las cuentas y su alta se escriben como el dueño
// de la base, como las escribe Better Auth al entrar.
//
// Solo corre contra una base marcada de prueba: la marca es el ajuste
// coddvisor.entorno = 'prueba' puesto en la base (ALTER DATABASE … SET), que
// pone un administrador del repositorio al crear el entorno de prueba. Puesto
// solo en la sesión no cuenta: cualquiera lo pone al conectarse. Ante
// cualquier otra base se niega antes de escribir nada. Correrlo dos veces no
// siembra nada dos veces: cada op_id y cada id salen de la clave del dato.
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { z } from "zod";

/** Una consulta dentro de la transacción en curso, como el dueño de la base. */
export type Consultar = <F = Record<string, unknown>>(
  sql: string,
  params?: readonly unknown[],
) => Promise<F[]>;

/** La base del ensayo: cada llamada corre en su transacción, como el dueño de la base. */
export interface BaseDelEnsayo {
  transaccion<T>(fn: (consultar: Consultar) => Promise<T>): Promise<T>;
}

/** El ajuste que marca una base de prueba, y su valor. */
export const MARCA_DE_PRUEBA = { ajuste: "coddvisor.entorno", valor: "prueba" } as const;

export class BaseQueNoEsDePrueba extends Error {
  constructor() {
    super(
      `El guion del ensayo solo corre en una base marcada de prueba (ALTER DATABASE … SET ${MARCA_DE_PRUEBA.ajuste} = '${MARCA_DE_PRUEBA.valor}'). Esta no lo está: no se escribió nada.`,
    );
    this.name = "BaseQueNoEsDePrueba";
  }
}

const Opcion = z.object({
  sueldo: z.string(),
  unidad: z.string(),
  horasPorSemana: z.number().int(),
  diasPorSemana: z.number().int(),
  personas: z.number().int(),
});

const Correo = z
  .string()
  .regex(/^[^@\s]+@example\.com$/, "el ensayo usa solo correos del dominio de ejemplo");

const DatosDelEnsayo = z.object({
  pais: z.string(),
  zonaHoraria: z.string(),
  negocios: z.array(
    z.object({
      clave: z.string(),
      nombre: z.string(),
      ruc: z.string(),
      dueno: z.object({ nombre: z.string(), correo: Correo }),
      local: z.object({ nombre: z.string(), direccion: z.string(), distrito: z.string() }),
      aviso: z.object({
        oficio: z.string(),
        puesto: z.string(),
        tareas: z.string(),
        pideExperiencia: z.boolean(),
        opciones: z.array(Opcion).min(1),
      }),
    }),
  ),
  personas: z.array(
    z.object({
      clave: z.string(),
      correo: Correo,
      perfil: z.object({
        nombre: z.string(),
        fechaNacimiento: z.string(),
        distrito: z.string(),
        celular: z.string(),
        presentacion: z.string(),
        oficios: z.array(z.string()),
        experiencia: z.string(),
      }),
    }),
  ),
});
export type DatosDelEnsayo = z.infer<typeof DatosDelEnsayo>;

/** Lee los datos inventados del ensayo (ensayo-datos.json, junto a este archivo). */
export async function leerDatosDelEnsayo(
  ruta: URL = new URL("./ensayo-datos.json", import.meta.url),
): Promise<DatosDelEnsayo> {
  return DatosDelEnsayo.parse(JSON.parse(await readFile(ruta, "utf8")));
}

/**
 * Los dueños de ensayo con los correos de las cuentas de Google de prueba del
 * equipo, uno por negocio y en orden, para que el equipo entre como ellos (por
 * ejemplo, a proponer la entrevista de la tarea 3 de la persona). Los correos
 * vienen del entorno, no del repositorio. Sin ellos, quedan los de example.com.
 */
export function conCorreosDeLosDuenos(
  datos: DatosDelEnsayo,
  lista: string | undefined,
): DatosDelEnsayo {
  if (!lista?.trim()) return datos;
  const correos = lista.split(",").map((c) => c.trim().toLowerCase());
  if (correos.length !== datos.negocios.length || correos.some((c) => !c.includes("@")))
    throw new Error(
      `CORREOS_DE_LOS_DUENOS_DEL_ENSAYO pide ${datos.negocios.length} correos separados por comas, uno por cada negocio de ensayo, y trae ${correos.length}.`,
    );
  return {
    ...datos,
    negocios: datos.negocios.map((n, i) => ({
      ...n,
      dueno: { ...n.dueno, correo: correos[i] as string },
    })),
  };
}

/** Un id que sale siempre igual de su clave: repetir el guion repite el op_id. */
export function idDelEnsayo(clave: string): string {
  const h = createHash("sha256").update(`coddvisor-ensayo-de-salida:${clave}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** Si la base trae la marca de prueba puesta en la base misma (no en la sesión). */
export async function esBaseDePrueba(q: Consultar): Promise<boolean> {
  const r = await q<{ marcada: boolean }>(
    `select exists (
       select 1 from pg_catalog.pg_db_role_setting s
         join pg_catalog.pg_database d on d.oid = s.setdatabase
        where d.datname = pg_catalog.current_database() and s.setrole = 0
          and $1 = any (s.setconfig)
     ) as marcada`,
    [`${MARCA_DE_PRUEBA.ajuste}=${MARCA_DE_PRUEBA.valor}`],
  );
  return r[0]?.marcada === true;
}

async function exigirBaseDePrueba(base: BaseDelEnsayo): Promise<void> {
  if (!(await base.transaccion(esBaseDePrueba))) throw new BaseQueNoEsDePrueba();
}

/**
 * La cuenta del correo, como la deja Better Auth al entrar: con su alta
 * permitida. Si quien participó ya pidió que se le olvide, su cuenta queda con
 * otro correo y eliminada: devuelve null y el guion la salta, sin crearla otra vez.
 */
async function cuenta(q: Consultar, correo: string, nombre: string): Promise<string | null> {
  const id = idDelEnsayo(`cuenta:${correo}`);
  const ya = await q<{ id: string; estado: string }>(
    "select id, estado from control.cuenta where correo = $1 or id = $2 order by (correo = $1) desc limit 1",
    [correo, id],
  );
  if (ya[0]) return ya[0].estado === "eliminado" ? null : ya[0].id;
  await q(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [correo],
  );
  await q(
    "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, $2, $3, true)",
    [id, nombre, correo],
  );
  return id;
}

/** Corre fn como la aplicación, con la persona o el negocio abierto por el portero. */
async function comoLaApp<T>(
  base: BaseDelEnsayo,
  llave: string,
  abrir: { cuenta: string; negocio?: string },
  fn: (q: Consultar) => Promise<T>,
): Promise<T> {
  return base.transaccion(async (q) => {
    await q("set local role coddvisor_app");
    if (abrir.negocio) {
      const r = await q<{ ok: boolean }>("select portero.abrir_negocio($1, $2, $3) as ok", [
        llave,
        abrir.cuenta,
        abrir.negocio,
      ]);
      if (r[0]?.ok !== true) throw new Error("El portero no abrió el negocio del ensayo");
    } else {
      await q("select portero.abrir_persona($1, $2)", [llave, abrir.cuenta]);
    }
    return fn(q);
  });
}

export interface LoSembrado {
  negocios: { clave: string; negocio: string; aviso: string; situacion: string }[];
  personas: { clave: string; cuenta: string }[];
}

/**
 * Siembra los negocios con su primer aviso publicado (que espera al equipo de
 * Coddvisor, RF-TAL-06) y las personas con su perfil. Se niega ante una base
 * que no es de prueba.
 */
export async function sembrarEnsayo(
  base: BaseDelEnsayo,
  llave: string,
  datos: DatosDelEnsayo,
): Promise<LoSembrado> {
  await exigirBaseDePrueba(base);
  const negocios: LoSembrado["negocios"] = [];
  for (const n of datos.negocios) {
    const dueno = await base.transaccion((q) => cuenta(q, n.dueno.correo, n.dueno.nombre));
    if (!dueno) continue;
    const negocio = await comoLaApp(base, llave, { cuenta: dueno }, async (q) => {
      const r = await q<{ id: string }>(
        "select identidad.abrir_negocio($1, $2, $3, $4, $5, $6, $7, null, $8) as id",
        [
          idDelEnsayo(`negocio:${n.clave}`),
          n.nombre,
          n.ruc,
          datos.pais,
          n.local.nombre,
          n.local.direccion,
          n.local.distrito,
          datos.zonaHoraria,
        ],
      );
      return r[0]?.id as string;
    });
    const aviso = idDelEnsayo(`aviso:${n.clave}`);
    const situacion = await comoLaApp(base, llave, { cuenta: dueno, negocio }, async (q) => {
      const ya = await q<{ situacion: string }>(
        "select situacion from empleo.aviso where id = $1",
        [aviso],
      );
      if (ya[0]) return ya[0].situacion;
      // El ensayo no consulta a SUNAT: el RUC inventado se anota activo y habido.
      await q("select empleo.anotar_verificacion($1, 'activo_y_habido', false, 'ensayo', now())", [
        n.ruc,
      ]);
      const local = await q<{ id: string }>(
        "select id from nucleo.establecimiento where tenant_id = nucleo.tenant_actual() order by creado_en limit 1",
      );
      await q("select empleo.guardar_aviso($1, $2, $3, $4, $5, $6, $7, $8::jsonb, null)", [
        idDelEnsayo(`guardar:${n.clave}`),
        aviso,
        local[0]?.id,
        n.aviso.oficio,
        n.aviso.puesto,
        n.aviso.tareas,
        n.aviso.pideExperiencia,
        JSON.stringify(n.aviso.opciones),
      ]);
      const r = await q<{ s: string }>(
        "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2)) as s",
        [idDelEnsayo(`publicar:${n.clave}`), aviso],
      );
      return r[0]?.s as string;
    });
    negocios.push({ clave: n.clave, negocio, aviso, situacion });
  }
  const personas: LoSembrado["personas"] = [];
  for (const p of datos.personas) {
    const id = await base.transaccion((q) => cuenta(q, p.correo, p.perfil.nombre));
    if (!id) continue;
    await comoLaApp(base, llave, { cuenta: id }, async (q) => {
      const ya = await q<{ id: string }>(
        "select id from empleo.perfil_postulante where cuenta_id = nucleo.cuenta_actual()",
      );
      if (!ya[0])
        await q("select empleo.guardar_perfil($1, $2::jsonb, null)", [
          idDelEnsayo(`perfil:${p.clave}`),
          JSON.stringify(p.perfil),
        ]);
    });
    personas.push({ clave: p.clave, cuenta: id });
  }
  return { negocios, personas };
}

/**
 * Cada persona del ensayo postula a la primera opción de cada aviso a la
 * vista, también los que publicaron quienes participan, para que cada dueño
 * tenga postulaciones que revisar aunque las personas vengan otro día. Solo se
 * salta lo que la regla rechaza: el cupo lleno (CV061) y la edad (CV059). Todo
 * otro error detiene el guion. Devuelve cuántas nacieron y cuántas se saltaron.
 */
/** Lo que empleo.postular rechaza por su regla: el cupo lleno y la edad mínima. */
const RECHAZOS_DE_LA_REGLA = new Set(["CV061", "CV059"]);

export async function postularAlEnsayo(
  base: BaseDelEnsayo,
  llave: string,
  datos: DatosDelEnsayo,
): Promise<{ postuladas: number; rechazadas: number }> {
  await exigirBaseDePrueba(base);
  const avisos = await base.transaccion((q) =>
    q<{ opcion: string; version: number; aviso: string }>(
      `select distinct on (p.id) o.id as opcion, p.numero_de_version as version, p.id as aviso
         from empleo.aviso_publicado p join empleo.opcion_publicada o on o.aviso_publicado_id = p.id
        where p.situacion = 'visible' and o.estado = 'activo'
        order by p.id, o.orden`,
    ),
  );
  let postuladas = 0;
  let rechazadas = 0;
  for (const p of datos.personas) {
    const persona = await base.transaccion((q) =>
      q<{ id: string }>("select id from control.cuenta where correo = $1", [p.correo]),
    );
    const id = persona[0]?.id;
    if (!id) continue;
    for (const a of avisos) {
      const nueva = await comoLaApp(base, llave, { cuenta: id }, async (q) => {
        const ya = await q<{ n: number }>(
          "select count(*)::int as n from empleo.postulacion where cuenta_id = nucleo.cuenta_actual() and aviso_publicado_id = $1",
          [a.aviso],
        );
        if ((ya[0]?.n ?? 0) > 0) return false;
        await q(
          `select empleo.postular($1, $2, $3, (select max(numero) from empleo.consentimiento_version
             where vigente_desde <= now() and estado = 'activo'))`,
          [idDelEnsayo(`postular:${p.clave}:${a.aviso}`), a.opcion, a.version],
        );
        return true;
      }).catch((e: unknown) => {
        if (RECHAZOS_DE_LA_REGLA.has(String((e as { code?: unknown }).code))) {
          rechazadas++;
          return false;
        }
        throw e;
      });
      if (nueva) postuladas++;
    }
  }
  return { postuladas, rechazadas };
}
