// Un Wrangler y un Cloudflare de ensayo, para probar la publicación en dos pasos
// (despliegue.ts, publicarEnDosPasos) sin tocar Cloudflare. Hace lo que dicen la
// documentación de Cloudflare y el Wrangler fijado en su candado, leídos el
// 12-dic-2026:
//   - «versions upload» sube una versión sin ponerla en línea y deja su número en
//     el archivo de WRANGLER_OUTPUT_FILE_PATH (una línea JSON, type «version-upload»);
//     sus secretos se suman a los de la versión anterior (--secrets-file);
//   - «versions deploy a@100% b@0%» reparte las visitas entre dos versiones, y
//     una puede tener el 0 %;
//   - «deployments status --json» dice qué versiones están en línea y con cuánto;
//   - «rollback <versión>» deja esa versión con el 100 %;
//   - el encabezado Cloudflare-Workers-Version-Overrides elige una versión que
//     está en línea, también con el 0 % (developers.cloudflare.com/workers/versions-and-deployments/version-overrides/).
//     Si Cloudflare no lo respetara, responde la del 100 %: es lo que se quiere
//     poder probar.
// Cada versión responde como el panel apagado (la raíz lleva con 303 a la
// espera, la espera es una página, /api responde 410), o rota, según su
// comportamiento. Dice qué versión respondió si el encabezado pide esa misma
// versión, o si se le pregunta cuál es (ENCABEZADOS.preguntarVersion), y ella
// trae los metadatos (las de antes no los traen).
// No es un archivo de pruebas: lo usa dos-pasos.test.ts.

import { appendFileSync, readFileSync } from "node:fs";
import { ENCABEZADOS, SEGURIDAD_DE_LA_COMUNIDAD, SOLO_CON_CIFRADO, TIPOS_DE_LA_COMUNIDAD } from "../../../aplicaciones/repartidor/publico.ts";
import type { Programa } from "../despliegue.ts";

/**
 * Cómo responde una versión: bien; rota para todos; rota recién cuando tiene el
 * 100 % de las visitas (con el 0 % anda); rota para quien no la pide con el
 * encabezado; o bien en el panel y rota en la comunidad.
 */
export type Comportamiento = "bien" | "rota" | "rotaAlCien" | "rotaSinElEncabezado" | "rompeLaComunidad";

export interface Llamada {
  readonly programa: string;
  readonly argumentos: readonly string[];
  readonly entorno: Readonly<Record<string, string>>;
  /** Lo que tenían los archivos de --secrets-file y --env-file mientras existían. */
  readonly archivos: Readonly<Record<string, string>>;
}

export interface OpcionesDelEnsayo {
  /** La versión en línea al empezar, o null si Wrangler no puede decirla. Es de antes: no dice qué versión es. */
  readonly enLinea?: string | null;
  /** Cómo responde cada versión que se sube, en orden. Las que no están aquí responden bien. */
  readonly comportamientos?: readonly Comportamiento[];
  /** Si Cloudflare elige la versión que pide el encabezado. */
  readonly respetaElEncabezado?: boolean;
  /**
   * Si un reparto nuevo nunca llega a todos los centros de datos: después de cada
   * «versions deploy», «rollback» o «deploy», sigue respondiendo la versión que
   * tenía el 100 % antes (Cloudflare tarda en llevarlo, y aquí no llega nunca).
   */
  readonly nuncaLlega?: boolean;
  /** Las órdenes que fallan, como «versions upload» o «triggers deploy». */
  readonly fallan?: readonly string[];
  /** El nombre del Worker y las direcciones que atiende. */
  readonly worker: string;
  readonly panel: string;
  readonly comunidad?: string | null;
}

export const ANTERIOR = "0000aaaa-0000-4000-8000-000000000000";
const numeroDeVersion = (n: number): string => `0000bbbb-0000-4000-8000-${String(n).padStart(12, "0")}`;

