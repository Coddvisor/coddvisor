// Un adaptador que envuelve al de Drizzle de Better Auth, sin tocar la librería:
// 1. Nadie borra: delete, deleteMany y consumeOne pasan a estado = 'eliminado',
//    y toda lectura o cambio ignora las filas eliminadas.
// 2. La sesión se guarda resumida: el token se guarda como SHA-256 y se busca
//    por su resumen. Quien llama sigue viendo el token en claro cuando lo
//    conoce (lo buscó por él en este pedido); si no, ve «resumido:<hex>», que
//    vuelve a buscar la misma fila sin resumirla otra vez. Así listar y cerrar
//    sesiones cierra de verdad. Una cookie con ese valor no sirve: Better Auth
//    la firma con su secreto.
// 3. La sesión no guarda la IP (control.sesion la rechaza): va en
//    identidad.entrada_red, con plazo.
// 4. La cuenta en el proveedor no guarda sus tokens: la tabla no tiene dónde.
// 5. Crear la cuenta se puede repetir: dos entradas a la vez de la misma
//    persona nueva (dos pestañas, un doble clic) se ordenan con un candado por
//    correo, y la segunda recibe la cuenta que creó la primera. Solo si su
//    proveedor es el mismo (proveedor, id_en_proveedor): nunca se une por correo.
// 6. Una sesión es de un solo sistema: cada aplicación crea las suyas con su
//    sistema y solo ve y cambia esas. La cookie de Talento con el nombre de la
//    del sistema, firmada con la misma llave, no encuentra ninguna sesión. Nadie
//    cambia por aquí el sistema ni el último uso (plan de «Entrar con Google»),
//    ni cómo nació la sesión: se dice al crearla y después no cambia (RF-TAL-55).
// Sale del ensayo de Better Auth 1.7.29 (identidad.md, «Entrar»).
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import { APIError } from "better-auth/api";
import type { SQL } from "drizzle-orm";
import { esDe } from "./registro.ts";

type Where = { field: string; value: unknown; operator?: string; connector?: "AND" | "OR" };
type Fila = Record<string, unknown> | null | undefined;
// biome-ignore lint: el tipo de la librería es interno; se usa su forma.
type Adaptador = any;

export const resumir = (token: string): string => createHash("sha256").update(token).digest("hex");

const MODELOS = new Set(["user", "session", "account", "verification"]);
const SESION = "session";
/** La base frena la sesión de un Google que ya se soltó (identidad.sesion_de_un_google_que_sigue). */
const GOOGLE_SOLTADO = "CV381";
/** Lo que nadie cambia de una sesión por Better Auth (punto 6). */
const SOLO_DE_LA_BASE = ["sistemaCodigo", "ultimoUsoEn"] as const;
/** El prefijo de un token que el adaptador entregó ya resumido. */
const RESUMIDO = "resumido:";

/** Los tokens en claro que se vieron en este pedido, por su resumen. Solo vive lo que dura el pedido. */
const delPedido = new AsyncLocalStorage<Map<string, string>>();

/** Corre fn con su propio registro de tokens del pedido (lo usa el handler de Better Auth). */
export function enUnPedido<T>(fn: () => T): T {
  return delPedido.run(new Map(), fn);
}

/** Agrega estado <> 'eliminado' a un where y, en la sesión, que sea del sistema de la aplicación. */
function vivo(model: string, where: Where[] | undefined, sistema: string): Where[] | undefined {
  if (!MODELOS.has(model)) return where;
  const deSuSistema: Where[] =
    model === SESION
      ? [{ field: "sistemaCodigo", value: sistema, operator: "eq", connector: "AND" }]
      : [];
  return [
    ...(where ?? []),
    { field: "estado", value: "eliminado", operator: "ne", connector: "AND" },
    ...deSuSistema,
  ];
}

/** En la sesión, cambia cada token del where por su resumen y recuerda cuál era cuál. */
function resumirWhere(model: string, where: Where[] | undefined) {
  const claros = new Map<string, string>();
  if (model !== SESION || !where) return { where, claros };
  const nuevo = where.map((w) => {
    if (w.field !== "token") return w;
    const r = (v: unknown) => {
      const s = String(v);
      if (s.startsWith(RESUMIDO)) return s.slice(RESUMIDO.length);
      const h = resumir(s);
      claros.set(h, s);
      delPedido.getStore()?.set(h, s);
      return h;
    };
    return { ...w, value: Array.isArray(w.value) ? w.value.map(r) : r(w.value) };
  });
  return { where: nuevo, claros };
}

