// Publicar o cambiar un aviso (RF-TAL-03 a 06), en tres pasos, uno por vez, como la maqueta anterior
// (R12, T87 a T90, EX-08): qué puesto busca; dónde, horario y pago; y revisar. Es un solo formulario: los
// tres siguen puestos y se ve uno, así ir y volver no borra nada y el envío es el mismo. Al lado, «Así se
// verá» con la misma tarjeta de la lista pública y las tareas; en el teléfono, dentro del último paso. Elegir un
// puesto de la lista del país llena su nombre, su oficio y sus tareas (RF-TAL-48). Lleva una o más opciones con su sueldo,
// cada cuánto paga, sus horas y cuántas personas busca. «Publicar» guarda y publica; si falta un dato o un
// sueldo queda bajo el mínimo, la pantalla marca la opción. El id del aviso
// nace aquí y cada envío repite su op_id mientras no llegue la respuesta
// (operar): reintentar no guarda, publica ni cierra dos veces. Solo se
// ofrece lo que el rol deja en el local del aviso (RF-TAL-18): publicar en los
// locales donde publica, ver a quienes postulan donde revisa. Lo escrito y sin
// guardar queda en la memoria de la página: salir y volver no lo borra (EX-12).
import type {
  Aviso,
  Catalogos,
  CorreccionDelIdentificador,
  DatosDelAviso,
  ParaPublicar,
  ResultadoDeCerrar,
  ResultadoDePublicar,
} from "@coddvisor/empleo/contratos";
import {
  HORAS_DE_UN_DIA,
  horasCabenEnLosDias,
  LIMITES_DE_OPCION,
} from "@coddvisor/empleo/contratos/valores";
import { revisarMinimo } from "@coddvisor/empleo/dominio";
import type { MiNegocio, MisPermisos } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos/publicar";
import {
  Anuncio,
  AreaDeTexto,
  AvisoDeError,
  AvisoFijo,
  BarraDeAccion,
  BarraDePasos,
  Boton,
  CampoConSugerencias,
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
  useMensajePasajero,
} from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import { type MouseEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  abiertos,
  borradores,
  type CampoDeOpcion,
  type Campos,
  type Envio,
  enUnPaso,
  enviarGuardado,
  huella,
  type NumeroDePaso,
  type OpcionEnPantalla,
} from "../borradores-de-avisos.ts";
import { nombre } from "../catalogos.ts";
import { operar, pedir, quedoSinSaberse, type Respuesta } from "../cliente.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { diaEnPalabras, monedaDelPais } from "../formato.ts";
import {
  CON_POSTULACIONES,
  estadoDelAviso,
  localDelAviso,
  notaDelAviso,
  yaVencio,
} from "../lo-que-dice-un-aviso.ts";
import { PUBLICAR_AVISOS, puede, REVISAR_POSTULANTES } from "../negocio.ts";
import { resumenDeOpcion, sueldoDeOpcion } from "../opciones.ts";
import { TarjetaDeAviso } from "../piezas/tarjeta-de-aviso.tsx";
import { claveSegunCantidad } from "../plural.ts";
import { crearBuscadorDePuestos } from "../puestos/buscar.ts";
import { type Puesto, type PuestosDePais, tareasDelPuesto } from "../puestos/datos.ts";
import { alEscribirElPuesto, elegirPuesto, elQueSeLlama } from "../puestos/elegir.ts";
import { vueltaAMisAvisos } from "../vuelta-a-mis-avisos.ts";

const opcionVacia = (unidad: string): OpcionEnPantalla => ({
  clave: crypto.randomUUID(),
  sueldo: "",
  unidad,
  horas: "",
  dias: "",
  personas: "1",
});

/**
 * El local y la experiencia, que el formulario lleva solo. El puesto, el oficio y las tareas no se
 * leen de aquí: elegir un puesto los llena, y en ese momento la página todavía muestra lo de antes.
 */
