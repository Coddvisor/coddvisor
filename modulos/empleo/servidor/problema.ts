// Un error de empleo como problem+json con la clave de su texto. El código de
// la base (CVxxx) se traduce aquí; el mensaje de la base nunca sale.
import type { ProblemaDeEmpleo } from "../contratos/problema.ts";

export interface Fallo {
  readonly status: 400 | 403 | 404 | 409 | 422 | 429 | 503;
  readonly clave: string;
  readonly detalle?: string[];
}

export function respuesta(f: Fallo): Response {
  const cuerpo: ProblemaDeEmpleo = {
    type: "about:blank",
    title: f.clave,
    status: f.status,
    clave: f.clave,
    ...(f.detalle ? { detalle: f.detalle } : {}),
  };
  return new Response(JSON.stringify(cuerpo), {
    status: f.status,
    headers: { "content-type": "application/problem+json" },
  });
}

const DATOS_INVALIDOS = new Set([
  "23503",
  "23514",
  "22P02",
  "22023",
  "22004",
  "23502",
  "22003",
  "22021",
]);

/**
 * Un fallo que el servidor decide dentro de una transacción: al lanzarlo, la
 * transacción se deshace (nada de lo que escribió queda) y la ruta responde
 * con él.
 */
export class FalloEnLaTransaccion extends Error {
  readonly fallo: Fallo;
  constructor(fallo: Fallo) {
    super(fallo.clave);
    this.fallo = fallo;
  }
}