/**
 * Quita las cuentas del proveedor ya eliminadas de las que Better Auth pide junto con la persona
 * (join): el where no las alcanza, y un Google soltado contaría como suyo (RF-TAL-55).
 */
function sinSoltados<T extends Fila>(fila: T): T {
  if (!fila || !Array.isArray(fila.account)) return fila;
  const siguen = fila.account.filter((c: Fila) => c?.estado !== "eliminado");
  return { ...fila, account: siguen } as T;
}

function devolverClaro<T extends Fila>(model: string, fila: T, claros: Map<string, string>): T {
  if (model !== SESION || !fila || typeof fila.token !== "string") return fila;
  const claro = claros.get(fila.token) ?? delPedido.getStore()?.get(fila.token);
  return { ...fila, token: claro ?? `${RESUMIDO}${fila.token}` } as T;
}

/** Toma un candado por la clave hasta el final de la transacción. */
export type Bloquear = (clave: string) => Promise<void>;

/** Una consulta en la misma transacción, para llamar a una puerta de la base. */
export type Consultar = <F>(consulta: SQL) => Promise<F[]>;

/** Cómo abrir una transacción con un adaptador sobre ella, su candado y sus consultas. */
export type Transaccion = <T>(
  cb: (trx: Adaptador, bloquear: Bloquear, consultar: Consultar) => Promise<T>,
) => Promise<T>;

/** Las consultas de cada adaptador que vive en una transacción. */
const consultas = new WeakMap<object, Consultar>();

/** Cómo consultar en la transacción de ese adaptador. Fuera de una, es un error de quien programa. */
export function consultarEn(adaptador: object): Consultar {
  const consultar = consultas.get(adaptador);
  if (!consultar) throw new Error("identidad: ese adaptador no está en una transacción");
  return consultar;
}

/**
 * Envuelve el adaptador. Con transaccion, cada transacción sabe tomar un
 * candado (pg_advisory_xact_lock) y crear la cuenta se puede repetir (punto 5).
 * El sistema es el de la aplicación: solo ve y crea sesiones de él (punto 6).
 */
