// El despliegue del repartidor: lo que se arma para Cloudflare, el orden en que
// se guarda el secreto compartido y que el flujo de GitHub use lo mismo que la
// ceremonia de la llave (versiones fijadas).

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { ENCABEZADOS, esDeEntrar, FRENOS, SEGURIDAD_DE_LAS_PAGINAS, SOLO_CON_CIFRADO, VARIABLES as DEL_WORKER } from "../../../aplicaciones/repartidor/publico.ts";
import { leerConfiguracion, VARIABLES as DE_LA_FUNCION } from "../../../aplicaciones/servicio/configuracion.ts";
import { ENCABEZADOS_DEL_WORKER, puertaDelWorker } from "../../../aplicaciones/servicio/rutas/puerta.ts";
import { RUTAS } from "../../../aplicaciones/servicio/rutas/rutas.ts";
import { armarElDespliegue, CARPETAS, configuracionDeWrangler, DESPLIEGUE, publicar, revisarProyecto, secretoNuevo, SISTEMA, VARIABLES, type Programa } from "../despliegue.ts";
import { DEL_ENTORNO, direccionDeLaFuncion } from "../../desplegar/supabase.ts";

const PROYECTO = "abcdefghijklmnopqrst";
// Una región con la forma de las de AWS, que no es la de la base: si algo la
// escribiera a mano en vez de leerla, estas pruebas lo verían.
const REGION = "xx-ejemplo-9";
const leer = (archivo: string): Promise<string> => readFile(archivo, "utf8");

