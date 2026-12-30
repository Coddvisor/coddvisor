// La pantalla de quienes postulan a un aviso: la lista y la ficha (RF-TAL-10 y 12). Sus rutas y lo que cargan están en
// postulaciones.tsx: esto baja aparte, porque lo pide solo un negocio y quien busca trabajo no lo usa (RF-TAL-27).
import type {
  Aviso,
  FichaPublica,
  PostulacionEnLista,
  Seguimiento,
} from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/negocio";
import {
  Anuncio,
  AvisoDeError,
  AvisoFijo,
  Boton,
  BotonEnlace,
  Eleccion,
  Encabezado,
  Enlace,
  Etiquetas,
  esClicSimple,
  FilaDeBotones,
  type FilaDeLista,
  type FilaDeTabla,
  IconoCandado,
  IconoCorazon,
  IconoEstrella,
  IconoQuitar,
  IconoUsuario,
  Iniciales,
  LineaDeTiempo,
  ListaDeFilas,
  ListaYDetalle,
  PanelLateral,
  Parrafo,
  Pastilla,
  Pestanas,
  Pila,
  Selector,
  Tabla,
  Tablero,
  Tarjeta,
  Titulo,
  tonoDe,
  useLadoALado,
  useMensajePasajero,
} from "@coddvisor/ui-web";
import {
  getRouteApi,
  Outlet,
  useChildMatches,
  useNavigate,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import {
  createContext,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { quienMira } from "../al-volver.ts";
import type { Respuesta } from "../cliente.ts";
import { ConversacionDeLaPostulacion } from "../conversacion.tsx";
import { useCuentaQueMira, useDelMarco } from "../cuenta-que-mira.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { EntrevistaDeLaPostulacion } from "../entrevista-del-negocio.tsx";
import { Cargando } from "../estados.tsx";
import {
  cambioDeEtapa,
  conLoAnotado,
  conOtraPagina,
  cuantasSon,
  deLaPestana,
  etapasALaVista,
  filasCargadas,
  type LoAnotado,
  leerHastaDondeEstaba,
  NOMBRE_DE_LA_ETAPA,
  nadiePostulo,
  TONO_DE_LA_ETAPA,
} from "../etapas.ts";
import { type Fallo, textoDelFallo } from "../fallo.ts";
import { dia, diasDesde, fecha, frase, numero } from "../formato.ts";
import { RUTA_DE_LOS_MENSAJES } from "../mensajes-de-la-postulacion.ts";
import { PUBLICAR_AVISOS, puede } from "../negocio.ts";
import { resumenDeOpcion, sueldoDeOpcion, sueldoYUnidad } from "../opciones.ts";
import { LoQueCuenta, QuienEs } from "../piezas/ficha-de-la-persona.tsx";
import { PARA_EL_NEGOCIO, pasoDeLaLinea, TONO, TOQUES } from "../postulaciones.ts";
import {
  type FichaAbierta,
  type LoLeido,
  leerLista,
  leerSeguimiento,
  opcionesPublicadas,
  type Pestana,
  pedirPagina,
  TODAS,
} from "../postulantes-del-aviso.ts";
import { ResponderDesdeLaTarjeta } from "../responder-desde-la-tarjeta.tsx";
import { useRespuestas } from "../respuestas.tsx";
import {
  esVista,
  type FormaDeVer,
  recordarVista,
  seVenTodas,
  VISTAS,
  vistaElegida,
} from "../vista-de-postulantes.ts";

const laRutaDeLaLista = getRouteApi("/avisos/$id/postulaciones");
const laRutaDeLaFicha = getRouteApi("/avisos/$id/postulaciones/$postulacion");
const laRutaDeAntes = getRouteApi("/postulaciones/$id");

// Las frases con fecha junto a una postulación: una clave para cada caso (EX-19).
// Una propuesta sin respuesta sigue propuesta cuando su hora pasa: puede ser de
// ayer. Una aceptada pasa a realizada, así que no.
const PROPUESTA = {
  hoy: "talento.postulantes.entrevista_propuesta_hoy",
  ayer: "talento.postulantes.entrevista_propuesta_ayer",
  otro: "talento.postulantes.entrevista_propuesta",
} as const;
const ACEPTADA = {
  hoy: "talento.postulantes.entrevista_aceptada_hoy",
  otro: "talento.postulantes.entrevista_aceptada",
} as const;
const REALIZADA = {
  hoy: "talento.postulantes.entrevista_realizada_hoy",
  ayer: "talento.postulantes.entrevista_realizada_ayer",
  otro: "talento.postulantes.entrevista_realizada",
} as const;
const TARJETA = {
  hoy: "talento.postulantes.tarjeta_hoy",
  ayer: "talento.postulantes.tarjeta_ayer",
  otro: "talento.postulantes.tarjeta",
} as const;
const TARJETA_Y_HORA = {
  hoy: "talento.postulantes.tarjeta_y_hora_hoy",
  ayer: "talento.postulantes.tarjeta_y_hora_ayer",
  otro: "talento.postulantes.tarjeta_y_hora",
} as const;
const A_LAS = {
  hoy: "talento.postulantes.a_las",
  ayer: "talento.postulantes.a_las",
  otro: "talento.postulantes.a_las",
} as const;

/** La entrevista de una fila, si tiene: en qué va y cuándo. */
function EntrevistaDeLaFila({ p }: { p: PostulacionEnLista }) {
  const con = (tono: "espera" | "correcto" | "cerrado", dice: string) => (
    <Pastilla tono={tono} forma="texto">
      {dice}
    </Pastilla>
  );
  if (p.entrevistaSituacion === "propuesta" && p.entrevistaEn)
    return con("espera", frase(PROPUESTA, p.entrevistaEn));
  if (p.entrevistaSituacion === "aceptada" && p.entrevistaEn)
    return con("correcto", frase(ACEPTADA, p.entrevistaEn));
  if (p.entrevistaSituacion === "realizada" && p.entrevistaEn)
    return con("cerrado", frase(REALIZADA, p.entrevistaEn));
  if (p.entrevistaSituacion === "cancelada")
    return con("cerrado", texto("talento.postulantes.entrevista_cancelada"));
  return null;
}

/** En la lista del negocio, «Para la próxima» no parece pendiente: su ícono no es el de la que espera. */
const TONO_EN_LA_LISTA = { ...TONO, para_la_proxima: "cerrado" } as const;

/** Lo que la ficha le dice a su lista: lo que ya sabe de su fila, sin pedirlo otra vez, y que se vuelva a leer. */
const LaLista = createContext<{
  readonly anotar: (anotado: LoAnotado) => void;
  readonly releer: () => void;
  /** Si la ficha va en el panel, encima de la lista. */
  readonly enPanel: boolean;
}>({ anotar: () => {}, releer: () => {}, enPanel: false });

const direccionDeLaFicha = (aviso: string, id: string) => `/avisos/${aviso}/postulaciones/${id}`;

const columnas = () => [
  { clave: "postulacion", titulo: texto("talento.postulantes.columna_postulacion") },
  { clave: "va", titulo: texto("talento.postulantes.columna_va") },
  { clave: "abierta", titulo: texto("talento.postulantes.columna_abierta") },
  { clave: "responder", titulo: texto("talento.postulantes.responder"), accion: true },
];

/** Cuándo se abrió por primera vez, o que nadie la abrió. De la suya no se dice (CV093): la raya (EX-19). */
function abiertaDe(p: PostulacionEnLista): string {
  if (p.esSuya) return texto("formato.dato.falta");
  // Solo el día: el nombre de la columna ya dice qué pasó.
  if (p.vistaPrimeraEn) return dia(p.vistaPrimeraEn);
  return texto("talento.postulantes.sin_abrir");
}

/** Hace cuántos días espera su primera respuesta. No dice un plazo: pasado, todavía se le puede responder. */
function esperaDe(p: PostulacionEnLista): string {
  const n = diasDesde(p.enviadaEn);
  if (n <= 0) return texto("talento.postulantes.espera_hoy");
  if (n === 1) return texto("talento.postulantes.espera_ayer");
  return texto("talento.postulantes.espera", { n: numero(n) });
}

/** Lo que cambia de un aviso a otro, y vale para todas sus filas. */
interface DeLasFilas {
  readonly aviso: Aviso;
  readonly publicadas: FichaPublica["opciones"];
  readonly elegida: string | undefined;
  readonly alTocar: (e: MouseEvent<HTMLAnchorElement>, id: string) => void;
  /** `toque`: la respuesta que se tocó, o null si falta elegirla. */
  readonly alResponder: (p: PostulacionEnLista, toque: string | null) => void;
  /** La respuesta que va en camino: mientras llega, no sale otra. */
  readonly enviando: { readonly id: string; readonly toque: string | null } | null;
}

/** A quién se responde: por su nombre, que ya se sabe si se abrió; si no lo envió, por su fecha. */
const quienEs = (p: PostulacionEnLista) => p.nombre || frase(TARJETA, p.enviadaEn);

/** «Responder», en la lista de la computadora: si ya se abrió y le queda una respuesta, lo dice el servidor. */
const responderDe = (p: PostulacionEnLista, { alResponder }: DeLasFilas) =>
  p.sePuedeResponder ? (
    <Boton
      intent="secundario"
      aria-label={texto("talento.postulantes.responder_a", { nombre: quienEs(p) })}
      onClick={() => alResponder(p, null)}
    >
      {texto("talento.postulantes.responder")}
    </Boton>
  ) : null;

/** El sueldo de la opción a la que postuló, solo si el aviso tiene más de una y sigue publicado. */
function opcionDe(p: PostulacionEnLista, { publicadas }: DeLasFilas) {
  // Solo por su identificador, que lo dice la ficha pública: el aviso pudo cambiar después, y una fila nunca
  // dice un sueldo al que la persona no postuló.
  return publicadas.find((o) => o.id === p.opcionId);
}

/** «Los Olivos, de 1 a 3 años», de lo que ya se abrió: el servidor no lo dice de nadie más (RF-TAL-10). */
function datosDeLaPersona(p: PostulacionEnLista): string | null {
  const experiencia = p.experiencia && enMedio(p.experiencia);
  if (p.distrito && experiencia)
    return texto("talento.postulantes.persona", { distrito: p.distrito, experiencia });
  return p.distrito || p.experiencia || null;
}
/** Una frase que sigue a una coma: su primera letra va en minúscula. */
const enMedio = (t: string) => t.charAt(0).toLocaleLowerCase() + t.slice(1);

/**
 * Cómo se llama una postulación y sus datos (RF-TAL-10): sin abrirla, cuándo llegó, nunca quién es; abierta, el
 * nombre que envió. No gasta lecturas.
 */
function nombreYDatos(p: PostulacionEnLista, d: DeLasFilas) {
  const opcion = opcionDe(p, d);
  const resumen = opcion ? resumenDeOpcion(opcion) : "";
  const suyos = datosDeLaPersona(p);
  return {
    titulo: quienEs(p),
    detalles: [
      ...(suyos ? [suyos] : []),
      frase(p.nombre ? TARJETA_Y_HORA : A_LAS, p.enviadaEn),
      ...(p.etapa === "nuevos" ? [esperaDe(p)] : []),
      ...(resumen ? [resumen] : []),
    ],
  };
}

/** Como en la maqueta: un corazón, una estrella y una cruz. Acompañan a la palabra, no la reemplazan. */
const ICONO_DEL_TOQUE: Readonly<Record<string, ReactNode>> = {
  me_interesa: <IconoCorazon />,
  para_la_proxima: <IconoEstrella />,
  esta_vez_no: <IconoQuitar />,
};

const ICONO_DE_LA_ETAPA: Readonly<Record<string, ReactNode>> = {
  me_interesan: ICONO_DEL_TOQUE.me_interesa,
  para_la_proxima: ICONO_DEL_TOQUE.para_la_proxima,
  esta_vez_no: ICONO_DEL_TOQUE.esta_vez_no,
};

/** Los botones de una tarjeta: uno por cada respuesta que manda el servidor, y «Ver». Sin abrir, solo «Abrir». */
function BotonesDeLaTarjeta({ p, d }: { p: PostulacionEnLista; d: DeLasFilas }) {
  if (p.esSuya) return null;
  const nombre = quienEs(p);
  const aLaFicha = (dice: string, etiqueta: string) => (
    <BotonEnlace
      intent="compacto"
      href={direccionDeLaFicha(d.aviso.id, p.id)}
      aria-label={texto(etiqueta, { nombre })}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => d.alTocar(e, p.id)}
    >
      {texto(dice)}
    </BotonEnlace>
  );
  if (!p.vistaPrimeraEn)
    return aLaFicha("talento.postulantes.abrir", "talento.postulantes.abrir_la");
  const pasos = (p.pasos ?? []).filter((x) => TOQUES[x.toque] !== undefined);
  return (
    <FilaDeBotones juntos>
      {/* La invitación se arma en su ficha: el botón la abre. */}
      {p.etapa === "me_interesan" && p.sePuedeResponder
        ? aLaFicha("talento.postulantes.entrevista", "talento.postulantes.entrevista_con")
        : null}
      {[...pasos].sort(enSuOrden).map(({ toque }) => {
        const dice = texto(TOQUES[toque] as string);
        return (
          <Boton
            key={toque}
            intent={toque === "me_interesa" ? "interes" : "compacto"}
            icono={ICONO_DEL_TOQUE[toque]}
            aria-label={texto("talento.postulantes.toque_a", { toque: dice, nombre })}
            cargando={d.enviando?.id === p.id && d.enviando.toque === toque}
            disabled={d.enviando !== null}
            onClick={() => d.alResponder(p, toque)}
          >
            {dice}
          </Boton>
        );
      })}
      {/* Un servidor de antes no dice los toques: queda el botón de siempre. */}
      {p.pasos === undefined ? responderDe(p, d) : null}
      {aLaFicha("talento.postulantes.ver_ficha", "talento.postulantes.ver_ficha_de")}
    </FilaDeBotones>
  );
}
/** Como en la ficha y en la maqueta: el sí primero y el no al final. Uno que no se conoce va antes del no. */
const LUGAR: Readonly<Record<string, number>> = {
  me_interesa: 0,
  para_la_proxima: 1,
  esta_vez_no: 3,
};
const enSuOrden = (a: { toque: string }, b: { toque: string }) =>
  (LUGAR[a.toque] ?? 2) - (LUGAR[b.toque] ?? 2);

/** Cómo se abre una fila; la que postuló antes de sumarse al negocio, no: no la lee ni la toca (CV093). */
const aSuFicha = (p: PostulacionEnLista, { aviso, elegida, alTocar }: DeLasFilas) =>
  p.esSuya
    ? { nota: texto("talento.postulantes.es_suya_texto") }
    : {
        href: direccionDeLaFicha(aviso.id, p.id),
        elegida: p.id === elegida,
        alTocar: (e: MouseEvent<HTMLAnchorElement>) => alTocar(e, p.id),
      };

const EsSuya = () => (
  <Pastilla tono="cerrado" forma="texto">
    {texto("talento.postulantes.es_suya")}
  </Pastilla>
);

/** Una fila de la lista. */
function filaDe(p: PostulacionEnLista, d: DeLasFilas): FilaDeTabla {
  const { titulo, detalles } = nombreYDatos(p, d);
  return {
    id: p.id,
    detalles,
    celdas: {
      postulacion: titulo,
      va: (
        <Pila>
          <Pastilla tono={TONO_EN_LA_LISTA[p.situacion]} forma="texto">
            {texto(PARA_EL_NEGOCIO[p.situacion])}
          </Pastilla>
          <EntrevistaDeLaFila p={p} />
          {p.esSuya ? <EsSuya /> : null}
        </Pila>
      ),
      abierta: abiertaDe(p),
      responder: responderDe(p, d),
    },
    ...aSuFicha(p, d),
  };
}

/** Una tarjeta, en su columna o en su etapa del celular: en qué va ya lo dice la etapa, y se suma su entrevista. */
function tarjetaDe(p: PostulacionEnLista, d: DeLasFilas, conSituacion: boolean): FilaDeLista {
  const opcion = d.publicadas.length > 1 ? opcionDe(p, d) : undefined;
  const sueldo = opcion && sueldoDeOpcion(opcion);
  const suyos = datosDeLaPersona(p);
  const nombre = p.nombre ?? "";
  return {
    id: p.id,
    titulo: quienEs(p),
    antes: <Iniciales nombre={nombre} tono={nombre ? tonoDe(nombre) : "suave"} />,
    detalles: [
      ...(suyos ? [suyos] : []),
      ...(p.etapa === "nuevos" ? [esperaDe(p)] : p.nombre ? [frase(TARJETA, p.enviadaEn)] : []),
    ],
    estado:
      sueldo || p.entrevistaSituacion || p.esSuya || conSituacion ? (
        <>
          {sueldo ? (
            <Etiquetas
              tono="celeste"
              nombre={texto("talento.postulantes.opcion")}
              etiquetas={[{ valor: p.opcionId, texto: sueldo }]}
            />
          ) : null}
          {conSituacion ? (
            <Pastilla tono={TONO_EN_LA_LISTA[p.situacion]} forma="texto">
              {texto(PARA_EL_NEGOCIO[p.situacion])}
            </Pastilla>
          ) : null}
          {p.esSuya ? <EsSuya /> : <EntrevistaDeLaFila p={p} />}
        </>
      ) : undefined,
    accion: <BotonesDeLaTarjeta p={p} d={d} />,
    ...aSuFicha(p, d),
  };
}

const NOMBRE_DE_LA_VISTA: Readonly<Record<FormaDeVer, string>> = {
  lista: "talento.postulantes.vista.lista",
  columnas: "talento.postulantes.vista.columnas",
};

const pestanaDe = (clave: Pestana, cuantas: number) => ({
  clave,
  texto: texto(NOMBRE_DE_LA_ETAPA[clave]),
  cuenta: numero(cuantas),
});

/**
 * Otro aviso sin volver a Mis avisos (RF-TAL-49), en el orden del servidor: primero donde más esperan. Dos avisos del
 * mismo puesto se distinguen por su fecha. No sale si no hay otro.
 */
function CambiarDeAviso({
  aviso,
  yendoA,
  esperan,
  conFoco,
  alCambiar,
}: {
  aviso: Aviso;
  /** El que se acaba de elegir, mientras llega; null si no viene ninguno. */
  yendoA: string | null;
  /** Cuántas esperan en este, según la lista que se ve; null si no se sabe. */
  esperan: number | null;
  /** Se llegó cambiando de aviso aquí mismo: el foco sigue en el selector. */
  conFoco: boolean;
  alCambiar: (id: string) => void;
}) {
  const { avisos } = laRutaDeLaLista.useLoaderData();
  const caja = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    if (conFoco) caja.current?.focus();
  }, [conFoco]);
  const este = { id: aviso.id, puesto: aviso.puesto, publicadoEn: aviso.publicadoEn };
  const todos = avisos.some((a) => a.id === aviso.id) ? avisos : [este, ...avisos];
  if (todos.length < 2) return null;
  return (
    <Selector
      ref={caja}
      etiqueta={texto("talento.postulantes.aviso")}
      name="aviso"
      value={yendoA ?? aviso.id}
      onChange={(e) => alCambiar(e.currentTarget.value)}
      opciones={todos.map((a) => {
        const repetido = todos.some((b) => b.id !== a.id && b.puesto === a.puesto);
        const nombre =
          repetido && a.publicadoEn
            ? texto("talento.postulantes.aviso_del", {
                puesto: a.puesto,
                fecha: fecha(a.publicadoEn),
              })
            : a.puesto;
        const n =
          (a.id === aviso.id ? esperan : null) ??
          ("esperanRespuesta" in a ? a.esperanRespuesta : 0);
        return {
          valor: a.id,
          texto:
            n > 0
              ? texto("talento.postulantes.aviso_esperan", { aviso: nombre, n: numero(n) })
              : nombre,
        };
      })}
    />
  );
}

