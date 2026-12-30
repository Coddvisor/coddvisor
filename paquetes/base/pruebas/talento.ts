// Lo que comparten las pruebas de las postulaciones de Talento (R3): un país
// de prueba con su mínimo y su edad, negocios con su aviso visible, personas
// con su perfil y las puertas de empleo llamadas como las llama el servidor,
// con coddvisor_app y el contexto que abre el portero.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { assert } from "vitest";
import { columnaVigente, comoRol, cuentaDePrueba, MIRAR_RAZONES_SOCIALES } from "./apoyo.ts";

export const LLAVE = `llave-de-prueba-${crypto.randomUUID()}`;
export const resumen = (t: string) => createHash("sha256").update(t).digest("hex");

export interface Negocio {
  negocio: string;
  cuenta: string;
  local: string;
}
export interface Equipo {
  cuenta: string;
  sesion: string;
}

/** La llave del portero y un país de prueba, XA, con su moneda, su mínimo, su edad para postular y su zona horaria. */
export async function sembrarTalento(db: PGlite): Promise<void> {
  await db.query("select portero.poner_llave($1)", [resumen(LLAVE)]);
  await db.exec(`
    insert into nucleo.moneda (codigo, simbolo, decimales) values ('XAA', 'A', 2) on conflict do nothing;
    insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente) values
      ('XA', 'laboral.sueldo_minimo.mensual', '2000-01-01', 'importe', '1000', 'XAA', 'norma de prueba'),
      ('XA', 'laboral.sueldo_minimo.por_unidad.mes', '2000-01-01', 'fraccion', '1/1', null, 'norma de prueba'),
      ('XA', 'laboral.edad_minima_para_postular', '2000-01-01', 'entero', '18', null, 'norma de prueba'),
      ('XA', 'pais.zona_horaria', '2000-01-01', 'texto', 'America/Lima', null, 'zona de prueba')
      on conflict do nothing;
  `);
}

/** Lo que se escribe al abrir un negocio: su nombre, su RUC y la dirección de su local. */
export interface DatosDelNegocio {
  nombre: string;
  ruc: string;
  direccion: string;
}

/** Un negocio de XA con su dueño principal y su local. */
export async function negocioNuevo(
  db: PGlite,
  // Cada negocio, su propio identificador: un RUC, un negocio (R10, T18).
  datos: DatosDelNegocio = { nombre: "N", ruc: `ruc-${crypto.randomUUID()}`, direccion: "D" },
): Promise<Negocio> {
  const cuenta = await cuentaDePrueba(db);
  await db.exec("begin");
  await comoRol(db, "coddvisor_app");
  await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
  const negocio = (
    await db.query<{ n: string }>(
      "select identidad.abrir_negocio($1, $2, $3, 'XA', 'L', $4, 'Distrito', 'XA-01', 'UTC') as n",
      [crypto.randomUUID(), datos.nombre, datos.ruc, datos.direccion],
    )
  ).rows[0]?.n as string;
  await db.exec("commit");
  const local = (
    await db.query<{ id: string }>("select id from nucleo.establecimiento where tenant_id = $1", [
      negocio,
    ])
  ).rows[0]?.id as string;
  return { negocio, cuenta, local };
}

/** Una membresía activa de otra cuenta en el negocio, con un rol de fábrica (sin local, en todo el negocio). */
export async function integrante(
  db: PGlite,
  g: Negocio,
  rol: string,
  /** Solo en ese local; vacío, en todo el negocio. */
  local: string | null = null,
): Promise<string> {
  const cuenta = await cuentaDePrueba(db);
  const m = crypto.randomUUID();
  const principal = await columnaVigente(db, "identidad.membresia", "es_principal", "principal");
  await db.query(
    `insert into identidad.membresia (tenant_id, id, cuenta_id, ${principal}, situacion) values ($1, $2, $3, false, 'activa')`,
    [g.negocio, m, cuenta],
  );
  await db.query(
    "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id) values ($1, gen_random_uuid(), $2, $3, $4)",
    [g.negocio, m, rol, local],
  );
  return cuenta;
}