describe("lo que se arma para Cloudflare", () => {
  let salida = "";
  let armado: Awaited<ReturnType<typeof armarElDespliegue>>;
  before(async () => {
    salida = await mkdtemp(path.join(tmpdir(), "coddvisor-armado-"));
    armado = await armarElDespliegue({ salida, proyecto: PROYECTO, region: REGION });
  });
  after(async () => {
    await rm(salida, { recursive: true, force: true });
  });

  it("trae las páginas, sin sus pruebas, y solo lo que usan de diseno y marca", () => {
    for (const a of ["entrar/index.html", "entrar/segundo-paso.html", "comun/oficina.js", "inicio/index.html", "diseno/medidas.css", "diseno/textos/es-PE.json", "marca/colores.css", "marca/logo/favicon.svg"]) {
      assert.ok(armado.archivos.includes(a), a);
    }
    for (const a of armado.archivos) {
      assert.ok(!a.split("/").includes("pruebas"), a);
      assert.ok(!a.endsWith(".md") && !a.endsWith(".ts"), a);
      if (a.startsWith("marca/")) assert.ok(a === "marca/colores.css" || a.endsWith(".svg"), a);
    }
  });

  it("todo lo que piden las páginas por su camino está en lo armado", async () => {
    const paginas = armado.archivos.filter((a) => a.endsWith(".html"));
    assert.ok(paginas.length > 0);
    for (const pagina of paginas) {
      const html = await leer(path.join(armado.paginas, pagina));
      for (const m of html.matchAll(/(?:href|src|srcset)="(\/(?:marca|diseno|comun|entrar|inicio)\/[^"?#]+\.[a-z]+)"/g)) {
        const camino = (m[1] ?? "").slice(1);
        assert.ok(existsSync(path.join(armado.paginas, camino)), `${pagina} pide /${camino}`);
      }
    }
  });

  it("_headers pone en toda página los encabezados de seguridad, y _redirects lleva la raíz a entrar", async () => {
    const encabezados = await leer(path.join(armado.paginas, "_headers"));
    assert.match(encabezados, /^\/\*$/m);
    for (const [nombre, valor] of Object.entries({ ...SEGURIDAD_DE_LAS_PAGINAS, ...SOLO_CON_CIFRADO })) assert.ok(encabezados.includes(`  ${nombre}: ${valor}\n`), nombre);
    for (const linea of encabezados.split("\n")) assert.ok(linea.length <= 2000, "Cloudflare acepta líneas de hasta 2.000 caracteres");
    assert.match(await leer(path.join(armado.paginas, "_redirects")), /^\/ \/entrar\/ 303$/m);
  });

  it("la configuración corre el Worker en todo menos los archivos fijos, sin workers.dev, con sus frenos y sus variables", async () => {
    const c = JSON.parse(await leer(armado.configuracion)) as Record<string, unknown>;
    assert.equal(c["name"], DESPLIEGUE.nombre);
    assert.equal(c["workers_dev"], false);
    assert.equal(c["preview_urls"], false);
    assert.ok(existsSync(String(c["main"])));
    // Cada carpeta de primer nivel de lo armado sale sin correr el Worker; lo demás, con él.
    const carpetas = (await readdir(armado.paginas, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name).sort();
    assert.ok(["comun", "diseno", "entrar", "inicio", "marca"].every((c) => carpetas.includes(c)));
    const fijas = carpetas.map((c) => `!/${c}/*`);
    assert.deepEqual(c["assets"], { directory: armado.paginas, binding: DEL_WORKER.paginas, run_worker_first: ["/*", ...fijas], html_handling: "auto-trailing-slash", not_found_handling: "none" });
    assert.deepEqual(c["ratelimits"], Object.values(FRENOS).map((f) => ({ name: f.binding, namespace_id: f.espacio, simple: { limit: f.pedidos, period: f.periodoS } })));
    assert.deepEqual(c["vars"], { [DEL_WORKER.funcion]: `https://${PROYECTO}.supabase.co/functions/v1/servicio`, [DEL_WORKER.region]: REGION });
    assert.ok(!JSON.stringify(c).includes(DEL_WORKER.secreto), "el secreto no va en la configuración");
  });

  it("sin la dirección de la comunidad, no hay nada de la comunidad en lo armado", async () => {
    const c = JSON.parse(await leer(armado.configuracion)) as Record<string, unknown>;
    assert.equal((c["vars"] as Record<string, string>)[DEL_WORKER.comunidad], undefined);
    assert.doesNotMatch(await leer(path.join(armado.paginas, "_headers")), /sandbox/);
  });

  it("con la dirección de la comunidad, el Worker la recibe, y las páginas de la oficina salen aisladas por ella", async () => {
    const otra = await mkdtemp(path.join(tmpdir(), "coddvisor-armado-comunidad-"));
    try {
      const conComunidad = await armarElDespliegue({ salida: otra, proyecto: PROYECTO, region: REGION, comunidad: "comunidad.coddvisor.test" });
      const c = JSON.parse(await leer(conComunidad.configuracion)) as Record<string, unknown>;
      assert.equal((c["vars"] as Record<string, string>)[DEL_WORKER.comunidad], "comunidad.coddvisor.test");
      const encabezados = await leer(path.join(conComunidad.paginas, "_headers"));
      for (const carpeta of ["comun", "entrar", "inicio"]) {
        assert.ok(encabezados.includes(`https://comunidad.coddvisor.test/${carpeta}/*\n  content-security-policy: sandbox\n  x-robots-tag: noindex\n`), carpeta);
      }
      // Lo de la comunidad no se aísla: son sus estilos, los colores y los logos.
      for (const carpeta of ["comunidad", "marca", "diseno"]) assert.ok(!encabezados.includes(`https://comunidad.coddvisor.test/${carpeta}/*`), carpeta);
    } finally {
      await rm(otra, { recursive: true, force: true });
    }
  });

  it("una dirección de la comunidad mal escrita no se arma", () => {
    for (const mala of ["Comunidad", "comunidad", "https://comunidad.coddvisor.test", "comunidad.coddvisor.test/"]) {
      assert.throws(() => configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: REGION, comunidad: mala }), /CODDVISOR_COMUNIDAD_DIRECCION/, mala);
    }
  });

  it("sin un proyecto de Supabase con su forma, no se arma", () => {
    for (const malo of ["", "CAYLA", "abc", `${PROYECTO}x`, "abcdefghijklmnopqrs/"]) {
      assert.throws(() => revisarProyecto(malo), /SUPABASE_PROYECTO_REF/);
      assert.throws(() => configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: malo, region: REGION }), /SUPABASE_PROYECTO_REF/);
    }
  });

  it("sin una región con su forma, tampoco", () => {
    for (const mala of ["", "Sao Paulo", "sa-east", "sa-east-1/"]) {
      assert.throws(() => configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: mala }), /SUPABASE_REGION/);
    }
  });

  it("lee el proyecto y la región de las mismas variables que «Desplegar el servicio», y la dirección del mismo lugar", () => {
    assert.equal(VARIABLES.proyectoDeSupabase, DEL_ENTORNO.proyecto);
    assert.equal(VARIABLES.regionDeSupabase, DEL_ENTORNO.region);
    const vars = configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: REGION })["vars"] as Record<string, string>;
    assert.equal(vars[DEL_WORKER.funcion], direccionDeLaFuncion(PROYECTO));
  });
});

