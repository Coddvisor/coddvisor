// Revisión adversaria de «La web se publica sola», solicitud 1 (T2): carreras de Falló con el commit 8e41ee89, y queda como prueba permanente.
// la publicación en dos pasos contra el Wrangler de ensayo (wrangler-de-ensayo.ts),
// ampliado aquí sin tocarlo:
//   - CentrosConDemora: un reloj de ensayo y un Cloudflare que tarda en llevar
//     cada reparto a sus centros de datos. La API (deployments status) lo sabe al
//     instante; quien pide una página ve el último reparto que salió hace al
//     menos `demoraMs`. Cloudflare no dice cuánto tarda (COMPROBACION,
//     esperaAntesDeEmpezarMs); la prueba con el 0 % ya lo supone: espera 30 s y
//     reintenta hasta 80 s, y exige el número de la versión.
//   - Una persona que vuelve atrás a mano en Cloudflare, como pide la guía
//     («Si el paso Comprobar termina en rojo», paso 1, «sin esperar»), mientras
//     la corrida siguiente de la fila ya leyó «la anterior».
//   - Una corrida que se corta (cancelada, o sus 25 minutos) después del 100 %,
//     y el reintento de esa misma corrida.
//
// Orden: node --test herramientas/repartidor/pruebas/dos-pasos.adversaria.test.ts (dentro de sistema/)

import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { comprobarLoPublicado, configuracionDeWrangler, DESPLIEGUE, publicarEnDosPasos, SISTEMA, VARIABLES, type Programa } from "../despliegue.ts";
import { ANTERIOR, WranglerDeEnsayo, type OpcionesDelEnsayo } from "./wrangler-de-ensayo.ts";

const PROYECTO = "abcdefghijklmnopqrst";
const REGION = "xx-ejemplo-9";
const PANEL = "app.coddvisor.test";
const ENTORNO = {
  [VARIABLES.tokenDeCloudflare]: "token-de-cloudflare",
  [VARIABLES.cuentaDeCloudflare]: "cuenta",
  [VARIABLES.tokenDeSupabase]: "token-de-supabase",
  PATH: "/usr/bin",
};

let carpeta = "";
let configuracion = "";
before(async () => {
  carpeta = await mkdtemp(path.join(tmpdir(), "coddvisor-dos-pasos-adversaria-"));
  configuracion = path.join(carpeta, "wrangler.json");
  await writeFile(configuracion, JSON.stringify(configuracionDeWrangler({ sistema: SISTEMA, paginas: path.join(carpeta, "paginas"), proyecto: PROYECTO, region: REGION, panel: `https://${PANEL}` })));
});
after(async () => {
  await rm(carpeta, { recursive: true, force: true });
});

const ensayo = (opciones: Partial<OpcionesDelEnsayo> = {}): WranglerDeEnsayo => new WranglerDeEnsayo({ worker: DESPLIEGUE.nombre, panel: PANEL, ...opciones });

/** El Wrangler de ensayo, con un reloj y centros de datos que reciben cada reparto `demoraMs` después. */
class CentrosConDemora {
  ahora = 0;
  readonly w: WranglerDeEnsayo;
  readonly demoraMs: number;
  private readonly horas: number[];

  constructor(w: WranglerDeEnsayo, demoraMs: number) {
    this.w = w;
    this.demoraMs = demoraMs;
    // Lo que ya estaba en línea llegó a todos hace rato.
    this.horas = w.despliegues.map(() => Number.NEGATIVE_INFINITY);
  }

  /** Wrangler: la API cambia al instante; se anota a qué hora salió cada reparto. */
  readonly correr: Programa = (programa, argumentos, entorno, opciones) => {
    const antes = this.w.despliegues.length;
    const r = this.w.correr(programa, argumentos, entorno, opciones);
    for (let i = antes; i < this.w.despliegues.length; i += 1) this.horas[i] = this.ahora;
    return r;
  };

  readonly dormir = (ms: number): Promise<void> => {
    this.ahora += ms;
    return Promise.resolve();
  };

  /** El reparto que ya llegó a los centros: el último que salió hace al menos demoraMs. */
  private repartoEnLosCentros(): ReadonlyMap<string, number> {
    let visto: ReadonlyMap<string, number> = new Map();
    this.w.despliegues.forEach((reparto, i) => {
      if ((this.horas[i] ?? Number.POSITIVE_INFINITY) <= this.ahora - this.demoraMs) visto = reparto;
    });
    return visto;
  }

