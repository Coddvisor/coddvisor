// «Comprobar», el paso del flujo después de «Publicar»: el panel tiene que
// responder como el panel en la dirección con que se publicó el Worker, o el
// flujo termina en rojo y dice qué hacer. Con la comunidad, hace las
// comprobaciones del paso 8.6 de la guía y dice un solo veredicto en palabras
// simples, pero nunca pone el flujo en rojo. Una de ellas mira que ninguna
// respuesta de la comunidad traiga lo que el Worker quita de lo que agrega
// Supabase: es solo un aviso, y no hace retirar ni volver atrás a la
// publicación en dos pasos. Las pruebas usan lo que
// arma el despliegue de verdad y el Worker de verdad, detrás de un Cloudflare de
// prueba (cloudflare-de-prueba.ts): lo que miran es lo que garantiza el código
// del repartidor, no lo que haría Cloudflare.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import {
  API_RETIRADA, AVISOS_DE_LA_COMUNIDAD, ENCABEZADOS, ERRORES, esDeSupabase, ESTADO_HACIA_LA_PORTADA, OFICINA_FUERA_DE_SU_DIRECCION, PORTADA_DEL_PANEL, PREFIJO_DE_LA_COMUNIDAD, SALIO_DE_LO_GUARDADO,
  SEGURIDAD_DE_LA_COMUNIDAD, SEGURIDAD_DE_LAS_PAGINAS, SOLO_CON_CIFRADO, TIPOS_DE_LA_COMUNIDAD, VARIABLES as DEL_WORKER,
} from "../../../aplicaciones/repartidor/publico.ts";
import { robots } from "../../../aplicaciones/servicio/comunidad/mapa.ts";
import { CAMINOS } from "../../../aplicaciones/servicio/comunidad/paginas.ts";
import {
  anotacionDeGitHub, armarElDespliegue, COMPROBACION, comprobarLaComunidad, comprobarLoPublicado, configuracionDeWrangler, direccionDeLaComunidadParaComprobar, direccionesPublicadas, laComunidadAnda,
  revisarElAislamiento, revisarElAviso, revisarLaApiDelPanel, revisarLaPaginaDeLaComunidad, revisarLaPortada, revisarLaQueNoExiste, revisarLaRaiz, revisarLoGuardado, revisarLoQueAgregaSupabase, revisarRobots,
  SISTEMA, textoDeLosEncabezados, VARIABLES, type DireccionesDelDespliegue,
} from "../despliegue.ts";
import { cloudflareDePrueba, detrasDeSupabase, leerLoArmado, LO_QUE_AGREGA_SUPABASE, type LoArmado } from "./cloudflare-de-prueba.ts";

const PROYECTO = "abcdefghijklmnopqrst";
const REGION = "xx-ejemplo-9";
const PANEL = "app.coddvisor.test";
const COMUNIDAD = "comunidad.coddvisor.test";
const SITIO = "https://www.coddvisor.test";
const HTML = TIPOS_DE_LA_COMUNIDAD.html;
const AHORA = 1_764_000_000_000;

/** Lo armado con estas direcciones, con las mismas carpetas fijas de otro armado (para cambiar solo una variable). */
function conOtrasDirecciones(armado: LoArmado, direcciones: DireccionesDelDespliegue): LoArmado {
  const carpetasFijas = (armado.configuracion["assets"] as { run_worker_first: string[] }).run_worker_first.filter((p) => p.startsWith("!")).map((p) => p.slice(2, -2));
  return { ...armado, configuracion: configuracionDeWrangler({ sistema: SISTEMA, paginas: armado.paginas, proyecto: PROYECTO, region: REGION, sitio: SITIO, carpetasFijas, ...direcciones }) };
}

/** El camino de la comunidad que pidió el Worker a la función, sin el de la función ni el de la comunidad. */
const caminoEnLaComunidad = (pedido: Request): string => {
  const { pathname } = new URL(pedido.url);
  return pathname.slice(pathname.indexOf(PREFIJO_DE_LA_COMUNIDAD) + PREFIJO_DE_LA_COMUNIDAD.length);
};

/**
 * La función como el servicio con la comunidad cerrada, con Supabase delante:
 * cada página dice «La comunidad abre pronto» con 404, robots.txt lleva el origen
 * que guardó el servicio, todo con su tipo y marcado para guardar 60 segundos.
 */
function servicioCerrado({ origen = `https://${COMUNIDAD}` }: { origen?: string } = {}): (pedido: Request) => Promise<Response> {
  return detrasDeSupabase((pedido) => {
    const guardar = { "cache-control": "public, max-age=0, s-maxage=60" };
    if (caminoEnLaComunidad(pedido) === CAMINOS.robots) {
      return Promise.resolve(new Response(robots(origen), { headers: { "content-type": TIPOS_DE_LA_COMUNIDAD.texto, [ENCABEZADOS.tipo]: "texto", ...guardar } }));
    }
    return Promise.resolve(new Response("<!doctype html><title>La comunidad abre pronto</title>", { status: 404, headers: { "content-type": HTML, [ENCABEZADOS.tipo]: "html", ...guardar } }));
  });
}

/** Un reloj de mentira: anota cada espera y no espera nada. */
function reloj(): { dormidas: number[]; dormir: (ms: number) => Promise<void> } {
  const dormidas: number[] = [];
  return { dormidas, dormir: (ms) => { dormidas.push(ms); return Promise.resolve(); } };
}

const respuesta = (estado: number, encabezados: Readonly<Record<string, string>> = {}, cuerpo?: string): { status: number; headers: Headers; cuerpo?: string } =>
  ({ status: estado, headers: new Headers(encabezados), ...(cuerpo === undefined ? {} : { cuerpo }) });

/** Una página de la comunidad como la deja el Worker: como página, con su seguridad, marcada para guardar. */
const deLaComunidad = (estado = 404, cambios: Readonly<Record<string, string | null>> = {}): ReturnType<typeof respuesta> => {
  const encabezados: Record<string, string> = { "content-type": HTML, ...SEGURIDAD_DE_LA_COMUNIDAD, ...SOLO_CON_CIFRADO, "cache-control": "public, max-age=0, s-maxage=60" };
  for (const [nombre, valor] of Object.entries(cambios)) {
    if (valor === null) delete encabezados[nombre];
    else encabezados[nombre] = valor;
  }
  return respuesta(estado, encabezados);
};

/** Los encabezados que el veredicto no le pide leer a nadie. */
const ENCABEZADOS_QUE_NO_SE_NOMBRAN = [
  "content-type", "content-security-policy", "strict-transport-security", "x-robots-tag", "cache-control", "max-age", ENCABEZADOS.guardada, ENCABEZADOS.tipo, "sandbox", "noindex", ...Object.keys(LO_QUE_AGREGA_SUPABASE),
];