interface Llamada {
  readonly programa: string;
  readonly argumentos: readonly string[];
  readonly entorno: Readonly<Record<string, string>>;
  readonly archivos: Readonly<Record<string, string>>;
}

/** Un corredor de mentira: anota cada llamada y lee los archivos que recibe, mientras existen. */
function corredor(fallaEn: string | null = null): { correr: Programa; llamadas: Llamada[]; archivos: () => string[] } {
  const llamadas: Llamada[] = [];
  const vistos: string[] = [];
  const correr: Programa = (programa, argumentos, entorno) => {
    const archivos: Record<string, string> = {};
    for (const bandera of ["--env-file", "--secrets-file"]) {
      const i = argumentos.indexOf(bandera);
      const archivo = i >= 0 ? argumentos[i + 1] : undefined;
      if (archivo !== undefined) {
        vistos.push(archivo);
        archivos[bandera] = readFileSync(archivo, "utf8");
      }
    }
    llamadas.push({ programa, argumentos, entorno, archivos });
    return programa === fallaEn ? { status: 1, stderr: `falló ${programa}` } : { status: 0, stderr: "" };
  };
  return { correr, llamadas, archivos: () => vistos };
}

const ENTORNO = {
  [VARIABLES.tokenDeCloudflare]: "token-de-cloudflare",
  [VARIABLES.cuentaDeCloudflare]: "cuenta",
  [VARIABLES.tokenDeSupabase]: "token-de-supabase",
  PATH: "/usr/bin",
};
const SECRETO = "x".repeat(43);