  /** Quien pide una página: le responde el reparto que llegó a su centro, no el que dice la API. */
  readonly pedir = (direccion: string, opciones: RequestInit): Promise<Response> => {
    this.w.despliegues.push(this.repartoEnLosCentros());
    try {
      return this.w.pedir(direccion, opciones);
    } finally {
      this.w.despliegues.pop();
    }
  };
}

const callar = (): void => undefined;

async function publicarConLosCentros(c: CentrosConDemora): Promise<string> {
  try {
    await publicarEnDosPasos({
      modo: "conservar", configuracion, wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr: c.correr, informar: callar,
      comprobacion: { pedir: c.pedir, dormir: c.dormir, informar: callar },
    });
    return "Listo";
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

/** Lo que ve cualquiera en la raíz, sin el encabezado, cuando el último reparto ya llegó a todos los centros. */
async function laRaizCuandoLlego(c: CentrosConDemora): Promise<number> {
  await c.dormir(c.demoraMs + 1_000);
  return (await c.pedir(`https://${PANEL}/`, { method: "GET", redirect: "manual" })).status;
}

describe("RNF-DIS-03 (revisión adversaria): el reparto que tarda en llegar a los centros de Cloudflare", () => {
  it("con 45 s de demora, la comprobación después del 100 % la contesta la anterior: la nueva, rota sin el encabezado, se queda y «Publicar» dice «Listo»", async () => {
    const w = ensayo({ comportamientos: ["rotaSinElEncabezado"] });
    const c = new CentrosConDemora(w, 45_000);
    const dijo = await publicarConLosCentros(c);
    const raiz = await laRaizCuandoLlego(c);
    assert.ok(
      dijo !== "Listo" || raiz === 303,
      `«Publicar» dijo «${dijo}» y no volvió atrás; cuando el 100 % llegó a todos, la raíz responde ${String(raiz)}. ` +
      `En línea: ${JSON.stringify([...w.enLinea])}. Sin el encabezado, el Worker no dice qué versión respondió: la comprobación del 100 % aceptó a la anterior por la nueva.`,
    );
  });

  it("con 90 s de demora, el 0 % termina en «otra versión», la nueva rota pasa al 100 % sin ninguna prueba, y «Publicar» y «Comprobar» quedan en verde", async () => {
    const w = ensayo({ comportamientos: ["rota"] });
    const c = new CentrosConDemora(w, 90_000);
    const dijo = await publicarConLosCentros(c);
    // El paso siguiente del flujo, «Comprobar», con el mismo reloj.
    let comprobar = "verde";
    try {
      await comprobarLoPublicado({ configuracion: JSON.parse(await readFile(configuracion, "utf8")) as unknown, pedir: c.pedir, dormir: c.dormir, informar: callar, ahora: () => c.ahora });
    } catch {
      comprobar = "rojo";
    }
    const raiz = await laRaizCuandoLlego(c);
    assert.ok(
      dijo !== "Listo" || comprobar === "rojo" || raiz === 303,
      `«Publicar» dijo «${dijo}», «Comprobar» quedó en ${comprobar}, y cuando el 100 % llegó a todos la raíz responde ${String(raiz)} (la versión rota, para todos). ` +
      `Respondió con el encabezado: ${JSON.stringify(w.respondidas.filter((r) => r.conEncabezado).map((r) => (r.version === ANTERIOR ? "anterior" : "nueva")))}.`,
    );
  });
});

describe("RNF-DIS-03 (revisión adversaria): «la anterior» se lee una vez, al empezar", () => {
  /**
   * La corrida A publicó v1 y su paso «Comprobar» terminó en rojo: la guía pide
   * volver atrás a mano, sin esperar. La corrida B (otro cambio unido a main, que
   * esperaba en la fila) ya leyó «la anterior» (v1) cuando la persona vuelve a la
   * de antes de A. La versión de B (v2) está rota y no pasa.
   * `cuando` dice en qué momento de B vuelve la persona.
   */
  async function laPersonaVuelveMientrasCorreB(cuando: "después de subir" | "durante la prueba con el 0 %"): Promise<{ readonly w: WranglerDeEnsayo; readonly dijoB: string }> {
    const w = ensayo({ comportamientos: ["bien", "rota"] });
    await publicarEnDosPasos({
      modo: "conservar", configuracion, wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr: w.correr, informar: callar,
      comprobacion: { pedir: w.pedir, dormir: () => Promise.resolve(), informar: callar },
    });
    const [v1] = w.subidasHastaAhora;
    assert.equal(w.enLinea.get(v1 ?? ""), 100, "A dejó v1 con el 100 %");

    let laPersonaVolvio = false;
    // Cloudflare, Workers & Pages → coddvisor-app → Deployments → Rollback a la versión de antes de A.
    const volver = (): void => {
      if (laPersonaVolvio) return;
      laPersonaVolvio = true;
      w.correr("/t/wrangler", ["rollback", ANTERIOR, "-y"], {});
    };
    const correrB: Programa = (programa, argumentos, entorno, opciones) => {
      const r = w.correr(programa, argumentos, entorno, opciones);
      if (cuando === "después de subir" && argumentos[0] === "versions" && argumentos[1] === "upload") volver();
      return r;
    };
    const pedirB = (direccion: string, opciones: RequestInit): Promise<Response> => {
      if (cuando === "durante la prueba con el 0 %") volver();
      return w.pedir(direccion, opciones);
    };
    let dijoB = "Listo";
    try {
      await publicarEnDosPasos({
        modo: "conservar", configuracion, wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr: correrB, informar: callar,
        comprobacion: { pedir: pedirB, dormir: () => Promise.resolve(), informar: callar },
      });
    } catch (error) {
      dijoB = error instanceof Error ? error.message : String(error);
    }
    assert.ok(laPersonaVolvio);
    return { w, dijoB };
  }

  const nombres = (w: WranglerDeEnsayo, reparto: ReadonlyMap<string, number>): string =>
    [...reparto].map(([v, p]) => `${v === ANTERIOR ? "anterior" : `v${String(w.subidasHastaAhora.indexOf(v) + 1)}`} ${String(p)}`).join(", ");

  for (const cuando of ["después de subir", "durante la prueba con el 0 %"] as const) {
    it(`una vuelta atrás a mano en Cloudflare ${cuando} de la corrida siguiente se deshace: vuelve con el 100 % la versión que la persona sacó`, async () => {
      const { w, dijoB } = await laPersonaVuelveMientrasCorreB(cuando);
      assert.deepEqual(
        [...w.enLinea], [[ANTERIOR, 100]],
        `La persona volvió a la anterior; B dijo «${dijoB.split(". ")[0] ?? ""}» y dejó en línea: ${nombres(w, w.enLinea)}. ` +
        `Repartos: ${w.despliegues.map((d) => nombres(w, d)).join(" | ")}`,
      );
    });
  }
});

describe("RNF-DIS-03 (revisión adversaria): una corrida que se corta después del 100 %", () => {
  it("el reintento toma como «la anterior» la versión que nadie comprobó, vuelve a ella y dice que volvió", async () => {
    const w = ensayo({ comportamientos: ["rotaSinElEncabezado", "rotaSinElEncabezado"] });
    // Corrida A: se corta mientras comprueba el 100 % (GitHub la cancela, o se acaban sus 25 minutos): el proceso muere sin volver atrás.
    let avisarElCorte: () => void = callar;
    const cortada = new Promise<void>((listo) => { avisarElCorte = listo; });
    const dormirA = (): Promise<void> => {
      const [v1] = w.subidasHastaAhora;
      if (v1 !== undefined && w.enLinea.get(v1) === 100) {
        avisarElCorte();
        return new Promise<void>(() => undefined);
      }
      return Promise.resolve();
    };
    void publicarEnDosPasos({
      modo: "conservar", configuracion, wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr: w.correr, informar: callar,
      comprobacion: { pedir: w.pedir, dormir: dormirA, informar: callar },
    }).catch(callar);
    await cortada;

    // Corrida B: el reintento de A, con el mismo código.
    let dijoB = "Listo";
    try {
      await publicarEnDosPasos({
        modo: "conservar", configuracion, wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr: w.correr, informar: callar,
        comprobacion: { pedir: w.pedir, dormir: () => Promise.resolve(), informar: callar },
      });
    } catch (error) {
      dijoB = error instanceof Error ? error.message : String(error);
    }
    const raiz = await w.pedir(`https://${PANEL}/`, { method: "GET", redirect: "manual" });
    assert.ok(
      !/volvió sola a la anterior/.test(dijoB) || raiz.status === 303,
      `B dijo «${dijoB.split(". ")[0] ?? ""}», pero la «anterior» es v1, que A puso al 100 % y nadie comprobó: la raíz responde ${String(raiz.status)}. ` +
      `Vuelta atrás: ${JSON.stringify(w.llamadas.filter((l) => l.argumentos[0] === "rollback").map((l) => l.argumentos[1]))}.`,
    );
  });
});
