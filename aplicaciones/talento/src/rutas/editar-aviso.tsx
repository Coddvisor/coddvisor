// Publicar o cambiar un aviso (RF-TAL-03 a 06), en tres pasos, uno por vez, como la maqueta anterior
// (R12, T87 a T90, EX-08): qué puesto busca; dónde, horario y pago; y revisar. Es un solo formulario: los
// tres siguen puestos y se ve uno, así ir y volver no borra nada y el envío es el mismo. Al lado, «Así se
// verá» con la misma tarjeta de la lista pública; en el teléfono, dentro del último paso. Lleva el puesto, qué hará la persona y una o más opciones con su sueldo,
// cada cuánto paga, sus horas y cuántas personas busca. «Publicar» guarda y publica; si falta un dato o un
// sueldo queda bajo el mínimo, la pantalla marca la opción. El id del aviso
// nace aquí y cada envío repite su op_id mientras no llegue la respuesta
// (operar): reintentar no guarda, publica ni cierra dos veces. Solo se
// ofrece lo que el rol deja en el local del aviso (RF-TAL-18): publicar en los
// locales donde publica, ver a quienes postulan donde revisa. Lo escrito y sin
// guardar queda en la memoria de la página: salir y volver no lo borra (EX-12).
import type {
  Aviso,
  AvisoGuardado,
  Catalogos,
  CorreccionDelIdentificador,
  DatosDelAviso,
  ResultadoDeCerrar,
  ResultadoDePublicar,
} from "@coddvisor/empleo/contratos";
import {
  HORAS_DE_UN_DIA,
  horasCabenEnLosDias,
  LIMITES_DE_OPCION,
} from "@coddvisor/empleo/contratos/valores";
import type { MiNegocio, MisPermisos } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos";
import {
  Anuncio,
  AreaDeTexto,
  AvisoDeError,
  BarraDeAccion,
  BarraDePasos,
  Boton,
  CampoDeTexto,
  DosColumnas,
  Eleccion,
  Encabezado,
  EnElTelefono,
  Formulario,
  ListaDeDatos,
  Parrafo,
  Paso,
  Pila,
  Selector,
  Tarjeta,
} from "@coddvisor/ui-web";
import { createRoute, notFound, redirect, useRouter } from "@tanstack/react-router";
import { type MouseEvent, useEffect, useRef, useState } from "react";
import { catalogos, nombre } from "../catalogos.ts";
import { operar, pedir, quedoSinSaberse, type Respuesta } from "../cliente.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { dia, monedaDelPais } from "../formato.ts";
import {
  misPermisos,
  PUBLICAR_AVISOS,
  puede,
  REVISAR_POSTULANTES,
  sinNegocio,
} from "../negocio.ts";
import { resumenDeOpcion, sueldoDeOpcion } from "../opciones.ts";
import { TarjetaDeAviso } from "../piezas/tarjeta-de-aviso.tsx";
import { claveSegunCantidad } from "../plural.ts";
import { CON_POSTULACIONES, localDelAviso, notaDelAviso, SITUACIONES } from "./avisos.tsx";
import { raiz } from "./raiz.tsx";

interface OpcionEnPantalla {
  readonly clave: string;
  sueldo: string;
  unidad: string;
  horas: string;
  dias: string;
  personas: string;
}
type CampoDeOpcion = "sueldo" | "unidad" | "horasPorSemana" | "diasPorSemana" | "personas";

/** Un guardado que salió y no tuvo respuesta: puede que el servidor ya lo haya hecho. */
interface Envio {
  readonly metodo: "POST" | "PUT";
  readonly ruta: string;
  readonly cuerpo: Record<string, unknown>;
  /** Lo que decía el aviso, para saber si ahora se manda otra cosa. */
  readonly firma: string;
  /** La huella de lo escrito al enviarlo, para saber si después se escribió más. */
  readonly escrito: string;
}

/**
 * Los guardados que van en camino, por aviso. Quien sale del editor y vuelve antes de que
 * terminen espera a saber cómo quedaron: si no, el editor nuevo no sabría que el aviso quizá ya
 * existe, guardaría encima con otro op_id y diría que otra persona lo cambió.
 */
const enCamino = new Map<string, Promise<void>>();

/**
 * Envía un guardado. Cada guardado sube una versión: si el servidor responde otra, alguien
 * más cambió el aviso después, y esa versión no se toma por la nuestra (se pisaría).
 */
async function enviarGuardado(id: string, e: Envio): Promise<Respuesta<AvisoGuardado>> {
  const enviado = operar<AvisoGuardado>(`guardar:${id}`, e.ruta, {
    metodo: e.metodo,
    cuerpo: e.cuerpo,
  });
  const fin = enviado.then(
    () => {},
    () => {},
  );
  enCamino.set(id, fin);
  void fin.then(() => {
    if (enCamino.get(id) === fin) enCamino.delete(id);
  });
  const r = await enviado;
  const esperada = Number(e.cuerpo.version ?? 0) + 1;
  if (r.ok && r.datos.version !== esperada)
    return { ok: false, estado: 409, clave: "talento.errores.aviso_cambio" };
  return r;
}

const opcionVacia = (unidad: string): OpcionEnPantalla => ({
  clave: crypto.randomUUID(),
  sueldo: "",
  unidad,
  horas: "",
  dias: "",
  personas: "1",
});

/** Lo que se escribe fuera de las opciones, con el nombre de cada campo del formulario. */
interface Campos {
  readonly local: string;
  readonly oficio: string;
  readonly puesto: string;
  readonly tareas: string;
  readonly experiencia: string;
}

function leerCampos(form: HTMLFormElement, antes: Campos): Campos {
  const f = new FormData(form);
  // Con un solo local no hay campo de local: se queda el de antes.
  const de = (n: keyof Campos) => String(f.get(n) ?? antes[n]);
  return {
    local: de("local"),
    oficio: de("oficio"),
    puesto: de("puesto"),
    tareas: de("tareas"),
    experiencia: de("experiencia"),
  };
}

/** Lo escrito, para saber si ya es lo guardado. La clave de cada opción no cuenta. */
const huella = (campos: Campos, opciones: readonly OpcionEnPantalla[]) =>
  JSON.stringify([campos, opciones.map(({ clave: _, ...o }) => o)]);

/** Lo escrito y sin guardar, con la versión del aviso que se veía al escribirlo. */
interface Borrador {
  readonly id: string;
  readonly version: number | null;
  readonly campos: Campos;
  readonly opciones: OpcionEnPantalla[];
  readonly sinGuardar: Envio | null;
  /** El paso en que se quedó: al volver se sigue ahí. */
  readonly paso: NumeroDePaso;
}