describe("lo que mira «Comprobar» del panel", () => {
  it("la raíz del panel: lleva con su estado a la portada, escrita la dirección entera o no", () => {
    const origen = `https://${PANEL}`;
    assert.equal(revisarLaRaiz(respuesta(ESTADO_HACIA_LA_PORTADA, { location: PORTADA_DEL_PANEL }), origen), null);
    assert.equal(revisarLaRaiz(respuesta(ESTADO_HACIA_LA_PORTADA, { location: `${origen}${PORTADA_DEL_PANEL}` }), origen), null);
    for (const [nombre, r] of [
      ["el 404 de una dirección que no es la suya", respuesta(404)],
      ["otra redirección", respuesta(302, { location: PORTADA_DEL_PANEL })],
      ["hacia otra parte", respuesta(ESTADO_HACIA_LA_PORTADA, { location: "/inicio/" })],
      ["hacia la portada de antes, entrar", respuesta(ESTADO_HACIA_LA_PORTADA, { location: "/entrar/" })],
      ["hacia otro sitio", respuesta(ESTADO_HACIA_LA_PORTADA, { location: `https://otro.ejemplo.test${PORTADA_DEL_PANEL}` })],
      ["una página", respuesta(200)],
      ["el desafío de Cloudflare", respuesta(403)],
    ] as const) {
      assert.match(revisarLaRaiz(r, origen) ?? "", new RegExp(`respondió ${String(r.status)}`), nombre);
    }
  });

  it("la portada (la página de espera): la página, con 200 y como html, sin redirección", () => {
    const origen = `https://${PANEL}`;
    for (const tipo of [HTML, "text/html", "TEXT/HTML; charset=UTF-8"]) assert.equal(revisarLaPortada(respuesta(COMPROBACION.estadoDeLaPortada, { "content-type": tipo }), origen), null, tipo);
    for (const r of [respuesta(COMPROBACION.estadoDeLaPortada, { "content-type": "application/json" }), respuesta(COMPROBACION.estadoDeLaPortada), respuesta(307, { location: PORTADA_DEL_PANEL }), respuesta(404, { "content-type": HTML })]) {
      assert.notEqual(revisarLaPortada(r, origen), null, String(r.status));
    }
  });

  it("/api del panel: 410 «no_disponible», sin llegar a la función", () => {
    const origen = `https://${PANEL}`;
    const json = { "content-type": "application/json; charset=utf-8" };
    assert.equal(revisarLaApiDelPanel(respuesta(API_RETIRADA.estado, json, JSON.stringify({ error: ERRORES.noDisponible })), origen), null);
    for (const [nombre, r] of [
      ["la función, que contesta sin sesión", respuesta(401, json, JSON.stringify({ error: "sin_sesion" }))],
      ["la puerta de la función", respuesta(403, json, JSON.stringify({ error: "sin_repartidor" }))],
      ["410 con otro error", respuesta(410, json, JSON.stringify({ error: "otro" }))],
      ["410 sin cuerpo", respuesta(410)],
      ["la página de espera", respuesta(303, { location: PORTADA_DEL_PANEL })],
      ["el 404 de una dirección que no es la suya", respuesta(404, json, JSON.stringify({ error: ERRORES.noExiste }))],
    ] as const) {
      assert.match(revisarLaApiDelPanel(r, origen) ?? "", /no puede llegar a la función/, nombre);
    }
  });

  it("las direcciones salen de lo que se publicó; sin la del panel, no hay qué comprobar", () => {
    const publicada = (d: DireccionesDelDespliegue): Record<string, unknown> => configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: REGION, sitio: SITIO, ...d });
    assert.deepEqual(direccionesPublicadas(publicada({ panel: `https://${PANEL}` })), { panel: PANEL, comunidad: null });
    assert.deepEqual(direccionesPublicadas(publicada({ panel: `https://${PANEL}`, comunidad: `https://${COMUNIDAD}` })), { panel: PANEL, comunidad: COMUNIDAD });
    for (const mala of [null, {}, { vars: {} }, { vars: { [DEL_WORKER.panel]: "" } }, { vars: { [DEL_WORKER.panel]: `https://${PANEL}` } }]) {
      assert.throws(() => direccionesPublicadas(mala), new RegExp(DEL_WORKER.panel), JSON.stringify(mala));
    }
  });
});

