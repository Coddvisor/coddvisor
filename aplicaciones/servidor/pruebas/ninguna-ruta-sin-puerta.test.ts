// RF-TAL-01 (el caso «un pedido sin sesión a la cuenta responde 401»), por todas
// las rutas del servidor de Talento: sin sesión, ninguna ruta de datos responde
// con datos ni deja hacer nada. Recorre las rutas que la aplicación tiene
// registradas (app.routes), arma para cada una un pedido válido a partir de su
// contrato (así llega a su puerta y no se queda en «datos inválidos») y exige
// 401 (sin sesión) o 403 (sin su puerta), y nunca el 403 de la pared del
// origen, que responde antes de llegar a la ruta. Nunca 404: con un id inventado, una
// ruta que busca antes de revisar la sesión respondería 404 y pasaría por
// cerrada sin estarlo. Las pocas rutas abiertas a propósito están nombradas
// abajo, cada una con su razón: una ruta nueva sin sesión que no esté ahí hace
// fallar la prueba, y obliga a decidir si es pública.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador, negocioDePrueba, servidorEnPGlite } from "./apoyo.ts";
import { PERFIL_COMPLETO } from "./postulaciones-apoyo.ts";

type Esquema = {
  $ref?: string;
  type?: string | string[];
  format?: string;
  enum?: unknown[];
  const?: unknown;
  properties?: Record<string, Esquema>;
  required?: string[];
  items?: Esquema;
  minItems?: number;
  minimum?: number;
  exclusiveMinimum?: number;
  minLength?: number;
  pattern?: string;
  oneOf?: Esquema[];
  anyOf?: Esquema[];
  allOf?: Esquema[];
  default?: unknown;
};
type Documento = {
  paths: Record<string, Record<string, Operacion>>;
  components?: { schemas?: Record<string, Esquema> };
};
type Operacion = {
  parameters?: { name: string; in: string; required?: boolean; schema?: Esquema }[];
  requestBody?: { content?: Record<string, { schema?: Esquema }> };
};

/** Un valor que cumple el esquema: lo mínimo para que el pedido no se rechace por sus datos. */
function ejemplo(e: Esquema | undefined, doc: Documento, nombre = ""): unknown {
  if (!e) return null;
  if (e.$ref) {
    const destino = doc.components?.schemas?.[e.$ref.split("/").pop() ?? ""];
    return ejemplo(destino, doc, nombre);
  }
  if (e.const !== undefined) return e.const;
  if (e.enum) return e.enum[0];
  if (e.default !== undefined) return e.default;
  const alternativa = e.oneOf?.[0] ?? e.anyOf?.[0];
  if (alternativa) return ejemplo(alternativa, doc, nombre);
  if (e.allOf) return Object.assign({}, ...e.allOf.map((x) => ejemplo(x, doc, nombre)));
  const tipo = Array.isArray(e.type) ? (e.type.find((t) => t !== "null") ?? "null") : e.type;
  switch (tipo) {
    case "object": {
      const salida: Record<string, unknown> = {};
      for (const k of e.required ?? []) salida[k] = ejemplo(e.properties?.[k], doc, k);
      return salida;
    }
    case "array":
      return Array.from({ length: e.minItems ?? 0 }, () => ejemplo(e.items, doc, nombre));
    case "integer":
    case "number":
      return Math.max(e.minimum ?? 0, (e.exclusiveMinimum ?? 0) + 1, 1);
    case "boolean":
      return false;
    case "string": {
      if (e.format === "uuid") return "00000000-0000-7000-8000-000000000000";
      if (e.format === "date") return "2030-03-10";
      if (e.format === "date-time") return "2030-03-10T10:00:00.000Z";
      if (e.format === "email") return "alguien@example.com";
      if (e.pattern) {
        if (/\d\{4\}-/.test(e.pattern) || /\^\\d\{4\}/.test(e.pattern)) return "2030-03-10";
        if (/\d\{2\}:/.test(e.pattern) || /\[0-2\]/.test(e.pattern)) return "10:00";
        if (/\{64\}/.test(e.pattern)) return "0".repeat(64);
      }
      return "x".repeat(Math.max(e.minLength ?? 1, nombre === "codigo" ? 6 : 1));
    }
    default:
      return null;
  }
}

const UN_ID = "00000000-0000-7000-8000-000000000000";

/**
 * Las rutas abiertas a propósito, sin sesión, y por qué. Una ruta que no está
 * aquí y responde algo distinto de 401 o 403 sin sesión hace fallar la
 * prueba: o se cierra, o se agrega aquí con su razón.
 */
