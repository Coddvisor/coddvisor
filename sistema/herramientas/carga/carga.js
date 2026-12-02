// La prueba de carga del panel, para k6 2.4.0. No corre en Node.
//
//   k6 run herramientas/carga/carga.js     (dentro de sistema/, con las variables de LEEME.md)
//
// Pasa por el panel (app.coddvisor.com) como una persona: el Worker, su freno y
// la función, nunca directo a Supabase. Lo que decide (el ritmo, las metas, si
// una respuesta es de su negocio) está en revisar.js, que se prueba con Node;
// aquí solo se piden las cosas y se anota lo que volvió.

import http from 'k6/http';
import exec from 'k6/execution';
import { Counter, Rate, Trend } from 'k6/metrics';
import {
  ARCHIVOS, COOKIE_DE_LA_SESION, METRICAS, PEDIDOS, RESULTADOS, RUTAS,
  etapaEn, leerEntorno, negociosAjenos, opcionesDe, resumenDe, revisarComparacion,
  revisarEscenarios, revisarNegocio, revisarNegocios, sesionDeLaVuelta, textoDelResumen,
} from './revisar.js';

const ESCENARIOS = revisarEscenarios(JSON.parse(open('./escenarios.json')));
const METAS = JSON.parse(open('./metas.json'));
const ENTORNO = leerEntorno(__ENV, ESCENARIOS);
const ETAPAS = ESCENARIOS[ENTORNO.nombre].etapas;
const MS_POR_S = 1000;

export const options = opcionesDe(ENTORNO.nombre, ESCENARIOS, METAS);

const tiempo = new Trend(METRICAS.tiempo, true);
const fallidos = new Rate(METRICAS.fallidos);
const frenados = new Counter(METRICAS.frenados);
const ajenas = new Rate(METRICAS.ajenas);

/** La etapa en que va la prueba, como etiqueta. Sin etapas, ninguna. */
function etiquetasDeLaEtapa() {
  if (ETAPAS === undefined) return {};
  const transcurridoS = (Date.now() - exec.scenario.startTime) / MS_POR_S;
  return { etapa: String(etapaEn(ETAPAS, transcurridoS)) };
}

/** Anota lo que salió de un pedido. Un frenado no cuenta como falla ni entra en los tiempos. */
function anotar(nombre, respuesta, resultado, etiquetas) {
  const conNombre = { ...etiquetas, nombre };
  if (resultado === RESULTADOS.frenado) {
    frenados.add(1, conNombre);
    return;
  }
  tiempo.add(respuesta.timings.duration, conNombre);
  fallidos.add(resultado === RESULTADOS.fallido || resultado === RESULTADOS.ajena, conNombre);
  if (respuesta.status === 200) ajenas.add(resultado === RESULTADOS.ajena, conNombre);
}

function pedir(ruta, nombre, sesion, etiquetas) {
  const encabezados = sesion === null ? {} : { Cookie: `${COOKIE_DE_LA_SESION}=${sesion}` };
  // Sin el tarro de cookies de k6: cada pedido lleva solo la sesión que se le da.
  return http.get(`${ENTORNO.destino}${ruta}`, { headers: encabezados, tags: { ...etiquetas, nombre }, redirects: 0, jar: new http.CookieJar() });
}

/** Escenario «comparacion»: /api/negocios sin sesión. */
export function comparar() {
  const etiquetas = etiquetasDeLaEtapa();
  const r = pedir(RUTAS.negocios, PEDIDOS.comparacion, null, etiquetas);
  anotar(PEDIDOS.comparacion, r, revisarComparacion({ estado: r.status, cuerpo: r.body }), etiquetas);
}

/** Escenarios «negocios» y «techo»: una cuenta de prueba pide su negocio y su lista de negocios. */
export function trabajar() {
  const etiquetas = etiquetasDeLaEtapa();
  const propia = sesionDeLaVuelta(ENTORNO.sesiones, exec.scenario.iterationInTest);
  const ajenos = negociosAjenos(ENTORNO.sesiones, propia);

  const uno = pedir(`${RUTAS.negocio}?id=${encodeURIComponent(propia.negocio)}`, PEDIDOS.negocio, propia.sesion, etiquetas);
  anotar(PEDIDOS.negocio, uno, revisarNegocio({ estado: uno.status, cuerpo: uno.body }, propia.negocio), etiquetas);

  const todos = pedir(RUTAS.negocios, PEDIDOS.negocios, propia.sesion, etiquetas);
  anotar(PEDIDOS.negocios, todos, revisarNegocios({ estado: todos.status, cuerpo: todos.body }, propia.negocio, ajenos), etiquetas);
}

export function handleSummary(data) {
  const resumen = resumenDe(data, { nombre: ENTORNO.nombre, destino: ENTORNO.destino, maquina: ENTORNO.maquina, escenarios: ESCENARIOS });
  return {
    [ARCHIVOS.resumen]: JSON.stringify(resumen, null, 2),
    [ARCHIVOS.datos]: JSON.stringify(data),
    stdout: textoDelResumen(resumen),
  };
}
