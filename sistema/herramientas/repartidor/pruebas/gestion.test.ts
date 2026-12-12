// El interruptor de la web nueva en el armado (arquitectura/funciones/2026-12-12-la-web-se-publica-sola,
// T1): dos variables de base-real, la dirección de la función «gestion» y su
// región. Sin las dos, lo armado es el de hoy. Con una sola, el armado se
// detiene y dice cuál falta, nunca su valor. Se niega si la función es del
// proyecto del sitio o del de la base vieja, o si la región no es la de la base.
// Esos proyectos y esa región salen de la configuración (las variables de
// base-real y la del sitio, servidor/supabase.js), no del código: aquí son
// inventados, y si el código escribiera uno de verdad, estas pruebas lo verían.

import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { HACIA_LA_ENTRADA, VARIABLES as DEL_WORKER } from "../../../aplicaciones/repartidor/publico.ts";
import { armarElDespliegue, configuracionDeWrangler, proyectoDelSitio, revisarGestion, SISTEMA, VARIABLES } from "../despliegue.ts";

const BASE_VIEJA = "abcdefghijklmnopqrst";
const SITIO = "sitiositiositiositio";
const NUEVA = "nuevanuevanuevanueva";
/** La región de la base, como la pone base-real (SUPABASE_REGION): inventada, para que nada la escriba a mano. */
const REGION = "xx-ejemplo-9";
const PANEL = "https://app.coddvisor.test";
const gestionEn = (proyecto: string): string => `https://${proyecto}.supabase.co/functions/v1/gestion`;
const delSitio = (): string => SITIO;
const BASE = { proyecto: BASE_VIEJA, region: REGION, proyectoDelSitio: delSitio };

