// Lo que comparten las pruebas de «El equipo se invita desde el panel» (R44 de
// Talento, RF-TAL-52): encender la parte que suma gente, que de fábrica no tiene
// ningún rol, y llamar a cada puerta como la llama el servidor.
import type { PGlite } from "@electric-sql/pglite";
import { assert } from "vitest";
import { codigoDeError, cuentaDePrueba } from "./apoyo.ts";
import { type Equipo, enEquipo, enPersona, equipo, resumen, sesionConGoogle } from "./talento.ts";

/** Enciende invitar, cambiar un rol y devolver: le da la parte a quien administra, como lo hará la solicitud 4. */
export async function encender(db: PGlite): Promise<void> {
  await db.exec(
    "insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values ('administrador', 'sumar_al_equipo', now() - interval '1 hour') on conflict do nothing",
  );
}

/** Hace algo mientras un rol no se ofrece al invitar, y lo deja como estaba. */
export async function sinOfrecer<T>(db: PGlite, rol: string, hacer: () => Promise<T>): Promise<T> {
  const ofrecer = (si: boolean) =>
    db.query("update control.rol_del_equipo set es_ofrecible_al_invitar = $1 where codigo = $2", [
      si,
      rol,
    ]);
  await ofrecer(false);
  try {
    return await hacer();
  } finally {
    await ofrecer(true);
  }
}

/** Quien administra, con su app que ya vale y el código dado en su sesión. */
export const administra = (db: PGlite): Promise<Equipo> => equipo(db, "administrador");

/** El paso de un código que esa cuenta todavía no usó: el servidor lo saca del código que se escribió. */
export async function pasoNuevo(db: PGlite, cuenta: string): Promise<number> {
  const { rows } = await db.query<{ n: number }>(
    "select ultimo_paso::int + 1 as n from control.segundo_paso where cuenta_id = $1 and estado = 'activo'",
    [cuenta],
  );
  return rows[0]?.n ?? 1;
}

/** Un error de la base: su código y su detalle. */
export interface Falla {
  readonly codigo: string;
  readonly detalle: string | null;
}
/** Corre algo que debe fallar y devuelve su código y su detalle. Si no falla, la prueba cae. */
export async function falla(que: Promise<unknown>): Promise<Falla> {
  try {
    await que;
  } catch (e) {
    const { code, detail } = e as { code?: string; detail?: string };
    assert.isString(code, String(e));
    return { codigo: code as string, detalle: detail ?? null };
  }
  throw new Error("no falló");
}

export interface Invitacion {
  readonly id: string;
  readonly numero_de_envio: number;
  readonly vence_en: Date;
  readonly enlace: string | null;
}
export interface PedidoDeInvitar {
  readonly correo?: string;
  readonly nombre?: string;
  readonly rol?: string;
  readonly op?: string;
  /** El paso del código. Si no se dice, uno nuevo; null, sin código. */
  readonly paso?: number | null;
}

/** Un correo que nadie más usa. */
export const correoNuevo = () => `lucia-${crypto.randomUUID()}@example.com`;

/** Invita por la puerta, como la persona del equipo. */
export async function invitar(
  db: PGlite,
  quien: Equipo,
  p: PedidoDeInvitar = {},
): Promise<Invitacion> {
  const paso = p.paso === undefined ? await pasoNuevo(db, quien.cuenta) : p.paso;
  return enEquipo(db, quien, async () => {
    const { rows } = await db.query<Invitacion>(
      "select * from identidad.invitar_al_equipo($1, $2, $3, $4, $5)",
      [
        p.op ?? crypto.randomUUID(),
        paso,
        p.correo ?? correoNuevo(),
        p.nombre ?? "Lucía",
        p.rol ?? "revisor",
      ],
    );
    return rows[0] as Invitacion;
  });
}

/** Envía otra vez por la puerta. */
export async function enviarOtraVez(
  db: PGlite,
  quien: Equipo,
  i: { id: string; numero_de_envio: number },
  p: { op?: string; paso?: number | null } = {},
): Promise<Invitacion> {
  const paso = p.paso === undefined ? await pasoNuevo(db, quien.cuenta) : p.paso;
  return enEquipo(db, quien, async () => {
    const { rows } = await db.query<Invitacion>(
      "select * from identidad.enviar_otra_vez_al_equipo($1, $2, $3, $4)",
      [p.op ?? crypto.randomUUID(), paso, i.id, i.numero_de_envio],
    );
    return rows[0] as Invitacion;
  });
}

/** Cancela por la puerta. No pide código. */
export const cancelar = (
  db: PGlite,
  quien: Equipo,
  i: { id: string; numero_de_envio: number },
  op: string = crypto.randomUUID(),
) =>
  enEquipo(db, quien, () =>
    db.query("select identidad.cancelar_invitacion_al_equipo($1, $2, $3)", [
      op,
      i.id,
      i.numero_de_envio,
    ]),
  );

