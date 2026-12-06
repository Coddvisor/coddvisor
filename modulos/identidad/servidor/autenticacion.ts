// Better Auth 1.7.29 solo para entrar (identidad.md, «Entrar»): solo Google,
// tablas en español en control, ids UUIDv7, sin unir cuentas por correo, sin
// guardar los tokens de Google, la sesión resumida, nada se borra y el gancho
// del alta dentro de la misma transacción en que nace la cuenta. La membresía,
// los roles y los permisos no son de Better Auth: son de identidad.
import { getCurrentAdapter } from "@better-auth/core/context";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { sql } from "drizzle-orm";
import { esquema } from "../base/esquema.ts";
import { puedeDarseDeAlta } from "../dominio/alta.ts";
import { enUnPedido, envolver, type Transaccion } from "./adaptador.ts";

/** La cookie de la sesión: solo del dominio de Talento (prefijo __Host-: Secure, Path=/ y sin Domain). */
export const COOKIE_DE_SESION = "__Host-coddvisor-talento";

export interface OpcionesDeAutenticacion {
  /** Drizzle sobre la conexión que corre con el rol coddvisor_autenticacion. */
  readonly db: Parameters<typeof drizzleAdapter>[0];
  /** El origen de Talento, como https://talento.coddvisor.com. */
  readonly origen: string;
  /** El secreto con que Better Auth firma: del entorno, nunca del repositorio. */
  readonly secreto: string;
  readonly google: { readonly clienteId: string; readonly clienteSecreto: string };
  /** Solo para la prueba que muestra por qué hace falta el adaptador envuelto. */
  readonly envolverAdaptador?: boolean;
}