function Lista({
  vieneDelSelector,
}: {
  /** Si a este aviso se llegó con el selector del anterior. */
  vieneDelSelector: RefObject<boolean>;
}) {
  const datos = laRutaDeLaLista.useLoaderData();
  const { id } = laRutaDeLaLista.useParams();
  const router = useRouter();
  const navigate = useNavigate();
  const ladoALado = useLadoALado();
  const elegida = useChildMatches({
    select: (hijos) => (hijos[0]?.params as { postulacion?: string } | undefined)?.postulacion,
  });
  const hayFicha = elegida !== undefined;
  // El aviso que se eligió y todavía no llega: con la red lenta, los de antes no se quedan a la vista como si fueran
  // los suyos, que abrir uno gasta una lectura.
  const yendoA = useRouterState({
    select: ({ location }) => {
      const otro = /^\/avisos\/([^/]+)\/postulaciones\/?$/u.exec(location.pathname)?.[1];
      return otro && otro !== id ? otro : null;
    },
  });
  // Panel o columna se decide al abrir la ficha y no cambia mientras siga abierta: si cambiara al girar el
  // teléfono, la ficha se armaría de nuevo y se perdería lo escrito en ella.
  // En las columnas de la computadora también va en un panel: siguen detrás.
  const [forma, setForma] = useState(vistaElegida);
  const enPanelAlAbrir = !ladoALado || forma === "columnas";
  const [abierta, setAbierta] = useState({ ficha: elegida, enPanel: enPanelAlAbrir });
  if (abierta.ficha !== elegida) setAbierta({ ficha: elegida, enPanel: enPanelAlAbrir });
  const enPanel = hayFicha && abierta.enPanel;
  const enColumna = hayFicha && !abierta.enPanel;
  // Quien entró directo a una ficha no pidió la lista: se pide cuando se va a ver. La pide la pantalla y no
  // el enrutador, porque volver a correr la ruta abriría otra vez la ficha y anotaría un acceso que nadie
  // pidió (RF-TAL-10).
  const [traida, setTraida] = useState<(LoLeido & { para: typeof datos }) | null>(null);
  const [pidiendo, setPidiendo] = useState<typeof datos | null>(null);
  const leido: LoLeido | null = traida?.para === datos ? traida : datos.leido;
  const faltaLaLista = !leido && pidiendo !== datos && (ladoALado || !hayFicha);
  const [errorDeLaLista, setErrorDeLaLista] = useState<string | null>(null);
  // Cada pedido lleva su turno: uno que salió antes y llega después no devuelve a quien ya se retiró (RF-TAL-10).
  const pedido = useRef(0);
  /** Hay una lectura en camino, que pudo salir antes de lo último que se hizo. */
  const leyendo = useRef(false);
  const vigente = useRef(datos);
  useEffect(() => {
    vigente.current = datos;
  }, [datos]);
  const traer = useCallback(async () => {
    const mio = ++pedido.current;
    leyendo.current = true;
    setPidiendo(datos);
    setErrorDeLaLista(null);
    const [r, publicadas] = await Promise.all([
      leerLista(id, seVenTodas()),
      opcionesPublicadas(datos.aviso),
    ]);
    // Una respuesta atrasada no pisa a la de ahora.
    if (vigente.current !== datos || pedido.current !== mio) return;
    if (!r.ok) leyendo.current = false;
    if (r.ok) return setTraida({ para: datos, lista: r.datos, fallo: null, publicadas });
    if (r.estado === 401) return void (await router.navigate({ to: "/entrar" }));
    // «Ya no tiene acceso» o «no existe» lo dice la ruta, como cuando pide la lista ella (RF-TAL-18).
    if (r.estado === 404) return void (await router.invalidate());
    if (r.estado === 403) return setTraida({ para: datos, lista: null, fallo: r, publicadas });
    setErrorDeLaLista(texto(r.clave));
  }, [datos, id, router]);
  useEffect(() => {
    if (faltaLaLista) void traer();
  }, [faltaLaLista, traer]);
  // La que se tocó ya no existe (se retiró o bloqueó): su fila, con su nombre, también sale (RF-TAL-10).
  const yaNoEsta = useChildMatches({ select: (hijos) => hijos[0]?.status === "notFound" });
  useEffect(() => {
    if (yaNoEsta) void traer();
  }, [yaNoEsta, traer]);

  const [lista, setLista] = useState(leido?.lista ?? null);
  const [publicadas, setPublicadas] = useState(leido?.publicadas ?? []);
  // En el celular se mira una etapa a la vez, y empieza por quienes esperan, como en la maqueta.
  const [pestana, setPestana] = useState<Pestana>(ladoALado ? TODAS : "nuevos");
  // Lo que está llegando: la lista entera, otra vez, o las páginas que siguen, que pueden ser de varias pestañas.
  const [releyendo, setReleyendo] = useState(false);
  const [cargando, setCargando] = useState<readonly Pestana[]>([]);
  const [error, setError] = useState<{ readonly en: Pestana; readonly dice: string } | null>(null);
  const fallo = leido?.fallo ?? null;

  // Si la lista se lee otra vez, cada pestaña se lee hasta donde estaba cargada con «Ver más». Cada lectura
  // lleva su turno: lo que llega de una anterior se descarta.
  const turno = useRef(0);
  const mostrada = useRef(leido);
  const cargada = useRef(lista);
  useEffect(() => {
    cargada.current = lista;
  }, [lista]);
  useEffect(() => {
    if (!leido?.lista || mostrada.current === leido) return;
    mostrada.current = leido;
    turno.current += 1;
    const mio = turno.current;
    setReleyendo(true);
    setCargando([]);
    setError(null);
    void leerHastaDondeEstaba(leido.lista, cargada.current, async (p, cursor) => {
      const r = await pedirPagina(id, p, cursor);
      return r.ok ? r.datos : null;
    }).then((toda) => {
      if (turno.current !== mio) return;
      setLista(toda);
      setPublicadas(leido.publicadas);
      setReleyendo(false);
      leyendo.current = false;
    });
  }, [leido, id]);

  const anotar = useCallback(
    (anotado: LoAnotado) => {
      // En qué etapa quedó lo dice el servidor: si algo pudo cambiarla, la lista se lee otra vez.
      // Y si viene una en camino, no trae lo que se acaba de saber: se pide otra, y vale la última.
      if (leyendo.current || (cargada.current && cambioDeEtapa(cargada.current, anotado)))
        void traer();
      setLista((l) => l && conLoAnotado(l, anotado));
    },
    [traer],
  );

  async function mas(p: Pestana, cursor: string) {
    if (releyendo || cargando.includes(p)) return;
    const mio = turno.current;
    setCargando((c) => [...c, p]);
    setError(null);
    const r = await pedirPagina(id, p, cursor);
    // La lista se está leyendo otra vez: esta página era de la anterior.
    if (turno.current !== mio) return;
    setCargando((c) => c.filter((x) => x !== p));
    if (!r.ok) return setError({ en: p, dice: texto(r.clave) });
    setLista((l) => l && conOtraPagina(l, p, r.datos));
  }

  // La ficha que se abrió tocando la lista: cerrarla es volver atrás, para que «Atrás» no la abra otra vez.
  const abiertaDesdeLaLista = useRef<string | null>(null);

  function alTocar(e: MouseEvent<HTMLAnchorElement>, postulacionId: string) {
    if (!esClicSimple(e)) return;
    e.preventDefault();
    abiertaDesdeLaLista.current = postulacionId;
    // En el teléfono, tocar otra fila antes de que abra la primera la reemplaza: detrás queda la lista, y
    // «Cerrar» vuelve a ella y no a la ficha de otra persona.
    const yaIbaAUna = router.latestLocation.pathname !== `/avisos/${id}/postulaciones`;
    // La lista se queda donde estaba: elegir no la sube al principio.
    void navigate({
      to: "/avisos/$id/postulaciones/$postulacion",
      params: { id, postulacion: postulacionId },
      resetScroll: false,
      replace: !ladoALado && yaIbaAUna,
    });
  }

  const cerrar = () => {
    if (abiertaDesdeLaLista.current === elegida) return router.history.back();
    // Se entró directo a la ficha: la lista toma su lugar en el historial.
    void navigate({
      to: "/avisos/$id/postulaciones",
      params: { id },
      resetScroll: false,
      replace: true,
    });
  };

  // La tarjeta que se responde sin abrir su ficha. Al responder pasa a otra etapa, y su botón se va con ella: el foco
  // va a la que ocupó su lugar, sin mover la página, para seguir con la siguiente persona. Si no quedó nadie, a donde
  // está ahora, o a las pestañas (EX-18).
  const [respondiendo, setRespondiendo] = useState<{
    readonly fila: PostulacionEnLista;
    readonly toque: string | null;
  } | null>(null);
  const trasResponder = useRef<PostulacionEnLista | null>(null);
  /** Quién ocupará su lugar, y el botón que se tocó: si se arrepiente, el foco vuelve a él. */
  const alTocarla = useRef<{ vecina: string | null; boton: Element | null } | null>(null);
  useEffect(() => {
    const tras = trasResponder.current;
    if (!lista || respondiendo || !tras || document.activeElement !== document.body) return;
    const suTitulo = (de: string | null) =>
      de && document.querySelector<HTMLElement>(`main a[href="${direccionDeLaFicha(id, de)}"]`);
    const { vecina = null, boton = null } = alTocarla.current ?? {};
    const seMovio = filasCargadas(lista).find((p) => p.id === tras.id)?.etapa !== tras.etapa;
    const siguiente = seMovio ? suTitulo(vecina) : boton?.isConnected ? boton : null;
    if (siguiente instanceof HTMLElement) siguiente.focus({ preventScroll: true });
    else
      (
        suTitulo(tras.id) ||
        document.querySelector<HTMLElement>('main [role="tab"][aria-selected="true"]')
      )?.focus();
    trasResponder.current = null;
  }, [lista, respondiendo, id]);

  const laLista = useMemo(
    () => ({ anotar, releer: () => void traer(), enPanel }),
    [anotar, traer, enPanel],
  );

  const vacia = lista !== null && nadiePostulo(lista) && !hayFicha;
  const deLasFilas: DeLasFilas = {
    aviso: datos.aviso,
    publicadas,
    elegida,
    alTocar,
    alResponder: (fila, toque) => {
      trasResponder.current = null;
      // Con las de todas las etapas juntas, la tarjeta se queda en su sitio: ahí no hay vecina que valga.
      const suEtapa =
        enColumnas || vista === fila.etapa
          ? (grupos?.find((g) => g.etapa === fila.etapa)?.filas ?? []).filter((f) => !f.esSuya)
          : [];
      const i = suEtapa.findIndex((f) => f.id === fila.id);
      alTocarla.current = {
        vecina: (suEtapa[i + 1] ?? suEtapa[i - 1])?.id ?? null,
        boton: document.activeElement,
      };
      setRespondiendo({ fila, toque });
    },
    enviando: respondiendo && { id: respondiendo.fila.id, toque: respondiendo.toque },
  };
  const grupos = lista?.etapas ? etapasALaVista(lista.etapas) : null;
  const enColumnas = ladoALado && forma === "columnas" && grupos !== null;
  // Cerradas puede quedarse sin nadie mientras se mira: se vuelve a todas.
  const vista = pestana === TODAS || grupos?.some((e) => e.etapa === pestana) ? pestana : TODAS;
  const pagina = lista && deLaPestana(lista, vista);
  // Las columnas no piden las de todas juntas: al pasar a la lista, o al angostar la ventana, se piden.
  const faltanTodas = lista !== null && lista.todas === null && !enColumnas;
  useEffect(() => {
    if (faltanTodas) void traer();
  }, [faltanTodas, traer]);

  function elegirForma(nueva: FormaDeVer) {
    recordarVista(nueva);
    setForma(nueva);
    // La ficha que iba al lado se cierra: en las columnas va en su panel, y mudarla la abriría otra vez.
    // Sin volver atrás: detrás puede estar la ficha de otra persona, y se abriría.
    if (enColumna)
      void navigate({
        to: "/avisos/$id/postulaciones",
        params: { id },
        resetScroll: false,
        replace: true,
      });
  }

  const hayOtroAviso = datos.avisos.some((a) => a.id !== datos.aviso.id);
  const seElige = ladoALado && grupos !== null && !fallo && !vacia && !yendoA;

  /** «Ver más» de una pestaña, y por qué no llegó. */
  const pie = (p: Pestana, siguiente: string | null) => (
    <>
      {error?.en === p ? <AvisoDeError>{error.dice}</AvisoDeError> : null}
      {siguiente ? (
        <FilaDeBotones>
          <Boton
            intent="secundario"
            cargando={releyendo || cargando.includes(p)}
            onClick={() => void mas(p, siguiente)}
          >
            {texto("talento.postulantes.mas")}
          </Boton>
        </FilaDeBotones>
      ) : null}
    </>
  );
  const nadieEn = (p: Pestana) => (
    <Parrafo tono="suave">
      {texto(
        p === "nuevos" ? "talento.postulantes.sin_nuevos" : "talento.postulantes.nadie_en_la_etapa",
      )}
    </Parrafo>
  );
  // Si no se pudieron pedir, ya lo dice el error de arriba, con su botón.
  const filasALaVista =
    pagina === null && errorDeLaLista && !enColumna ? null : (
      <ListaYDetalle
        nombreDeLaLista={texto("talento.postulantes.titulo")}
        lista={
          pagina === null ? (
            <Cargando />
          ) : pagina.filas.length > 0 && !ladoALado ? (
            <ListaDeFilas
              forma="tarjetas"
              nombre={texto(NOMBRE_DE_LA_ETAPA[vista])}
              filas={pagina.filas.map((p) => tarjetaDe(p, deLasFilas, vista === TODAS))}
            />
          ) : pagina.filas.length > 0 ? (
            <Tabla
              filasEnAngosto
              nombre={texto("talento.postulantes.titulo")}
              columnas={columnas()}
              filas={pagina.filas.map((p) => filaDe(p, deLasFilas))}
            />
          ) : (
            nadieEn(vista)
          )
        }
        pie={pie(vista, pagina?.siguiente ?? null)}
        nombreDelDetalle={texto("talento.postulantes.elegida")}
        detalle={enColumna ? <Outlet /> : null}
        claveDelDetalle={elegida}
        detalleEnPiezas
        listaAncha
        sinElegir={texto("talento.postulantes.elija")}
        iconoSinElegir={<IconoUsuario />}
      />
    );

  return (
    <LaLista value={laLista}>
      <EncabezadoDelAviso
        aviso={datos.aviso}
        // La ficha en columna, ya en una pantalla angosta, tapa la lista: se vuelve a ella desde aquí.
        volver={
          enColumna && !ladoALado
            ? { texto: texto("talento.postulante.volver"), href: `/avisos/${id}/postulaciones` }
            : { texto: texto("talento.postulantes.a_mis_avisos"), href: "/avisos" }
        }
      />
      {/* Qué se ve y cómo: en la computadora, en una sola fila. */}
      {hayOtroAviso || seElige ? (
        <FilaDeBotones>
          <CambiarDeAviso
            aviso={datos.aviso}
            yendoA={yendoA}
            esperan={lista?.etapas?.find((e) => e.etapa === "nuevos")?.cuantas ?? null}
            conFoco={vieneDelSelector.current}
            alCambiar={(otro) => {
              vieneDelSelector.current = true;
              void navigate({
                to: "/avisos/$id/postulaciones",
                params: { id: otro },
                resetScroll: false,
              });
            }}
          />
          {seElige ? (
            <Eleccion
              forma="pildoras"
              leyenda={texto("talento.postulantes.como_ver")}
              name="forma"
              elegida={forma}
              alElegir={(v) => esVista(v) && elegirForma(v)}
              opciones={VISTAS.map((v) => ({ valor: v, texto: texto(NOMBRE_DE_LA_VISTA[v]) }))}
            />
          ) : null}
        </FilaDeBotones>
      ) : null}
      {/* Sin permiso de revisar en ese local se dice aquí; con una ficha abierta lo dice ella. */}
      {yendoA ? (
        <Cargando />
      ) : fallo ? (
        <AvisoDeError>{textoDelFallo(fallo)}</AvisoDeError>
      ) : vacia ? (
        <Tarjeta>
          <Parrafo>{texto("talento.postulantes.vacio")}</Parrafo>
        </Tarjeta>
      ) : lista ? (
        // Una sola nota: que el nombre sale al abrirla y, mientras quede alguna sin abrir, que abrirla cuenta
        // para el tope; se dice antes de abrir (RF-TAL-10).
        <Parrafo tono="suave" icono={<IconoCandado />}>
          {[
            texto("talento.postulantes.texto"),
            filasCargadas(lista).some((p) => !p.vistaPrimeraEn && !p.esSuya)
              ? texto("talento.postulantes.gasta")
              : "",
          ]
            .join(" ")
            .trim()}
        </Parrafo>
      ) : !errorDeLaLista && !hayFicha ? (
        <Cargando />
      ) : null}
      {/* Si no se pudo volver a leer, se dice también encima de las filas que ya había. */}
      {errorDeLaLista ? (
        <>
          <AvisoDeError>{errorDeLaLista}</AvisoDeError>
          <Boton intent="secundario" ancho="completo" onClick={() => void traer()}>
            {texto("talento.error.reintentar")}
          </Boton>
        </>
      ) : null}
      {yendoA ? null : fallo || vacia || !lista ? (
        // Sin lista que mostrar al lado, la ficha que se abrió por su dirección va sola.
        enColumna ? (
          <Pila>
            <Outlet />
          </Pila>
        ) : null
      ) : enColumnas ? (
        <Tablero
          nombre={texto("talento.postulantes.por_etapa")}
          columnas={grupos.map((e) => ({
            clave: e.etapa,
            titulo: texto(NOMBRE_DE_LA_ETAPA[e.etapa]),
            tono: TONO_DE_LA_ETAPA[e.etapa],
            icono: ICONO_DE_LA_ETAPA[e.etapa],
            cuenta: numero(e.cuantas),
            contenido: (
              <>
                {e.filas.length > 0 ? (
                  <ListaDeFilas
                    forma="tarjetas"
                    nombre={texto(NOMBRE_DE_LA_ETAPA[e.etapa])}
                    filas={e.filas.map((p) => tarjetaDe(p, deLasFilas, false))}
                  />
                ) : (
                  nadieEn(e.etapa)
                )}
                {pie(e.etapa, e.siguiente)}
              </>
            ),
          }))}
        />
      ) : grupos ? (
        <Pestanas
          nombre={texto("talento.postulantes.etapas")}
          pestanas={[
            ...(ladoALado ? [pestanaDe(TODAS, cuantasSon(lista) ?? 0)] : []),
            ...grupos.map((e) => pestanaDe(e.etapa, e.cuantas)),
            ...(ladoALado ? [] : [pestanaDe(TODAS, cuantasSon(lista) ?? 0)]),
          ]}
          elegida={vista}
          alElegir={setPestana}
        >
          {filasALaVista}
        </Pestanas>
      ) : (
        // Un servidor de antes de R41 no sabe las etapas: la lista de siempre.
        filasALaVista
      )}
      {respondiendo && lista ? (
        <ResponderDesdeLaTarjeta
          key={respondiendo.fila.id}
          fila={respondiendo.fila}
          toque={respondiendo.toque}
          nombre={quienEs(respondiendo.fila)}
          etapa={filasCargadas(lista).find((p) => p.id === respondiendo.fila.id)?.etapa}
          // Con su ficha al lado, se lee también la ficha: seguiría ofreciendo las respuestas de antes.
          releer={
            respondiendo.fila.id === elegida ? () => router.invalidate({ sync: true }) : traer
          }
          alCerrar={() => {
            trasResponder.current = respondiendo.fila;
            setRespondiendo(null);
          }}
        />
      ) : null}
      {/* En el teléfono no hay lado: la ficha va en un panel encima de la lista. */}
      <PanelLateral
        abierto={enPanel}
        titulo={texto("talento.postulantes.ficha")}
        cerrar={texto("talento.postulantes.cerrar_ficha")}
        alCerrar={cerrar}
      >
        <Outlet />
      </PanelLateral>
    </LaLista>
  );
}