/** Otro local activo del mismo negocio. */
export async function otroLocal(db: PGlite, g: Negocio, zona = "UTC"): Promise<string> {
  const id = crypto.randomUUID();
  await db.query(
    `insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, zona_horaria)
       select tenant_id, $2, empresa_id, 'Segundo local', 'Calle 2', 'Distrito 2', $4
         from nucleo.establecimiento where tenant_id = $1 and id = $3`,
    [g.negocio, id, g.local, zona],
  );
  return id;
}

async function enContexto<T>(db: PGlite, abrir: () => Promise<void>, fn: () => Promise<T>) {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await abrir();
    const v = await fn();
    await db.exec("commit");
    return v;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

/** Corre fn como la aplicación con el negocio abierto por el portero, y confirma. */
export function enNegocio<T>(
  db: PGlite,
  g: Negocio,
  fn: () => Promise<T>,
  cuenta = g.cuenta,
): Promise<T> {
  return enContexto(
    db,
    async () => {
      const r = await db.query<{ ok: boolean }>("select portero.abrir_negocio($1, $2, $3) as ok", [
        LLAVE,
        cuenta,
        g.negocio,
      ]);
      assert.isTrue(r.rows[0]?.ok, "el portero no abrió el negocio");
    },
    fn,
  );
}

/** Corre fn como la aplicación con la persona abierta por el portero (sin negocio), y confirma. */
export function enPersona<T>(db: PGlite, cuenta: string, fn: () => Promise<T>): Promise<T> {
  return enContexto(
    db,
    async () => {
      const r = await db.query<{ ok: boolean }>("select portero.abrir_persona($1, $2) as ok", [
        LLAVE,
        cuenta,
      ]);
      assert.isTrue(r.rows[0]?.ok, "el portero no abrió a la persona");
    },
    fn,
  );
}

/** Corre fn como la aplicación con la persona del equipo abierta por el portero, y confirma. */
export function enEquipo<T>(db: PGlite, t: Equipo, fn: () => Promise<T>): Promise<T> {
  return enContexto(
    db,
    async () => {
      await db.query("select portero.abrir_equipo($1, $2, $3)", [LLAVE, t.cuenta, t.sesion]);
    },
    fn,
  );
}

/** Si la base ya pasó por «Estrenar el segundo paso»: una migrada solo hasta antes no guarda desde cuándo vale una app. */
export async function miraLaEspera(db: PGlite): Promise<boolean> {
  const { rows } = await db.query<{ n: number }>(
    "select count(*)::int as n from information_schema.columns where table_schema = 'control' and table_name = 'segundo_paso' and column_name = 'vale_desde'",
  );
  return (rows[0]?.n ?? 0) > 0;
}

/**
 * La cuenta tiene una app de códigos que ya vale para dar accesos, desde hace un
 * mes (RF-NEG-15). Si ya tiene una viva, no la toca. En una base migrada solo
 * hasta antes de «Estrenar el segundo paso» no hace nada: ahí nadie la mira.
 */
export async function conAppQueVale(db: PGlite, cuenta: string): Promise<void> {
  if (!(await miraLaEspera(db))) return;
  await db.query(
    `insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, ultimo_paso, confirmada_en, vale_desde, aviso_hasta)
       select gen_random_uuid(), $1, 'cifrado', 'activo', 1, now() - interval '30 days', now() - interval '28 days', now() - interval '21 days'
        where not exists (select 1 from control.segundo_paso s where s.cuenta_id = $1 and s.estado = 'activo')`,
    [cuenta],
  );
}

/**
 * Una sesión de una hora que nació con Google, como la del equipo (RF-TAL-55).
 * En una base migrada solo hasta antes de R47, la sesión no lo dice.
 */
export async function sesionConGoogle(db: PGlite, cuenta: string): Promise<string> {
  const sesion = crypto.randomUUID();
  const loDice = (
    await db.query(
      "select 1 from pg_attribute where attrelid = 'control.sesion'::regclass and attname = 'entro_con'",
    )
  ).rows.length;
  await db.query(
    loDice
      ? "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', 'google')"
      : "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '1 hour')",
    [sesion, cuenta, resumen(sesion)],
  );
  return sesion;
}

/** Una persona del equipo de Coddvisor con su rol (por defecto, revisor) y, si se pide, su segundo paso dado. */
export async function equipo(
  db: PGlite,
  rol = "revisor",
  conSegundoPaso = true,
  sistema = "talento",
): Promise<Equipo> {
  const cuenta = await cuentaDePrueba(db);
  // Algunas pruebas corren sobre una base migrada solo hasta una migración vieja, antes de que existan sistema y origen.
  const conSistema = (
    await db.query<{ n: number }>(
      "select count(*)::int as n from information_schema.columns where table_schema = 'control' and table_name = 'equipo_coddvisor' and column_name = 'sistema'",
    )
  ).rows[0]?.n;
  if (conSistema) {
    await db.query(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, $2, now() - interval '1 hour', $3, 'piso')",
      [cuenta, rol, sistema],
    );
  } else {
    await db.query(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde) values (gen_random_uuid(), $1, $2, now() - interval '1 hour')",
      [cuenta, rol],
    );
  }
  const sesion = await sesionConGoogle(db, cuenta);
  if (conSegundoPaso) {
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [cuenta, sesion],
    );
    await conAppQueVale(db, cuenta);
  }
  return { cuenta, sesion };
}