const PUBLICAS: Record<string, string> = {
  "GET /api/salud": "la salud del servidor: la mira quien lo vigila, sin datos",
  "GET /api/auth/*": "la entrada con Google (Better Auth): se defiende con su propio estado",
  "POST /api/auth/*":
    "la entrada con Google (se defiende con su propio estado) y con el correo y un código (con el origen, la cookie del navegador que lo pidió y los topes de la base, RF-TAL-55)",
  "GET /api/entrada":
    "lo que la pantalla de entrar pregunta: si se entra con el correo y el código que este navegador pidió (RF-TAL-55)",
  "GET /api/talento/publico/catalogos": "los catálogos de la lista pública (RF-TAL-07)",
  "GET /api/talento/publico/paises/:pais/distritos":
    "la lista de distritos de un país, que la web pide al registrar el negocio, sin cuenta (RF-TAL-32)",
  "GET /api/talento/publico/paises/:pais/perfil":
    "las listas con que se arma el perfil en un país, iguales para todos (RF-TAL-53)",
  "GET /api/talento/publico/paises/:pais/requisitos":
    "la lista de requisitos de un país, la misma de los avisos y del perfil (RF-TAL-30)",
  "GET /api/talento/publico/avisos": "la lista pública de avisos se ve sin cuenta (RF-TAL-07)",
  "GET /api/talento/publico/avisos/:id": "la ficha pública de un aviso (RF-TAL-07)",
  "POST /api/talento/publico/avisos/:id/reportes": "reportar un aviso sin cuenta (RF-TAL-17)",
  "POST /api/talento/publico/avisos/:id/vista":
    "contar que se abrió un aviso, sin identificar a nadie (RF-TAL-61)",
  "GET /api/talento/publico/cabeceras/:referencia":
    "la vista previa de un enlace compartido: lo que no está a la vista no dice nada del aviso (RF-TAL-31)",
  "POST /api/equipo/invitacion/ver":
    "cómo está una invitación al equipo, para quien tiene su enlace: sin sesión no dice nada más (RF-TAL-52)",
  "POST /api/talento/visitas": "el contador de visitas, sin identificar a nadie (RF-TAL-24)",
};

/**
 * Lo que el contrato no alcanza a decir: las pocas rutas cuyo cuerpo tiene una
 * forma que el esquema no dice (un código de seis cifras, una hora), para que el
 * pedido llegue a su puerta y no se quede en «datos inválidos».
 */
const A_MANO: Record<
  string,
  { cuerpo?: unknown; consulta?: string; ruta?: Record<string, string> }
