// Lo que comparten las pruebas de salida de la ola 5 (07, «Cómo se prueba»):
// un recorrido con dos negocios y sus postulantes, cada uno con datos que se
// reconocen («marcas»), y una forma de llamar a cada función que la
// aplicación puede ejecutar, leída del catálogo de la base. Así las pruebas
// crecen solas: una tabla o una puerta nueva entra sin tocar una lista.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { assert } from "vitest";
import { comoRol, cuentaDePrueba } from "./apoyo.ts";
import {
  aceptar,
  avisoVisible,
  type Equipo,
  enDias,
  enNegocio,
  enPersona,
  guardarPerfil,
  integrante,
  LLAVE,
  leer,
  type Negocio,
  negocioNuevo,
  PERFIL_COMPLETO,
  postularComo,
  proponer,
  responder,
  resumen,
} from "./talento.ts";

/** Una cadena que no aparece en ningún otro dato de la base. */
export const marca = (que: string) => `${que} ${crypto.randomUUID().slice(0, 8)}`;

/** Un celular de nueve cifras que no se repite entre corridas. */
const celularNuevo = () => `9${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;

/** Una persona con su perfil, cuyos datos se reconocen por sus marcas. */
export interface Postulante {
  cuenta: string;
  correo: string;
  nombre: string;
  presentacion: string;
  experiencia: string;
  celular: string;
}

/** Una persona nueva con su perfil completo y datos propios. */
export async function postulante(db: PGlite): Promise<Postulante> {
  const correo = `${crypto.randomUUID()}@example.com`;
  const cuenta = await cuentaDePrueba(db, correo);
  const p: Postulante = {
    cuenta,
    correo,
    nombre: marca("Nombre"),
    presentacion: marca("Presentacion"),
    experiencia: marca("Experiencia"),
    celular: celularNuevo(),
  };
  await enPersona(db, cuenta, () =>
    guardarPerfil(db, {
      ...PERFIL_COMPLETO,
      nombre: p.nombre,
      presentacion: p.presentacion,
      experiencia: p.experiencia,
      celular: p.celular,
    }),
  );
  return p;
}

/** Lo que reconoce a la persona en cualquier salida: su cuenta, su correo y lo que escribió. */
export const marcasDe = (p: Postulante, ...mas: string[]) => [
  p.cuenta,
  p.correo,
  p.nombre,
  p.presentacion,
  p.experiencia,
  p.celular,
  ...mas,
];

/** El negocio pasa a un plan que deja invitar. */
export async function conPlan(db: PGlite, g: Negocio, plan = "contrata_seguido"): Promise<void> {
  await db.query(
    "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), $2, now() - interval '1 minute')",
    [g.negocio, plan],
  );
}

/** Una sesión de la cuenta con su segundo paso dado y vigente. */
export async function sesionConSegundoPaso(db: PGlite, cuenta: string): Promise<string> {
  const sesion = crypto.randomUUID();
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '1 hour')",
    [sesion, cuenta, resumen(sesion)],
  );
  await db.query(
    "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
    [cuenta, sesion],
  );
  return sesion;
}

/** El dueño invita un correo como vendedor del local; devuelve el id de la invitación. */
export async function invitar(db: PGlite, g: Negocio, correo: string): Promise<string> {
  const sesion = await sesionConSegundoPaso(db, g.cuenta);
  const r = await enNegocio(db, g, () =>
    db.query<{ id: string }>(
      "select id from identidad.invitar(gen_random_uuid(), $1, $2, 'vendedor', $3)",
      [sesion, correo, g.local],
    ),
  );
  return r.rows[0]?.id as string;
}

/** Una postulación leída con Me interesa, la entrevista aceptada y un mensaje de la persona. */
export async function hastaLaEntrevista(
  db: PGlite,
  g: Negocio,
  aviso: string,
  p: Postulante,
): Promise<{ id: string; entrevista: string; mensaje: string }> {
  const id = await postularComo(db, p.cuenta, aviso);
  const entrevista = await enNegocio(db, g, async () => {
    await leer(db, [id]);
    await responder(db, id, "me_interesa");
    return proponer(db, id, enDias(1));
  });
  const mensaje = marca("Mensaje");
  await enPersona(db, p.cuenta, async () => {
    await aceptar(db, entrevista);
    await db.query("select empleo.escribir_mi_mensaje(gen_random_uuid(), $1, $2)", [id, mensaje]);
  });
  return { id, entrevista, mensaje };
}

/** Dos negocios con sus postulantes, y una persona que no le postuló a nadie. */
export interface DosNegocios {
  a: Negocio;
  b: Negocio;
  avisoA: string;
  avisoB: string;
  /** Postuló a A y nadie la leyó. */
  sinLeer: { p: Postulante; id: string };
  /** Postuló a A, la leyeron, la entrevista está aceptada y escribió un mensaje. */
  conEntrevista: { p: Postulante; id: string; entrevista: string; mensaje: string };
  /** Postuló solo a B, con todo lo que B puede ver de ella. */
  deB: { p: Postulante; id: string; entrevista: string; mensaje: string };
  /** Tiene perfil y no postuló a nadie. */
  sinPostular: Postulante;
  /** El caso de la cola del equipo que abrió el reporte del aviso de B. */
  caso: string;
  /** Lo propio de B: lo que A nunca debe ver. */
  marcasDeB: string[];
  /** Lo de B que está a la vista de todos en el aviso público. */
  publicasDeB: string[];
  /** Todo id del recorrido, de los dos negocios. */
  ids: string[];
}

export async function dosNegocios(db: PGlite, t: Equipo): Promise<DosNegocios> {
  const datosDeA = { nombre: marca("Negocio A"), ruc: marca("RUC A"), direccion: marca("Calle A") };
  const datosDeB = { nombre: marca("Negocio B"), ruc: marca("RUC B"), direccion: marca("Calle B") };
  const a = await negocioNuevo(db, datosDeA);
  const b = await negocioNuevo(db, datosDeB);
  await conPlan(db, a);
  await conPlan(db, b);
  const avisoA = await avisoVisible(db, a, t);
  const avisoB = await avisoVisible(db, b, t);
  const revisorDeB = await integrante(db, b, "encargado");

  const pSinLeer = await postulante(db);
  const sinLeer = { p: pSinLeer, id: await postularComo(db, pSinLeer.cuenta, avisoA) };
  const pConEntrevista = await postulante(db);
  const conEntrevista = {
    p: pConEntrevista,
    ...(await hastaLaEntrevista(db, a, avisoA, pConEntrevista)),
  };
  const pDeB = await postulante(db);
  const deB = { p: pDeB, ...(await hastaLaEntrevista(db, b, avisoB, pDeB)) };
  const sinPostular = await postulante(db);

  // B ve todo lo de su postulante: el celular y la conversación, y escribe.
  const mensajeDeB = marca("Mensaje de B");
  await enNegocio(db, b, async () => {
    await db.query("select empleo.contacto_de_postulacion(gen_random_uuid(), $1)", [deB.id]);
    await db.query("select empleo.escribir_mensaje_del_negocio(gen_random_uuid(), $1, $2)", [
      deB.id,
      mensajeDeB,
    ]);
    await db.query("select * from empleo.mensajes_del_negocio($1, null, 50)", [deB.id]);
  });
  // B invita a alguien a su equipo, y su postulante reporta el aviso.
  const invitada = `invitada-${crypto.randomUUID()}@example.com`;
  const invitacion = await invitar(db, b, invitada);
  await enPersona(db, pDeB.cuenta, () =>
    db.query(
      "select empleo.reportar_desde_postulacion(gen_random_uuid(), $1, 'no_es_un_trabajo')",
      [deB.id],
    ),
  );
  // Otra persona postula a B y lo bloquea.
  const bloquea = await postulante(db);
  const deQuienBloquea = await postularComo(db, bloquea.cuenta, avisoB);
  await enPersona(db, bloquea.cuenta, () =>
    db.query("select empleo.bloquear_negocio(gen_random_uuid(), $1)", [deQuienBloquea]),
  );
  const caso = (
    await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and situacion = 'pendiente'",
      [avisoB],
    )
  ).rows[0]?.id as string;
  assert.isString(caso, "el reporte no abrió un caso");

  const marcasDeB = [
    b.negocio,
    b.cuenta,
    b.local,
    datosDeB.nombre,
    datosDeB.ruc,
    datosDeB.direccion,
    revisorDeB,
    invitada,
    invitacion,
    deB.id,
    deB.entrevista,
    mensajeDeB,
    ...marcasDe(pDeB, deB.mensaje),
    ...marcasDe(sinPostular),
    deQuienBloquea,
    ...marcasDe(bloquea),
  ];
  return {
    a,
    b,
    avisoA,
    avisoB,
    sinLeer,
    conEntrevista,
    deB,
    sinPostular,
    caso,
    marcasDeB,
    // El nombre del negocio sale en su aviso público: lo ve todo el mundo.
    publicasDeB: [datosDeB.nombre],
    ids: [
      a.negocio,
      a.cuenta,
      a.local,
      avisoA,
      sinLeer.id,
      conEntrevista.id,
      conEntrevista.entrevista,
      pSinLeer.cuenta,
      pConEntrevista.cuenta,
      b.negocio,
      b.cuenta,
      b.local,
      avisoB,
      revisorDeB,
      invitacion,
      deB.id,
      deB.entrevista,
      pDeB.cuenta,
      sinPostular.cuenta,
      deQuienBloquea,
      bloquea.cuenta,
      caso,
      crypto.randomUUID(),
    ],
  };
}

/** Las marcas que aparecen en un texto. */
export const halladas = (texto: string, marcas: readonly string[]) =>
  marcas.filter((m) => texto.includes(m));

// ---------------------------------------------------------------------------
// Cada función que la aplicación puede ejecutar
// ---------------------------------------------------------------------------

/**
 * Las funciones que no se llaman, con su motivo. El portero abre un negocio o
 * una persona con la llave del servidor: quien la tiene ya puede abrir
 * cualquiera, y la llave nunca sale del servidor (RNF-SEG-02).
 */
export const NO_SE_LLAMAN: Readonly<Record<string, string>> = {
  portero: "abre un contexto con la llave del servidor, que nunca sale de él",
};

export interface Firma {
  funcion: string;
  params: { nombre: string; tipo: string }[];
}

/** Cada función que coddvisor_app puede ejecutar y que devuelve algo, leída del catálogo. */
export async function funcionesDeLaApp(db: PGlite): Promise<Firma[]> {
  const r = await db.query<{
    esquema: string;
    nombre: string;
    nombres: string[] | null;
    modos: string[] | null;
    tipos: string[];
  }>(
    `select n.nspname as esquema, p.proname as nombre, p.proargnames as nombres, p.proargmodes::text[] as modos,
            array(select pg_catalog.format_type(x, null) from unnest(p.proargtypes) x) as tipos
       from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
      where p.prokind = 'f' and p.prorettype <> 'void'::regtype
        and n.nspname not in ('pg_catalog', 'information_schema')
        and has_schema_privilege('coddvisor_app', n.oid, 'USAGE')
        and has_function_privilege('coddvisor_app', p.oid, 'EXECUTE')
      order by 1, 2`,
  );
  return r.rows
    .filter((f) => !(f.esquema in NO_SE_LLAMAN))
    .map((f) => {
      // Los nombres de los argumentos de entrada, en el orden de sus tipos.
      const entrada = (f.nombres ?? []).filter(
        (_, i) => f.modos === null || ["i", "b", "v"].includes(f.modos[i] ?? ""),
      );
      return {
        funcion: `${f.esquema}.${f.nombre}`,
        params: f.tipos.map((tipo, i) => ({ nombre: entrada[i] ?? "", tipo })),
      };
    });
}

/** Un valor de texto que lleva a cada puerta por su camino feliz. */
const TEXTOS: Readonly<Record<string, string>> = {
  p_toque: "me_interesa",
  p_modalidad: "en_local",
  p_texto: "Hola",
  p_permiso: "talento.revisar_postulantes",
  p_pais_codigo: "XA",
  p_hacia: "suspendida",
  p_rol: "vendedor",
};

function valor(p: { nombre: string; tipo: string }, id: string, conCursor: boolean): unknown {
  const { nombre, tipo } = p;
  if (tipo === "uuid") {
    if (nombre === "p_op_id") return crypto.randomUUID();
    if (/despues|cursor/.test(nombre)) return conCursor ? id : null;
    return id;
  }
  if (tipo === "uuid[]") return [id];
  if (["integer", "bigint", "smallint"].includes(tipo))
    return /version/.test(nombre) ? 1 : /limite/.test(nombre) ? 50 : /paso/.test(nombre) ? 0 : 1;
  if (tipo === "boolean") return true;
  if (tipo === "text") return TEXTOS[nombre] ?? null;
  if (tipo === "jsonb") return nombre === "p_opciones" ? "[]" : "{}";
  if (tipo === "date") return enDias(1);
  if (tipo.startsWith("time without")) return "10:00";
  return null;
}

export interface Llamada {
  funcion: string;
  sql: string;
  params: unknown[];
}

/** Cada forma de llamar a cada función con cada id: sin cursor y con cursor. */
export function llamadas(firmas: readonly Firma[], ids: readonly string[]): Llamada[] {
  const todas: Llamada[] = [];
  for (const f of firmas) {
    const sql = `select coalesce(json_agg(r)::text, '') as salida from (select * from ${f.funcion}(${f.params
      .map((p, i) => `$${i + 1}::${p.tipo}`)
      .join(", ")})) r`;
    const conId = f.params.some((p) => p.tipo === "uuid" || p.tipo === "uuid[]");
    const conCursor = f.params.some((p) => /despues|cursor/.test(p.nombre));
    for (const id of conId ? ids : [""])
      for (const cursor of conCursor ? [false, true] : [false])
        todas.push({
          funcion: f.funcion,
          sql,
          params: f.params.map((p) => valor(p, id, cursor)),
        });
  }
  return todas;
}

/**
 * Corre cada llamada en su punto de guardado y la deshace: ninguna cambia lo
 * que ve la siguiente. revisar mira la salida antes de deshacer, con lo que la
 * llamada dejó escrito. Devuelve las funciones que respondieron sin error.
 */
export async function enCadaLlamada(
  db: PGlite,
  todas: readonly Llamada[],
  revisar: (l: Llamada, salida: string) => Promise<void>,
): Promise<Set<string>> {
  const respondieron = new Set<string>();
  for (const l of todas) {
    await db.exec("savepoint llamada");
    try {
      let salida: string | null = null;
      try {
        salida = (await db.query<{ salida: string }>(l.sql, l.params)).rows[0]?.salida ?? "";
      } catch (e) {
        if (typeof (e as { code?: unknown }).code !== "string") throw e;
      }
      if (salida !== null) {
        respondieron.add(l.funcion);
        await revisar(l, salida);
      }
    } finally {
      await db.exec("rollback to savepoint llamada");
    }
  }
  return respondieron;
}

/** Corre fn como la aplicación con el negocio abierto por el portero, y lo deshace todo. */
export async function comoNegocio<T>(db: PGlite, g: Negocio, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_negocio($1, $2, $3)", [LLAVE, g.cuenta, g.negocio]);
    return await fn();
  } finally {
    await db.exec("rollback");
  }
}

/** Corre fn como la aplicación con la persona del equipo abierta, y lo deshace todo. */
export async function comoEquipo<T>(db: PGlite, t: Equipo, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_equipo($1, $2, $3)", [LLAVE, t.cuenta, t.sesion]);
    return await fn();
  } finally {
    await db.exec("rollback");
  }
}

/** El SHA-256 en hexadecimal: la forma en que una huella podría guardar un dato. */
export const sha256 = (t: string) => createHash("sha256").update(t).digest("hex");