export class WranglerDeEnsayo {
  readonly llamadas: Llamada[] = [];
  /** Cada reparto de visitas que estuvo en línea, en orden. */
  readonly despliegues: Array<ReadonlyMap<string, number>> = [];
  /** Qué versión respondió cada pedido, y si traía el encabezado. */
  readonly respondidas: Array<{ readonly version: string; readonly conEncabezado: boolean }> = [];
  /** Los secretos de cada versión. */
  readonly secretos = new Map<string, Readonly<Record<string, string>>>();
  private readonly comportamientos = new Map<string, Comportamiento>();
  private readonly conMetadatos = new Set<string>();
  private readonly pendientes: Comportamiento[];
  private subidas = 0;
  private readonly opciones: OpcionesDelEnsayo;

  constructor(opciones: OpcionesDelEnsayo) {
    this.opciones = opciones;
    this.pendientes = [...(opciones.comportamientos ?? [])];
    if (opciones.enLinea !== null) {
      const anterior = opciones.enLinea ?? ANTERIOR;
      this.comportamientos.set(anterior, "bien");
      this.secretos.set(anterior, {});
      this.despliegues.push(new Map([[anterior, 100]]));
    }
  }

  /** El reparto de visitas en línea ahora. */
  get enLinea(): ReadonlyMap<string, number> {
    return this.despliegues.at(-1) ?? new Map();
  }

  /** Las versiones que se subieron, en orden. */
  get subidasHastaAhora(): readonly string[] {
    return Array.from({ length: this.subidas }, (_, i) => numeroDeVersion(i + 1));
  }