describe("lo que mira «Comprobar» de la comunidad: el paso 8.6, una por una", () => {
  const pagina = `https://${COMUNIDAD}${CAMINOS.espacios}`;

  it("la página: como página, con 404 (cerrada) o 200 (abierta), con la seguridad de la comunidad y sin el encabezado del tipo", () => {
    assert.equal(revisarLaPaginaDeLaComunidad(deLaComunidad(404), pagina), null);
    assert.equal(revisarLaPaginaDeLaComunidad(deLaComunidad(200), pagina), null);
    // Cada caso del paso 8.6, con lo que hay que hacer en él.
    for (const [nombre, r, queHacer] of [
      ["como texto: Supabase la cambió y el Worker no puso el tipo", deLaComunidad(404, { "content-type": "text/plain" }), /paso 8\.3/],
      ["en JSON, con la seguridad de la comunidad: el servicio no la atiende", deLaComunidad(404, { "content-type": "application/json" }), /paso 8\.1/],
      ["en JSON, sin la seguridad de la comunidad: el Worker no reconoce la dirección", respuesta(404, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }), /quitar el dominio/],
      ["«Algo falló», con 500 o más", deLaComunidad(503), /Algo falló/],
      ["con el encabezado del tipo, que el Worker quita", deLaComunidad(404, { [ENCABEZADOS.tipo]: "html" }), /avise/],
      ["sin quedarse en https", deLaComunidad(404, { "strict-transport-security": null }), /avise/],
      ["con quedarse en https apagado", deLaComunidad(404, { "strict-transport-security": "max-age=0" }), /avise/],
      ["con otra política", deLaComunidad(404, { "content-security-policy": SEGURIDAD_DE_LAS_PAGINAS["content-security-policy"] ?? "" }), /avise/],
      ["con otro estado", deLaComunidad(302), /avise/],
    ] as const) {
      const falla = revisarLaPaginaDeLaComunidad(r, pagina);
      assert.ok(falla !== null, nombre);
      assert.match(falla.visto, new RegExp(`respondió ${String(r.status)}`), nombre);
      assert.match(falla.queHacer, queHacer, nombre);
    }
  });

  it("quedarse en https vale con cualquier max-age, también el que pone la zona si alguien lo enciende en Cloudflare", () => {
    for (const hsts of ["max-age=31536000", "max-age=63072000; includeSubDomains; preload", "MAX-AGE=1"]) {
      assert.equal(revisarLaPaginaDeLaComunidad(deLaComunidad(404, { "strict-transport-security": hsts }), pagina), null, hsts);
    }
  });

  it("la portada del panel, por la dirección de la comunidad: aislada, con sandbox después de la política del panel y noindex", () => {
    const portada = `https://${COMUNIDAD}${PORTADA_DEL_PANEL}`;
    const politica = SEGURIDAD_DE_LAS_PAGINAS["content-security-policy"] ?? "";
    assert.equal(revisarElAislamiento(respuesta(200, { "content-security-policy": `${politica}, sandbox`, "x-robots-tag": "noindex" }), portada), null);
    assert.equal(revisarElAislamiento(respuesta(200, { ...OFICINA_FUERA_DE_SU_DIRECCION }), portada), null);
    for (const r of [
      respuesta(200, { "content-security-policy": politica, "x-robots-tag": "noindex" }),
      respuesta(200, { "content-security-policy": `${politica}, sandbox` }),
      respuesta(200, { "content-security-policy": `${politica}, sandbox allow-scripts`, "x-robots-tag": "noindex" }),
      respuesta(404, { "content-type": "application/json" }),
    ]) {
      assert.match(revisarElAislamiento(r, portada)?.queHacer ?? "", /sin su aislamiento/, r.headers.get("content-security-policy") ?? String(r.status));
    }
  });

  it("un HEAD a una dirección que no existe: 404 como página; si responde 405, llegó hasta Supabase", () => {
    const nueva = `https://${COMUNIDAD}${COMPROBACION.laQueNoExiste}1`;
    assert.equal(revisarLaQueNoExiste(respuesta(404, { "content-type": HTML }), nueva), null);
    assert.match(revisarLaQueNoExiste(respuesta(405, { "content-type": "application/json" }), nueva)?.queHacer ?? "", /Supabase/);
    assert.match(revisarLaQueNoExiste(respuesta(200, { "content-type": HTML }), nueva)?.queHacer ?? "", /Esta página no existe/);
  });

  it("la misma página dos veces: la segunda sale de lo guardado, y ninguna se guarda en el navegador", () => {
    const guardada = deLaComunidad(404, { [ENCABEZADOS.guardada]: SALIO_DE_LO_GUARDADO });
    assert.equal(revisarLoGuardado(deLaComunidad(404), guardada, pagina), null);
    assert.match(revisarLoGuardado(deLaComunidad(404), deLaComunidad(404), pagina)?.queHacer ?? "", /no guarda/);
    // s-maxage es para Cloudflare: no cuenta como max-age.
    for (const marca of ["public, s-maxage=60", "public, max-age=14400, s-maxage=60", "no-store"]) {
      assert.match(revisarLoGuardado(deLaComunidad(404, { "cache-control": marca }), guardada, pagina)?.queHacer ?? "", /navegador/, marca);
      assert.match(revisarLoGuardado(deLaComunidad(404), deLaComunidad(404, { "cache-control": marca, [ENCABEZADOS.guardada]: SALIO_DE_LO_GUARDADO }), pagina)?.queHacer ?? "", /navegador/, marca);
    }
  });

  it("si no guarda porque las páginas traen una cookie, lo dice con la misma regla del Worker", () => {
    const dos = (cookie: string): readonly [ReturnType<typeof deLaComunidad>, ReturnType<typeof deLaComunidad>] => [deLaComunidad(404, { "set-cookie": cookie }), deLaComunidad(404, { "set-cookie": cookie })];
    // La de Supabase (también con espacios alrededor del =): el Worker publicado todavía no la quita.
    for (const deSupabase of ["__cf_bm=x; HttpOnly; SameSite=None; Partitioned; Secure; Path=/; Domain=supabase.co", "__cf_bm=x; Domain = supabase.co"]) {
      const falla = revisarLoGuardado(...dos(deSupabase), pagina);
      assert.match(falla?.visto ?? "", /__cf_bm/, deSupabase);
      assert.match(falla?.queHacer ?? "", /Supabase/, deSupabase);
      assert.match(falla?.queHacer ?? "", /Desplegar el repartidor/, deSupabase);
    }
    // Una de esta dirección, aunque antes diga supabase.co (vale el último Domain): no la arregla publicar, hay que avisar.
    for (const propia of ["a=b; Path=/", `a=b; Domain=supabase.co; Domain=${COMUNIDAD}`]) {
      const falla = revisarLoGuardado(...dos(propia), pagina);
      assert.match(falla?.queHacer ?? "", /cookie de esta dirección/, propia);
      assert.match(falla?.queHacer ?? "", /Avise/, propia);
      assert.doesNotMatch(falla?.queHacer ?? "", /Desplegar el repartidor/, propia);
    }
    // Con las dos, manda la propia: publicar no la quita.
    const ambas = new Headers({ "content-type": HTML, "cache-control": "public, max-age=0, s-maxage=60" });
    ambas.append("set-cookie", "a=b; Path=/");
    ambas.append("set-cookie", "__cf_bm=x; Domain=supabase.co");
    const conAmbas = revisarLoGuardado({ status: 404, headers: ambas }, { status: 404, headers: ambas }, pagina);
    assert.match(conAmbas?.queHacer ?? "", /cookie de esta dirección/);
    assert.match(conAmbas?.visto ?? "", /__cf_bm/);
    // Si además el navegador la guardaría, se dicen las dos cosas.
    const navegador = revisarLoGuardado(deLaComunidad(404, { "cache-control": "public, s-maxage=60", "set-cookie": "__cf_bm=x; Domain=supabase.co" }), deLaComunidad(404, { "set-cookie": "__cf_bm=x; Domain=supabase.co" }), pagina);
    assert.match(navegador?.queHacer ?? "", /navegador/);
    assert.match(navegador?.queHacer ?? "", /Además/);
  });

  it("si solo lo que sale de lo guardado trae otro max-age, culpa al «Browser Cache TTL» de la zona y pide publicar el repartidor", () => {
    const deLaZona = deLaComunidad(404, { "cache-control": "public, max-age=14400, s-maxage=60", [ENCABEZADOS.guardada]: SALIO_DE_LO_GUARDADO });
    const falla = revisarLoGuardado(deLaComunidad(404), deLaZona, pagina);
    assert.match(falla?.visto ?? "", /max-age=14400/);
    assert.match(falla?.queHacer ?? "", /Browser Cache TTL/);
    assert.match(falla?.queHacer ?? "", /Desplegar el repartidor/);
    // Si también la primera trae otro max-age sin salir de lo guardado, no es la zona: el servicio marca mal la página.
    const lasDos = revisarLoGuardado(deLaComunidad(404, { "cache-control": "public, max-age=14400, s-maxage=60" }), deLaZona, pagina);
    assert.doesNotMatch(lasDos?.queHacer ?? "", /Browser Cache TTL/);
    assert.match(lasDos?.queHacer ?? "", /navegador/);
    // Si las dos salieron de lo guardado (la primera también), sigue siendo la zona, y lo dice.
    const ambasGuardadas = revisarLoGuardado(deLaZona, deLaZona, pagina);
    assert.match(ambasGuardadas?.queHacer ?? "", /Browser Cache TTL/);
    assert.match(ambasGuardadas?.queHacer ?? "", /las dos pedidas salieron de la memoria/);
    // Sin la marca de lo guardado, o con no-store o sin marca para el navegador, no se culpa a la zona.
    for (const segunda of [
      deLaComunidad(404, { "cache-control": "public, max-age=14400, s-maxage=60" }),
      deLaComunidad(404, { "cache-control": "no-store", [ENCABEZADOS.guardada]: SALIO_DE_LO_GUARDADO }),
      deLaComunidad(404, { "cache-control": null, [ENCABEZADOS.guardada]: SALIO_DE_LO_GUARDADO }),
    ]) assert.doesNotMatch(revisarLoGuardado(deLaComunidad(404), segunda, pagina)?.queHacer ?? "", /Browser Cache TTL/);
    // El consejo no nombra encabezados: eso va en lo visto.
    for (const encabezado of ENCABEZADOS_QUE_NO_SE_NOMBRAN) assert.ok(!(falla?.queHacer ?? "").toLowerCase().includes(encabezado), encabezado);
  });

  it("robots.txt: no a la búsqueda, y la lista de páginas en la dirección de la comunidad", () => {
    const origen = `https://${COMUNIDAD}`;
    const direccion = `${origen}${CAMINOS.robots}`;
    assert.equal(revisarRobots(respuesta(200, {}, robots(origen)), origen, direccion), null);
    assert.equal(revisarRobots(respuesta(200, {}, robots(origen).replace(/\n/g, "\r\n")), origen, direccion), null);
    const otra = revisarRobots(respuesta(200, {}, robots("https://comunidad.codvisor.test")), origen, direccion);
    assert.match(otra?.queHacer ?? "", /paso 8\.2/);
    assert.match(otra?.visto ?? "", /codvisor/);
    assert.match(revisarRobots(respuesta(200, {}, robots(origen).replace(`Disallow: ${CAMINOS.buscar}`, "")), origen, direccion)?.queHacer ?? "", /avise/i);
    assert.match(revisarRobots(respuesta(404, {}, '{"error":"no_existe"}'), origen, direccion)?.queHacer ?? "", /avise/i);
  });

  it("el aviso del freno: 200 como página", () => {
    const aviso = `https://${COMUNIDAD}${AVISOS_DE_LA_COMUNIDAD.demasiados}`;
    assert.equal(revisarElAviso(respuesta(200, { "content-type": HTML }), aviso), null);
    for (const r of [respuesta(404), respuesta(307, { location: `${AVISOS_DE_LA_COMUNIDAD.demasiados}/` }), respuesta(200, { "content-type": "application/octet-stream" })]) {
      assert.match(revisarElAviso(r, aviso)?.queHacer ?? "", /Hay mucha gente consultando/, String(r.status));
    }
  });

  it("lo que agrega Supabase: ninguna respuesta lo trae, con la misma regla del Worker; lo visto dice dónde y cuáles, nunca sus valores", () => {
    // La regla del Worker, escrita como sea; lo que solo se le parece no es de Supabase.
    for (const nombre of ["X-Served-By", "SB-Project-Ref", "X-SB-Edge-Region", "X-Deno-Execution-Id", "Endpoint-Load-Metrics"]) assert.equal(esDeSupabase(nombre), true, nombre);
    for (const nombre of [ENCABEZADOS.regionEnQueCorrio, ENCABEZADOS.guardada, "server", "sbx-otro", "x-sbx-otro", "x-denoise", "x-served"]) assert.equal(esDeSupabase(nombre), false, nombre);
    const portada = `https://${COMUNIDAD}${PORTADA_DEL_PANEL}`;
    const robots = `https://${COMUNIDAD}${CAMINOS.robots}`;
    // Lo que ponen el Worker y Cloudflare no es de Supabase: tampoco la región que el Worker dice a quien la pregunta.
    const limpias = [
      [pagina, deLaComunidad(404, { [ENCABEZADOS.guardada]: SALIO_DE_LO_GUARDADO, [ENCABEZADOS.regionEnQueCorrio]: "sa-east-1", "cf-cache-status": "HIT", server: "cloudflare", vary: "accept-encoding" })],
      [portada, respuesta(200, { "content-type": HTML })],
    ] as const;
    assert.equal(revisarLoQueAgregaSupabase(limpias), null);
    assert.equal(revisarLoQueAgregaSupabase([]), null);
    // Cada uno de los que traía el 22-dic-2026, y uno nuevo con la misma forma, escritos como sea.
    const VALOR = "valor-que-no-se-escribe";
    for (const nombre of [...Object.keys(LO_QUE_AGREGA_SUPABASE), "sb-otro", "x-sb-otro", "x-deno-otro", "X-Served-By", "SB-Project-Ref"]) {
      const falla = revisarLoQueAgregaSupabase([...limpias, [robots, respuesta(200, { "content-type": TIPOS_DE_LA_COMUNIDAD.texto, [nombre]: VALOR })]]);
      assert.ok(falla !== null, nombre);
      assert.equal(falla.visto, `${robots} trae ${nombre.toLowerCase()}`, nombre);
      assert.ok(!`${falla.visto} ${falla.queHacer}`.includes(VALOR), nombre);
      assert.notEqual(falla.urgente, true, "no pide no seguir: la comunidad anda");
    }
    // Varias respuestas: cada una con los suyos, en su orden, y ninguna de las que salieron sin ellos.
    const otraVez = `${pagina} (pedida otra vez)`;
    const varias = revisarLoQueAgregaSupabase([[pagina, deLaComunidad(404, LO_QUE_AGREGA_SUPABASE)], [portada, respuesta(200)], [otraVez, deLaComunidad(404, { "x-served-by": VALOR })]]);
    assert.equal(varias?.visto, `${pagina} trae ${Object.keys(LO_QUE_AGREGA_SUPABASE).sort().join(", ")}; ${otraVez} trae x-served-by`);
    // Lo que hay que hacer, en palabras simples y sin nombrar encabezados: esperar a la versión nueva y, si sigue, avisar.
    // No manda a publicar otra vez: «Comprobar» corre justo después de publicar el Worker que los quita.
    assert.match(varias?.queHacer ?? "", /datos de Supabase que el Worker debería quitar, como detrás de qué proyecto está la función/);
    assert.match(varias?.queHacer ?? "", /espere un minuto y compruebe otra vez.*Si sigue igual, avise\.$/);
    assert.doesNotMatch(varias?.queHacer ?? "", /Desplegar el repartidor/);
    for (const encabezado of ENCABEZADOS_QUE_NO_SE_NOMBRAN) assert.ok(!(varias?.queHacer ?? "").toLowerCase().includes(encabezado), encabezado);
  });

  it("lo que agrega Supabase no cuenta en la página, que es lo que mira la publicación en dos pasos para retirar o volver atrás", () => {
    // Ya pasaba antes de la comprobación nueva: fija que no se sume a esta (laComunidadAnda, en despliegue.ts, dice por qué).
    assert.equal(revisarLaPaginaDeLaComunidad(deLaComunidad(404, LO_QUE_AGREGA_SUPABASE), pagina), null);
  });

  it("la dirección para comprobar a mano sale del origen, leído como lo lee el servicio", () => {
    assert.equal(direccionDeLaComunidadParaComprobar(`https://${COMUNIDAD}`), COMUNIDAD);
    assert.equal(direccionDeLaComunidadParaComprobar(`  HTTPS://${COMUNIDAD.toUpperCase()}  `), COMUNIDAD);
    for (const malo of [COMUNIDAD, `http://${COMUNIDAD}`, `https://${COMUNIDAD}/`, `https://${COMUNIDAD}/espacios`, `https://${COMUNIDAD}:8443`, "https://localhost", ""]) {
      assert.throws(() => direccionDeLaComunidadParaComprobar(malo), /--comunidad/, malo);
    }
  });

  it("el veredicto va al resumen de GitHub en una sola línea, como nota o como aviso", () => {
    assert.equal(anotacionDeGitHub("notice", "La comunidad", "Está lista."), "::notice title=La comunidad::Está lista.");
    assert.equal(anotacionDeGitHub("warning", "A: b, c", "100% listo\nmañana\r"), "::warning title=A%3A b%2C c::100%25 listo%0Amañana%0D");
  });
});