/** El fallo de un error de la base, o null si es del servidor (500). */
export function falloDeLaBase(e: unknown): Fallo | null {
  if (e instanceof FalloEnLaTransaccion) return e.fallo;
  const error = e as {
    code?: unknown;
    detail?: unknown;
    constraint_name?: unknown;
    constraint?: unknown;
  };
  const detalle =
    typeof error.detail === "string" && error.detail !== "" ? error.detail.split(",") : undefined;
  const con = (f: Fallo): Fallo => (detalle ? { ...f, detalle } : f);
  switch (error.code) {
    case "CV043":
      // Aceptar su entrevista con el proceso detenido: se dice sin el motivo. A la
      // ajena y a la que no existe la base no les pone este detalle.
      if (detalle?.[0] === "proceso_detenido")
        return { status: 409, clave: "talento.entrevista.proceso_detenido" };
      return { status: 404, clave: "talento.errores.no_encontrado" };
    case "CV042":
      return { status: 404, clave: "talento.errores.no_encontrado" };
    case "CV044":
      return { status: 403, clave: "talento.errores.sin_permiso" };
    case "CV045":
      return { status: 409, clave: "talento.errores.aviso_no_se_cambia" };
    case "CV046":
      // Un RUC que no está en la lista casi siempre está mal escrito: se dice distinto (R29).
      return con({
        status: 422,
        clave:
          detalle?.[0] === "no_existe"
            ? "talento.errores.ruc_no_encontrado"
            : "talento.errores.ruc_no_habilitado",
      });
    case "CV047":
      return con({ status: 422, clave: "talento.errores.opcion_incompleta" });
    case "CV048":
      return con({ status: 422, clave: "talento.errores.demasiadas_opciones" });
    case "CV049":
      return con({ status: 422, clave: "talento.errores.bajo_el_minimo" });
    case "CV050":
      return { status: 422, clave: "talento.errores.sin_publicaciones" };
    case "CV051":
      return { status: 409, clave: "talento.errores.operacion_repetida" };
    case "CV052":
      // Solo lo levantan las puertas del equipo: lo que el rol no ve responde
      // que no existe, igual que a quien no es del equipo (R13, decisión 6).
      return NO_ESTA_EN_EL_PANEL;
    case "CV054":
      return { status: 409, clave: "talento.errores.caso_resuelto" };
    case "CV057":
      return { status: 409, clave: "talento.errores.aviso_cambio" };
    case "CV058":
      return { status: 403, clave: "talento.errores.sin_sesion" };
    case "CV059":
      return { status: 422, clave: "talento.errores.menor_de_edad" };
    case "CV060":
      return { status: 409, clave: "talento.errores.ya_postulo" };
    case "CV061":
      // El detalle dice cuándo se libera el primer lugar del cupo.
      return con({ status: 409, clave: "talento.errores.cupo_lleno" });
    case "CV062":
      // El detalle dice lo vigente: [versión del aviso, versión del consentimiento].
      return con({ status: 409, clave: "talento.errores.postular_cambio" });
    case "CV063":
      return { status: 422, clave: "talento.errores.perfil_incompleto" };
    case "CV064":
      return { status: 404, clave: "talento.errores.postulacion_no_encontrada" };
    case "CV065":
      return { status: 409, clave: "talento.errores.paso_no_permitido" };
    case "CV066":
      return { status: 422, clave: "talento.errores.motivo_invalido" };
    case "CV067":
      return { status: 409, clave: "talento.errores.postulacion_cambio" };
    case "CV068":
      // El detalle dice cuántas lecturas al día trae su plan.
      return con({ status: 422, clave: "talento.errores.sin_lecturas" });
    case "CV069":
      return { status: 409, clave: "talento.errores.sin_leer" };
    case "CV070":
      // La política de Talento no tiene un valor vigente: no lo arregla quien postula.
      return { status: 503, clave: "talento.errores.postular_no_disponible" };
    case "CV071":
      return { status: 422, clave: "talento.errores.integrante_no_postula" };
    case "CV072":
      return { status: 409, clave: "talento.errores.equipo_no_se_olvida" };
    case "CV074":
      return { status: 409, clave: "talento.errores.sin_me_interesa" };
    case "CV075":
      return { status: 409, clave: "talento.errores.entrevista_vigente" };
    case "CV076":
      return { status: 409, clave: "talento.errores.entrevista_cambio" };
    case "CV077":
      // Aceptar o cancelar una entrevista cuya hora ya pasó: el detalle es ya_paso.
      if (detalle?.[0] === "ya_paso")
        return { status: 422, clave: "talento.errores.entrevista_ya_paso" };
      // Proponer fuera del plazo: el detalle dice los días del plazo de la política.
      return con({ status: 422, clave: "talento.errores.entrevista_fuera_de_plazo" });
    case "CV078":
      // El detalle dice el tope de mensajes del día.
      return con({ status: 422, clave: "talento.errores.tope_de_mensajes" });
    case "CV079":
      return { status: 409, clave: "talento.errores.sin_entrevista_aceptada" };
    case "CV081":
      // La persona bloqueó al negocio: la conversación quedó cerrada para los dos.
      return { status: 409, clave: "talento.errores.conversacion_cerrada_por_bloqueo" };
    case "CV082":
      // La cuenta llegó a su tope de reportes del día: el detalle dice cuándo se libera.
      return con({ status: 429, clave: "talento.errores.tope_de_reportes" });
    case "CV340":
      // La cuenta llegó a su tope de mensajes a Coddvisor del día: el detalle dice cuándo se libera.
      return con({ status: 429, clave: "talento.errores.tope_de_mensajes_a_coddvisor" });
    case "CV170":
      // La primera entrevista es por llamada: el negocio no es persona jurídica.
      return { status: 422, clave: "talento.errores.primera_entrevista_por_llamada" };
    case "CV171":
      // La primera entrevista es por llamada hasta que el equipo verifique la dirección del local.
      return { status: 422, clave: "talento.errores.direccion_sin_verificar" };
    case "CV172":
      // El equipo no verifica la dirección de una persona natural.
      return { status: 422, clave: "talento.errores.direccion_de_persona_natural" };
    case "CV173":
      // La dirección cambió desde que el equipo leyó el caso: se vuelve a leer.
      return { status: 409, clave: "talento.errores.direccion_cambio" };
    case "CV089":
      // Lo que solo hace la dueña principal.
      return { status: 403, clave: "talento.errores.solo_la_duena_principal" };
    case "CV095":
      // Un RUC, un negocio: la misma respuesta que al registrar, sin decir de quién es.
      return { status: 409, clave: "identidad.errores.identificador_con_otro_negocio" };
    case "CV114":
      // Ya envió un aviso a publicar: su RUC no se corrige desde la web.
      return { status: 409, clave: "talento.errores.ruc_ya_no_se_corrige" };
    case "CV116":
      // El RUC del negocio abierto ya no es el que la persona vio: otra pestaña u otro negocio.
      return { status: 409, clave: "talento.errores.ruc_cambio" };
    case "CV400":
      // Un dato de la ficha del negocio no sirve: el detalle dice [campo, por qué, tope].
      return datoDeLaFicha(detalle);
    case "CV401":
      // El equipo decidió sobre un nombre o una frase que el negocio cambió mientras los leía.
      return { status: 409, clave: "talento.errores.lo_leido_cambio" };
    case "CV115":
      // El primer aviso de una empresa espera a que la carga del padrón mire su razón social.
      return { status: 409, clave: "talento.errores.falta_razon_social" };
    case "CV093":
      // Quien postuló y después se sumó al negocio no revisa su propia postulación.
      return { status: 403, clave: "talento.errores.postulacion_propia" };
    case "CV094":
      // La persona ya leyó que el aviso se cerró o venció: no recibe respuesta después.
      return { status: 409, clave: "talento.errores.postulacion_terminada" };
    case "CV174":
      // El equipo retiró el aviso: el negocio ya no abre lo que recibió (R28).
      return { status: 409, clave: "talento.errores.aviso_retirado_por_el_equipo" };
    case "CV175":
      // Lo mismo, dicho a la persona que escribe en su conversación.
      return { status: 409, clave: "talento.errores.conversacion_cerrada_por_retiro" };
    case "CV176":
      // La persona bloqueó a este negocio: no postula a sus avisos.
      return { status: 409, clave: "talento.errores.usted_bloqueo_al_negocio" };
    case "CV193":
      // Nadie postula ni publica sin aceptar los términos (RF-TAL-34): el detalle dice la versión que rige.
      return con({ status: 409, clave: "talento.errores.faltan_terminos" });
    case "CV197":
      // El local de la cita se borró: no hay adónde ir (RF-TAL-16).
      return { status: 409, clave: "talento.errores.local_ya_no_esta" };
    case "CV198":
      // El aviso está en un local que ya no está: no se publica, ni se renueva, ni vuelve de la pausa (RF-TAL-32).
      return { status: 409, clave: "talento.errores.aviso_sin_local" };
    case "CV192":
      // El distrito no está en la lista de su país, o se retiró (RF-TAL-32).
      return {
        status: 422,
        clave: "talento.errores.local.distrito_no_existe",
        detalle: ["local.distrito"],
      };
    case "CV490":
      // Otro local activo del negocio ya lleva ese nombre (RF-TAL-32).
      return {
        status: 422,
        clave: "talento.errores.local.nombre_repetido",
        detalle: ["local.nombre"],
      };
    case "CV491":
      // Hay una entrevista en el local que no pasó: no se mueve (RF-TAL-32).
      return { status: 409, clave: "talento.errores.local.con_entrevista" };
    case "CV194":
      // La versión de los términos que se acepta no es la que rige: el detalle dice cuál.
      return con({ status: 409, clave: "talento.errores.terminos_cambiaron" });
    case "CV480":
      // Trabaja en un negocio: con esta cuenta no se busca trabajo (RF-TAL-60).
      return { status: 409, clave: "talento.errores.cuenta_de_un_negocio" };
    case "CV484":
      return { status: 409, clave: "talento.errores.sin_perfil_por_borrar" };
    case "CV390":
      // Se pasa de un tope del perfil (RF-TAL-53): el detalle dice cuál y su máximo.
      return con({ status: 422, clave: "talento.errores.tope_del_perfil" });
    case "CV040":
    case "CV041":
      // El país o el plan no tienen el dato con fecha que hace falta: no lo arregla quien publica.
      return { status: 503, clave: "talento.errores.publicar_no_disponible" };
    case "23505":
      // Respaldo: si dos propuestas pasaran la revisión a la vez, el índice
      // entrevista_una_vigente frena la segunda; y si dos guardados crean a la vez
      // el mismo aviso, aviso_pkey frena al que llega después. Otra unicidad es del servidor.
      if ((error.constraint_name ?? error.constraint) === "entrevista_una_vigente")
        return { status: 409, clave: "talento.errores.entrevista_vigente" };
      if ((error.constraint_name ?? error.constraint) === "aviso_pkey")
        return { status: 409, clave: "talento.errores.aviso_cambio" };
      return null;
    // Los cinco fallos de la base que se repiten (40P01, 40001, 55P03, 57014,
    // QUEUE_TIMEOUT) no se traducen aquí: devuelven null, la ruta vuelve a
    // lanzar el error y alFallar, en el servidor, responde 503
    // identidad.errores.intente_de_nuevo para todo Coddvisor (RNF-DIS-03).
    default:
      if (typeof error.code === "string" && DATOS_INVALIDOS.has(error.code))
        return { status: 400, clave: "talento.errores.datos_invalidos" };
      return null;
  }
}