/**
 * En la memoria de la página, por membresía (una cuenta en un negocio) y aviso: un recargo lo
 * borra y nada queda en el navegador. Si en otra pestaña entra otra cuenta, lo escrito por la
 * primera no se le muestra a la segunda.
 */
const borradores = new Map<string, Borrador>();

/** Al salir de la cuenta o al olvidarla: no queda nada escrito de ella. */
export function olvidarBorradoresDeAvisos() {
  borradores.clear();
}

/**
 * Los editores abiertos, por aviso («nuevo» el del formulario nuevo). El cargador puede correr otra
 * vez con el editor abierto (al volver a la pestaña, si al-volver.ts decide releer): entonces no
 * toca lo escrito, porque el editor mismo repite su envío y, si se le adelantan, creería que otra
 * persona cambió el aviso.
 */
const abiertos = new Set<string>();

/**
 * Un guardado sin respuesta que sí llegó deja el aviso en otra versión. Repetirlo con su
 * op_id no escribe nada (el aviso ya pasó la versión que lleva) y dice si esa versión es la
 * nuestra: entonces lo escrito después se conserva sobre ella; si no, guardó otra persona.
 */
async function ponerAlDiaElBorrador(membresiaId: string, aviso: Aviso) {
  const clave = `${membresiaId}:${aviso.id}`;
  const quedo = borradores.get(clave);
  const envio = quedo?.sinGuardar;
  // Si sigue en la versión sobre la que salió, no llegó: lo escrito vale tal cual.
  if (abiertos.has(aviso.id) || !quedo || !envio) return;
  if (aviso.version === Number(envio.cuerpo.version ?? 0)) return;
  const r = await enviarGuardado(aviso.id, envio);
  // Sin saberlo no se decide: se vuelve a intentar la página y lo escrito sigue.
  if (!r.ok && quedoSinSaberse(r)) throw new Error(r.clave);
  if (!r.ok) return;
  if (huella(quedo.campos, quedo.opciones) === envio.escrito) borradores.delete(clave);
  else borradores.set(clave, { ...quedo, version: r.datos.version, sinGuardar: null });
}

/**
 * El aviso nuevo que quedó sin respuesta puede existir ya. Entonces no se escribe «otro»
 * encima (al guardar se repetiría aquel envío y este lo pisaría): se abre el suyo, con lo
 * escrito.
 */
async function abrirElQueYaSeCreo(membresiaId: string) {
  const claveNueva = `${membresiaId}:nuevo`;
  const antes = borradores.get(claveNueva);
  if (antes) await enCamino.get(antes.id);
  const quedo = borradores.get(claveNueva);
  if (abiertos.has("nuevo") || !quedo?.sinGuardar) return;
  const r = await pedir<Aviso>(`/api/talento/avisos/${quedo.id}`);
  if (!r.ok) {
    if (r.estado === 404) return;
    throw new Error(r.clave);
  }
  borradores.delete(claveNueva);
  borradores.set(`${membresiaId}:${quedo.id}`, quedo);
  throw redirect({ to: "/avisos/$id", params: { id: quedo.id }, search: { guardado: true } });
}

/**
 * Un pausado no se cambia. Si al volver a publicarlo (ya vencido, se revisa otra vez) el
 * fallo pide cambiar algo, se dice que primero se cierra.
 */
const OTRA_VEZ: Readonly<Record<string, string>> = {
  "talento.errores.bajo_el_minimo": "talento.editor.otra_vez.bajo_el_minimo",
  "talento.errores.demasiadas_opciones": "talento.editor.otra_vez.demasiadas_opciones",
  "talento.errores.opcion_incompleta": "talento.editor.otra_vez.opcion_incompleta",
};

const EDITABLE: ReadonlySet<Aviso["situacion"]> = new Set(["borrador", "rechazado", "cerrado"]);
const SE_CIERRA: ReadonlySet<Aviso["situacion"]> = new Set(["publicado", "pausado"]);
/** Pausado por el RUC: el negocio lo vuelve a publicar cuando su RUC está al día (RF-TAL-04). */
const SE_PUBLICA_OTRA_VEZ: ReadonlySet<Aviso["situacion"]> = new Set(["pausado"]);

/**
 * Lleva a corregir el RUC solo a quien todavía puede: la dueña principal, sin avisos enviados. A los demás
 * esa página los devolvería a su cuenta sin decir por qué.
 */
function EnlaceParaCorregir() {
  const [sePuede, setSePuede] = useState(false);
  useEffect(() => {
    let sigue = true;
    pedir<CorreccionDelIdentificador>("/api/negocio/identificador").then((r) => {
      if (sigue) setSePuede(r.ok && r.datos.sePuedeCorregir);
    });
    return () => {
      sigue = false;
    };
  }, []);
  return sePuede ? (
    <EnlaceALaPagina to="/corregir-ruc">{texto("talento.cuenta.corregir_ruc")}</EnlaceALaPagina>
  ) : null;
}

async function cargar(id: string | null) {
  const [negocio, cat] = await Promise.all([pedir<MiNegocio>("/api/negocio"), catalogos()]);
  if (!negocio.ok) {
    if (negocio.estado === 401) throw redirect({ to: "/entrar" });
    if (negocio.estado === 404) return sinNegocio();
    throw new Error(negocio.clave);
  }
  const permisos = await misPermisos();
  let aviso: Aviso | null = null;
  if (id) {
    await enCamino.get(id);
    const r = await pedir<Aviso>(`/api/talento/avisos/${id}`);
    if (!r.ok) {
      if (r.estado === 403) throw redirect({ to: "/entrar" });
      if (r.estado === 404) throw notFound();
      throw new Error(r.clave);
    }
    aviso = r.datos;
    await ponerAlDiaElBorrador(permisos.membresiaId, aviso);
  }
  return { negocio: negocio.datos, catalogos: cat, aviso, permisos };
}

/** Un número entero escrito por la persona, o null si está vacío o no es número. */
const entero = (v: string) => (/^\d{1,4}$/.test(v.trim()) ? Number(v.trim()) : null);
const dentro = (n: number, l: { desde: number; hasta: number }) => n >= l.desde && n <= l.hasta;
/**
 * Un monto como lo escribe la persona: «1300», «S/ 1300», «1,300.50», «1 300,50».
 * Se quita el símbolo y los espacios; con un solo separador seguido de tres
 * cifras, es de miles. null si no se entiende.
 */
