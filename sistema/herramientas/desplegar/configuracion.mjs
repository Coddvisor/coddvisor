// Lo que necesita el despliegue de la función «servicio», con nombre y en un solo
// lugar. Los nombres de las variables del servicio salen de su propia
// configuración (aplicaciones/servicio/configuracion.ts) y los de sus rutas de
// rutas/rutas.ts: aquí no se repiten.
//
// La guía para el fundador está en LEEME.md, en esta misma carpeta.

import { API_RETIRADA, ENCABEZADOS as ENCABEZADOS_DEL_WORKER, ERRORES as DEL_WORKER, PREFIJO_DE_LAS_COOKIES } from '../../aplicaciones/repartidor/publico.ts';
import { CAMINOS as DE_LA_COMUNIDAD } from '../../aplicaciones/servicio/comunidad/paginas.ts';
import { VARIABLES, VARIABLES_DE_LA_COMUNIDAD } from '../../aplicaciones/servicio/configuracion.ts';
import { RUTAS } from '../../aplicaciones/servicio/rutas/rutas.ts';

// El nombre de la función, las dos variables del entorno que no son del servicio
// (el proyecto y la región) y el formato de las direcciones de Supabase. Los
// comparte con el despliegue del repartidor, para que el Worker llame a la misma
// función y pida la misma región que este flujo comprueba.
export { DEL_ENTORNO, FORMA_DE_LA_REGION, FORMA_DEL_PROYECTO, FUNCION, SUPABASE } from './supabase.ts';

// Lo que el servicio lee de su entorno y no es un secreto: el flujo lo toma de
// las variables del entorno de GitHub y lo guarda en los secretos de la función
// (Supabase no tiene otro lugar para el entorno de una función). Así nadie lo
// escribe a mano en el panel.
export const VARIABLES_QUE_CARGA_EL_FLUJO = [
  VARIABLES.origenDelPanel,
  VARIABLES.emisorDelPase,
  VARIABLES.audienciaDelPase,
  VARIABLES.llavesDelPase,
  VARIABLES.direccionDeLasCuentas,
  VARIABLES.clavePublicaDeLasCuentas,
  // La llave del sitio de Turnstile es pública: el servicio se la da a las páginas.
  VARIABLES.llaveDelSitioDelCaptcha,
];

// Lo que el servicio lee solo para atender la comunidad (comunidad-etapa-2.md,
// sección 20, paso 7): el país, su origen y el del sitio. Son opcionales: si
// están en base-real, el flujo los revisa con las mismas reglas del servicio y
// los guarda como los de arriba; si no, no los pide, y el servicio no atiende la
// comunidad. Quitarlos de base-real no los borra de Supabase.
export const VARIABLES_OPCIONALES_QUE_CARGA_EL_FLUJO = Object.values(VARIABLES_DE_LA_COMUNIDAD);

// Los secretos que no tienen ceremonia propia: el fundador los deja en los
// secretos del entorno de GitHub «base-real» (supabase/turnstile.md, paso 3) y el
// flujo los guarda en los de la función, por el mismo archivo que las variables.
// GitHub los tapa en el registro.
export const SECRETOS_QUE_CARGA_EL_FLUJO = [
  VARIABLES.secretoDelCaptcha,
];

// Los secretos de verdad: los guardan sus ceremonias, nunca este flujo, y la
// función no arranca sin ellos. El flujo solo mira que estén (por su nombre;
// Supabase no devuelve el valor) antes de desplegar.
export const SECRETOS_QUE_DEBEN_ESTAR = [
  VARIABLES.direccionDeLaBase,
  VARIABLES.numeroDeLaLlaveDelPortero,
  VARIABLES.secretoDeLaLlaveDelPortero,
  VARIABLES.secretoDelWorker,
];

// Lo que el flujo nunca toca, aunque alguien lo agregue a una lista de arriba:
// son secretos o datos que tienen su propio camino.
export const NUNCA_LOS_CARGA_EL_FLUJO = [
  ...SECRETOS_QUE_DEBEN_ESTAR,
  VARIABLES.certificadoDeLaBase,
];

// La primera comprobación del final: una ruta cualquiera del servicio, llamada
// directo, sin el secreto del Worker. Tiene que responder 403 (la puerta está
// puesta) y decir la región pedida. Ese 403 sale antes de mirar la ruta: no
// prueba la base. Eso lo prueba la segunda.
export const COMPROBACION = {
  ruta: RUTAS.entrarConGoogle,
  estadoEsperado: 403,
  errorEsperado: 'sin_repartidor',
  // Recién desplegada, la función puede tardar en tomar la versión nueva.
  intentos: 6,
  esperaEntreIntentosMs: 10_000,
  esperaPorRespuestaMs: 20_000,
};

// La segunda, por el Worker, como cualquiera desde afuera y sin ningún secreto.
// Hasta el 11-dic-2026 entraba con contraseña por app.coddvisor.com/api, y así
// pasaba por el Worker, la puerta, los cupos de la base y Supabase Auth. Desde
// que se retiró la entrada vieja, /api del panel ya no llega a la función
// (arquitectura/propuestas/retirar-la-entrada-vieja.md), y:
//   - comunidad: lo que prueba que la función llega a la base por el Worker es
//     una página de la comunidad que la lee. Abierta responde 200 y cerrada 404
//     («abre pronto»): las dos leen la base. Va con una cookie de Coddvisor,
//     para que el Worker no la sirva de lo guardado y llegue a la función. Un 500
//     o más es la base que no responde, una migración que falta o el certificado.
//     Pregunta, además, en qué región corrió la función: desde el 22-dic-2026 el
//     Worker quita de la comunidad lo que agrega Supabase, también su región
//     (x-sb-edge-region), y la dice con la suya solo a quien la pregunta. Que
//     la diga es también la señal de que la página llegó de la función.
//   - panel: /api tiene que responder que se retiró. Si llega a la función, es
//     el Worker de antes del corte: «Desplegar el repartidor» espera a este flujo
//     para publicar, y exige el corte en su propia comprobación. Aquí es un
//     aviso: si fuera rojo, el repartidor no publicaría nunca el corte.
//   - Supabase Auth ya no se prueba por el Worker: ninguna ruta pública llega a él.
export const COMPROBACION_POR_EL_REPARTIDOR = {
  comunidad: {
    ruta: DE_LA_COMUNIDAD.espacios,
    estados: [200, 404],
    tipo: 'text/html',
    cookie: `${PREFIJO_DE_LAS_COOKIES}comprobacion-del-despliegue=1`,
    preguntarRegion: ENCABEZADOS_DEL_WORKER.preguntarRegion,
    regionDelWorker: ENCABEZADOS_DEL_WORKER.regionEnQueCorrio,
  },
  panel: {
    ruta: RUTAS.negocios,
    estado: API_RETIRADA.estado,
    error: DEL_WORKER.noDisponible,
  },
  // Solo se vuelve a intentar si no respondió o respondió 502, 503 o 504.
  intentos: 3,
  esperaEntreIntentosMs: 10_000,
  esperaPorRespuestaMs: 20_000,
  sigueIntentando: [502, 503, 504],
};