> = {
  "POST /api/negocios": { cuerpo: negocioDePrueba() },
  "POST /api/equipo/segundo-paso": { cuerpo: { codigo: "123456" } },
  "POST /api/cuenta/segundo-paso": { cuerpo: { codigo: "123456" } },
  "POST /api/invitaciones/ver": { cuerpo: { codigo: `${UN_ID}.${"A".repeat(43)}` } },
  "POST /api/invitaciones/aceptar": { cuerpo: { codigo: `${UN_ID}.${"A".repeat(43)}` } },
  "POST /api/equipo/invitacion/ver": { cuerpo: { codigo: `${UN_ID}.${"A".repeat(43)}` } },
  "POST /api/equipo/invitacion/aceptar": { cuerpo: { codigo: `${UN_ID}.${"A".repeat(43)}` } },
  "POST /api/equipo/personas/invitaciones": {
    cuerpo: {
      opId: UN_ID,
      correo: "alguien@example.com",
      nombre: "Alguien",
      rol: "revisor",
      codigo: "123456",
    },
  },
  "POST /api/equipo/personas/:lugar/rol": {
    cuerpo: { opId: UN_ID, rol: "revisor", codigo: "123456" },
  },
  "POST /api/equipo/personas/:lugar/devolver": { cuerpo: { opId: UN_ID, codigo: "123456" } },
  "POST /api/equipo/personas/invitaciones/:id/reenviar": {
    cuerpo: { opId: UN_ID, envio: 1, codigo: "123456" },
  },
  "POST /api/negocio/integrantes/:id/:accion": {
    ruta: { accion: "suspender" },
    cuerpo: { opId: UN_ID, version: 1 },
  },
  "POST /api/talento/avisos": {
    cuerpo: {
      id: UN_ID,
      opId: UN_ID,
      establecimientoId: UN_ID,
      oficio: "cocina",
      puesto: "Ayudante de cocina",
      tareas: "Picar y lavar.",
      pideExperiencia: false,
      opciones: [
        { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
      ],
    },
  },
  "PUT /api/talento/avisos/:id": {
    cuerpo: {
      opId: UN_ID,
      version: 1,
      establecimientoId: UN_ID,
      oficio: "cocina",
      puesto: "Ayudante de cocina",
      tareas: "Picar y lavar.",
      pideExperiencia: false,
      opciones: [
        { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
      ],
    },
  },
  "PUT /api/talento/perfil": {
    cuerpo: { opId: UN_ID, version: null, ...PERFIL_COMPLETO },
  },
  "POST /api/talento/mensajes": {
    cuerpo: { opId: UN_ID, pais: "PE", asunto: "una_consulta", texto: "Una consulta" },
  },
  "GET /api/talento/mis-postulaciones": { consulta: "pais=PE" },
  "POST /api/talento/mis-novedades/vistas": {
    cuerpo: { hasta: "2026-12-01T00:00:00.000000Z" },
  },
  "GET /api/talento/terminos": { consulta: "pais=PE" },
  "POST /api/talento/terminos/aceptar": { cuerpo: { opId: UN_ID, pais: "PE", numero: 1 } },
  "GET /api/talento/negocio/terminos": { consulta: "pais=PE" },
  "POST /api/talento/negocio/terminos/aceptar": { cuerpo: { opId: UN_ID, pais: "PE", numero: 1 } },
  "POST /api/talento/negocio/postulaciones/:id/entrevistas": {
    cuerpo: { opId: UN_ID, fecha: "2030-03-10", hora: "10:00", modalidad: "por_llamada" },
  },
};

let google: GoogleFalso;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

describe("RF-TAL-01: ninguna ruta de datos responde sin sesión", () => {
  it("RF-TAL-01: sin sesión, cada ruta registrada responde 401 o 403, salvo las públicas a propósito", async () => {
    const s = await servidorEnPGlite();
    const doc = (
      s.app as unknown as { getOpenAPI31Document(o: object): Documento }
    ).getOpenAPI31Document({ openapi: "3.1.0", info: { title: "x", version: "1" } });
    const registradas = [
      ...new Set(
        s.app.routes
          .filter((r) => r.method !== "ALL" && r.path.startsWith("/api/"))
          .map((r) => `${r.method} ${r.path}`),
      ),
    ];
    // Hay mucho que recorrer: si un cambio dejara la lista casi vacía, no probaría nada.
    expect(registradas.length).toBeGreaterThan(50);
    // Una excepción que ya no existe es una excepción olvidada: se quita.
    expect(Object.keys(PUBLICAS).filter((k) => !registradas.includes(k))).toEqual([]);
    expect(Object.keys(A_MANO).filter((k) => !registradas.includes(k))).toEqual([]);

    const respuestas: Record<string, number> = {};
    const claves: Record<string, string | undefined> = {};
    for (const clave of registradas) {
      const [metodo = "", ruta = ""] = clave.split(" ");
      const mano = A_MANO[clave];
      const op = doc.paths[ruta.replace(/:([A-Za-z]+)/g, "{$1}")]?.[metodo.toLowerCase()];
      const direccion = ruta.replace(
        /:([A-Za-z]+)/g,
        (_, nombre: string) => mano?.ruta?.[nombre] ?? UN_ID,
      );
      const cuerpo =
        mano?.cuerpo ?? ejemplo(op?.requestBody?.content?.["application/json"]?.schema, doc);
      const consulta =
        mano?.consulta ??
        (op?.parameters ?? [])
          .filter((p) => p.in === "query" && p.required)
          .map((p) => `${p.name}=${encodeURIComponent(String(ejemplo(p.schema, doc, p.name)))}`)
          .join("&");
      // Sin sesión: un navegador nuevo, sin cookies, con el origen de Talento.
      const r = await new Navegador(s.app).pedir(`${direccion}${consulta ? `?${consulta}` : ""}`, {
        method: metodo,
        ...(metodo === "GET" ? {} : { body: JSON.stringify(cuerpo ?? {}) }),
      });
      respuestas[clave] = r.status;
      claves[clave] = ((await r.json().catch(() => ({}))) as { clave?: string }).clave;
    }

    // Cada pedido pasó la pared del origen y llegó a su ruta. Si el origen del
    // Navegador dejara de ser de confianza para la app, todo lo que no es GET
    // respondería 403 «otro origen» antes de llegar a su puerta, y ese 403
    // pasaría abajo por cerrado sin que nadie hubiera mirado la ruta.
    const enLaPared = Object.entries(claves)
      .filter(([, c]) => c === "identidad.errores.otro_origen")
      .map(([clave]) => clave);
    expect(enLaPared, "no llegaron a su ruta: el origen de la prueba no es de confianza").toEqual(
      [],
    );

    // Las públicas contestan sin romperse (nunca 5xx), y no se les pide estar cerradas.
    for (const clave of Object.keys(PUBLICAS))
      expect(respuestas[clave], `${clave}: ${PUBLICAS[clave]}`).toBeLessThan(500);
    // Todas las demás están cerradas: 401 (sin sesión) o 403 (sin su puerta). El 404
    // no cuenta: con un id inventado también lo daría una ruta sin puerta que busca.
    const abiertas = Object.entries(respuestas)
      .filter(([clave]) => !(clave in PUBLICAS))
      .filter(([, estado]) => ![401, 403].includes(estado))
      .map(([clave, estado]) => `${estado} ${clave}`);
    expect(abiertas).toEqual([]);
  });
});