describe("«Comprobar» después de publicar", () => {
  let carpeta = "";
  /** Lo armado solo con el panel, y con el panel y la comunidad. */
  let delPanel: LoArmado;
  let conComunidad: LoArmado;
  before(async () => {
    carpeta = await mkdtemp(path.join(tmpdir(), "coddvisor-comprobar-"));
    delPanel = await leerLoArmado(await armarElDespliegue({ salida: path.join(carpeta, "panel"), proyecto: PROYECTO, region: REGION, panel: `https://${PANEL}` }));
    conComunidad = await leerLoArmado(await armarElDespliegue({ salida: path.join(carpeta, "comunidad"), proyecto: PROYECTO, region: REGION, panel: `https://${PANEL}`, comunidad: `https://${COMUNIDAD}`, sitio: SITIO }));
  });
  after(async () => {
    await rm(carpeta, { recursive: true, force: true });
  });

  it("con lo publicado y su dominio conectado, pasa: espera a que llegue la versión nueva, y pide la raíz, la portada y /api retirada sin seguir la redirección", async () => {
    const pedidas: string[] = [];
    const { dormidas, dormir } = reloj();
    const r = await comprobarLoPublicado({ configuracion: delPanel.configuracion, pedir: cloudflareDePrueba({ armado: delPanel, conectadas: [PANEL], funcion: servicioCerrado(), pedidas }), dormir, informar: () => undefined });
    assert.deepEqual(r, { comunidad: null });
    assert.deepEqual(dormidas, [COMPROBACION.esperaAntesDeEmpezarMs]);
    assert.deepEqual(pedidas, [`GET manual https://${PANEL}/`, `GET manual https://${PANEL}${PORTADA_DEL_PANEL}`, `GET manual https://${PANEL}${COMPROBACION.apiDelPanel}`]);
  });

  it(`con ${VARIABLES.origenDelPanel} bien escrito pero equivocado, termina en rojo después de sus intentos, y dice qué hacer`, async () => {
    // Una letra cambiada: el armado la acepta, el Worker atiende el panel en otra
    // dirección, y la de verdad, la única conectada, responde 404 a todo lo que pasa por él.
    const otra = conOtrasDirecciones(delPanel, { panel: "https://app.coddvisor.tes" });
    const pedir = cloudflareDePrueba({ armado: otra, conectadas: [PANEL], funcion: servicioCerrado() });
    assert.equal((await pedir(`https://${PANEL}/`, { redirect: "manual" })).status, 404);
    const { dormidas, dormir } = reloj();
    const informado: string[] = [];
    await assert.rejects(comprobarLoPublicado({ configuracion: otra.configuracion, pedir, dormir, informar: (m) => { informado.push(m); } }), (error: unknown) => {
      const mensaje = error instanceof Error ? error.message : "";
      for (const debe of [VARIABLES.origenDelPanel, "versión anterior", "Security → Events", "paso 6", "ENOTFOUND"]) assert.ok(mensaje.includes(debe), `${debe}: ${mensaje}`);
      return true;
    });
    assert.deepEqual(dormidas, [COMPROBACION.esperaAntesDeEmpezarMs, ...Array.from({ length: COMPROBACION.intentos - 1 }, () => COMPROBACION.esperaEntreIntentosMs)]);
    assert.equal(informado.filter((m) => m.includes("intento")).length, COMPROBACION.intentos);
  });

  it("mientras la versión nueva no llega, vuelve a probar, y pasa cuando el panel responde como el panel", async () => {
    const bien = cloudflareDePrueba({ armado: delPanel, conectadas: [PANEL], funcion: servicioCerrado() });
    let veces = 0;
    const pedir = async (direccion: string, opciones: RequestInit): Promise<Response> => {
      veces += 1;
      // Los dos primeros, la versión anterior, rota: responde que no existe.
      return veces <= 2 ? new Response(null, { status: 404 }) : await bien(direccion, opciones);
    };
    const { dormidas, dormir } = reloj();
    assert.deepEqual(await comprobarLoPublicado({ configuracion: delPanel.configuracion, pedir, dormir, informar: () => undefined }), { comunidad: null });
    assert.deepEqual(dormidas, [COMPROBACION.esperaAntesDeEmpezarMs, COMPROBACION.esperaEntreIntentosMs, COMPROBACION.esperaEntreIntentosMs]);
  });

  it("con la comunidad conectada y cerrada, la da por lista: las siete comprobaciones del paso 8.6, en su orden y sin seguir redirecciones", async () => {
    const pedidas: string[] = [];
    const informado: string[] = [];
    const { comunidad } = await comprobarLoPublicado({
      configuracion: conComunidad.configuracion, pedir: cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado(), pedidas }),
      dormir: reloj().dormir, informar: (m) => { informado.push(m); }, ahora: () => AHORA,
    });
    assert.ok(comunidad !== null);
    assert.equal(comunidad.lista, true, comunidad.veredicto);
    assert.match(comunidad.veredicto, /^La comunidad está lista: pasó las 7 comprobaciones del paso 8\.6/);
    // La guía dice el mismo veredicto que espera la fundadora.
    const guia = readFileSync(path.join(SISTEMA, "herramientas/repartidor/LEEME.md"), "utf8").replace(/\s+/g, " ");
    assert.ok(guia.includes(comunidad.veredicto.slice(0, comunidad.veredicto.indexOf(" en https://"))), comunidad.veredicto);
    const origen = `https://${COMUNIDAD}`;
    assert.deepEqual(pedidas.slice(3), [
      `GET manual ${origen}${CAMINOS.espacios}`,
      `GET manual ${origen}${PORTADA_DEL_PANEL}`,
      `HEAD manual ${origen}${COMPROBACION.laQueNoExiste}${String(AHORA)}`,
      `GET manual ${origen}${CAMINOS.espacios}`,
      `GET manual ${origen}${CAMINOS.robots}`,
      `GET manual ${origen}${AVISOS_DE_LA_COMUNIDAD.demasiados}`,
    ]);
    const bien = informado.filter((m) => m.startsWith("✔"));
    assert.equal(bien.length, 7, informado.join("\n"));
    // La séptima no pide nada más: mira lo que ya respondió. Supabase lo agrega a todo lo de la función, y el Worker lo quita.
    assert.match(bien.at(-1) ?? "", /lo que agrega Supabase/);
  });

  it("con la comunidad publicada y su dirección todavía sin conectar, dice que es lo esperado hasta el paso 8.5, no sigue, y no hace fallar el flujo", async () => {
    const pedidas: string[] = [];
    const { dormidas, dormir } = reloj();
    const { comunidad } = await comprobarLoPublicado({ configuracion: conComunidad.configuracion, pedir: cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL], funcion: servicioCerrado(), pedidas }), dormir, informar: () => undefined });
    assert.ok(comunidad !== null && !comunidad.lista);
    assert.match(comunidad.veredicto, /todavía no responde en https:\/\/comunidad\.coddvisor\.test/);
    assert.match(comunidad.veredicto, /paso 8\.5/);
    assert.match(comunidad.veredicto, /CODDVISOR_COMUNIDAD_ORIGEN/);
    assert.equal(pedidas.filter((p) => p.includes(COMUNIDAD)).length, COMPROBACION.intentos, "solo la página, con todos sus intentos");
    assert.equal(dormidas.length, 1 + COMPROBACION.intentos - 1);
  });

  /** Un Cloudflare que cambia lo que responde a una dirección de la comunidad, para los casos que el Worker de verdad no da. */
  const cambiando = (pedir: (d: string, o: RequestInit) => Promise<Response>, cambiar: (direccion: URL, metodo: string, r: () => Promise<Response>) => Promise<Response>) =>
    (direccion: string, opciones: RequestInit): Promise<Response> => cambiar(new URL(direccion), opciones.method ?? "GET", () => pedir(direccion, opciones));

  /**
   * Como respondería en la comunidad un Worker anterior al que quita lo que agrega
   * Supabase (antes del 22-dic-2026): lo que llega de la función, también lo
   * guardado y el HEAD, sale con eso. Los archivos fijos (la portada del panel y
   * el aviso del freno) no pasan por la función.
   */
  const comoElWorkerDeAntes = (pedir: (d: string, o: RequestInit) => Promise<Response>) => cambiando(pedir, async (d, _metodo, r) => {
    const original = await r();
    if (d.hostname !== COMUNIDAD || d.pathname === PORTADA_DEL_PANEL || d.pathname.startsWith(`${PREFIJO_DE_LA_COMUNIDAD}/`)) return original;
    const cambiada = new Response(original.body, original);
    for (const [nombre, valor] of Object.entries(LO_QUE_AGREGA_SUPABASE)) cambiada.headers.set(nombre, valor);
    return cambiada;
  });

  const casos: ReadonlyArray<readonly [string, () => { armado: LoArmado; pedir: (d: string, o: RequestInit) => Promise<Response> }, RegExp]> = [
    ["el servicio no atiende la comunidad (sus variables)", () => ({
      armado: conComunidad, pedir: cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: () => Promise.resolve(Response.json({ error: "no_existe" }, { status: 404 })) }),
    }), /servicio no atiende la comunidad.*paso 8\.1/],
    ["el Worker no pone el tipo: la página sale como texto", () => ({
      armado: conComunidad, pedir: cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: detrasDeSupabase(() => Promise.resolve(new Response("<!doctype html>", { status: 404, headers: { "content-type": HTML } }))) }),
    }), /como texto.*paso 8\.3/],
    ["las pantallas del panel salen sin su aislamiento", () => {
      const sinAislar = { ...conComunidad, encabezados: textoDeLosEncabezados(null) };
      return { armado: sinAislar, pedir: cloudflareDePrueba({ armado: sinAislar, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado() }) };
    }, /sin su aislamiento/],
    ["un HEAD llega hasta Supabase", () => ({
      armado: conComunidad,
      pedir: cambiando(cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado() }), (d, metodo, r) => (d.hostname === COMUNIDAD && metodo === "HEAD" ? Promise.resolve(Response.json({ code: "METHOD_NOT_ALLOWED" }, { status: 405 })) : r())),
    }), /HEAD.*Supabase/],
    ["la memoria del centro de datos no guarda", () => ({
      armado: conComunidad, pedir: cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado(), sinMemoria: true }),
    }), /memoria de 60 segundos no guarda/],
    ["la zona le dice al navegador que guarde las páginas (Browser Cache TTL)", () => ({
      armado: conComunidad,
      pedir: cambiando(cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado() }), async (d, _metodo, r) => {
        const original = await r();
        if (d.hostname !== COMUNIDAD) return original;
        const cambiada = new Response(original.body, original);
        cambiada.headers.set("cache-control", "public, max-age=14400");
        return cambiada;
      }),
    }), /navegador guardaría/],
    ["solo lo que sale de la memoria le dice al navegador que lo guarde (la zona)", () => ({
      armado: conComunidad,
      pedir: cambiando(cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado() }), async (d, _metodo, r) => {
        const original = await r();
        if (d.hostname !== COMUNIDAD || original.headers.get(ENCABEZADOS.guardada) !== SALIO_DE_LO_GUARDADO) return original;
        const cambiada = new Response(original.body, original);
        cambiada.headers.set("cache-control", "public, max-age=14400, s-maxage=60");
        return cambiada;
      }),
    }), /Browser Cache TTL.*Desplegar el repartidor/],
    ["el servicio guardó otro origen de la comunidad que el repartidor", () => ({
      armado: conComunidad, pedir: cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado({ origen: "https://comunidad.codvisor.test" }) }),
    }), /robots\.txt.*paso 8\.2/],
    ["el aviso del freno no está donde lo busca el Worker", () => ({
      armado: conComunidad,
      pedir: cambiando(cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado() }), (d, _metodo, r) => (d.pathname === AVISOS_DE_LA_COMUNIDAD.demasiados ? Promise.resolve(new Response(null, { status: 404 })) : r())),
    }), /Hay mucha gente consultando/],
    ["la dirección deja de responder a mitad de la comprobación", () => ({
      armado: conComunidad,
      pedir: cambiando(cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado() }), (d, _metodo, r) => (d.pathname === CAMINOS.robots ? Promise.reject(new TypeError("fetch failed")) : r())),
    }), /dejó de responder a mitad/],
    ["el Worker que responde deja salir lo que agrega Supabase (es anterior al que lo quita)", () => ({
      armado: conComunidad, pedir: comoElWorkerDeAntes(cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado() })),
    }), /datos de Supabase que el Worker debería quitar.*avise/],
  ];
  for (const [nombre, montar, queHacer] of casos) {
    it(`si ${nombre}, no la da por lista, dice qué hacer en palabras simples y no hace fallar el flujo`, async () => {
      const { armado, pedir } = montar();
      const informado: string[] = [];
      const { comunidad } = await comprobarLoPublicado({ configuracion: armado.configuracion, pedir, dormir: reloj().dormir, informar: (m) => { informado.push(m); }, ahora: () => AHORA })
        .catch((): never => assert.fail("con la comunidad, «Comprobar» nunca termina en rojo"));
      assert.ok(comunidad !== null);
      assert.equal(comunidad.lista, false, nombre);
      assert.match(comunidad.veredicto, /^La comunidad no está lista\. /);
      assert.match(comunidad.veredicto, queHacer, comunidad.veredicto);
      for (const encabezado of ENCABEZADOS_QUE_NO_SE_NOMBRAN) assert.ok(!comunidad.veredicto.toLowerCase().includes(encabezado), `el veredicto nombra ${encabezado}: ${comunidad.veredicto}`);
      // Para quien revisa, el registro dice cada falla con lo que se vio.
      assert.ok(informado.some((m) => m.startsWith("✘")), informado.join("\n"));
    });
  }

  describe("con la variable de la comunidad mal escrita (codvisor), y conectada la dirección de verdad", () => {
    // El Worker atiende la comunidad en la dirección mal escrita, y _headers aísla
    // las pantallas solo ahí: la de verdad le llega como una que no conoce.
    const MAL_ESCRITA = "comunidad.codvisor.test";
    const montar = (): { armado: LoArmado; pedir: (d: string, o: RequestInit) => Promise<Response> } => {
      const mal = conOtrasDirecciones(conComunidad, { panel: `https://${PANEL}`, comunidad: `https://${MAL_ESCRITA}` });
      const armado = { ...mal, encabezados: textoDeLosEncabezados(MAL_ESCRITA, ["comun", "pronto", "privacidad"]) };
      return { armado, pedir: cloudflareDePrueba({ armado, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado() }) };
    };

    it("el flujo pide la dirección mal escrita, que no existe, y el veredicto la muestra para compararla con la que se agregó", async () => {
      const { armado, pedir } = montar();
      const { comunidad } = await comprobarLoPublicado({ configuracion: armado.configuracion, pedir, dormir: reloj().dormir, informar: () => undefined });
      assert.match(comunidad?.veredicto ?? "", new RegExp(`todavía no responde en https://${MAL_ESCRITA.replace(/\./g, "\\.")}.*${VARIABLES.origenDeLaComunidad} está mal escrita`));
    });

    it("a mano, con la dirección de verdad, dice que el Worker no la reconoce, que hay que quitar el dominio, y que las pantallas salen sin aislar", async () => {
      const { pedir } = montar();
      const informado: string[] = [];
      const { lista, veredicto } = await comprobarLaComunidad({ comunidad: COMUNIDAD, pedir, dormir: reloj().dormir, informar: (m) => { informado.push(m); } });
      assert.equal(lista, false);
      assert.match(veredicto, /no reconoce la dirección.*quitar el dominio/);
      assert.ok(informado.some((m) => m.startsWith("✘") && m.includes(PORTADA_DEL_PANEL) && m.includes("sandbox")), informado.join("\n"));
    });
  });

  it("varias fallas: lo que pide no seguir va primero en el veredicto, aunque haya salido mal después", async () => {
    // La función no arranca («Algo falló», la primera comprobación) y, además, las pantallas salen sin aislar (la segunda).
    const sinAislar = { ...conComunidad, encabezados: textoDeLosEncabezados(null) };
    const pedir = cloudflareDePrueba({ armado: sinAislar, conectadas: [PANEL, COMUNIDAD], funcion: () => Promise.resolve(Response.json({ msg: "boot error" }, { status: 503 })) });
    const informado: string[] = [];
    const { veredicto } = await comprobarLaComunidad({ comunidad: COMUNIDAD, pedir, dormir: reloj().dormir, informar: (m) => { informado.push(m); } });
    assert.ok(informado.some((m) => m.startsWith("✘") && m.includes(CAMINOS.espacios) && m.includes("503")), informado.join("\n"));
    assert.match(veredicto, /^La comunidad no está lista\. Las pantallas del panel salen por la dirección de la comunidad sin su aislamiento\. No siga/);
    // La página, el HEAD y robots.txt reciben también el aviso de la falla.
    assert.match(veredicto, /Además, otras 3 comprobaciones no salieron bien: arregle esto primero/);
  });

  it("varias fallas: el veredicto dice qué hacer con la primera y cuántas más hay", async () => {
    const pedir = cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado({ origen: "https://comunidad.codvisor.test" }), sinMemoria: true });
    const { veredicto } = await comprobarLaComunidad({ comunidad: COMUNIDAD, pedir, dormir: reloj().dormir, informar: () => undefined });
    assert.match(veredicto, /memoria de 60 segundos no guarda/);
    assert.match(veredicto, /Además, otra comprobación no salió bien/);
  });

  it("si el Worker deja salir lo que agrega Supabase, es la única falla, y el registro dice dónde y cuáles, pero nunca sus valores: el de una corrida del repositorio lo lee cualquiera", async () => {
    const informado: string[] = [];
    const pedir = comoElWorkerDeAntes(cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado() }));
    const { lista, veredicto } = await comprobarLaComunidad({ comunidad: COMUNIDAD, pedir, dormir: reloj().dormir, informar: (m) => { informado.push(m); }, ahora: () => AHORA });
    assert.equal(lista, false);
    assert.match(veredicto, /^La comunidad no está lista\. Las páginas de la comunidad dejan ver datos de Supabase que el Worker debería quitar/);
    assert.doesNotMatch(veredicto, /Además/);
    const mal = informado.filter((m) => m.startsWith("✘"));
    assert.equal(mal.length, 1, informado.join("\n"));
    const origen = `https://${COMUNIDAD}`;
    const nombres = Object.keys(LO_QUE_AGREGA_SUPABASE).sort().join(", ");
    // Todo lo que llegó de la función, también lo guardado y el HEAD; los archivos fijos no.
    for (const donde of [`${origen}${CAMINOS.espacios}`, `${origen}${CAMINOS.espacios} (pedida otra vez)`, `un HEAD a ${origen}${COMPROBACION.laQueNoExiste}${String(AHORA)}`, `${origen}${CAMINOS.robots}`]) {
      assert.ok(mal[0]?.includes(`${donde} trae ${nombres}`), `${donde}: ${mal[0] ?? ""}`);
    }
    for (const fijo of [PORTADA_DEL_PANEL, AVISOS_DE_LA_COMUNIDAD.demasiados]) assert.ok(!mal[0]?.includes(`${origen}${fijo} trae`), fijo);
    for (const valor of Object.values(LO_QUE_AGREGA_SUPABASE)) assert.ok(![...informado, veredicto].some((m) => m.includes(valor)), valor);
  });

  it("si un intento anterior de la página trae lo que agrega Supabase, no la da por lista aunque el último venga bien: mira cada intento, no solo el último", async () => {
    // El primer pedido lo responde todavía una versión anterior, que deja pasar la
    // página como texto y lo de Supabase; los siguientes, el Worker de verdad.
    let veces = 0;
    const pedir = cambiando(cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado() }), (d, _metodo, r) => {
      if (d.hostname !== COMUNIDAD || d.pathname !== CAMINOS.espacios) return r();
      veces += 1;
      return veces === 1 ? Promise.resolve(new Response("<!doctype html>", { status: 404, headers: { "content-type": "text/plain", ...LO_QUE_AGREGA_SUPABASE } })) : r();
    });
    const informado: string[] = [];
    const { lista, veredicto } = await comprobarLaComunidad({ comunidad: COMUNIDAD, pedir, dormir: reloj().dormir, informar: (m) => { informado.push(m); }, ahora: () => AHORA });
    assert.equal(lista, false, veredicto);
    // La página salió bien al segundo intento: la única falla es lo de Supabase, y su qué hacer cubre una versión anterior.
    assert.match(veredicto, /^La comunidad no está lista\. Las páginas de la comunidad dejan ver datos de Supabase que el Worker debería quitar.*versión anterior/);
    const mal = informado.filter((m) => m.startsWith("✘"));
    assert.equal(mal.length, 1, informado.join("\n"));
    assert.ok(mal[0]?.includes(`https://${COMUNIDAD}${CAMINOS.espacios} trae ${Object.keys(LO_QUE_AGREGA_SUPABASE).sort().join(", ")}`), mal[0]);
    for (const valor of Object.values(LO_QUE_AGREGA_SUPABASE)) assert.ok(![...informado, veredicto].some((m) => m.includes(valor)), valor);
  });

  it("lo que agrega Supabase es un aviso de «Comprobar», no una razón para retirar ni volver atrás: la publicación en dos pasos ve que la comunidad anda", async () => {
    // Ya pasaba antes de la comprobación nueva: fija la decisión. Por qué, en
    // laComunidadAnda (despliegue.ts) y en la guía, «Publicar en dos pasos».
    const pedir = comoElWorkerDeAntes(cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado() }));
    assert.equal(await laComunidadAnda({ configuracion: conComunidad.configuracion, pedir, dormir: reloj().dormir, informar: () => undefined }), true);
  });

  it("a mano, sin publicar, comprueba solo la comunidad, sin esperar a ninguna publicación", async () => {
    const pedidas: string[] = [];
    const { dormidas, dormir } = reloj();
    const r = await comprobarLaComunidad({ comunidad: COMUNIDAD, pedir: cloudflareDePrueba({ armado: conComunidad, conectadas: [PANEL, COMUNIDAD], funcion: servicioCerrado(), pedidas }), dormir, informar: () => undefined });
    assert.equal(r.lista, true, r.veredicto);
    assert.ok(pedidas.every((p) => p.includes(COMUNIDAD)), "no pide el panel");
    assert.deepEqual(dormidas, []);
  });

  it("la guía dice los mismos tiempos, con la cuenta de lo más que tarda el panel en terminar en rojo, y lo que suma la comunidad", () => {
    const guia = readFileSync(path.join(SISTEMA, "herramientas/repartidor/LEEME.md"), "utf8").replace(/\s+/g, " ");
    const segundos = (ms: number): number => ms / 1000;
    const { esperaAntesDeEmpezarMs, intentos, intentosDeLoGuardado, esperaEntreIntentosMs, esperaPorRespuestaMs } = COMPROBACION;
    // La raíz, la portada y /api del panel.
    const pedidosPorIntento = 3;
    // La página y lo guardado, cada uno con todos sus intentos y sus esperas, y los otros cuatro pedidos de la comunidad una vez.
    const conSusEsperas = (veces: number): number => (veces - 1) * segundos(esperaEntreIntentosMs) + veces * segundos(esperaPorRespuestaMs);
    const conLaComunidad = conSusEsperas(intentos) + conSusEsperas(intentosDeLoGuardado) + 4 * segundos(esperaPorRespuestaMs);
    const entreIntentos = (intentos - 1) * segundos(esperaEntreIntentosMs);
    const enPedidos = intentos * pedidosPorIntento * segundos(esperaPorRespuestaMs);
    const total = segundos(esperaAntesDeEmpezarMs) + entreIntentos + enPedidos;
    for (const frase of [
      `Primero espera ${String(segundos(esperaAntesDeEmpezarMs))} segundos`,
      `prueba hasta ${String(intentos)} veces, con ${String(segundos(esperaEntreIntentosMs))} segundos entre una y otra`,
      `tarda como mucho ${String(total)} segundos en terminar en rojo: ${String(segundos(esperaAntesDeEmpezarMs))} de espera, ${String(entreIntentos)} entre los ${String(intentos)} intentos`,
      `hasta ${String(enPedidos)} en los pedidos (${String(pedidosPorIntento)} por intento, de hasta ${String(segundos(esperaPorRespuestaMs))} segundos cada uno)`,
      `con la página hasta ${String(intentos)} veces y la memoria hasta ${String(intentosDeLoGuardado)}`,
      `con la comunidad, tarda hasta ${String(conLaComunidad)} segundos más`,
    ]) {
      assert.ok(guia.includes(frase), frase);
    }
  });

  it("lo más que puede tardar, con la comunidad, cabe en la mitad del tope del trabajo del flujo: el resto es para instalar, armar y publicar", () => {
    const { esperaAntesDeEmpezarMs, intentos, intentosDeLoGuardado, esperaEntreIntentosMs, esperaPorRespuestaMs } = COMPROBACION;
    const conSusEsperas = (veces: number, pedidos: number): number => (veces - 1) * esperaEntreIntentosMs + veces * pedidos * esperaPorRespuestaMs;
    // El panel (dos pedidos por intento), la página de la comunidad y lo guardado, cada uno con todos sus intentos, y los otros cuatro pedidos de la comunidad una vez.
    const peorMs = esperaAntesDeEmpezarMs + conSusEsperas(intentos, 2) + conSusEsperas(intentos, 1) + conSusEsperas(intentosDeLoGuardado, 1) + 4 * esperaPorRespuestaMs;
    const flujo = readFileSync(path.join(SISTEMA, "../.github/workflows/desplegar-repartidor.yml"), "utf8");
    const tope = Number(/\n {2}desplegar:\n[\s\S]*?\n {4}timeout-minutes: (\d+)\n/.exec(flujo)?.[1] ?? "0");
    const MINUTO_MS = 60_000;
    assert.ok(tope > 0, "el trabajo que publica tiene su tope");
    assert.ok(peorMs <= (tope * MINUTO_MS) / 2, `${String(peorMs)} ms con un tope de ${String(tope)} minutos`);
  });
});
