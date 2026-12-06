// Un adaptador que envuelve al de Drizzle de Better Auth, sin tocar la librería:
// 1. Nadie borra: delete, deleteMany y consumeOne pasan a estado = 'eliminado',
//    y toda lectura o cambio ignora las filas eliminadas.
// 2. La sesión se guarda resumida: el token se guarda como SHA-256 y se busca
//    por su resumen. Quien llama sigue viendo el token en claro.
// 3. La sesión no guarda la IP (control.sesion la rechaza): va en
//    identidad.entrada_red, con plazo.
// 4. La cuenta en el proveedor no guarda sus tokens: la tabla no tiene dónde.
// Sale del ensayo de Better Auth 1.7.29 (identidad.md, «Entrar»).
import { createHash } from "node:crypto";

type Where = { field: string; value: unknown; operator?: string; connector?: "AND" | "OR" };
type Fila = Record<string, unknown> | null | undefined;
// biome-ignore lint: el tipo de la librería es interno; se usa su forma.
type Adaptador = any;

export const resumir = (token: string): string => createHash("sha256").update(token).digest("hex");

const MODELOS = new Set(["user", "session", "account", "verification"]);
const SESION = "session";

/** Agrega estado <> 'eliminado' a un where. */
function vivo(model: string, where: Where[] | undefined): Where[] | undefined {
  if (!MODELOS.has(model)) return where;
  return [
    ...(where ?? []),
    { field: "estado", value: "eliminado", operator: "ne", connector: "AND" },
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
      const h = resumir(s);
      claros.set(h, s);
      return h;
    };
    return { ...w, value: Array.isArray(w.value) ? w.value.map(r) : r(w.value) };
  });
  return { where: nuevo, claros };
}

function devolverClaro<T extends Fila>(model: string, fila: T, claros: Map<string, string>): T {
  if (model !== SESION || !fila || typeof fila.token !== "string") return fila;
  const claro = claros.get(fila.token);
  return claro ? ({ ...fila, token: claro } as T) : fila;
}

export function envolver(base: Adaptador): Adaptador {
  const prep = (model: string, where?: Where[]) => {
    const { where: w, claros } = resumirWhere(model, where);
    return { where: vivo(model, w), claros };
  };
  return {
    ...base,
    async transaction(cb: (trx: Adaptador) => Promise<unknown>) {
      return base.transaction((trx: Adaptador) => cb(envolver(trx)));
    },
    async create(args: { model: string; data: Record<string, unknown> }) {
      if (args.model === "account") return base.create({ ...args, data: sinTokens(args.data) });
      if (args.model === SESION && typeof args.data.token === "string") {
        const { ipAddress: _ip, ...datos } = args.data;
        const claro = args.data.token;
        const fila = await base.create({ ...args, data: { ...datos, token: resumir(claro) } });
        return fila ? { ...fila, token: claro } : fila;
      }
      return base.create(args);
    },
    async findOne(args: { model: string; where: Where[] }) {
      const { where, claros } = prep(args.model, args.where);
      return devolverClaro(args.model, await base.findOne({ ...args, where }), claros);
    },
    async findMany(args: { model: string; where?: Where[] }) {
      const { where, claros } = prep(args.model, args.where);
      const filas = (await base.findMany({ ...args, where })) as Fila[];
      return filas.map((f) => devolverClaro(args.model, f, claros));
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

/** Lo que nunca se guarda al cambiar una fila: los tokens del proveedor y la IP de la sesión. */
function limpiar(model: string, datos: Record<string, unknown>): Record<string, unknown> {
  if (model === "account") return sinTokens(datos);
  if (model === SESION) {
    const { ipAddress: _ip, ...resto } = datos;
    return resto;
  }
  return datos;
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