export interface Fila {
  readonly situacion: string;
  readonly correo: string | null;
  readonly nombre: string | null;
  readonly numero_de_envio: number;
  readonly aceptada_por: string | null;
}
/** Cómo está la invitación en la base. */
export async function comoEsta(db: PGlite, id: string): Promise<Fila> {
  const { rows } = await db.query<Fila>(
    "select situacion, correo, nombre, numero_de_envio, aceptada_por from control.invitacion_al_equipo where id = $1",
    [id],
  );
  assert.lengthOf(rows, 1);
  return rows[0] as Fila;
}

/** El alta que deja nacer la cuenta del correo invitado: lleva el mismo id que su invitación. */
export async function altaDe(db: PGlite, id: string) {
  const { rows } = await db.query<{
    correo: string;
    estado: string;
    creado_por: string | null;
    actualizado_por: string | null;
  }>(
    "select correo, estado, creado_por, actualizado_por from control.alta_permitida where id = $1",
    [id],
  );
  return rows[0];
}

/** Si la cuenta de ese correo puede nacer hoy. */
export async function puedeNacer(db: PGlite, correo: string): Promise<boolean> {
  const { rows } = await db.query<{ si: boolean }>("select identidad.puede_nacer($1) as si", [
    correo,
  ]);
  return rows[0]?.si === true;
}

/** Deja vencida una invitación que todavía espera: nadie la vació todavía. */
export const vencer = (db: PGlite, id: string) =>
  db.query(
    "update control.invitacion_al_equipo set vence_en = now() - interval '1 minute' where id = $1",
    [id],
  );

export interface Invitada extends Equipo {
  readonly correo: string;
}
/**
 * La persona invitada, que entró con el Google de ese correo. De fábrica preparó
 * su app y dio su primer código en esta sesión: su app no «vale» todavía, y para
 * aceptar no hace falta.
 */
export async function personaCon(
  db: PGlite,
  correo: string,
  conApp: "nueva" | "de_antes" | "ninguna" = "nueva",
): Promise<Invitada> {
  const cuenta = await cuentaConSuAlta(db, correo);
  const sesion = await sesionConGoogle(db, cuenta);
  if (conApp !== "ninguna") {
    await db.query(
      `insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, ultimo_paso, confirmada_en, vale_desde, aviso_hasta)
         values (gen_random_uuid(), $1, 'cifrado', 'activo', 1, now() - $2::interval, $3::timestamptz, now() + interval '7 days')`,
      [
        cuenta,
        conApp === "nueva" ? "1 minute" : "30 days",
        conApp === "nueva" ? null : new Date(Date.now() - 28 * 86_400_000).toISOString(),
      ],
    );
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [cuenta, sesion],
    );
  }
  return { cuenta, sesion, correo };
}

/** Una cuenta que nace como la deja la entrada: sin un alta aparte, con la que le dio su invitación. */
async function cuentaConSuAlta(db: PGlite, correo: string): Promise<string> {
  if (!(await puedeNacer(db, correo))) return cuentaDePrueba(db, correo);
  const id = crypto.randomUUID();
  await db.query(
    "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'Nombre de Google', $2, true)",
    [id, correo],
  );
  return id;
}

/** Acepta por la puerta. Devuelve el lugar que recibió. */
export const aceptar = (
  db: PGlite,
  quien: Equipo,
  i: { id: string; enlace: string | null },
): Promise<string> =>
  enPersona(db, quien.cuenta, async () => {
    const { rows } = await db.query<{ a: string }>(
      "select identidad.aceptar_invitacion_al_equipo($1, $2, $3) as a",
      [i.id, resumen(i.enlace ?? ""), quien.sesion],
    );
    return rows[0]?.a as string;
  });

/** Los cambios anotados de una invitación, un lugar o una persona, del primero al último. */
export async function anotados(db: PGlite, columna: "invitacion_id" | "cuenta_id", valor: string) {
  const { rows } = await db.query<{
    tipo: string;
    origen: string;
    actor_id: string | null;
    cuenta_id: string | null;
    rol_antes: string | null;
    rol_despues: string | null;
  }>(
    `select tipo, origen, actor_id, cuenta_id, rol_antes, rol_despues
       from control.cambio_del_equipo where ${columna} = $1 order by creado_en, id`,
    [valor],
  );
  return rows;
}

/** El código con que falla una orden escrita directo, sin cuenta abierta y en su propia transacción, o null si pasó y quedó. */
export async function directo(
  db: PGlite,
  sql: string,
  datos: unknown[] = [],
): Promise<string | null> {
  await db.exec("begin");
  const codigo = await codigoDeError(db, sql, datos);
  if (codigo !== null) {
    await db.exec("rollback");
    return codigo;
  }
  // Lo que se revisa al confirmar también cuenta.
  try {
    await db.exec("commit");
    return null;
  } catch (e) {
    await db.exec("rollback");
    return (e as { code?: string }).code ?? String(e);
  }
}