/**
 * Deja la sesión como nacida hace esas horas. La base no lo permite (creado_en lo
 * ponen sus sellos), así que aquí se apagan un momento, como dueño de la base:
 * sirve para probar lo que vale una entrada con el paso de las horas (R50).
 */
export async function envejecerSesion(db: PGlite, sesion: string, horas: number): Promise<void> {
  await db.exec("alter table control.sesion disable trigger sello");
  await db.query(
    "update control.sesion set creado_en = now() - make_interval(hours => $2) where id = $1",
    [sesion, horas],
  );
  await db.exec("alter table control.sesion enable trigger sello");
}

/** Una persona del equipo que no dio el código y entró hace 13 horas: no abre nada. */
export async function equipoSinAbrir(db: PGlite, rol = "revisor"): Promise<Equipo> {
  const t = await equipo(db, rol, false);
  await envejecerSesion(db, t.sesion, 13);
  return t;
}

/** Un aviso del negocio, publicado y, si hace falta, aprobado por el equipo: visible. */
export async function avisoVisible(
  db: PGlite,
  g: Negocio,
  t: Equipo,
  pideExperiencia = false,
): Promise<string> {
  const id = crypto.randomUUID();
  const opciones = JSON.stringify([
    { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
  ]);
  const s = await enNegocio(db, g, async () => {
    await db.query(
      "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())",
    );
    await db.query(
      "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', $4, $5::jsonb, null)",
      [crypto.randomUUID(), id, g.local, pideExperiencia, opciones],
    );
    return (
      await db.query<{ s: string }>(
        "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2)) as s",
        [crypto.randomUUID(), id],
      )
    ).rows[0]?.s;
  });
  if (s === "en_revision") {
    const rev = (
      await db.query<{ id: string }>(
        "select id from control.revision_del_equipo where aviso_id = $1 and situacion = 'pendiente'",
        [id],
      )
    ).rows[0]?.id;
    await db.exec(MIRAR_RAZONES_SOCIALES);
    await enContexto(
      db,
      async () => {
        await db.query("select portero.abrir_equipo($1, $2, $3)", [LLAVE, t.cuenta, t.sesion]);
      },
      () => db.query("select empleo.resolver_revision($1, true, null)", [rev]),
    );
  }
  return id;
}

/** La opción visible de un aviso y la versión publicada que acepta quien postula. */
export async function opcionDe(
  db: PGlite,
  aviso: string,
): Promise<{ opcion: string; version: number }> {
  const r = (
    await db.query<{ opcion: string; version: number }>(
      `select o.id as opcion, p.numero_de_version as version
         from empleo.opcion_publicada o join empleo.aviso_publicado p on p.id = o.aviso_publicado_id
        where o.aviso_publicado_id = $1 and o.estado = 'activo' order by o.orden limit 1`,
      [aviso],
    )
  ).rows[0];
  assert.isDefined(r, "el aviso no tiene una opción visible");
  return r as { opcion: string; version: number };
}

/** El número del texto de consentimiento vigente. */
export async function consentimiento(db: PGlite): Promise<number> {
  const r = await db.query<{ n: number }>(
    "select max(numero) as n from empleo.consentimiento_version where vigente_desde <= now() and estado = 'activo'",
  );
  return r.rows[0]?.n as number;
}

export interface Perfil {
  nombre?: string;
  fechaNacimiento?: string;
  distrito?: string;
  celular?: string;
  presentacion?: string;
  oficios?: string[];
  experiencia?: string;
}

export const PERFIL_COMPLETO: Perfil = {
  nombre: "Rosa Quispe",
  fechaNacimiento: "1995-04-10",
  distrito: "San Juan de Lurigancho",
  celular: "987654321",
  presentacion: "Trabajé dos años en una pollería.",
  oficios: ["cocina", "mesas"],
  experiencia: "Dos años en cocina",
};

/** Guarda el perfil de la persona abierta (sin abrir nada). Devuelve su id. */
export async function guardarPerfil(
  db: PGlite,
  perfil: Perfil = PERFIL_COMPLETO,
  version: number | null = null,
): Promise<string> {
  const r = await db.query<{ id: string }>(
    "select empleo.guardar_perfil($1, $2::jsonb, $3) ->> 'id' as id",
    [crypto.randomUUID(), JSON.stringify(perfil), version],
  );
  return r.rows[0]?.id as string;
}

/** Una persona con su perfil completo, guardado por su puerta. */
export async function personaConPerfil(db: PGlite, perfil: Perfil = PERFIL_COMPLETO) {
  const cuenta = await cuentaDePrueba(db);
  await enPersona(db, cuenta, () => guardarPerfil(db, perfil));
  return cuenta;
}

/** Postula a la primera opción del aviso, con la persona abierta. Devuelve el id. */
export async function postular(db: PGlite, aviso: string, op = crypto.randomUUID()) {
  const { opcion, version } = await opcionDe(db, aviso);
  const r = await db.query<{ id: string }>("select empleo.postular($1, $2, $3, $4) as id", [
    op,
    opcion,
    version,
    await consentimiento(db),
  ]);
  return r.rows[0]?.id as string;
}

/** Lo mismo que postular, como una persona abierta en su propia transacción. */
export function postularComo(db: PGlite, cuenta: string, aviso: string): Promise<string> {
  return enPersona(db, cuenta, () => postular(db, aviso));
}

/** Lee postulaciones por la puerta del negocio, con el negocio abierto. */
export async function leer(db: PGlite, ids: string[]) {
  return (
    await db.query<{
      id: string;
      copia: Record<string, unknown> | null;
      cumple_la_edad: boolean;
      situacion: string;
      version: number;
      motivo_codigo: string | null;
    }>("select * from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])", [ids])
  ).rows;
}

/** La entrevista que ve el negocio y su versión: lo que manda al responder (RF-TAL-14). */
export interface EntrevistaVista {
  id: string;
  version: number;
}

/** La entrevista que el negocio abierto ve hoy en el seguimiento, o null. */
export async function entrevistaALaVista(db: PGlite, id: string): Promise<EntrevistaVista | null> {
  const r = await db.query<{ e: EntrevistaVista | null }>(
    "select empleo.seguimiento_de_postulacion($1) -> 'entrevista' as e",
    [id],
  );
  const e = r.rows[0]?.e;
  return e ? { id: e.id, version: e.version } : null;
}

/** Responde una postulación con su versión y su entrevista de ahora, con el negocio abierto. */
export async function responder(
  db: PGlite,
  id: string,
  toque: string,
  motivo: string | null = null,
  version?: number,
) {
  const v =
    version ??
    (
      await db.query<{ version: number }>(
        "select * from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])",
        [[id]],
      )
    ).rows[0]?.version;
  const vista = await entrevistaALaVista(db, id);
  // Sin entrevista a la vista no se dice: así también siembra una base de antes de la firma nueva.
  return (
    await db.query<{ s: string }>(
      `select empleo.responder($1, $2, $3, $4, $5${vista ? ", $6, $7" : ""}) as s`,
      [crypto.randomUUID(), id, toque, motivo, v, ...(vista ? [vista.id, vista.version] : [])],
    )
  ).rows[0]?.s;
}

// ---------------------------------------------------------------------------
// R4: la entrevista y la conversación (RF-TAL-11, 13 y 14)
// ---------------------------------------------------------------------------

/** El día de dentro de n días en AAAA-MM-DD, en UTC: el huso del local de prueba. */
export const enDias = (n: number) =>
  new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

export interface Caso {
  g: Negocio;
  aviso: string;
  cuenta: string;
  id: string;
}

/** Una postulación leída por su negocio y, si se pide, respondida con un toque. */
export async function postulacionCon(
  db: PGlite,
  t: Equipo,
  toque: string | null = "me_interesa",
): Promise<Caso> {
  const g = await negocioNuevo(db);
  const aviso = await avisoVisible(db, g, t);
  const cuenta = await personaConPerfil(db);
  const id = await postularComo(db, cuenta, aviso);
  await enNegocio(db, g, async () => {
    await leer(db, [id]);
    if (toque) await responder(db, id, toque, toque === "esta_vez_no" ? "otra_persona" : null);
  });
  return { g, aviso, cuenta, id };
}

/**
 * El negocio propone una entrevista, con el negocio abierto. Devuelve su id.
 * Por llamada de fábrica: la primera entrevista en el local pide la dirección
 * verificada (direccionVerificada), desde la decisión del 12-dic-2026.
 */
export async function proponer(
  db: PGlite,
  id: string,
  fecha = enDias(1),
  hora = "10:00",
  op: string = crypto.randomUUID(),
  modalidad: "en_local" | "por_llamada" = "por_llamada",
): Promise<string> {
  const r = await db.query<{ e: string }>(
    "select empleo.proponer_entrevista($1, $2, $3::date, $4::time, $5) as e",
    [op, id, fecha, hora, modalidad],
  );
  return r.rows[0]?.e as string;
}

/** La situación y la versión de una entrevista, leídas sin puertas. */
export async function entrevista(
  db: PGlite,
  id: string,
): Promise<{ situacion: string; version: number; lado_que_cancelo: string | null }> {
  const r = await db.query<{ situacion: string; version: number; lado_que_cancelo: string | null }>(
    "select situacion, version, lado_que_cancelo from empleo.entrevista where id = $1",
    [id],
  );
  assert.isDefined(r.rows[0], "la entrevista no existe");
  return r.rows[0] as { situacion: string; version: number; lado_que_cancelo: string | null };
}

/** La persona acepta una entrevista con su versión de ahora, con la persona abierta. */
export async function aceptar(db: PGlite, e: string, version?: number): Promise<string> {
  const v = version ?? (await entrevistaVisible(db, e));
  const r = await db.query<{ s: string }>("select empleo.aceptar_entrevista($1, $2, $3) as s", [
    crypto.randomUUID(),
    e,
    v,
  ]);
  return r.rows[0]?.s as string;
}

/** La versión de la entrevista como la ve quien tiene el contexto abierto (sin puertas). */
async function entrevistaVisible(db: PGlite, e: string): Promise<number> {
  const r = await db.query<{ v: number }>(
    "select version as v from empleo.entrevista where id = $1",
    [e],
  );
  return r.rows[0]?.v as number;
}

/**
 * El equipo de Coddvisor verifica la dirección del local del negocio (RF-TAL-14,
 * decisión del 12-dic-2026): sin esa marca, la primera entrevista de un negocio
 * no es en el local. Devuelve cuándo quedó verificada.
 */
export async function direccionVerificada(
  db: PGlite,
  g: Negocio,
  t?: Equipo,
  local: string = g.local,
  verificada = true,
): Promise<string | null> {
  const quien = t ?? (await equipo(db));
  // La huella de la dirección como el equipo la vería hoy en el caso.
  const huella = await huellaDeHoy(db, g, local);
  return enEquipo(
    db,
    quien,
    async () =>
      (
        await db.query<{ en: string | null }>(
          "select empleo.verificar_direccion_del_local($1, $2, $3, $4) as en",
          [g.negocio, local, verificada, huella],
        )
      ).rows[0]?.en ?? null,
  );
}

/**
 * La huella de la dirección de un local tal como está hoy: la que el caso del
 * equipo entrega y verificar_direccion_del_local pide. Leída sin puertas.
 */
export async function huellaDeHoy(
  db: PGlite,
  g: Negocio,
  local: string = g.local,
): Promise<string> {
  const r = await db.query<{ h: string }>(
    "select empleo.huella_de_la_direccion(l.direccion, l.distrito, l.division_territorial) as h from nucleo.establecimiento l where l.tenant_id = $1 and l.id = $2",
    [g.negocio, local],
  );
  return r.rows[0]?.h ?? "0".repeat(64);
}

/** La consulta del RUC del negocio, anotada como la más reciente: de persona natural o no. */
export async function rucConsultado(
  db: PGlite,
  g: Negocio,
  personaNatural: boolean,
): Promise<void> {
  await enNegocio(db, g, () =>
    db.query(
      "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', $1, 'prueba', clock_timestamp())",
      [personaNatural],
    ),
  );
}

// ---------------------------------------------------------------------------
// R28: retirar un aviso y bloquear a un negocio (RF-TAL-13 y RF-TAL-17)
// ---------------------------------------------------------------------------

/** El caso pendiente de un aviso, por su motivo de entrada, leído sin puertas. */
export async function casoPendiente(db: PGlite, aviso: string, motivo: string): Promise<string> {
  const r = await db.query<{ id: string }>(
    "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = $2 and situacion = 'pendiente'",
    [aviso, motivo],
  );
  assert.isDefined(r.rows[0], `el aviso no tiene un caso pendiente de ${motivo}`);
  return r.rows[0]?.id as string;
}

/** Alguien sin cuenta reporta el aviso. Devuelve el caso de la cola. */
export async function reportado(db: PGlite, aviso: string): Promise<string> {
  await enContexto(
    db,
    async () => {},
    () =>
      db.query("select empleo.reportar_aviso($1, $2, 'posible_trata')", [
        crypto.randomUUID(),
        aviso,
      ]),
  );
  return casoPendiente(db, aviso, "reporte");
}

/** El equipo retira el aviso por un reporte. Devuelve el caso. */
export async function retirarAviso(db: PGlite, t: Equipo, aviso: string): Promise<string> {
  const caso = await reportado(db, aviso);
  await enEquipo(db, t, () =>
    db.query("select empleo.resolver_revision($1, false, 'no_es_un_trabajo')", [caso]),
  );
  return caso;
}

/** El negocio vuelve a publicar un aviso retirado y el equipo aprueba su vuelta. */
export async function volverAPublicar(
  db: PGlite,
  g: Negocio,
  t: Equipo,
  aviso: string,
): Promise<void> {
  await enNegocio(db, g, () =>
    db.query(
      "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
      [crypto.randomUUID(), aviso],
    ),
  );
  const vuelta = await casoPendiente(db, aviso, "aviso_retirado");
  await enEquipo(db, t, () =>
    db.query("select empleo.resolver_revision($1, true, null)", [vuelta]),
  );
}

/** La persona bloquea al negocio desde una postulación suya. */
export function bloquear(db: PGlite, cuenta: string, postulacion: string) {
  return enPersona(db, cuenta, () =>
    db.query("select empleo.bloquear_negocio($1, $2)", [crypto.randomUUID(), postulacion]),
  );
}

/** La persona retira una postulación suya, desde como la ve hoy. */
export function retirarse(db: PGlite, cuenta: string, postulacion: string) {
  return enPersona(db, cuenta, () =>
    db.query(
      "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
      [crypto.randomUUID(), postulacion],
    ),
  );
}

// ---------------------------------------------------------------------------
// R45: el perfil a toques (RF-TAL-53)
// ---------------------------------------------------------------------------

/**
 * Las listas del perfil de dos países de prueba, con sus requisitos y sus
 * distritos. XA usa los topes de todo país, salvo 5 oficios; XB, otras opciones y los suyos.
 */
export async function sembrarListasDelPerfil(db: PGlite): Promise<void> {
  await db.exec(`
    insert into empleo.opcion_de_perfil (pais_codigo, lista, codigo, nombre, orden, estado) values
      ('XA', 'estudios', 'primaria', 'Primaria', 1, 'activo'),
      ('XA', 'estudios', 'secundaria_completa', 'Secundaria completa', 2, 'activo'),
      ('XA', 'estudios', 'oficio_antiguo', 'Estudios de antes', 3, 'inactivo'),
      ('XA', 'anios_de_experiencia', 'sin_experiencia', 'Sin experiencia', 1, 'activo'),
      ('XA', 'anios_de_experiencia', 'de_1_a_3', 'De 1 a 3 años', 2, 'activo'),
      ('XA', 'tiempo', 'menos_de_1', 'Menos de 1 año', 1, 'activo'),
      ('XA', 'tiempo', 'de_1_a_3', 'De 1 a 3 años', 2, 'activo'),
      ('XA', 'tipo_de_negocio', 'panaderia', 'Panadería', 1, 'activo'),
      ('XA', 'tipo_de_negocio', 'bodega', 'Bodega', 2, 'activo'),
      ('XA', 'horario', 'mananas', 'Mañanas', 1, 'activo'),
      ('XA', 'horario', 'madrugadas', 'Madrugadas', 2, 'activo'),
      ('XA', 'jornada', 'tiempo_completo', 'Tiempo completo', 1, 'activo'),
      ('XA', 'jornada', 'por_horas', 'Por horas', 2, 'activo'),
      ('XB', 'estudios', 'nivel_basico', 'Nivel básico', 1, 'activo'),
      ('XB', 'horario', 'mananas', 'Por la mañana', 1, 'activo');
    insert into empleo.requisito (pais_codigo, codigo, nombre, deja_fuera, grupos, es_de_todo_oficio, es_para_el_perfil, orden) values
      ('XA', 'atender_clientes', 'Atender a los clientes', 'nunca ha atendido público', '{indispensable,suma,ensena}', true, true, 1),
      ('XA', 'masas_y_horno', 'Preparar masas y hornear', 'todavía no sabe hacerlo', '{indispensable,suma,ensena}', false, true, 2),
      ('XA', 'conocer_la_carta', 'Conocer la carta del local', 'no la conoce todavía', '{ensena}', false, true, 3),
      ('XA', 'conocer_los_productos', 'Conocer los productos del local', 'no los conoce todavía', '{suma,ensena}', false, false, 4);
    insert into empleo.requisito_de_oficio (pais_codigo, requisito_codigo, oficio_codigo) values
      ('XA', 'masas_y_horno', 'panaderia'), ('XA', 'conocer_la_carta', 'mesas'), ('XA', 'conocer_los_productos', 'ventas');
    insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
      (gen_random_uuid(), 'XA', 'talento.oficios_del_perfil', '2026-01-01', 5, 'prueba'),
      (gen_random_uuid(), 'XB', 'talento.oficios_del_perfil', '2026-01-01', 2, 'prueba'),
      (gen_random_uuid(), 'XB', 'talento.distritos_del_perfil', '2026-01-01', 1, 'prueba');
    insert into nucleo.division_territorial
        (pais_codigo, codigo, nombre, nombre_a_la_vista, otros_nombres, fuente, fecha_de_la_fuente)
      select 'XA', 'XA-000' || n, 'Distrito ' || n, 'Distrito ' || n || ', Lima', '{}'::text[], 'Lista de prueba', '2026-01-01'::date
        from generate_series(1, 7) n
      -- El de los negocios de prueba (negocioNuevo): con la lista cargada, su código tiene que estar.
      union all select 'XA', 'XA-01', 'Distrito', 'Distrito, XA', '{}'::text[], 'Lista de prueba', '2026-01-01'::date;
  `);
}

/**
 * Quienes ya postularon a un aviso eligieron su distrito y sus años de experiencia de las listas, en vez de
 * escribirlos: la copia que envían lleva el nombre de cada uno, y ese distrito está en la lista de su país. Entra
 * como uno que ya no se ofrece: con uno activo, el país pasaría a pedir su lista en los locales de las otras pruebas.
 */
export async function eligieronDeLasListas(
  db: Pick<PGlite, "query">,
  aviso: string,
): Promise<{ distrito: string; experiencia: string }> {
  const elegido = { distrito: "Comas de Prueba, Lima", experiencia: "De 1 a 3 años" };
  await db.query(
    `insert into nucleo.division_territorial (pais_codigo, codigo, nombre, nombre_a_la_vista, fuente, fecha_de_la_fuente, estado)
     select pais_codigo, 'prueba-comas', 'Comas de Prueba', $2, 'prueba', '2026-01-01', 'inactivo' from empleo.aviso_publicado where id = $1
     on conflict do nothing`,
    [aviso, elegido.distrito],
  );
  await db.query(
    `update empleo.postulacion set copia = copia || jsonb_build_object('distrito', $2::text, 'aniosDeExperiencia', $3::text)
      where aviso_publicado_id = $1`,
    [aviso, elegido.distrito, elegido.experiencia],
  );
  return elegido;
}