const sueldo = (v: string): string | null => {
  // Un monto con signo no se entiende: sin esto, «-1500» se guardaba como 1500.
  if (v.includes("-")) return null;
  const limpio = v.replace(/[^\d.,]/g, "");
  const ultimo = Math.max(limpio.lastIndexOf("."), limpio.lastIndexOf(","));
  if (ultimo < 0) return /^\d{1,9}$/.test(limpio) ? limpio : null;
  const entera = limpio.slice(0, ultimo).replace(/[.,]/g, "");
  const resto = limpio.slice(ultimo + 1);
  const unSoloSeparador = (limpio.match(/[.,]/g) ?? []).length === 1;
  const deMiles = resto.length === 3 && (!unSoloSeparador || limpio[ultimo] === ",");
  const numero = deMiles ? `${entera}${resto}` : `${entera}.${resto}`;
  return /^\d{1,9}(\.\d{1,2})?$/.test(numero) ? numero : null;
};

/** Con los decimales de la moneda, como lo mostrará la lista: «1500» es «1500.00». */
const conDecimales = (valor: string, decimales: number) => {
  const [entera = "", resto = ""] = valor.split(".");
  return decimales > 0 ? `${entera}.${resto.padEnd(decimales, "0")}` : entera;
};

/** El número escrito, solo si el aviso se podría publicar con él. */
const publicable = (v: string, l: { desde: number; hasta: number }) => {
  const n = entero(v);
  return n !== null && dentro(n, l) ? n : null;
};

/**
 * Lo escrito como lo mostrará la tarjeta pública, con todas las opciones en su orden. Un sueldo que no se
 * entiende o es cero, o unas horas que no caben, no salen: la tarjeta dice que falta, nunca un cero.
 */
function opcionesDeMuestra(opciones: readonly OpcionEnPantalla[]) {
  const moneda = monedaDelPais();
  return opciones.map((o) => {
    const s = sueldo(o.sueldo);
    const dias = publicable(o.dias, LIMITES_DE_OPCION.diasPorSemana);
    const horas = publicable(o.horas, LIMITES_DE_OPCION.horasPorSemana);
    return {
      sueldo: moneda && s !== null && Number(s) > 0 ? conDecimales(s, moneda.decimales) : null,
      moneda: moneda?.codigo ?? "",
      unidad: o.unidad || null,
      horasPorSemana:
        horas !== null && (dias === null || horasCabenEnLosDias(horas, dias)) ? horas : null,
      diasPorSemana: dias,
      personas: publicable(o.personas, LIMITES_DE_OPCION.personas),
    };
  });
}

/** Los tres pasos, con su pregunta y su bajada. */
const PASOS = [
  { titulo: "talento.editor.paso_puesto", bajada: "talento.editor.paso_puesto_bajada" },
  { titulo: "talento.editor.paso_pago", bajada: "talento.editor.paso_pago_bajada" },
  { titulo: "talento.editor.paso_revisar", bajada: "talento.editor.paso_revisar_bajada" },
] as const;
type NumeroDePaso = 1 | 2 | 3;
const enUnPaso = (n: unknown): NumeroDePaso => (n === 2 || n === 3 ? n : 1);
/** En qué paso está un campo: los de una opción se nombran «1:sueldo». */
const pasoDe = (lugar: string): NumeroDePaso => (lugar.includes(":") ? 2 : 1);
/** El primer paso con algo por corregir. */
const primerPaso = (lugares: Iterable<string>): NumeroDePaso =>
  [...lugares].some((l) => pasoDe(l) === 1) ? 1 : 2;
/** El segundo toque de un doble toque cae en el botón del paso siguiente: no cuenta. */
const sinDobleToque = (e: MouseEvent<HTMLButtonElement>) => {
  if (e.detail > 1) e.preventDefault();
};