describe("RNF-SEG-06: el interruptor en el armado", () => {
  it("RNF-SEG-06: sin las dos variables, el Worker no recibe ninguna de gestion y el sitio ni se lee", () => {
    let leido = false;
    const c = configuracionDeWrangler({ sistema: SISTEMA, paginas: "/t/paginas", proyecto: BASE_VIEJA, region: REGION, panel: PANEL, gestion: { direccion: null, region: null }, proyectoDelSitio: () => { leido = true; return SITIO; } });
    const vars = c["vars"] as Record<string, string>;
    assert.equal(vars[DEL_WORKER.gestion], undefined);
    assert.equal(vars[DEL_WORKER.regionDeGestion], undefined);
    assert.equal(leido, false, "apagada, no hace falta el sitio");
    assert.equal(revisarGestion({ direccion: "  ", region: "" }, BASE), null, "vacías cuentan como que no están");
  });

  for (const [nombre, gestion, falta] of [
    ["solo la dirección", { direccion: gestionEn(NUEVA), region: null }, VARIABLES.regionDeGestion],
    ["solo la región", { direccion: null, region: REGION }, VARIABLES.direccionDeGestion],
  ] as const) {
    it(`RNF-SEG-06: con ${nombre}, el armado se detiene y dice cuál falta, nunca su valor`, async () => {
      const salida = await mkdtemp(path.join(tmpdir(), "coddvisor-gestion-"));
      try {
        await assert.rejects(armarElDespliegue({ salida, proyecto: BASE_VIEJA, region: REGION, panel: PANEL, gestion, proyectoDelSitio: delSitio }), (error: Error) => {
          assert.ok(error.message.includes(falta), error.message);
          for (const valor of Object.values(gestion)) if (valor !== null) assert.ok(!error.message.includes(valor), "no dice el valor");
          return true;
        });
      } finally {
        await rm(salida, { recursive: true, force: true });
      }
    });
  }

  it("RNF-SEG-06: la función del proyecto del sitio no se acepta", () => {
    assert.throws(() => revisarGestion({ direccion: gestionEn(SITIO), region: REGION }, BASE), (error: Error) => {
      assert.match(error.message, /sitio/);
      assert.ok(error.message.includes(VARIABLES.direccionDeGestion));
      assert.ok(!error.message.includes(SITIO), "no dice el valor");
      return true;
    });
  });

  it("RNF-SEG-06: la función del proyecto de la base vieja no se acepta", () => {
    assert.throws(() => revisarGestion({ direccion: gestionEn(BASE_VIEJA), region: REGION }, BASE), (error: Error) => {
      assert.ok(error.message.includes(VARIABLES.proyectoDeSupabase), error.message);
      assert.ok(!error.message.includes(BASE_VIEJA), "no dice el valor");
      return true;
    });
  });

  it("RNF-SEG-06: otra región no se acepta, y la de la base se lee de su variable", () => {
    // La región de verdad no sirve aquí: la de la base es la inventada.
    for (const otra of ["sa-east-1", "us-east-1", "xx-ejemplo-8"]) {
      assert.throws(() => revisarGestion({ direccion: gestionEn(NUEVA), region: otra }, BASE), (error: Error) => {
        assert.ok(error.message.includes(VARIABLES.regionDeGestion) && error.message.includes(VARIABLES.regionDeSupabase), error.message);
        assert.ok(!error.message.includes(otra), "no dice el valor");
        return true;
      });
    }
    assert.deepEqual(revisarGestion({ direccion: gestionEn(NUEVA), region: REGION }, BASE), { direccion: gestionEn(NUEVA), region: REGION });
  });

  it("RNF-SEG-06: la dirección tiene que ser la de la función gestion de un proyecto de Supabase, sin nada más", () => {
    for (const mala of [
      `https://${NUEVA}.supabase.co/functions/v1/servicio`,
      `http://${NUEVA}.supabase.co/functions/v1/gestion`,
      `${gestionEn(NUEVA)}/`,
      `${gestionEn(NUEVA)}?x=1`,
      `https://${NUEVA}.supabase.co.otro.test/functions/v1/gestion`,
      `https://usuario@${NUEVA}.supabase.co/functions/v1/gestion`,
      "https://corto.supabase.co/functions/v1/gestion",
      "no es una dirección",
    ]) {
      assert.throws(() => revisarGestion({ direccion: mala, region: REGION }, BASE), (error: Error) => {
        assert.ok(error.message.includes(VARIABLES.direccionDeGestion), mala);
        return true;
      }, mala);
    }
  });

  it("RNF-SEG-06: sin poder leer el proyecto del sitio, no se enciende", () => {
    assert.throws(
      () => revisarGestion({ direccion: gestionEn(NUEVA), region: REGION }, { ...BASE, proyectoDelSitio: () => { throw new Error("No está la copia del sitio"); } }),
      /No está la copia del sitio/,
    );
  });

  it("RF-NEG-01: con las dos, el Worker recibe la dirección de gestion y su región, y nada de su secreto", async () => {
    const salida = await mkdtemp(path.join(tmpdir(), "coddvisor-gestion-"));
    try {
      const armado = await armarElDespliegue({ salida, proyecto: BASE_VIEJA, region: REGION, panel: PANEL, gestion: { direccion: ` ${gestionEn(NUEVA)} `, region: REGION }, proyectoDelSitio: delSitio });
      const c = JSON.parse(await readFile(armado.configuracion, "utf8")) as Record<string, unknown>;
      const vars = c["vars"] as Record<string, string>;
      assert.equal(vars[DEL_WORKER.gestion], gestionEn(NUEVA));
      assert.equal(vars[DEL_WORKER.regionDeGestion], REGION);
      assert.ok(!JSON.stringify(c).includes(DEL_WORKER.secretoDeGestion), "el secreto no va en la configuración");
    } finally {
      await rm(salida, { recursive: true, force: true });
    }
  });

  it("RF-NEG-01: encendida, la página de espera corre el Worker, para llevar a la entrada; apagada, sale de los archivos fijos como hoy", () => {
    const carpetasFijas = ["comun", "diseno", "marca", "privacidad", "pronto", "web"];
    const comoQuede = (gestion: { direccion: string | null; region: string | null }): string[] =>
      ((configuracionDeWrangler({ sistema: SISTEMA, paginas: "/t/paginas", proyecto: BASE_VIEJA, region: REGION, panel: PANEL, carpetasFijas, gestion, proyectoDelSitio: delSitio })["assets"] as { run_worker_first: string[] }).run_worker_first);
    assert.deepEqual(comoQuede({ direccion: null, region: null }), ["/*", ...carpetasFijas.map((c) => `!/${c}/*`)]);
    const encendida = comoQuede({ direccion: gestionEn(NUEVA), region: REGION });
    assert.ok(!encendida.includes("!/pronto/*"), "la espera corre el Worker");
    for (const c of ["comun", "diseno", "marca", "privacidad", "web"]) assert.ok(encendida.includes(`!/${c}/*`), `${c} sigue sin el Worker`);
    for (const base of HACIA_LA_ENTRADA) assert.ok(!encendida.includes(`!${base}/*`), base);
  });

  it("las variables de base-real se llaman como las del Worker: el interruptor es el mismo en los dos lados", () => {
    assert.equal(VARIABLES.direccionDeGestion, DEL_WORKER.gestion);
    assert.equal(VARIABLES.regionDeGestion, DEL_WORKER.regionDeGestion);
  });
});