describe("publicar", () => {
  it("«conservar» solo publica el código, sin tocar Supabase ni ver su token", async () => {
    const c = corredor();
    const informado: string[] = [];
    await publicar({ modo: "conservar", configuracion: "/t/wrangler.json", wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr: c.correr, informar: (m) => { informado.push(m); } });
    assert.equal(c.llamadas.length, 1);
    const [w] = c.llamadas;
    assert.ok(w);
    assert.equal(w.programa, "/t/wrangler");
    assert.deepEqual(w.argumentos, ["deploy", "--config", "/t/wrangler.json"]);
    assert.equal(w.entorno[VARIABLES.tokenDeSupabase], undefined);
    assert.equal(w.entorno[VARIABLES.tokenDeCloudflare], "token-de-cloudflare");
    assert.equal(w.entorno["WRANGLER_SEND_METRICS"], "false");
  });

  it("«nuevo» tapa el secreto, lo guarda primero en Supabase y después publica el Worker con el mismo, sin dejarlo en ningún archivo", async () => {
    const c = corredor();
    const tapado: string[] = [];
    await publicar({
      modo: "nuevo", configuracion: "/t/wrangler.json", wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO,
      correr: c.correr, generar: () => SECRETO, enmascarar: (v) => { tapado.push(v); }, informar: () => undefined,
    });
    assert.deepEqual(tapado, [SECRETO]);
    assert.deepEqual(c.llamadas.map((l) => l.programa), ["supabase", "/t/wrangler"]);
    const [s, w] = c.llamadas;
    assert.ok(s && w);
    assert.deepEqual(s.argumentos.slice(0, 4), ["secrets", "set", "--project-ref", PROYECTO]);
    assert.equal(s.archivos["--env-file"], `${DEL_WORKER.secreto}="${SECRETO}"\n`);
    assert.equal(s.entorno[VARIABLES.tokenDeCloudflare], undefined);
    assert.deepEqual(w.argumentos.slice(0, 3), ["deploy", "--config", "/t/wrangler.json"]);
    assert.deepEqual(JSON.parse(w.archivos["--secrets-file"] ?? "{}"), { [DEL_WORKER.secreto]: SECRETO });
    assert.equal(w.entorno[VARIABLES.tokenDeSupabase], undefined);
    for (const l of c.llamadas) assert.ok(!l.argumentos.some((a) => a.includes(SECRETO)), "el secreto nunca va en la línea de órdenes");
    for (const archivo of c.archivos()) assert.ok(!existsSync(archivo), "los archivos del secreto se borran");
  });

  it("si Supabase falla, el Worker no se toca", async () => {
    const c = corredor("supabase");
    await assert.rejects(
      publicar({ modo: "nuevo", configuracion: "/t/w.json", wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr: c.correr, generar: () => SECRETO, enmascarar: () => undefined, informar: () => undefined }),
      /nada cambió/,
    );
    assert.deepEqual(c.llamadas.map((l) => l.programa), ["supabase"]);
    for (const archivo of c.archivos()) assert.ok(!existsSync(archivo));
  });

  it("si Wrangler falla después, dice qué quedó y cómo arreglarlo", async () => {
    const c = corredor("/t/wrangler");
    await assert.rejects(
      publicar({ modo: "nuevo", configuracion: "/t/w.json", wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr: c.correr, generar: () => SECRETO, enmascarar: () => undefined, informar: () => undefined }),
      /403[\s\S]*«nuevo»/,
    );
  });

  it("sin los tokens que necesita, no corre nada", async () => {
    const sinCloudflare = { ...ENTORNO, [VARIABLES.tokenDeCloudflare]: "" };
    const sinSupabase = { ...ENTORNO, [VARIABLES.tokenDeSupabase]: undefined };
    const c = corredor();
    await assert.rejects(publicar({ modo: "conservar", configuracion: "/c", wrangler: "/w", proyecto: PROYECTO, entorno: sinCloudflare, correr: c.correr }), /CLOUDFLARE_API_TOKEN/);
    await assert.rejects(publicar({ modo: "nuevo", configuracion: "/c", wrangler: "/w", proyecto: PROYECTO, entorno: sinSupabase, correr: c.correr }), /SUPABASE_ACCESS_TOKEN/);
    await assert.rejects(publicar({ modo: "conservar", configuracion: "/c", wrangler: "/w", proyecto: "otro", entorno: ENTORNO, correr: c.correr }), /SUPABASE_PROYECTO_REF/);
    assert.equal(c.llamadas.length, 0);
    // «conservar» no necesita el token de Supabase.
    await publicar({ modo: "conservar", configuracion: "/c", wrangler: "/w", proyecto: PROYECTO, entorno: sinSupabase, correr: c.correr, informar: () => undefined });
    assert.equal(c.llamadas.length, 1);
  });

  it("el secreto nuevo son 32 bytes al azar en base64url", () => {
    const a = secretoNuevo();
    const b = secretoNuevo();
    assert.match(a, /^[A-Za-z0-9_-]{43}$/);
    assert.notEqual(a, b);
  });
});