function Editor({
  negocio: todoElNegocio,
  catalogos: cat,
  aviso,
  permisos,
  recienGuardado = false,
  pasoInicial = 1,
}: {
  negocio: MiNegocio;
  catalogos: Catalogos;
  aviso: Aviso | null;
  permisos: MisPermisos;
  /** Llega de guardar el aviso nuevo: la página lo dice al abrir. */
  recienGuardado?: boolean;
  /** El paso desde el que se guardó el aviso nuevo: su página sigue ahí. */
  pasoInicial?: NumeroDePaso;
}) {
  // Los locales donde puede publicar: solo esos se ofrecen.
  const negocio = {
    ...todoElNegocio,
    locales: todoElNegocio.locales.filter((l) => puede(permisos, PUBLICAR_AVISOS, l.id)),
  };
  const publica = aviso
    ? puede(permisos, PUBLICAR_AVISOS, aviso.establecimientoId)
    : negocio.locales.length > 0;
  const revisa = aviso !== null && puede(permisos, REVISAR_POSTULANTES, aviso.establecimientoId);
  const router = useRouter();
  const claveNueva = `${permisos.membresiaId}:nuevo`;
  // Lo que quedó escrito, solo si el aviso sigue en la versión sobre la que se escribió:
  // si otra persona lo guardó después, se muestra lo suyo.
  const [borrador] = useState(() => {
    const quedo = borradores.get(aviso ? `${permisos.membresiaId}:${aviso.id}` : claveNueva);
    return quedo && quedo.version === (aviso?.version ?? null) ? quedo : null;
  });
  const [id] = useState(() => aviso?.id ?? borrador?.id ?? crypto.randomUUID());
  const unidadInicial = cat.unidades.at(-1)?.codigo ?? "";
  /** Lo que muestra el aviso guardado, o el formulario vacío. */
  const [partida] = useState(() => ({
    campos: {
      local: aviso?.establecimientoId ?? negocio.locales[0]?.id ?? "",
      oficio: aviso?.oficio ?? cat.oficios[0]?.codigo ?? "",
      puesto: aviso?.puesto ?? "",
      tareas: aviso?.tareas ?? "",
      experiencia: aviso?.pideExperiencia ? "si" : "no",
    },
    opciones:
      aviso && aviso.opciones.length > 0
        ? aviso.opciones.map((o) => ({
            clave: crypto.randomUUID(),
            sueldo: o.sueldo ?? "",
            unidad: o.unidad ?? unidadInicial,
            horas: o.horasPorSemana?.toString() ?? "",
            dias: o.diasPorSemana?.toString() ?? "",
            personas: o.personas?.toString() ?? "",
          }))
        : [opcionVacia(unidadInicial)],
  }));
  const [inicial, setInicial] = useState(() => borrador?.campos ?? partida.campos);
  // Lo que se recuperó de antes se dice y se puede dejar; desde que se envía, ya no.
  const [recuperado, setRecuperado] = useState(borrador !== null);
  // Los campos no controlados vuelven a lo guardado montando el formulario otra vez.
  const [descartes, setDescartes] = useState(0);
  const [campos, setCampos] = useState<Campos>(inicial);
  const [opciones, setOpciones] = useState<OpcionEnPantalla[]>(
    () => borrador?.opciones ?? partida.opciones,
  );
  // La huella de lo último guardado: lo que difiera de ella queda como borrador.
  const guardada = useRef(huella(partida.campos, partida.opciones));
  const [faltan, setFaltan] = useState<ReadonlySet<string>>(new Set());
  // Lo escrito que no se entiende o queda fuera de los límites, con su mensaje.
  const [malos, setMalos] = useState<ReadonlyMap<string, string>>(new Map());
  const [bajo, setBajo] = useState<ReadonlySet<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [aviso_, setAviso] = useState<string | null>(() =>
    recienGuardado ? texto("talento.editor.guardado") : null,
  );
  const [ocupado, setOcupado] = useState<"guardar" | "publicar" | "cerrar" | null>(null);
  // La versión que se vio: cambiar el aviso la manda, para no pisar lo que otro guardó.
  const [version, setVersion] = useState<number | null>(aviso?.version ?? null);
  // Lo que salió sin respuesta, para repetirlo tal cual antes de seguir.
  const sinGuardar = useRef<Envio | null>(borrador?.sinGuardar ?? null);
  const sinPublicar = useRef<{ readonly clave: string; readonly firma: string } | null>(null);
  // Un solo op_id para volver a publicar: si la respuesta se perdió, el reintento
  // no publica dos veces; un intento rechazado no quedó hecho y vuelve a consultar el RUC.
  const [opOtraVez] = useState(() => crypto.randomUUID());

  const [paso, setPaso] = useState<NumeroDePaso>(borrador?.paso ?? pasoInicial);
  // Al cambiar de paso con sus botones, la página sube y el foco va a la pregunta del paso, que se lee.
  // Si se vuelve por un error, el foco va a su campo.
  const refDeLaPregunta = useRef<HTMLHeadingElement>(null);
  const llevarElFoco = useRef(false);
  useEffect(() => {
    if (!llevarElFoco.current) return;
    llevarElFoco.current = false;
    window.scrollTo({ top: 0 });
    refDeLaPregunta.current?.focus({ preventScroll: true });
  }, [paso, descartes]);
  function irAlPaso(n: NumeroDePaso) {
    llevarElFoco.current = true;
    setPaso(n);
  }

  const abierto = aviso?.id ?? "nuevo";
  useEffect(() => {
    abiertos.add(abierto);
    return () => void abiertos.delete(abierto);
  }, [abierto]);

  // Un aviso nuevo deja de serlo al guardarse: desde ahí su borrador va con su id.
  const clave = version === null ? claveNueva : `${permisos.membresiaId}:${id}`;
  useEffect(() => {
    if (version !== null && borradores.get(claveNueva)?.id === id) borradores.delete(claveNueva);
    if (huella(campos, opciones) === guardada.current) borradores.delete(clave);
    else
      borradores.set(clave, {
        id,
        version,
        campos,
        opciones,
        sinGuardar: sinGuardar.current,
        paso,
      });
  }, [clave, claveNueva, id, version, campos, opciones, paso]);

  const cambiar = (i: number, campo: keyof Omit<OpcionEnPantalla, "clave">, valor: string) =>
    setOpciones((os) => os.map((o, j) => (j === i ? { ...o, [campo]: valor } : o)));

  /** Lo que la persona escribió, como lo pide el servidor; y lo que falta, por campo. */
  function leer(form: HTMLFormElement): {
    datos: Omit<DatosDelAviso, "opId"> | null;
    vacios: Set<string>;
    fuera: Map<string, string>;
  } {
    const f = new FormData(form);
    const valor = (n: string) => String(f.get(n) ?? "").trim();
    const vacios = new Set<string>();
    const fuera = new Map<string, string>();
    for (const n of ["puesto"]) if (valor(n) === "") vacios.add(n);
    const numero = (escrito: string, lugar: string, l: { desde: number; hasta: number }) => {
      const n = entero(escrito);
      if (escrito.trim() !== "" && (n === null || !dentro(n, l)))
        fuera.set(
          lugar,
          texto("talento.editor.fuera_de_rango", {
            desde: String(l.desde),
            hasta: String(l.hasta),
          }),
        );
      return n;
    };
    const leidas = opciones.map((o, i) => {
      const s = sueldo(o.sueldo);
      if (o.sueldo.trim() !== "" && s === null)
        fuera.set(`${i + 1}:sueldo`, texto("talento.editor.sueldo_no_se_entiende"));
      const h = numero(o.horas, `${i + 1}:horasPorSemana`, LIMITES_DE_OPCION.horasPorSemana);
      const d = numero(o.dias, `${i + 1}:diasPorSemana`, LIMITES_DE_OPCION.diasPorSemana);
      const p = numero(o.personas, `${i + 1}:personas`, LIMITES_DE_OPCION.personas);
      // Las horas de la semana tienen que caber en sus días.
      if (h !== null && d !== null && !horasCabenEnLosDias(h, d))
        fuera.set(
          `${i + 1}:horasPorSemana`,
          texto(
            claveSegunCantidad(d, {
              una: "talento.editor.horas_de_mas.un_dia",
              varias: "talento.editor.horas_de_mas.varios_dias",
            }),
            { dias: String(d), horas: String(HORAS_DE_UN_DIA * d) },
          ),
        );
      return {
        sueldo: s,
        unidad: o.unidad || null,
        horasPorSemana: h,
        diasPorSemana: d,
        personas: p,
      };
    });
    if (vacios.size > 0 || fuera.size > 0) return { datos: null, vacios, fuera };
    return {
      datos: {
        establecimientoId: valor("local") || (negocio.locales[0]?.id ?? ""),
        oficio: valor("oficio"),
        puesto: valor("puesto"),
        tareas: valor("tareas"),
        pideExperiencia: valor("experiencia") === "si",
        opciones: leidas,
      },
      vacios,
      fuera,
    };
  }

  const enfocarElError = (form: HTMLFormElement) =>
    requestAnimationFrame(() => {
      const campo = form.querySelector<HTMLElement>('[aria-invalid="true"]');
      campo?.focus();
      // Al medio: con un error, la barra de abajo crece y taparía lo que quede pegado a ella.
      campo?.scrollIntoView({ block: "center" });
    });

  /** Pasa al siguiente si lo de este paso está bien; lo de los otros se mira en el suyo. */
  function avanzar(form: HTMLFormElement) {
    const { vacios, fuera } = leer(form);
    const deAqui = (lugar: string) => pasoDe(lugar) === paso;
    const faltanAqui = new Set([...vacios].filter(deAqui));
    const malosAqui = new Map([...fuera].filter(([lugar]) => deAqui(lugar)));
    setFaltan(faltanAqui);
    setMalos(malosAqui);
    setBajo(new Set());
    setError(null);
    setAviso(null);
    if (faltanAqui.size > 0 || malosAqui.size > 0) return enfocarElError(form);
    irAlPaso(enUnPaso(paso + 1));
  }

  function descartar() {
    sinGuardar.current = null;
    setInicial(partida.campos);
    setCampos(partida.campos);
    setOpciones(partida.opciones);
    setFaltan(new Set());
    setMalos(new Map());
    setBajo(new Set());
    setError(null);
    setRecuperado(false);
    setDescartes((n) => n + 1);
    irAlPaso(1);
  }

  async function guardar(form: HTMLFormElement, publicar: boolean) {
    const { datos, vacios, fuera } = leer(form);
    setFaltan(vacios);
    setMalos(fuera);
    setBajo(new Set());
    setError(null);
    setAviso(null);
    if (!datos) {
      setPaso(primerPaso([...vacios, ...fuera.keys()]));
      return enfocarElError(form);
    }
    setOcupado(publicar ? "publicar" : "guardar");
    setRecuperado(false);
    const firma = JSON.stringify(datos);
    const escrito = huella(campos, opciones);
    // La versión sobre la que se guarda: null mientras el aviso no existe.
    let vista = version;
    // Quedó un guardado sin respuesta y ahora va otra cosa: primero se repite aquel, con
    // su op_id, para saber en qué versión quedó. Sin eso, el servidor vería un cambio ajeno.
    const antes = sinGuardar.current;
    if (antes && antes.firma !== firma) {
      const r = await enviarGuardado(id, antes);
      if (!r.ok && quedoSinSaberse(r)) return fallo(r, form, "talento.editor.sin_red");
      sinGuardar.current = null;
      if (r.ok) {
        vista = r.datos.version;
        setVersion(vista);
      }
    }
    // Ya guardado una vez (al abrirlo, o en este mismo editor): se cambia con su versión.
    const envio: Envio =
      vista !== null
        ? {
            metodo: "PUT",
            ruta: `/api/talento/avisos/${id}`,
            cuerpo: { ...datos, version: vista },
            firma,
            escrito,
          }
        : { metodo: "POST", ruta: "/api/talento/avisos", cuerpo: { ...datos, id }, firma, escrito };
    const guardado = await enviarGuardado(id, envio);
    sinGuardar.current = quedoSinSaberse(guardado) ? envio : null;
    // Si se sale de la pantalla sin respuesta, el envío queda con lo escrito. Lo de un aviso
    // nuevo puede haber pasado ya a su id, al saberse que el primer envío llegó.
    for (const k of [claveNueva, `${permisos.membresiaId}:${id}`]) {
      const quedo = borradores.get(k);
      if (quedo?.id === id) borradores.set(k, { ...quedo, sinGuardar: sinGuardar.current });
    }
    if (!guardado.ok) {
      // La publicación que no respondió sí salió, y por eso el aviso ya no se cambia.
      // Si sigue diciendo lo mismo, repetirla responde cómo quedó.
      const enviada = sinPublicar.current;
      if (
        publicar &&
        guardado.clave === "talento.errores.aviso_no_se_cambia" &&
        enviada?.firma === firma
      )
        return enviarAPublicar(enviada, form);
      return fallo(guardado, form, "talento.editor.sin_red");
    }
    guardada.current = huella(campos, opciones);
    borradores.delete(clave);
    setVersion(guardado.datos.version);
    if (!publicar) {
      // Un aviso nuevo abre su página, que trae otro editor. Mientras carga, este
      // sigue ocupado: lo que se tocara aquí se perdería al abrir. La página
      // nueva dice que quedó guardado.
      if (!aviso) {
        await router.navigate({
          to: "/avisos/$id",
          params: { id },
          search: { guardado: true, ...(paso > 1 ? { paso } : {}) },
          replace: true,
        });
        return;
      }
      setOcupado(null);
      setAviso(texto("talento.editor.guardado"));
      return;
    }
    await enviarAPublicar({ clave: `publicar:${id}:${guardado.datos.version}`, firma }, form);
  }

  /**
   * Publica lo guardado, que quedó en borrador: se dice, para que no renueve el aviso si
   * otra pestaña ya lo publicó (RF-TAL-04). La clave lleva su versión: otra es otro pedido.
   */
  async function enviarAPublicar(
    pedido: { readonly clave: string; readonly firma: string },
    form: HTMLFormElement,
  ) {
    const r = await operar<ResultadoDePublicar>(
      pedido.clave,
      `/api/talento/avisos/${id}/publicar`,
      {
        metodo: "POST",
        cuerpo: { desde: "borrador" },
      },
    );
    sinPublicar.current = quedoSinSaberse(r) ? pedido : null;
    // Quedó guardado: si el error se corrige, se publica el mismo aviso desde aquí,
    // sin cambiar de página, para que el error quede a la vista.
    if (!r.ok) return fallo(r, form, "talento.editor.sin_red_al_publicar");
    await router.invalidate();
    await router.navigate({ to: "/avisos" });
  }

  function fallo(
    r: Extract<Respuesta<unknown>, { ok: false }>,
    form: HTMLFormElement,
    /** Sin respuesta, no se sabe si llegó: lo dice según lo que se estaba haciendo. */
    sinRed: string,
  ) {
    setOcupado(null);
    // Lo que se corrige en otro paso lleva a él, con su campo marcado.
    if (r.clave === "talento.errores.opcion_incompleta") {
      setFaltan(new Set(r.detalle ?? []));
      setPaso(primerPaso(r.detalle ?? []));
    }
    if (r.clave === "talento.errores.bajo_el_minimo") {
      setBajo(new Set((r.detalle ?? []).map(Number)));
      setPaso(2);
    }
    // Aquí no hay un campo que marcar: se lee el paso.
    if (r.clave === "talento.errores.demasiadas_opciones") irAlPaso(2);
    setError(
      r.clave === "talento.errores.demasiadas_opciones"
        ? texto(r.clave, { tope: r.detalle?.[0] ?? "" })
        : quedoSinSaberse(r)
          ? texto(sinRed)
          : texto(r.clave),
    );
    enfocarElError(form);
  }

  // El servidor vuelve a consultar el RUC: si está activo y habido, el aviso vuelve
  // a la vista sin gastar otra publicación; si no, o si la consulta no responde,
  // sigue pausado y el error dice qué hacer. Manda la situación que se ve: si otra
  // pestaña o la encargada ya lo volvió a mostrar, no se renueva ni se gasta otra.
  // Sigue ocupado hasta que la página termina de cambiar: mientras tanto, ni este
  // botón ni «Cerrar» se tocan otra vez.
  async function publicarOtraVez(desde: Aviso["situacion"]) {
    setOcupado("publicar");
    setError(null);
    try {
      const r = await pedir<ResultadoDePublicar>(`/api/talento/avisos/${id}/publicar`, {
        metodo: "POST",
        cuerpo: { opId: opOtraVez, desde },
      });
      if (!r.ok)
        return setError(
          quedoSinSaberse(r)
            ? texto("talento.editor.sin_red_al_publicar")
            : texto(OTRA_VEZ[r.clave] ?? r.clave, { tope: r.detalle?.[0] ?? "" }),
        );
      await router.invalidate();
      await router.navigate({ to: "/avisos" });
    } finally {
      setOcupado(null);
    }
  }

  // Sigue ocupado hasta que la página muestra el aviso cerrado. Sin `sync`, el
  // enrutador vuelve a leer por detrás y la espera termina antes de que llegue.
  async function cerrar() {
    setOcupado("cerrar");
    setError(null);
    try {
      // La clave lleva la versión que se ve: cerrar lo que se volvió a publicar es otro pedido.
      const r = await operar<ResultadoDeCerrar>(
        `cerrar:${id}:${aviso?.version}`,
        `/api/talento/avisos/${id}/cerrar`,
        {
          metodo: "POST",
          // El diálogo que pregunta por qué llega con T38 de R8 (RF-TAL-23). Sin preguntar, no se
          // puede decir «terminó»: despediría a quienes esperan y no se deshace. El editor pide
          // cerrar para corregir un sueldo o una dirección, así que cierra para eso: si el aviso no
          // vuelve en su plazo, quienes esperan leen que se cerró.
          cuerpo: { motivo: "corregir", desde: aviso?.situacion },
        },
      );
      if (!r.ok)
        return setError(texto(quedoSinSaberse(r) ? "talento.editor.sin_red_al_cerrar" : r.clave));
      await router.invalidate({ sync: true });
      // Cambió mientras lo veía (el RUC lo pausó, alguien lo volvió a publicar) y no se cerró.
      if (r.datos.yaEstaba && r.datos.situacion !== "cerrado")
        setError(texto("talento.editor.no_se_cerro"));
    } finally {
      setOcupado(null);
    }
  }

  // R29: con un RUC que no está en la lista, el error lleva a corregirlo. El
  // enlace va dentro del aviso: quien lo escucha se entera de que está.
  const elError = error ? (
    <AvisoDeError>
      {error}
      {error === texto("talento.errores.ruc_no_encontrado") ? <EnlaceParaCorregir /> : null}
    </AvisoDeError>
  ) : null;
  const falta = (campo: string) =>
    faltan.has(campo) ? texto("talento.editor.obligatorio") : undefined;
  const errorDeOpcion = (i: number, campo: CampoDeOpcion) =>
    malos.get(`${i + 1}:${campo}`) ??
    (campo === "sueldo" && bajo.has(i + 1)
      ? texto("talento.editor.bajo_el_minimo")
      : falta(`${i + 1}:${campo}`));

  const volver = { texto: texto("talento.editor.volver"), href: "/avisos" };
  const distritoDe = (localId: string) =>
    todoElNegocio.locales.find((l) => l.id === localId)?.distrito ?? "";

  // Publicado, en revisión o pausado: se ve tal cual; para cambiarlo, se cierra.
  // El pausado por el RUC, además, se publica otra vez cuando el RUC está al día.
  // Sin permiso de publicar en su local, también se ve tal cual.
  if (aviso && (!EDITABLE.has(aviso.situacion) || !publica)) {
    const nota = notaDelAviso(aviso, publica);
    // Solo lo publicado lo está viendo alguien.
    const nombreDeLaMuestra = texto(
      aviso.situacion === "publicado" ? "talento.editor.asi_se_ve" : "talento.editor.asi_se_vera",
    );
    return (
      <>
        <Encabezado titulo={aviso.puesto} volver={volver} />
        <DosColumnas
          nombreDelLado={nombreDeLaMuestra}
          lado={
            <Tarjeta titulo={nombreDeLaMuestra}>
              <TarjetaDeAviso
                muestra
                cat={cat}
                aviso={{
                  puesto: aviso.puesto,
                  oficio: aviso.oficio,
                  distrito: distritoDe(aviso.establecimientoId),
                  opciones: aviso.opciones,
                }}
              />
            </Tarjeta>
          }
        >
          <Tarjeta>
            <ListaDeDatos
              datos={[
                {
                  etiqueta: texto("talento.avisos.estado"),
                  valor: texto(SITUACIONES[aviso.situacion]),
                },
                // La tabla de Mis avisos la esconde en el teléfono: aquí se lee siempre.
                {
                  etiqueta: texto("talento.avisos.vence"),
                  valor: aviso.venceEn && aviso.situacion === "publicado" ? dia(aviso.venceEn) : "",
                },
                {
                  etiqueta: texto("talento.editor.local"),
                  valor: localDelAviso(todoElNegocio.locales, aviso),
                },
                {
                  etiqueta: texto("talento.editor.oficio"),
                  valor: nombre(cat.oficios, aviso.oficio),
                },
                { etiqueta: texto("talento.editor.tareas"), valor: aviso.tareas },
                {
                  etiqueta: texto("talento.editor.experiencia"),
                  valor: texto(
                    aviso.pideExperiencia
                      ? "talento.editor.experiencia_si"
                      : "talento.editor.experiencia_no",
                  ),
                },
                ...aviso.opciones.map((o) => ({
                  etiqueta: texto("talento.editor.opcion", { numero: String(o.orden) }),
                  valor: resumenDeOpcion(o),
                })),
              ].filter((d) => d.valor !== "")}
            />
            {nota ? <Parrafo tono="suave">{nota}</Parrafo> : null}
          </Tarjeta>
          {elError}
          {/* Una cosa a la vez, como en el editor: mientras publica o cierra, el otro
            espera, y solo el que trabaja dice que está trabajando. */}
          {publica && SE_PUBLICA_OTRA_VEZ.has(aviso.situacion) ? (
            <Boton
              intent="principal"
              ancho="completo"
              cargando={ocupado === "publicar"}
              disabled={ocupado !== null}
              onClick={() => publicarOtraVez(aviso.situacion)}
            >
              {texto(
                ocupado === "publicar"
                  ? "talento.editor.publicando"
                  : "talento.editor.publicar_otra_vez",
              )}
            </Boton>
          ) : null}
          {publica && SE_CIERRA.has(aviso.situacion) ? (
            <Boton
              intent="secundario"
              ancho="completo"
              cargando={ocupado === "cerrar"}
              disabled={ocupado !== null}
              onClick={cerrar}
            >
              {texto("talento.editor.cerrar")}
            </Boton>
          ) : null}
          {revisa && CON_POSTULACIONES.has(aviso.situacion) ? (
            <EnlaceALaPagina to="/avisos/$id/postulaciones" params={{ id: aviso.id }}>
              {texto("talento.postulantes.ver")}
            </EnlaceALaPagina>
          ) : null}
        </DosColumnas>
      </>
    );
  }

  // Un aviso nuevo, sin un local donde pueda publicar: se dice, sin formulario.
  if (!publica)
    return (
      <>
        <Encabezado titulo={texto("talento.editor.titulo_nuevo")} volver={volver} />
        <AvisoDeError>{texto("talento.errores.sin_permiso")}</AvisoDeError>
      </>
    );

  const unidades = cat.unidades.map((u) => ({ valor: u.codigo, texto: texto(u.clave) }));
  const elLocal = todoElNegocio.locales.find((l) => l.id === campos.local);
  const deMuestra = opcionesDeMuestra(opciones);
  const nota = aviso ? notaDelAviso(aviso, publica) : null;
  const { titulo, bajada } = PASOS[paso - 1] ?? PASOS[0];
  const muestra = (
    <Tarjeta titulo={texto("talento.editor.asi_se_vera")}>
      <TarjetaDeAviso
        muestra
        cat={cat}
        aviso={{
          puesto: campos.puesto.trim() || texto("talento.editor.puesto_por_definir"),
          oficio: campos.oficio,
          distrito: distritoDe(campos.local),
          publicadoEn: new Date().toISOString(),
          opciones: deMuestra,
        }}
      />
    </Tarjeta>
  );
  return (
    <DosColumnas
      nombreDelLado={texto("talento.editor.asi_se_vera")}
      ladoSoloEnComputadora
      arriba={
        <>
          <Encabezado
            volver={volver}
            titulo={texto(aviso ? "talento.editor.titulo_editar" : "talento.editor.titulo_nuevo")}
            pasos={
              <BarraDePasos paso={paso} total={PASOS.length}>
                {texto("talento.editor.paso_de", {
                  paso: String(paso),
                  total: String(PASOS.length),
                })}
              </BarraDePasos>
            }
            pregunta={texto(titulo)}
            refDeLaPregunta={refDeLaPregunta}
            bajada={texto(bajada)}
          />
          {nota ? <Parrafo tono="suave">{nota}</Parrafo> : null}
          {recuperado && huella(campos, opciones) !== guardada.current ? (
            <Pila espacio="chico">
              <Parrafo tono="suave">{texto("talento.editor.sin_guardar")}</Parrafo>
              <Boton type="button" intent="enlace" onClick={descartar}>
                {texto("talento.editor.descartar")}
              </Boton>
            </Pila>
          ) : null}
        </>
      }
      lado={muestra}
    >
      <Formulario
        key={descartes}
        onChange={(e) => {
          const form = e.currentTarget;
          setCampos((antes) => leerCampos(form, antes));
        }}
        onSubmit={(e) => {
          e.preventDefault();
          // «Ir» en un campo hace lo del botón de su paso: solo el último publica.
          if (paso < PASOS.length) avanzar(e.currentTarget);
          else void guardar(e.currentTarget, true);
        }}
      >
        <Paso aLaVista={paso === 1}>
          <CampoDeTexto
            name="puesto"
            etiqueta={texto("talento.editor.puesto")}
            ayuda={texto("talento.editor.puesto_ayuda")}
            defaultValue={inicial.puesto}
            error={falta("puesto")}
            maxLength={120}
          />
          <Eleccion
            name="oficio"
            forma="pildoras"
            leyenda={texto("talento.editor.oficio")}
            elegida={inicial.oficio}
            opciones={cat.oficios.map((o) => ({ valor: o.codigo, texto: texto(o.clave) }))}
          />
          <AreaDeTexto
            name="tareas"
            etiqueta={texto("talento.editor.tareas")}
            ayuda={texto("talento.editor.tareas_ayuda")}
            defaultValue={inicial.tareas}
            maxLength={2000}
          />
          <Eleccion
            name="experiencia"
            forma="pildoras"
            leyenda={texto("talento.editor.experiencia")}
            elegida={inicial.experiencia}
            opciones={[
              { valor: "no", texto: texto("talento.editor.experiencia_no") },
              { valor: "si", texto: texto("talento.editor.experiencia_si") },
            ]}
          />
        </Paso>
        <Paso aLaVista={paso === 2}>
          <Tarjeta titulo={texto("talento.editor.donde")}>
            <Pila espacio="chico">
              {negocio.locales.length > 1 ? (
                <Selector
                  name="local"
                  etiqueta={texto("talento.editor.local")}
                  defaultValue={inicial.local}
                  opciones={negocio.locales.map((l) => ({ valor: l.id, texto: l.nombre }))}
                />
              ) : (
                <Parrafo>{elLocal?.nombre}</Parrafo>
              )}
              {elLocal?.distrito ? <Parrafo tono="suave">{elLocal.distrito}</Parrafo> : null}
            </Pila>
          </Tarjeta>
          {opciones.map((o, i) => (
            <Tarjeta
              key={o.clave}
              titulo={texto("talento.editor.opcion", { numero: String(i + 1) })}
            >
              <CampoDeTexto
                etiqueta={texto("talento.editor.sueldo")}
                ayuda={texto("talento.editor.sueldo_ayuda")}
                inputMode="decimal"
                value={o.sueldo}
                onChange={(e) => cambiar(i, "sueldo", e.currentTarget.value)}
                error={errorDeOpcion(i, "sueldo")}
                maxLength={14}
              />
              <Eleccion
                name={`unidad-${o.clave}`}
                forma="pildoras"
                leyenda={texto("talento.editor.unidad")}
                elegida={o.unidad}
                alElegir={(valor) => cambiar(i, "unidad", valor)}
                error={errorDeOpcion(i, "unidad")}
                opciones={unidades}
              />
              <CampoDeTexto
                etiqueta={texto("talento.editor.horas")}
                ayuda={texto("talento.editor.horas_ayuda")}
                inputMode="numeric"
                value={o.horas}
                onChange={(e) => cambiar(i, "horas", e.currentTarget.value)}
                error={errorDeOpcion(i, "horasPorSemana")}
                maxLength={3}
              />
              <CampoDeTexto
                etiqueta={texto("talento.editor.dias")}
                inputMode="numeric"
                value={o.dias}
                onChange={(e) => cambiar(i, "dias", e.currentTarget.value)}
                error={errorDeOpcion(i, "diasPorSemana")}
                maxLength={1}
              />
              <CampoDeTexto
                etiqueta={texto("talento.editor.personas")}
                inputMode="numeric"
                value={o.personas}
                onChange={(e) => cambiar(i, "personas", e.currentTarget.value)}
                error={errorDeOpcion(i, "personas")}
                maxLength={3}
              />
              {opciones.length > 1 ? (
                <Boton
                  type="button"
                  intent="enlace"
                  onClick={() => setOpciones((os) => os.filter((_, j) => j !== i))}
                >
                  {texto("talento.editor.quitar_opcion")}
                </Boton>
              ) : null}
            </Tarjeta>
          ))}
          <Pila espacio="chico">
            <Parrafo tono="suave">{texto("talento.editor.opciones_ayuda")}</Parrafo>
            <Boton
              type="button"
              intent="secundario"
              onClick={() => setOpciones((os) => [...os, opcionVacia(unidadInicial)])}
            >
              {texto("talento.editor.agregar_opcion")}
            </Boton>
          </Pila>
        </Paso>
        <Paso aLaVista={paso === 3}>
          <EnElTelefono>{muestra}</EnElTelefono>
          <Tarjeta>
            <ListaDeDatos
              datos={[
                { etiqueta: texto("talento.editor.puesto"), valor: campos.puesto.trim() },
                {
                  etiqueta: texto("talento.editor.oficio"),
                  valor: nombre(cat.oficios, campos.oficio),
                },
                { etiqueta: texto("talento.editor.tareas"), valor: campos.tareas.trim() },
                {
                  etiqueta: texto("talento.editor.experiencia"),
                  valor: texto(
                    campos.experiencia === "si"
                      ? "talento.editor.experiencia_si"
                      : "talento.editor.experiencia_no",
                  ),
                },
                { etiqueta: texto("talento.editor.donde"), valor: elLocal?.nombre ?? "" },
              ]}
            />
          </Tarjeta>
          {/* Un renglón por dato: lo que falta se ve con su raya, y no solo al publicar. */}
          {opciones.map((o, i) => (
            <Tarjeta
              key={o.clave}
              titulo={texto("talento.editor.opcion", { numero: String(i + 1) })}
            >
              <ListaDeDatos
                datos={[
                  {
                    etiqueta: texto("talento.editor.sueldo"),
                    valor: deMuestra[i] ? sueldoDeOpcion(deMuestra[i]) : null,
                  },
                  { etiqueta: texto("talento.editor.horas"), valor: o.horas.trim() },
                  { etiqueta: texto("talento.editor.dias"), valor: o.dias.trim() },
                  { etiqueta: texto("talento.editor.personas"), valor: o.personas.trim() },
                ]}
              />
            </Tarjeta>
          ))}
        </Paso>
        <Boton
          type="button"
          intent="secundario"
          ancho="completo"
          cargando={ocupado === "guardar"}
          disabled={ocupado !== null}
          onClick={(e) => {
            const form = e.currentTarget.form;
            if (form) void guardar(form, false);
          }}
        >
          {texto(ocupado === "guardar" ? "talento.editor.guardando" : "talento.editor.guardar")}
        </Boton>
        {/* Una cosa a la vez: mientras guarda o publica, todos esperan. El último es el botón del
            formulario, y la tecla «Ir» de un campo lo toca. */}
        <BarraDeAccion
          dentro="columna"
          // Junto a los botones, que van fijos abajo: en otro lado quedaría fuera de la vista.
          mensaje={
            <>
              {elError}
              <Anuncio>{aviso_ ? <Parrafo>{aviso_}</Parrafo> : null}</Anuncio>
            </>
          }
        >
          {paso > 1 ? (
            <Boton
              type="button"
              intent="secundario"
              disabled={ocupado !== null}
              onClick={(e) => {
                if (e.detail > 1) return;
                // Lo que se dijo era de este paso; lo marcado en su campo sigue ahí al volver.
                setError(null);
                setAviso(null);
                irAlPaso(enUnPaso(paso - 1));
              }}
            >
              {texto("talento.editor.atras")}
            </Boton>
          ) : null}
          {paso < PASOS.length ? (
            <Boton
              key="siguiente"
              type="submit"
              intent="principal"
              ancho="completo"
              disabled={ocupado !== null}
              onClick={sinDobleToque}
            >
              {texto(
                paso === 1 ? "talento.editor.siguiente_pago" : "talento.editor.siguiente_revisar",
              )}
            </Boton>
          ) : (
            <Boton
              key="publicar"
              type="submit"
              intent="principal"
              ancho="completo"
              cargando={ocupado === "publicar"}
              disabled={ocupado !== null}
              onClick={sinDobleToque}
            >
              {texto(
                ocupado === "publicar" ? "talento.editor.publicando" : "talento.editor.publicar",
              )}
            </Boton>
          )}
        </BarraDeAccion>
      </Formulario>
      {aviso && revisa && CON_POSTULACIONES.has(aviso.situacion) ? (
        <EnlaceALaPagina to="/avisos/$id/postulaciones" params={{ id: aviso.id }}>
          {texto("talento.postulantes.ver")}
        </EnlaceALaPagina>
      ) : null}
    </DosColumnas>
  );
}