export function envolver(
  base: Adaptador,
  transaccion: Transaccion | undefined,
  bloquear: Bloquear | undefined,
  sistema: string,
): Adaptador {
  const prep = (model: string, where?: Where[]) => {
    const { where: w, claros } = resumirWhere(model, where);
    return { where: vivo(model, w, sistema), claros };
  };
  /** Las cuentas que esta transacción no creó: ya existían cuando quiso crearlas. */
  const yaExistian = new Set<string>();
  return {
    ...base,
    async transaction(cb: (trx: Adaptador) => Promise<unknown>) {
      if (transaccion)
        return transaccion((trx, b, consultar) => {
          const adaptador = envolver(trx, undefined, b, sistema);
          consultas.set(adaptador, consultar);
          return cb(adaptador);
        });
      return base.transaction((trx: Adaptador) => cb(envolver(trx, undefined, undefined, sistema)));
    },
    async create(args: { model: string; data: Record<string, unknown> }) {
      if (args.model === "user" && bloquear && typeof args.data.email === "string") {
        const correo = args.data.email.toLowerCase();
        await bloquear(`cuenta|${correo}`);
        const existente = await base.findOne({
          model: "user",
          where: vivo("user", [{ field: "email", value: correo }], sistema),
        });
        if (existente) {
          yaExistian.add(String(existente.id));
          return existente;
        }
        return base.create(args);
      }
      if (args.model === "account") {
        const cuenta = String(args.data.userId);
        if (yaExistian.has(cuenta)) {
          // La cuenta la creó otra entrada: solo vale si es del mismo
          // proveedor. Otro identificador con el mismo correo no se une.
          const existente = await base.findOne({
            model: "account",
            where: vivo(
              "account",
              [
                { field: "providerId", value: args.data.providerId },
                { field: "accountId", value: args.data.accountId, connector: "AND" },
              ],
              sistema,
            ),
          });
          if (existente && String(existente.userId) === cuenta) return existente;
          throw new Error("La cuenta con ese correo es de otro proveedor: no se une por correo");
        }
        return base.create({ ...args, data: sinTokens(args.data) });
      }
      if (args.model === SESION && typeof args.data.token === "string") {
        const { ipAddress: _ip, ...datos } = sinLoDeLaBase(args.data);
        const claro = args.data.token;
        delPedido.getStore()?.set(resumir(claro), claro);
        const fila = await base
          .create({
            ...args,
            data: { ...datos, token: resumir(claro), sistemaCodigo: sistema },
          })
          .catch((e: unknown) => {
            // Un código soltó ese Google mientras volvía: la entrada le dice que pida uno (RF-TAL-55).
            if (esDe(e, GOOGLE_SOLTADO))
              throw new APIError("FORBIDDEN", { code: "correo_pide_codigo" });
            throw e;
          });
        return fila ? { ...fila, token: claro } : fila;
      }
      return base.create(args);
    },
    async findOne(args: { model: string; where: Where[] }) {
      const { where, claros } = prep(args.model, args.where);
      return devolverClaro(args.model, sinSoltados(await base.findOne({ ...args, where })), claros);
    },
    async findMany(args: { model: string; where?: Where[] }) {
      const { where, claros } = prep(args.model, args.where);
      const filas = (await base.findMany({ ...args, where })) as Fila[];
      return filas.map((f) => devolverClaro(args.model, sinSoltados(f), claros));
    },
    async count(args: { model: string; where?: Where[] }) {
      return base.count({ ...args, where: prep(args.model, args.where).where });
    },
    async update(args: { model: string; where: Where[]; update: Record<string, unknown> }) {
      const { where, claros } = prep(args.model, args.where);
      const update = limpiar(args.model, args.update);
      return devolverClaro(args.model, await base.update({ ...args, where, update }), claros);
    },
    async updateMany(args: { model: string; where: Where[]; update: Record<string, unknown> }) {
      const update = limpiar(args.model, args.update);
      return base.updateMany({ ...args, where: prep(args.model, args.where).where, update });
    },
    async incrementOne(args: { model: string; where: Where[] }) {
      return base.incrementOne({ ...args, where: prep(args.model, args.where).where });
    },
    // Borrar es cambiar el estado.
    async delete(args: { model: string; where: Where[] }) {
      await base.updateMany({
        model: args.model,
        where: prep(args.model, args.where).where,
        update: { estado: "eliminado" },
      });
    },
    async deleteMany(args: { model: string; where: Where[] }) {
      return base.updateMany({
        model: args.model,
        where: prep(args.model, args.where).where,
        update: { estado: "eliminado" },
      });
    },
    // Usar una verificación una sola vez: un update atómico de activo a eliminado.
    async consumeOne(args: { model: string; where: Where[] }) {
      const { where, claros } = prep(args.model, args.where);
      const fila = await base.update({ model: args.model, where, update: { estado: "eliminado" } });
      return devolverClaro(args.model, fila, claros);
    },
  };
}

/** Lo que nunca se guarda al cambiar una fila: los tokens del proveedor, y de la sesión la IP, el sistema, el último uso y cómo nació. */
function limpiar(model: string, datos: Record<string, unknown>): Record<string, unknown> {
  if (model === "account") return sinTokens(datos);
  if (model === SESION) {
    const { ipAddress: _ip, entroCon: _comoNacio, ...resto } = sinLoDeLaBase(datos);
    return resto;
  }
  return datos;
}

/** Quita de una sesión lo que solo cambia la base (punto 6). */
function sinLoDeLaBase(datos: Record<string, unknown>): Record<string, unknown> {
  const resto = { ...datos };
  for (const campo of SOLO_DE_LA_BASE) delete resto[campo];
  return resto;
}

/** Quita los tokens del proveedor: control.proveedor_cuenta no tiene dónde guardarlos. */
export function sinTokens(fila: Record<string, unknown>): Record<string, unknown> {
  const {
    accessToken,
    refreshToken,
    idToken,
    accessTokenExpiresAt,
    refreshTokenExpiresAt,
    password,
    ...resto
  } = fila;
  return resto;
}