function leerCampos(form: HTMLFormElement, antes: Campos): Campos {
  const f = new FormData(form);
  // Con un solo local no hay campo de local: se queda el de antes.
  const de = (n: keyof Campos) => String(f.get(n) ?? antes[n]);
  return { ...antes, local: de("local"), experiencia: de("experiencia") };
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
 * Por qué no se cerró un aviso, por su id, hasta que se muestra. La página abre otro editor cuando cambia la
 * situación del aviso, y lo dicho en el de antes se perdía justo cuando había cambiado. Vale solo con la
 * situación que explica: si nadie llegó a leerlo, no aparece después en un aviso que ya cambió otra vez.
 */
const porQueNoSeCerro = new Map<string, { situacion: Aviso["situacion"]; dice: string }>();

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
/** En qué paso está un campo: los de una opción se nombran «1:sueldo». */
const pasoDe = (lugar: string): NumeroDePaso => (lugar.includes(":") ? 2 : 1);
/** El primer paso con algo por corregir. */
const primerPaso = (lugares: Iterable<string>): NumeroDePaso =>
  [...lugares].some((l) => pasoDe(l) === 1) ? 1 : 2;
/** El segundo toque de un doble toque cae en el botón del paso siguiente: no cuenta. */
const sinDobleToque = (e: MouseEvent<HTMLButtonElement>) => {
  if (e.detail > 1) e.preventDefault();
};

export function Editor({
  negocio: todoElNegocio,
  catalogos: cat,
  aviso,
  permisos,
  puestos,
  paraPublicar,
  recienGuardado = false,
  pasoInicial = 1,
}: {
  negocio: MiNegocio;
  catalogos: Catalogos;
  aviso: Aviso | null;
  permisos: MisPermisos;
  /** Los puestos del país del negocio, o null si no tiene lista o no llegó. */
  puestos: PuestosDePais | null;
  /** Las publicaciones que quedan y con qué se compara un sueldo, o null si no se pudo leer. */
  paraPublicar: ParaPublicar | null;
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
      oficio: aviso?.oficio ?? "",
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
  const [error, setError] = useState<string | null>(() => {
    const no = porQueNoSeCerro.get(id);
    return no && no.situacion === aviso?.situacion ? no.dice : null;
  });
  useEffect(() => {
    if (error !== null) porQueNoSeCerro.delete(id);
  }, [error, id]);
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

  function cambiar(i: number, campo: keyof Omit<OpcionEnPantalla, "clave">, valor: string) {
    setOpciones((os) => os.map((o, j) => (j === i ? { ...o, [campo]: valor } : o)));
    // Lo que se dijo de esta opción era de lo escrito antes: su mínimo cambia con cada dato.
    const deEsta = (lugar: string) => lugar.startsWith(`${i + 1}:`);
    setMalos((antes) => new Map([...antes].filter(([lugar]) => !deEsta(lugar))));
    setBajo((antes) => new Set([...antes].filter((n) => n !== i + 1)));
  }

  const escribir = (campo: keyof Campos, valor: string) =>
    setCampos((antes) => ({ ...antes, [campo]: valor }));

  const buscarPuesto = useMemo(() => (puestos ? crearBuscadorDePuestos(puestos) : null), [puestos]);
  const hallados = buscarPuesto?.(campos.puesto) ?? [];
  // El puesto que llenó lo que se ve. Se deduce, así vale también para un aviso que se abre
  // después: se marca el frecuente solo si de verdad llenó, y si no, tocarlo llena.
  const conEseNombre = puestos?.puestos.find((p) => p.nombre === campos.puesto.trim());
  const elElegido =
    conEseNombre?.oficio === campos.oficio && campos.tareas.trim() !== "" ? conEseNombre : null;
  const [lleno, setLleno] = useState<Puesto | null>(null);
  // Las tareas del puesto que se eligió sobre unas ya escritas: se ofrecen, no se imponen.
  const [ofrecido, setOfrecido] = useState<Puesto | null>(null);
  const avisar = useMensajePasajero();
  const yaNoFalta = (...cuales: string[]) =>
    setFaltan((antes) => new Set([...antes].filter((c) => !cuales.includes(c))));

  /** Dice lo que se llenó, que en el teléfono queda más abajo, y deja volver a lo de antes. */
  function avisarConDeshacer(clave: string, puesto: Puesto) {
    const { puesto: elPuesto, oficio, tareas } = campos;
    const [antesLleno, antesOfrecido] = [lleno, ofrecido];
    avisar({
      texto: texto(clave, { puesto: puesto.nombre }),
      deshacer: {
        texto: texto("talento.mensaje.deshacer"),
        alElegir: () => {
          setCampos((c) => ({ ...c, puesto: elPuesto, oficio, tareas }));
          setLleno(antesLleno);
          setOfrecido(antesOfrecido);
        },
      },
    });
  }
  function elegir(codigo: string) {
    const elegido = puestos?.puestos.find((p) => p.codigo === codigo);
    if (!puestos || !elegido) return;
    const { aviso: armado, ofrecerTareas } = elegirPuesto(puestos, elegido, campos.tareas);
    setCampos((antes) => ({ ...antes, ...armado }));
    setLleno(elegido);
    setOfrecido(ofrecerTareas ? elegido : null);
    yaNoFalta("puesto", "oficio");
    avisarConDeshacer(
      ofrecerTareas ? "talento.editor.llenamos_el_oficio" : "talento.editor.llenamos_todo",
      elegido,
    );
  }
  function escribirElPuesto(escrito: string) {
    yaNoFalta("puesto");
    if (!puestos || !lleno) return escribir("puesto", escrito);
    const { aviso: queda, sigue } = alEscribirElPuesto(puestos, lleno, {
      puesto: escrito,
      oficio: campos.oficio,
      tareas: campos.tareas,
    });
    setCampos((antes) => ({ ...antes, ...queda }));
    if (!sigue) {
      setLleno(null);
      setOfrecido(null);
    }
  }
  /** Quien escribe «Cajero» entero, sin tocar la lista, también lo eligió. */
  function elegirLoEscrito(): boolean {
    const suyo = puestos && campos.oficio === "" ? elQueSeLlama(puestos, campos.puesto) : null;
    if (suyo) elegir(suyo.codigo);
    return Boolean(suyo);
  }

  // Lo que se sabe antes de publicar, para el local elegido: su mes y su mínimo.
  const delLocal = paraPublicar?.grupos.find((g) => g.locales.includes(campos.local)) ?? null;
  /** Si una opción ya se puede comparar con el mínimo, si llega y cuánto es. Decide el servidor. */
  function minimoDe(o: OpcionEnPantalla) {
    const s = sueldo(o.sueldo);
    const horas = publicable(o.horas, LIMITES_DE_OPCION.horasPorSemana);
    const dias = publicable(o.dias, LIMITES_DE_OPCION.diasPorSemana);
    if (!delLocal?.minimo || s === null || horas === null || dias === null) return null;
    if (!horasCabenEnLosDias(horas, dias)) return null;
    const r = revisarMinimo(delLocal.minimo, {
      sueldo: s,
      unidad: o.unidad,
      horasPorSemana: horas,
      diasPorSemana: dias,
    });
    if (!r) return null;
    const minimo = sueldoDeOpcion({
      sueldo: r.minimo,
      moneda: r.moneda,
      unidad: o.unidad,
      horasPorSemana: horas,
      personas: null,
    });
    return {
      llega: r.llega,
      dicho: texto(r.llega ? "talento.editor.minimo_llega" : "talento.editor.minimo_no_llega", {
        minimo: minimo ?? "",
      }),
    };
  }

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
    for (const n of ["puesto", "oficio"]) if (valor(n) === "") vacios.add(n);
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
    if (paso === 2)
      for (const [i, o] of opciones.entries()) {
        const m = minimoDe(o);
        if (m && !m.llega) malosAqui.set(`${i + 1}:sueldo`, m.dicho);
      }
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
    setLleno(null);
    setOfrecido(null);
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
    porQueNoSeCerro.delete(id);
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
      // Cambió mientras lo veía y no se cerró: el equipo lo retiró (R34; solo se cierra lo publicado y lo
      // pausado: rechazado es retirado), el RUC lo pausó o alguien lo volvió a publicar. Si ya no hay nada
      // que cerrar, porque alguien lo cerró y lo cambió, la página que se abre lo muestra.
      const { situacion, yaEstaba } = r.datos;
      const clave =
        situacion === "rechazado"
          ? "talento.editor.ya_retirado"
          : yaEstaba && SE_CIERRA.has(situacion)
            ? "talento.editor.no_se_cerro"
            : null;
      const porQue = clave && texto(clave);
      if (porQue) porQueNoSeCerro.set(id, { situacion, dice: porQue });
      await router.invalidate({ sync: true });
      setError(porQue);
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

  /** Si la opción llega al mínimo, con su ícono. Si el sueldo ya lleva su error, no se dice dos veces. */
  function elMinimo(i: number, o: OpcionEnPantalla) {
    const m = errorDeOpcion(i, "sueldo") === undefined ? minimoDe(o) : null;
    return m ? <AvisoFijo tono={m.llega ? "correcto" : "aviso"}>{m.dicho}</AvisoFijo> : null;
  }

  const volver = { texto: texto("talento.editor.volver"), href: vueltaAMisAvisos() };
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
            <Tarjeta titulo={nombreDeLaMuestra} enRotulo>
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
                  valor: estadoDelAviso(aviso, yaVencio(aviso)),
                },
                // La tabla de Mis avisos la esconde en el teléfono: aquí se lee siempre.
                {
                  etiqueta: texto("talento.avisos.vence"),
                  valor:
                    aviso.venceEn && aviso.situacion === "publicado"
                      ? diaEnPalabras(aviso.venceEn)
                      : "",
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
    <Tarjeta titulo={texto("talento.editor.asi_se_vera")} enRotulo>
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
      <ListaDeDatos
        datos={[
          { etiqueta: texto("talento.editor.tareas"), valor: campos.tareas.trim() },
          {
            etiqueta: texto("talento.editor.experiencia"),
            valor: texto(
              campos.experiencia === "si"
                ? "talento.editor.experiencia_si"
                : "talento.editor.experiencia_no",
            ),
          },
        ]}
      />
    </Tarjeta>
  );
  const quedan = delLocal?.publicaciones;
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
          {quedan ? (
            <Parrafo tono="suave">
              {quedan.quedan > 0
                ? texto(
                    claveSegunCantidad(quedan.quedan, {
                      una: "talento.editor.quedan.una",
                      varias: "talento.editor.quedan.varias",
                    }),
                    { cuantas: String(quedan.quedan) },
                  )
                : texto("talento.editor.quedan.ninguna")}
            </Parrafo>
          ) : null}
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
          // Con «Cajero» escrito entero y sin oficio, primero se llena, a la vista.
          if (paso === 1 && elegirLoEscrito()) return;
          if (paso < PASOS.length) avanzar(e.currentTarget);
          else void guardar(e.currentTarget, true);
        }}
      >
        <Paso aLaVista={paso === 1}>
          <CampoConSugerencias
            name="puesto"
            etiqueta={texto("talento.editor.puesto")}
            ayuda={texto(
              puestos ? "talento.editor.puesto_ayuda" : "talento.editor.puesto_ayuda_sin_lista",
            )}
            value={campos.puesto}
            onChange={(e) => escribirElPuesto(e.currentTarget.value)}
            onBlur={elegirLoEscrito}
            error={falta("puesto")}
            maxLength={120}
            sugerencias={hallados.map(({ puesto: p, otroNombre }) => ({
              valor: p.codigo,
              texto: p.nombre,
              ...(otroNombre ? { detalle: otroNombre } : {}),
            }))}
            resultado={
              // Con el oficio ya elegido, lo escrito a mano no necesita que se le diga más.
              !puestos ||
              campos.puesto.trim() === "" ||
              (hallados.length === 0 && campos.oficio !== "")
                ? null
                : hallados.length > 0
                  ? texto(
                      claveSegunCantidad(hallados.length, {
                        una: "talento.editor.puestos_hallados.uno",
                        varias: "talento.editor.puestos_hallados.varios",
                      }),
                      { cuantos: String(hallados.length) },
                    )
                  : texto("talento.editor.puestos_hallados.ninguno")
            }
            alElegir={elegir}
          />
          {puestos ? (
            <Eleccion
              name="frecuente"
              forma="pildoras"
              leyenda={texto("talento.editor.puestos_frecuentes")}
              elegida={elElegido?.codigo ?? null}
              alElegir={elegir}
              opciones={puestos.frecuentes.flatMap((codigo) => {
                const p = puestos.puestos.find((x) => x.codigo === codigo);
                return p ? [{ valor: p.codigo, texto: p.nombre }] : [];
              })}
            />
          ) : null}
          <Eleccion
            name="oficio"
            forma="pildoras"
            leyenda={texto("talento.editor.oficio")}
            elegida={campos.oficio}
            alElegir={(valor) => {
              escribir("oficio", valor);
              yaNoFalta("oficio");
            }}
            error={falta("oficio")}
            opciones={cat.oficios.map((o) => ({ valor: o.codigo, texto: texto(o.clave) }))}
          />
          <AreaDeTexto
            name="tareas"
            etiqueta={texto("talento.editor.tareas")}
            ayuda={texto("talento.editor.tareas_ayuda")}
            value={campos.tareas}
            onChange={(e) => escribir("tareas", e.currentTarget.value)}
            maxLength={2000}
          />
          {puestos && ofrecido ? (
            <Boton
              type="button"
              intent="secundario"
              onClick={(e) => {
                avisarConDeshacer("talento.editor.pusimos_las_tareas", ofrecido);
                escribir("tareas", tareasDelPuesto(puestos, ofrecido));
                setOfrecido(null);
                // El botón se va: el foco pasa a lo que llenó.
                e.currentTarget.form?.querySelector<HTMLElement>('[name="tareas"]')?.focus();
              }}
            >
              {texto("talento.editor.usar_tareas", { puesto: ofrecido.nombre })}
            </Boton>
          ) : null}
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
              <Anuncio>{elMinimo(i, o)}</Anuncio>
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
          {delLocal && delLocal.publicaciones.quedan > 0 ? (
            <Parrafo tono="suave">
              {texto(
                claveSegunCantidad(delLocal.diasPublicado, {
                  una: "talento.editor.gasta_una.un_dia",
                  varias: "talento.editor.gasta_una.varios_dias",
                }),
                { dias: String(delLocal.diasPublicado) },
              )}
            </Parrafo>
          ) : null}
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