export const nuevoAviso = createRoute({
  getParentRoute: () => raiz,
  path: "/avisos/nuevo",
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "ancha" },
  loader: async () => {
    const datos = await cargar(null);
    await abrirElQueYaSeCreo(datos.permisos.membresiaId);
    return datos;
  },
  // Sin mostrar antes la visita anterior: ese editor volvería a anotar lo escrito como
  // de un aviso nuevo justo cuando se descubre que ya existe.
  gcTime: 0,
  // Otra cuenta, u otro negocio, es otro editor: lo escrito en este no pasa al de la otra.
  component: function NuevoAviso() {
    const datos = nuevoAviso.useLoaderData();
    return <Editor key={datos.permisos.membresiaId} {...datos} />;
  },
});

export const editarAviso = createRoute({
  getParentRoute: () => raiz,
  path: "/avisos/$id",
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "ancha" },
  // Recién guardado desde «Publicar un aviso»: la página lo dice al abrir, en el paso donde se guardó.
  validateSearch: (s: Record<string, unknown>): { guardado?: true; paso?: NumeroDePaso } => ({
    ...(s.guardado === true ? { guardado: true } : {}),
    ...(s.paso === 2 || s.paso === 3 ? { paso: s.paso } : {}),
  }),
  loader: ({ params }) => cargar(params.id),
  // Al volver se lee de nuevo, sin mostrar antes lo de la visita anterior: el editor parte
  // de la versión vigente y con ella decide si lo escrito todavía vale.
  gcTime: 0,
  component: function EditarAviso() {
    const datos = editarAviso.useLoaderData();
    const { guardado, paso } = editarAviso.useSearch();
    return (
      <Editor
        key={`${datos.permisos.membresiaId}-${datos.aviso?.id}-${datos.aviso?.situacion}`}
        {...datos}
        recienGuardado={guardado === true}
        pasoInicial={enUnPaso(paso)}
      />
    );
  },
});
