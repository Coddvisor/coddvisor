// Lo que comparten las pruebas del servidor: la app entera sobre una base
// migrada (PGlite o PostgreSQL en Docker), con el Google falso y un cliente
// que guarda las cookies como un navegador.
import { createHash } from "node:crypto";
import { baseMigrada } from "@coddvisor/base/pruebas";
import type { ReglasDeIdentificadorPorPais } from "@coddvisor/identidad/contratos";
import { CLIENTE, type GoogleFalso, type Perfil } from "@coddvisor/identidad/pruebas/google-falso";
import { sembrarPeru } from "@coddvisor/pais-pe";
import type { PGlite } from "@electric-sql/pglite";
import { crearApp, type DependenciasDelServidor } from "../src/app.ts";
import type { Conexion } from "../src/conexion.ts";
import { conexionPGlite } from "../src/conexion-pglite.ts";
import type { Entorno } from "../src/entorno.ts";
import { identificadoresPorPais } from "../src/identificadores.ts";

export const ORIGEN = "https://talento.coddvisor.test";
export const COOKIE = "__Host-coddvisor-talento";
/** La que lleva cifrado lo que hace falta para terminar de entrar (R32). */
export const COOKIE_DE_LA_ENTRADA = `${COOKIE}.oauth_state`;

export const entornoDePrueba = (base = "postgres://no-se-usa"): Entorno => ({
  TALENTO_ORIGEN: ORIGEN,
  AUTENTICACION_SECRETO: "secreto-de-prueba-que-no-es-de-nadie-0123456789",
  GOOGLE_CLIENTE_ID: CLIENTE,
  GOOGLE_CLIENTE_SECRETO: "secreto-del-cliente-de-prueba",
  PORTERO_LLAVE: `llave-del-portero-de-prueba-${crypto.randomUUID()}`,
  SEGUNDO_PASO_LLAVE: `llave-del-segundo-paso-de-prueba-${crypto.randomUUID()}`,
  BASE_DE_DATOS_URL: base,
  BASE_DE_DATOS_URL_AUTENTICACION: base,
  REPORTES_POR_IP_POR_HORA: 30,
  VISITAS_POR_IP_POR_HORA: 300,
  INVITACIONES_POR_IP_POR_HORA: 60,
  CABECERA_DE_LA_IP: "cf-connecting-ip",
  BASE_DE_DATOS_CONEXIONES: 2,
  BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA: 8,
  PUERTO: 8787,
});

/**
 * Las reglas de identificador de las pruebas: las de verdad más la de «XA», el
 * país de prueba de las pruebas del servidor, que deja pasar cualquier texto.
 * Sin ella, un negocio de prueba con un identificador cualquiera no abriría
 * (R29: un país sin regla no abre negocios). «XA» solo existe en las pruebas.
 */
export const IDENTIFICADORES_DE_PRUEBA: ReglasDeIdentificadorPorPais = {
  ...identificadoresPorPais(),
  XA: {
    revisar: (escrito) => {
      const identificador = escrito.trim();
      return identificador === "" ? { pasa: false } : { pasa: true, identificador };
    },
    esDePersonaNatural: () => false,
  },
};

export const resumen = (texto: string) => createHash("sha256").update(texto).digest("hex");

export interface Servidor {
  app: ReturnType<typeof crearApp>;
  conexion: Conexion;
  entorno: Entorno;
}

/**
 * La app sobre PGlite con todas las migraciones, la llave del portero puesta y
 * el Perú sembrado. Las consultas del país y el reloj, si la prueba los pasa.
 */
export async function servidorEnPGlite({
  entorno = entornoDePrueba(),
  ...extra
}: Pick<
  DependenciasDelServidor,
  | "consultas"
  | "identificadores"
  | "ahora"
  | "correo"
  | "frenoDeReportes"
  | "frenoDeVisitas"
  | "frenoDeVistas"
> & {
  entorno?: Entorno;
} = {}): Promise<Servidor & { pg: PGlite }> {
  const pg = await baseMigrada();
  await pg.query("select portero.poner_llave($1)", [resumen(entorno.PORTERO_LLAVE)]);
  await sembrarPeru((q, v) => pg.query(q, [...v]));
  const conexion = await conexionPGlite(pg);
  return {
    app: crearApp({ entorno, conexion, identificadores: IDENTIFICADORES_DE_PRUEBA, ...extra }),
    conexion,
    entorno,
    pg,
  };
}