/** Los avisos que todavía se pueden cerrar. */
const SE_CIERRA: ReadonlySet<Aviso["situacion"]> = new Set(["publicado", "pausado"]);

/**
 * La pantalla es de un aviso y su título es el puesto, como en la maqueta (RF-TAL-49); en la pestaña del navegador se
 * llama como su fila del menú (EX-22). «Cerrar aviso» lleva a la página del aviso, que es donde se cierra. Compartir
 * no dice nada de nadie: el puesto y la dirección pública.
 */
function EncabezadoDelAviso({
  aviso,
  volver,
}: {
  aviso: Aviso;
  volver: { texto: string; href: string };
}) {
  const permisos = useDelMarco()?.permisos;
  // Se ofrece solo a quien puede: el que solo revisa llegaría a una página sin ese botón.
  const cierra = permisos ? puede(permisos, PUBLICAR_AVISOS, aviso.establecimientoId) : false;
  const [primera, ...otras] = aviso.opciones;
  const sueldo = primera ? sueldoYUnidad(primera) : null;
  const mas =
    otras.length === 0
      ? null
      : otras.length === 1
        ? texto("talento.publico.opciones_mas.una")
        : texto("talento.publico.opciones_mas.varias", { n: numero(otras.length) });
  const mensaje = texto("talento.postulantes.compartir_mensaje", {
    puesto: aviso.puesto,
    direccion: `${window.location.origin}/trabajos/${aviso.id}`,
  });
  return (
    <div data-pagina={texto("talento.postulantes.titulo")}>
      <Encabezado
        titulo={aviso.puesto}
        firmado
        dato={sueldo ? sueldo.monto : undefined}
        bajada={[sueldo?.unidad, mas].filter(Boolean).join(" ") || undefined}
        volver={volver}
        acciones={
          SE_CIERRA.has(aviso.situacion) ? (
            <>
              {aviso.situacion === "publicado" ? (
                <BotonEnlace
                  intent="contorno"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
                >
                  {texto("talento.postulantes.compartir")}
                </BotonEnlace>
              ) : null}
              {cierra ? (
                <Enlace href={`/avisos/${aviso.id}`}>
                  {texto("talento.postulantes.cerrar_aviso")}
                </Enlace>
              ) : null}
            </>
          ) : null
        }
      />
    </div>
  );
}