/** Cada razón con que la base rechaza un dato de la ficha del negocio (CV400), en palabras (RF-TAL-54). */
const CLAVES_DE_LA_FICHA: Readonly<Record<string, string>> = {
  "nombre,vacio": "talento.errores.ficha.nombre_vacio",
  "nombre,largo": "talento.errores.ficha.nombre_largo",
  "giro,no_existe": "talento.errores.ficha.giro_no_existe",
  "tamano,no_existe": "talento.errores.ficha.tamano_no_existe",
  "desdeAnio,no_llega": "talento.errores.ficha.anio_no_llega",
  "desdeAnio,no_existe": "talento.errores.ficha.anio_no_existe",
  "frase,largo": "talento.errores.ficha.frase_larga",
  "frase,contacto": "talento.errores.ficha.frase_con_contacto",
  "frase,persona": "talento.errores.ficha.frase_de_persona",
  "ficha,sin_local": "talento.errores.ficha.sin_local",
  "local.nombre,vacio": "talento.errores.local.nombre_vacio",
  "local.direccion,vacia": "talento.errores.local.direccion_vacia",
  "local.distrito,vacio": "talento.errores.local.distrito_vacio",
};

/** El fallo de un dato de la ficha: el detalle lleva su campo y, si es por el largo, cuántas letras caben. */
export function datoDeLaFicha(detalle: readonly string[] | undefined): Fallo {
  const [campo = "", razon = "", tope] = detalle ?? [];
  const clave = CLAVES_DE_LA_FICHA[`${campo},${razon}`];
  if (!clave) return { status: 400, clave: "talento.errores.datos_invalidos" };
  return { status: 422, clave, detalle: tope === undefined ? [campo] : [campo, tope] };
}

export const NO_ENCONTRADO: Fallo = { status: 404, clave: "talento.errores.no_encontrado" };

/** Lo que el panel del equipo no muestra: no existe, o no es del equipo, o su rol no lo ve (R13, decisión 6). */
export const NO_ESTA_EN_EL_PANEL: Fallo = {
  status: 404,
  clave: "talento.errores.panel_no_encontrado",
};

/** El mismo fallo con otra clave, cuando la de la base habla de otra cosa (un aviso, publicar). */
export function conOtraClave(f: Fallo, cambios: Readonly<Record<string, string>>): Fallo {
  const clave = cambios[f.clave];
  return clave ? { ...f, clave } : f;
}