describe("RNF-SEG-06: el proyecto del sitio, leído de su configuración", () => {
  it("RNF-SEG-06: sale de la dirección de su base en servidor/supabase.js", () => {
    const texto = `// La base del sitio.\nexport const SUPABASE_URL = 'https://${SITIO}.supabase.co';\nexport const SUPABASE_KEY = 'sb_publishable_x';\n`;
    assert.equal(proyectoDelSitio(texto), SITIO);
    assert.equal(proyectoDelSitio(texto.replace(/'/g, '"')), SITIO, "con comillas dobles también");
  });

  it("RNF-SEG-06: si no la encuentra, o encuentra dos, lo dice en vez de adivinar", () => {
    for (const texto of ["export const OTRA = 1;", `export const SUPABASE_URL = 'https://${SITIO}.supabase.co';\nexport const SUPABASE_URL = 'https://${NUEVA}.supabase.co';`, "export const SUPABASE_URL = 'https://corto.supabase.co';"]) {
      assert.throws(() => proyectoDelSitio(texto), /servidor\/supabase\.js/, texto);
    }
  });
});

describe("RNF-SEG-06: el interruptor en el flujo «Desplegar el repartidor»", () => {
  const flujo = (): Promise<string> => readFile(path.join(SISTEMA, "..", ".github/workflows/desplegar-repartidor.yml"), "utf8");
  const trabajoDesplegar = (f: string): string => f.slice(f.indexOf("\n  desplegar:\n"), f.indexOf("\n  anotar:\n"));

  it("RNF-SEG-06: el paso que arma recibe de base-real las dos variables del interruptor, y ningún secreto", async () => {
    const pasos = trabajoDesplegar(await flujo()).split("\n      - ").slice(1);
    const armar = pasos.find((p) => p.includes("run: node herramientas/repartidor/construir.ts")) ?? "";
    for (const nombre of [VARIABLES.direccionDeGestion, VARIABLES.regionDeGestion]) assert.ok(armar.includes(`${nombre}: \${{ vars.${nombre} }}`), nombre);
    assert.ok(!armar.includes("secrets."));
  });

  it("RNF-SEG-06: el trabajo que publica baja la copia del sitio de donde lee su proyecto, sin credenciales y antes de armar", async () => {
    const pasos = trabajoDesplegar(await flujo()).split("\n      - ").slice(1);
    const sitio = pasos.findIndex((p) => p.includes("repository: Coddvisor/web"));
    const armar = pasos.findIndex((p) => p.includes("run: node herramientas/repartidor/construir.ts"));
    assert.ok(sitio >= 0 && sitio < armar, "la copia del sitio va antes de armar");
    const paso = pasos[sitio] ?? "";
    assert.match(paso, /uses: actions\/checkout@[0-9a-f]{40}/);
    assert.match(paso, /persist-credentials: false/);
    assert.match(paso, /ref: main/);
    assert.match(paso, /path: web\n/, "donde la busca herramientas/sitio.mjs");
    // Apagada no hace falta: una falla de GitHub con el sitio no frena publicar el panel de hoy.
    for (const nombre of [VARIABLES.direccionDeGestion, VARIABLES.regionDeGestion]) assert.ok(paso.includes(`vars.${nombre} != ''`), nombre);
  });
});