  private nuevaVersion(secretosDelArchivo: Readonly<Record<string, string>>): string {
    this.subidas += 1;
    const version = numeroDeVersion(this.subidas);
    const anterior = [...this.enLinea.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    this.secretos.set(version, { ...(anterior === undefined ? {} : this.secretos.get(anterior)), ...secretosDelArchivo });
    this.comportamientos.set(version, this.pendientes.shift() ?? "bien");
    this.conMetadatos.add(version);
    return version;
  }

  readonly correr: Programa = (programa, argumentos, entorno) => {
    const archivos: Record<string, string> = {};
    for (const bandera of ["--env-file", "--secrets-file"]) {
      const i = argumentos.indexOf(bandera);
      const archivo = i >= 0 ? argumentos[i + 1] : undefined;
      if (archivo !== undefined) archivos[bandera] = readFileSync(archivo, "utf8");
    }
    this.llamadas.push({ programa, argumentos, entorno, archivos });
    const orden = programa === "supabase" ? "supabase" : argumentos.slice(0, argumentos[0] === "deploy" || argumentos[0] === "rollback" ? 1 : 2).join(" ");
    if (this.opciones.fallan?.includes(orden) === true) return { status: 1, stderr: `falló ${orden}` };
    if (programa === "supabase") return { status: 0, stderr: "" };
    switch (orden) {
      case "deployments status": {
        if (this.despliegues.length === 0) return { status: 1, stderr: "The Worker has no deployments." };
        const versions = [...this.enLinea.entries()].map(([version_id, percentage]) => ({ version_id, percentage }));
        return { status: 0, stderr: "", stdout: `${JSON.stringify({ id: "despliegue", versions }, null, 2)}\n` };
      }
      case "versions upload": {
        const version = this.nuevaVersion(JSON.parse(archivos["--secrets-file"] ?? "{}") as Record<string, string>);
        const salida = entorno["WRANGLER_OUTPUT_FILE_PATH"];
        if (salida === undefined) return { status: 1, stderr: "sin WRANGLER_OUTPUT_FILE_PATH, la prueba no sabe dónde dejar el número" };
        appendFileSync(salida, `${JSON.stringify({ type: "wrangler-session", version: 1 })}\n${JSON.stringify({ type: "version-upload", version: 1, worker_name: this.opciones.worker, version_id: version })}\n`);
        return { status: 0, stderr: "" };
      }
      case "versions deploy": {
        if (!argumentos.includes("-y")) return { status: 1, stderr: "sin -y, Wrangler pregunta" };
        const reparto = new Map<string, number>();
        for (const spec of argumentos.slice(2).filter((a) => a.includes("@"))) {
          const [version = "", porcentaje = ""] = spec.split("@");
          if (!this.comportamientos.has(version)) return { status: 1, stderr: `no existe la versión ${version}` };
          reparto.set(version, Number(porcentaje.replace("%", "")));
        }
        if ([...reparto.values()].reduce((a, b) => a + b, 0) !== 100 || reparto.size > 2) return { status: 1, stderr: "un reparto tiene una o dos versiones y suma 100" };
        this.despliegues.push(reparto);
        return { status: 0, stderr: "" };
      }
      case "rollback": {
        const version = argumentos[1] ?? "";
        if (!this.comportamientos.has(version)) return { status: 1, stderr: `no existe la versión ${version}` };
        this.despliegues.push(new Map([[version, 100]]));
        return { status: 0, stderr: "" };
      }
      case "deploy": {
        const version = this.nuevaVersion(JSON.parse(archivos["--secrets-file"] ?? "{}") as Record<string, string>);
        this.despliegues.push(new Map([[version, 100]]));
        return { status: 0, stderr: "" };
      }
      case "triggers deploy":
        return { status: 0, stderr: "" };
      default:
        return { status: 1, stderr: `el ensayo no conoce «${orden}»` };
    }
  };

  /** Cómo se pide una dirección a este Cloudflare: como el fetch de Node. */
  readonly pedir = (direccion: string, opciones: RequestInit): Promise<Response> => {
    const url = new URL(direccion);
    const encabezado = new Headers(opciones.headers).get(ENCABEZADOS.pedirVersion);
    const pedida = encabezado === null ? null : new RegExp(`(?:^|,)\\s*${this.opciones.worker}="([^"]+)"`).exec(encabezado)?.[1] ?? null;
    const enLinea = this.opciones.nuncaLlega === true ? (this.despliegues[0] ?? new Map<string, number>()) : this.enLinea;
    const alCien = [...enLinea.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
    const version = pedida !== null && this.opciones.respetaElEncabezado !== false && enLinea.has(pedida) ? pedida : alCien;
    this.respondidas.push({ version, conEncabezado: pedida !== null });
    const comportamiento = this.comportamientos.get(version) ?? "rota";
    // Como el Worker: dice su versión si el encabezado pide esa misma, o si se le pregunta cuál es.
    const pregunta = new Headers(opciones.headers).has(ENCABEZADOS.preguntarVersion);
    const extra: Record<string, string> = (pedida === version || pregunta) && this.conMetadatos.has(version) ? { [ENCABEZADOS.version]: version } : {};
    const rota = comportamiento === "rota" || (comportamiento === "rotaAlCien" && enLinea.get(version) === 100) || (comportamiento === "rotaSinElEncabezado" && pedida === null);
    if (rota) return Promise.resolve(new Response("rota", { status: 500, headers: { "content-type": "text/plain", ...extra } }));
    if (url.hostname === this.opciones.comunidad) {
      if (comportamiento === "rompeLaComunidad") return Promise.resolve(new Response("{}", { status: 500, headers: { "content-type": "application/json", ...extra } }));
      return Promise.resolve(new Response(null, { status: 404, headers: { "content-type": TIPOS_DE_LA_COMUNIDAD.html, ...SEGURIDAD_DE_LA_COMUNIDAD, ...SOLO_CON_CIFRADO, ...extra } }));
    }
    if (url.hostname !== this.opciones.panel) return Promise.reject(new TypeError("fetch failed"));
    if (url.pathname === "/") return Promise.resolve(new Response(null, { status: 303, headers: { location: "/pronto/", ...extra } }));
    if (url.pathname === "/pronto/") return Promise.resolve(new Response("<!doctype html>", { headers: { "content-type": "text/html; charset=utf-8" } }));
    return Promise.resolve(Response.json({ error: "no_disponible" }, { status: 410, headers: extra }));
  };
}