/** Quien atiende los pedidos: la app en Node (app.request) o el motor de Supabase (motor/motor.ts). */
export interface QuienAtiende {
  request(url: string, init: RequestInit): Response | Promise<Response>;
}

/** Un navegador mínimo: guarda las cookies que recibe y manda el origen de Talento. */
export class Navegador {
  readonly cookies = new Map<string, string>();
  ultimasCookies: string[] = [];
  private readonly app: QuienAtiende;
  private readonly origen: string;
  constructor(app: QuienAtiende, origen = ORIGEN) {
    this.app = app;
    this.origen = origen;
  }

  async pedir(ruta: string, init: RequestInit & { sinOrigen?: boolean } = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    if (this.cookies.size > 0)
      headers.set("cookie", [...this.cookies].map(([n, v]) => `${n}=${v}`).join("; "));
    const metodo = (init.method ?? "GET").toUpperCase();
    if (!init.sinOrigen && metodo !== "GET" && !headers.has("origin"))
      headers.set("origin", this.origen);
    if (init.body !== undefined && !headers.has("content-type"))
      headers.set("content-type", "application/json");
    const r = await this.app.request(new URL(ruta, ORIGEN).toString(), { ...init, headers });
    this.ultimasCookies = r.headers.getSetCookie();
    for (const c of this.ultimasCookies) {
      const [par] = c.split(";");
      const i = par?.indexOf("=") ?? -1;
      if (!par || i < 0) continue;
      const nombre = par.slice(0, i);
      const valor = par.slice(i + 1);
      if (valor === "" || /max-age=0/i.test(c)) this.cookies.delete(nombre);
      else this.cookies.set(nombre, valor);
    }
    return r;
  }

  /** Entra con Google (falso): pide la entrada y vuelve con el código. */
  async entrar(google: GoogleFalso, perfil: Perfil): Promise<Response> {
    const inicio = await this.pedir("/api/auth/sign-in/social", {
      method: "POST",
      body: JSON.stringify({ provider: "google", callbackURL: "/", disableRedirect: true }),
    });
    if (inicio.status !== 200) throw new Error(`sign-in/social: ${inicio.status}`);
    const { url } = (await inicio.json()) as { url: string };
    const state = new URL(url).searchParams.get("state") ?? "";
    return this.pedir(
      `/api/auth/callback/google?code=${encodeURIComponent(google.codigoPara(perfil))}&state=${encodeURIComponent(state)}`,
    );
  }
}

export const perfil = (p: Partial<Perfil> = {}): Perfil => ({
  sub: `sub-${crypto.randomUUID()}`,
  email: `persona-${crypto.randomUUID().slice(0, 8)}@example.com`,
  email_verified: true,
  name: "Persona de Prueba",
  ...p,
});

/** Anota un alta permitida, como lo haría el equipo (fuera del servidor). */
export async function permitirAlta(
  ejecutar: (sql: string, params: unknown[]) => Promise<unknown>,
  correo: string,
) {
  await ejecutar(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [correo],
  );
}

/** Un negocio del Perú, con un RUC de prueba y su local en Lima. */
export const negocioEnPeru = (ruc: string, nombre = "Pollería de Prueba") => ({
  opId: crypto.randomUUID(),
  nombre,
  empresa: { identificadorTributario: ruc, paisCodigo: "PE" },
  local: {
    nombre: "Local principal",
    direccion: "Jirón Secreto 742, frente al parque",
    distrito: "San Juan de Lurigancho",
    zonaHoraria: "America/Lima",
  },
});

export const negocioDePrueba = (opId = crypto.randomUUID(), nombre = "Bodega de Prueba") => ({
  opId,
  nombre,
  // Un RUC, un negocio (R10): cada negocio de prueba con su propio identificador.
  empresa: { identificadorTributario: `x-${crypto.randomUUID().slice(0, 18)}`, paisCodigo: "XA" },
  local: {
    nombre: "Local principal",
    direccion: "Calle de Prueba 123",
    distrito: "Distrito de Prueba",
    zonaHoraria: "UTC",
  },
});

/**
 * Deja todas las sesiones como nacidas hace 13 horas. La base no lo permite
 * (creado_en lo ponen sus sellos), así que aquí se apagan un momento: para probar
 * que una entrada con Google deja de abrir la revisión (RF-TAL-06, R50).
 */
export const ENVEJECER_SESIONES = `do $$ begin
  alter table control.sesion disable trigger sello;
  update control.sesion set creado_en = now() - interval '13 hours';
  alter table control.sesion enable trigger sello;
end $$`;