// El contrato con la función «servicio» (aplicaciones/servicio/rutas/puerta.ts):
// el mismo nombre en Supabase y en el Worker, los mismos encabezados, y un
// secreto recién generado que la función acepta al arrancar y reconoce en un pedido.
describe("el contrato con la función", () => {
  it("el secreto se guarda en Supabase con el nombre que lee la función, y los encabezados son los que ella revisa", () => {
    assert.equal(DEL_WORKER.secreto, DE_LA_FUNCION.secretoDelWorker);
    assert.equal(ENCABEZADOS.secreto, ENCABEZADOS_DEL_WORKER.secreto);
    assert.equal(ENCABEZADOS.ip, ENCABEZADOS_DEL_WORKER.ip);
  });

  it("la función arranca con un secreto nuevo y deja pasar el pedido que lo trae, con su IP", async () => {
    const secreto = secretoNuevo();
    const leida = leerConfiguracion({ [DE_LA_FUNCION.secretoDelWorker]: secreto });
    assert.ok(!leida.ok);
    assert.ok(!leida.error.some((f) => f.includes(DE_LA_FUNCION.secretoDelWorker)), leida.error.join("\n"));
    const puerta = puertaDelWorker(secreto);
    const entrada = await puerta(new Request("https://servicio.ejemplo.test/api/negocios", { headers: { [ENCABEZADOS.secreto]: secreto, [ENCABEZADOS.ip]: "203.0.113.7" } }));
    assert.deepEqual(entrada, { ip: "203.0.113.7" });
    assert.equal(await puerta(new Request("https://servicio.ejemplo.test/api/negocios", { headers: { [ENCABEZADOS.ip]: "203.0.113.7" } })), null);
  });

  it("el freno corto del Worker cubre todas las rutas de la función que cuentan cupos o piden la prueba de Turnstile", () => {
    for (const ruta of [RUTAS.entrarConCorreo, RUTAS.segundoPaso, RUTAS.confirmarInscripcion, RUTAS.permisoDeAlta, RUTAS.captcha]) assert.ok(esDeEntrar(ruta), ruta);
  });

  it("las páginas del Worker dejan cargar el script y el marco de Turnstile", () => {
    const politica = SEGURIDAD_DE_LAS_PAGINAS["content-security-policy"] ?? "";
    for (const directiva of ["script-src", "frame-src"]) {
      const valor = politica.split(";").map((d) => d.trim()).find((d) => d.startsWith(`${directiva} `)) ?? "";
      assert.ok(valor.split(" ").includes("https://challenges.cloudflare.com"), directiva);
    }
  });
});