/** Otro aviso es otra lista, y otra cuenta también: ni un nombre pasa de una a otra (RF-TAL-10). */
export function Postulantes() {
  const { id } = laRutaDeLaLista.useParams();
  const vieneDelSelector = useRef(false);
  return <Lista key={`${useCuentaQueMira()} ${id}`} vieneDelSelector={vieneDelSelector} />;
}

/** Cada postulación, y cada cuenta que mira, empieza de cero: ni lo marcado ni un celular pasan a otra. */
export function Ficha() {
  const { postulacion: id } = laRutaDeLaFicha.useParams();
  return <Detalle key={`${useCuentaQueMira()} ${id}`} />;
}

function Detalle() {
  const datos = laRutaDeLaFicha.useLoaderData();
  if (!datos.leida) return <AvisoDeError>{textoDelFallo(datos.fallo)}</AvisoDeError>;
  return <LaFicha datos={datos} />;
}

/** La ficha de una postulación abierta: quién es, qué responderle, sus datos, la conversación y lo que pasó. */
function LaFicha({ datos }: { datos: FichaAbierta }) {
  const { puesto } = laRutaDeLaLista.useLoaderData().aviso;
  const { anotar, releer, enPanel } = useContext(LaLista);
  const avisar = useMensajePasajero();
  // Si se pasó a otra ficha, o se cerró esta, mientras su respuesta viajaba.
  const sigueAbierta = useRef(true);
  useEffect(() => {
    sigueAbierta.current = true;
    return () => {
      sigueAbierta.current = false;
    };
  }, []);
  const router = useRouter();
  const ladoALado = useLadoALado();
  const [abiertaPor] = useState(() => quienMira(router));
  // En qué va ahora, si se volvió a leer después de abrirla; null, si se hizo algo y no se pudo volver a leer.
  const [alDia, setAlDia] = useState<{
    readonly de: typeof datos;
    readonly seguimiento: Seguimiento | null;
  } | null>(null);
  const deAhora = alDia?.de === datos ? alDia : null;
  const turno = useRef(0);
  // La fila dice lo mismo que la ficha: que ya se abrió, en qué va y su entrevista.
  const abierta = datos.leida;
  const loSeguido = deAhora ? deAhora.seguimiento : datos.seguimiento;
  useEffect(() => {
    const e = loSeguido?.entrevista;
    anotar({
      id: abierta.id,
      situacion: loSeguido?.situacion ?? abierta.situacion,
      abiertaEn: new Date().toISOString(),
      entrevista: loSeguido ? (e && e.situacion !== "olvidada" ? e : null) : undefined,
      nombre: abierta.copia?.nombre ?? null,
      pasos: loSeguido?.pasos ?? abierta.pasos,
      distrito: abierta.copia?.distrito ?? null,
      experiencia: abierta.copia?.aniosDeExperiencia ?? null,
    });
  }, [abierta, loSeguido, anotar]);

  const p = datos.leida;
  const { cat, falloDelSeguimiento, mensajes } = datos;
  const seguimiento = loSeguido;
  const enMeInteresa = (seguimiento?.situacion ?? p.situacion) === "me_interesa";
  /** Si mira la misma cuenta que abrió la ficha. Sin saberlo, no. */
  function sigueSiendoQuien(): boolean {
    const ahora = quienMira(router);
    return ahora !== null && ahora === abiertaPor;
  }

  /** Lo que llega con la ficha ya cerrada: la lista se pone al día y un fallo se dice en el marco, con a quién era. */
  function siSeCerro(clave: string | null, motivo: string): boolean {
    if (sigueAbierta.current) return false;
    // A otra cuenta no se le dice el nombre de quien postuló a la primera (RF-TAL-10).
    if (!sigueSiendoQuien()) return true;
    releer();
    if (clave)
      avisar({
        texto: texto(clave, { nombre: p.copia?.nombre ?? frase(TARJETA, p.enviadaEn), motivo }),
      });
    return true;
  }

  async function ponerAlDia(): Promise<Respuesta<Seguimiento>> {
    const mio = ++turno.current;
    const r = await leerSeguimiento(p.id);
    // Otra lectura salió después: la suya es la de ahora.
    if (!r.ok || !sigueAbierta.current || mio !== turno.current) return r;
    // Otra persona del equipo respondió: cambian también los toques y los mensajes.
    if (r.datos.situacion !== p.situacion) await router.invalidate({ sync: true });
    else setAlDia({ de: datos, seguimiento: r.datos });
    return r;
  }

  const { pasos, respuestas, confirmacion, error, respondida } = useRespuestas({
    id: p.id,
    situacion: p.situacion,
    version: p.version,
    pasos: p.pasos,
    motivos: p.motivos,
    seguimiento,
    // En el panel tampoco va el principal: el ámbar es de la página (R12, decisión 9).
    sinPrincipal: enPanel,
    siCambio: texto("talento.errores.postulacion_cambio"),
    ponerAlDia,
    siSeCerro,
    cambioLaCuenta: () => !sigueAbierta.current && !sigueSiendoQuien(),
    // Se vuelve a leer la postulación: releerla hoy no gasta otra lectura. Sin `sync`, el enrutador
    // vuelve a leer por detrás y la espera termina antes.
    alResponder: () => router.invalidate({ sync: true }),
    alNoEstar: releer,
    releer: () => router.invalidate({ sync: true }),
  });

  // Lo que se puede hacer, junto, como en la maqueta: invitar primero y las respuestas al lado.
  const acciones = (invitar: ReactNode) =>
    pasos.length === 0 && !invitar ? (
      error ? (
        <AvisoDeError>{error}</AvisoDeError>
      ) : null
    ) : (
      <Tarjeta titulo={texto("talento.postulante.responder")}>{respuestas(invitar)}</Tarjeta>
    );

  const copia = p.copia;
  return (
    <>
      {copia?.nombre ? (
        <QuienEs copia={copia} comoTitulo>
          <Parrafo tono="suave">{frase(TARJETA, p.enviadaEn)}</Parrafo>
        </QuienEs>
      ) : (
        <Titulo nivel={2}>{frase(TARJETA, p.enviadaEn)}</Titulo>
      )}
      {/* En la computadora ya lo dice la página, encima de la lista (EX-31). */}
      {ladoALado && !enPanel ? null : <Parrafo>{puesto}</Parrafo>}
      <Pastilla tono={TONO[p.situacion]}>{texto(PARA_EL_NEGOCIO[p.situacion])}</Pastilla>
      {p.cumpleLaEdad ? null : (
        <AvisoFijo tono="aviso">{texto("talento.postulante.no_cumple_edad")}</AvisoFijo>
      )}
      <Anuncio conFoco>
        {respondida ? <Parrafo>{texto("talento.postulante.respondida")}</Parrafo> : null}
      </Anuncio>
      {deAhora?.seguimiento === null ? (
        <Anuncio conFoco>
          <Parrafo>{texto("talento.entrevista_negocio.hecho_sin_ver")}</Parrafo>
        </Anuncio>
      ) : null}
      {falloDelSeguimiento && !deAhora ? (
        <AvisoDeError>{textoDelFallo(falloDelSeguimiento)}</AvisoDeError>
      ) : null}
      {/* También sin saber en qué va: si llega después, lo elegido en las respuestas no se pierde. */}
      <EntrevistaDeLaPostulacion
        acciones={acciones}
        postulacion={p.id}
        nombre={copia?.nombre ?? null}
        entrevista={seguimiento?.entrevista ?? null}
        primeraEntrevista={seguimiento?.primeraEntrevista ?? false}
        enLocal={seguimiento?.enLocal ?? { permitido: false, motivo: null }}
        ponerAlDia={ponerAlDia}
        siSeCerro={siSeCerro}
        sinVerlo={() => setAlDia({ de: datos, seguimiento: null })}
        sePuedeInvitar={
          seguimiento !== null &&
          enMeInteresa &&
          (seguimiento.entrevista === null || seguimiento.entrevista.situacion === "realizada")
        }
      />
      <Tarjeta>
        {copia ? (
          <LoQueCuenta copia={copia} cat={cat} enviada />
        ) : (
          <Parrafo tono="suave">{texto("talento.postulante.sin_datos")}</Parrafo>
        )}
      </Tarjeta>
      {enMeInteresa && mensajes ? (
        <Tarjeta titulo={texto("talento.conversacion.titulo_negocio")}>
          <ConversacionDeLaPostulacion
            ruta={RUTA_DE_LOS_MENSAJES.negocio(p.id)}
            lado="negocio"
            inicial={mensajes}
            nombre={texto("talento.conversacion.titulo_negocio")}
            escribible
          />
        </Tarjeta>
      ) : null}
      {seguimiento && seguimiento.eventos.length > 0 ? (
        <Tarjeta titulo={texto("talento.mis_postulaciones.que_paso")}>
          <LineaDeTiempo
            nombre={texto("talento.mis_postulaciones.que_paso")}
            pasos={seguimiento.eventos.map((ev) => ({
              titulo: texto(pasoDeLaLinea(ev, "negocio")),
              detalle: dia(ev.ocurridoEn),
            }))}
          />
        </Tarjeta>
      ) : null}
      {confirmacion}
    </>
  );
}

/** La dirección de antes que no se pudo abrir: sin lecturas hoy, sin permiso o con el aviso retirado. */
export function SinAbrir() {
  const fallo: Fallo = laRutaDeAntes.useLoaderData();
  return (
    <>
      <Titulo>{texto("talento.postulantes.titulo")}</Titulo>
      <AvisoDeError>{textoDelFallo(fallo)}</AvisoDeError>
      <EnlaceALaPagina to="/avisos">{texto("talento.avisos.titulo")}</EnlaceALaPagina>
    </>
  );
}