/** UUIDv7 (RFC 9562): 48 bits de milisegundos, versión 7 y variante 10. */
export function uuidv7(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  const ms = BigInt(Date.now());
  for (let i = 0; i < 6; i++) b[i] = Number((ms >> BigInt(8 * (5 - i))) & 0xffn);
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x70;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const estado = {
  estado: { type: "string", required: false, input: false, defaultValue: "activo" },
} as const;
const tiempos = { createdAt: "creadoEn", updatedAt: "actualizadoEn" } as const;

export function crearAutenticacion(o: OpcionesDeAutenticacion) {
  const configuracion = { provider: "pg", schema: esquema } as const;
  const adaptadorDrizzle = drizzleAdapter(o.db, { ...configuracion, transaction: true });
  type Opciones = Parameters<typeof adaptadorDrizzle>[0];
  // Cada transacción de Better Auth, con su adaptador y su candado: así crear
  // la cuenta se puede repetir (servidor/adaptador.ts, punto 5).
  const transaccion =
    (opciones: Opciones): Transaccion =>
    (cb) =>
      o.db.transaction((tx: typeof o.db) =>
        cb(
          drizzleAdapter(tx, { ...configuracion, transaction: false })(opciones),
          async (clave) => {
            await tx.execute(
              sql`select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(${clave}, 0))`,
            );
          },
        ),
      );
  const database =
    o.envolverAdaptador === false
      ? adaptadorDrizzle
      : (opciones: Opciones) => envolver(adaptadorDrizzle(opciones), transaccion(opciones));

  const auth = betterAuth({
    baseURL: o.origen,
    secret: o.secreto,
    trustedOrigins: [o.origen],
    database,
    emailAndPassword: { enabled: false },
    // Un error de la entrada vuelve a la pantalla de entrar de Talento, con su código.
    onAPIError: { errorURL: `${o.origen}/entrar` },
    advanced: {
      // La revisión del esquema de Better Auth pide columnas para los tokens,
      // que control.proveedor_cuenta no tiene a propósito. El esquema lo
      // revisan nuestras pruebas.
      database: { generateId: () => uuidv7(), validateSchema: false },
      // La IP no va en la sesión: va en identidad.entrada_red, con plazo.
      ipAddress: { disableIpTracking: true },
      // Sin el prefijo __Secure- de Better Auth: la cookie lleva su propio
      // nombre __Host-, que exige Secure, Path=/ y ningún Domain.
      // Better Auth apaga la revisión del origen y del regreso cuando corre en
      // pruebas (isTest). Aquí va encendida siempre, para que las pruebas
      // prueben lo mismo que corre en producción.
      disableOriginCheck: false,
      disableCSRFCheck: false,
      useSecureCookies: false,
      cookiePrefix: "coddvisor-talento",
      cookies: { session_token: { name: COOKIE_DE_SESION } },
      defaultCookieAttributes: { secure: true, httpOnly: true, sameSite: "lax", path: "/" },
    },
    telemetry: { enabled: false },
    user: {
      modelName: "cuenta",
      fields: {
        name: "nombre",
        email: "correo",
        emailVerified: "correoVerificado",
        image: "imagen",
        ...tiempos,
      },
      additionalFields: estado,
      deleteUser: { enabled: false },
      changeEmail: { enabled: false },
    },
    session: {
      modelName: "sesion",
      fields: {
        userId: "cuentaId",
        token: "tokenResumido",
        expiresAt: "venceEn",
        ipAddress: "direccionIp",
        userAgent: "agente",
        ...tiempos,
      },
      additionalFields: {
        ...estado,
        negocioActivo: { type: "string", required: false, input: false },
      },
    },
    account: {
      modelName: "proveedorCuenta",
      fields: {
        userId: "cuentaId",
        providerId: "proveedor",
        accountId: "idEnProveedor",
        scope: "alcance",
        ...tiempos,
      },
      additionalFields: estado,
      // Unir cuentas por correo, apagado: el mismo correo con otro
      // identificador de Google vuelve con account_not_linked.
      accountLinking: { enabled: false },
      updateAccountOnSignIn: false,
      storeAccountCookie: false,
    },
    verification: {
      modelName: "verificacion",
      fields: { identifier: "identificador", value: "valor", expiresAt: "venceEn", ...tiempos },
      additionalFields: estado,
      storeIdentifier: "hashed",
    },
    plugins: [
      {
        id: "alta-permitida",
        schema: {
          altaPermitida: {
            fields: {
              correo: { type: "string", required: true, input: false },
              vigenteDesde: { type: "date", required: true, input: false },
              vigenteHasta: { type: "date", required: false, input: false },
              estado: { type: "string", required: false, input: false },
            },
          },
        },
      },
    ],
    socialProviders: {
      google: {
        clientId: o.google.clienteId,
        clientSecret: o.google.clienteSecreto,
        includeGrantedScopes: false,
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (cuenta, ctx) => {
            // Lee dentro de la misma transacción en que nace la cuenta.
            const contexto = (ctx as { context?: { adapter?: unknown } } | null)?.context;
            const adaptador = await getCurrentAdapter(
              contexto?.adapter as Parameters<typeof getCurrentAdapter>[0],
            );
            const altas = (await adaptador.findMany({
              model: "altaPermitida",
              where: [
                { field: "correo", value: String(cuenta.email).toLowerCase() },
                { field: "estado", value: "activo" },
              ],
            })) as { vigenteDesde: Date; vigenteHasta: Date | null }[];
            const ok = puedeDarseDeAlta({
              correoVerificado: cuenta.emailVerified === true,
              altas: altas.map((a) => ({
                desde: new Date(a.vigenteDesde),
                hasta: a.vigenteHasta ? new Date(a.vigenteHasta) : null,
              })),
              ahora: new Date(),
            });
            return ok ? { data: cuenta } : false;
          },
        },
      },
    },
  });
  // Cada pedido recuerda los tokens en claro que vio, para que listar y cerrar
  // sesiones reconozcan la sesión propia (servidor/adaptador.ts).
  const handler = auth.handler;
  return Object.assign(auth, { handler: (pedido: Request) => enUnPedido(() => handler(pedido)) });
}

export type Autenticacion = ReturnType<typeof crearAutenticacion>;