describe("el flujo de GitHub", () => {
  const RAIZ = path.resolve(SISTEMA, "..");
  const flujo = (nombre: string): Promise<string> => leer(path.join(RAIZ, ".github/workflows", nombre));

  it("corre al unir a main lo que publica, o a mano, desde main y en el entorno protegido", async () => {
    const f = await flujo("desplegar-repartidor.yml");
    const on = f.slice(f.indexOf("\non:"), f.indexOf("\npermissions:"));
    // La lista exacta: cualquier otro disparador correría con github.ref = main.
    assert.deepEqual([...on.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]), ["push", "workflow_dispatch"]);
    assert.match(on, /\n {2}push:\n {4}branches: \[main\]\n {4}paths:\n/, "al unir, solo en main y solo por sus archivos");
    assert.ok(on.includes("'sistema/herramientas/desplegar/supabase.ts'"), "publica si cambia la dirección de la función");
    // Lo que publica: el Worker y cada carpeta de las páginas (CARPETAS).
    for (const c of CARPETAS) {
      const camino = c.desde.startsWith("../") ? c.desde.slice(3).split("/")[0] : `sistema/${c.desde}`;
      assert.ok(on.includes(`'${camino}/**'`), `publica si cambia ${camino}`);
    }
    assert.ok(on.includes("'sistema/aplicaciones/repartidor/**'"));
    assert.match(on, /'!\*\*\/\*\.md'\n/, "una guía sola no publica");
    assert.match(f, /environment: base-real/);
    assert.match(f, /npm run verificar/);
  });

  it("al unir a main conserva el secreto, y el token de Supabase solo llega a la corrida a mano con «nuevo»", async () => {
    const f = await flujo("desplegar-repartidor.yml");
    assert.match(f, /SECRETO: \$\{\{ inputs\.secreto \|\| 'conservar' \}\}/);
    assert.match(f, /default: conservar/);
    // Al unir no hay inputs: la expresión da vacío y el token no se carga.
    const conToken = [...f.matchAll(/^.*secrets\.SUPABASE_ACCESS_TOKEN.*$/gm)].map((m) => m[0].trim());
    assert.deepEqual(conToken, ["SUPABASE_ACCESS_TOKEN: ${{ inputs.secreto == 'nuevo' && secrets.SUPABASE_ACCESS_TOKEN || '' }}"]);
  });

  it("antes de tocar nada, se niega si después llegó a main otro cambio de lo que publica", async () => {
    const f = await flujo("desplegar-repartidor.yml");
    const desplegar = f.slice(f.indexOf("\n  desplegar:\n"));
    const pasos = desplegar.split("\n      - ").slice(1);
    const vigente = pasos.findIndex((p) => p.includes("run: node herramientas/desplegar/sigue-vigente.mjs desplegar-repartidor.yml\n"));
    assert.ok(vigente >= 0, "revisa con el archivo de este mismo flujo");
    assert.ok(vigente < pasos.findIndex((p) => p.includes("Instalar Wrangler")), "la revisión va primero");
    const paso = pasos[vigente] ?? "";
    assert.ok(!paso.includes("secrets.") && !paso.includes("env:"), "esa revisión no ve ningún secreto");
  });

  it("revisa en un trabajo sin secretos, y el que ve los tokens no instala nada del sistema", async () => {
    const f = await flujo("desplegar-repartidor.yml");
    const inicioRevisar = f.indexOf("\n  revisar:\n");
    const inicioDesplegar = f.indexOf("\n  desplegar:\n");
    assert.ok(inicioRevisar > 0 && inicioDesplegar > inicioRevisar, "dos trabajos: revisar y después desplegar");
    const revisar = f.slice(inicioRevisar, inicioDesplegar);
    const desplegar = f.slice(inicioDesplegar);
    for (const trabajo of [revisar, desplegar]) assert.match(trabajo, /if: github\.ref == 'refs\/heads\/main'/);
    assert.match(revisar, /npm ci --ignore-scripts\n/);
    assert.match(revisar, /npm run verificar/);
    assert.ok(!/environment:|secrets\.|vars\./.test(revisar), "revisar no ve el entorno ni sus secretos");
    assert.match(desplegar, /needs: revisar/);
    assert.match(desplegar, /environment: base-real/);
    assert.ok(!desplegar.includes("npm run"), "desplegar no corre los programas del sistema");
    for (const linea of desplegar.split("\n").filter((l) => l.includes("npm ci"))) assert.match(linea, /--ignore-scripts .*--prefix "\$RUNNER_TEMP\/wrangler"/, "desplegar solo instala Wrangler, fuera del repositorio");
  });

  it("usa la misma CLI de Supabase y la misma acción que la ceremonia de la llave, fijadas por su huella", async () => {
    const f = await flujo("desplegar-repartidor.yml");
    const llave = await flujo("llave-del-portero.yml");
    const accion = /supabase\/setup-cli@[0-9a-f]{40}/;
    const version = /version: (\d+\.\d+\.\d+)/;
    assert.equal(accion.exec(f)?.[0], accion.exec(llave)?.[0]);
    assert.equal(version.exec(f)?.[1], version.exec(llave)?.[1]);
    for (const uso of f.matchAll(/uses: ([^\s#]+)/g)) assert.match(uso[1] ?? "", /@[0-9a-f]{40}$/, "toda acción va fijada por su huella");
  });

  it("Wrangler va en una versión exacta y su candado dice la misma", async () => {
    const carpeta = path.join(SISTEMA, "herramientas/repartidor/wrangler");
    const paquete = JSON.parse(await leer(path.join(carpeta, "package.json"))) as { dependencies: Record<string, string> };
    const candado = JSON.parse(await leer(path.join(carpeta, "package-lock.json"))) as { packages: Record<string, { version?: string; integrity?: string }> };
    const version = paquete.dependencies["wrangler"] ?? "";
    assert.match(version, /^\d+\.\d+\.\d+$/);
    assert.equal(candado.packages["node_modules/wrangler"]?.version, version);
    assert.ok(candado.packages["node_modules/wrangler"]?.integrity);
    assert.deepEqual(await readdir(carpeta), ["package-lock.json", "package.json"]);
    assert.ok((await flujo("desplegar-repartidor.yml")).includes("npm ci --ignore-scripts --no-audit --no-fund --prefix"));
  });
});
