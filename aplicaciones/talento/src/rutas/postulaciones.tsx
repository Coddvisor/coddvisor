// Quienes postulan a un aviso del negocio (RF-TAL-10 y 12). La lista no trae
// datos personales y verla no gasta lecturas; abrir una sí, y la pantalla lo
// dice antes. Abierta, se responde con los toques que da el servidor (hoy «Me
// interesa», «Para la próxima» o «Esta vez no», con un motivo de la lista).
//
// La lista es la ruta madre y la ficha su hija (R12, decisión 8): abrir una ficha no pide la lista otra vez.
// La ficha nunca se pide antes de tocarla, porque pedirla gasta una lectura (RF-TAL-10).
//
// Desde R4 (RF-TAL-11, 13 y 14): cada fila dice su entrevista; abierta, la
// postulación trae su entrevista (invitar, cancelar, ver el celular), la
// conversación con la persona y lo que pasó, sin gastar otra lectura.
import type {
  Aviso,
  Catalogos,
  FichaPublica,
  PostulacionEnLista,
  PostulacionesDelAviso,
  PostulacionLeida,
  Respondida,
  Seguimiento,
} from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  Anuncio,
  AvisoDeError,
  AvisoFijo,
  Boton,
  Confirmacion,
  ConIniciales,
  Eleccion,
  Encabezado,
  esClicSimple,
  FilaDeBotones,
  type FilaDeTabla,
  Formulario,
  hayLadoALado,
  IconoCandado,
  IconoUsuario,
  LineaDeTiempo,
  ListaDeDatos,
  ListaYDetalle,
  Pagina,
  PanelLateral,
  Parrafo,
  Pastilla,
  Pila,
  Tabla,
  Tarjeta,
  Titulo,
  useLadoALado,
  useMensajePasajero,
} from "@coddvisor/ui-web";
import {
  createRoute,
  notFound,
  Outlet,
  redirect,
  useChildMatches,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import {
  createContext,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { quienMira } from "../al-volver.ts";
import { catalogos, nombre } from "../catalogos.ts";
import { olvidarOperacion, operar, pedir, quedoSinSaberse, type Respuesta } from "../cliente.ts";
import {
  ConversacionDeLaPostulacion,
  type PrimeraPagina,
  primeraPagina as primerosMensajes,
} from "../conversacion.tsx";
import { useCuentaQueMira } from "../cuenta-que-mira.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { EntrevistaDeLaPostulacion } from "../entrevista-del-negocio.tsx";
import { Cargando } from "../estados.tsx";
import { type Fallo, textoDelFallo } from "../fallo.ts";
import { dia, frase, lista } from "../formato.ts";
import { misPermisos } from "../negocio.ts";
import { resumenDeOpcion } from "../opciones.ts";
import {
  filaAnotada,
  type LoAnotado,
  leerHasta,
  PARA_EL_NEGOCIO,
  pasoDeLaLinea,
  TONO,
  TOQUES,
} from "../postulaciones.ts";
import { raiz } from "./raiz.tsx";

/**
 * Lo que el negocio no puede arreglar desde aquí: a entrar; o, con un 404, si
 * la cuenta ya no es parte del negocio, «Ya no tiene acceso a este negocio»
 * (RF-TAL-18), y si lo es, que no existe.
 */
async function aOtraPagina(r: Respuesta<unknown> & { ok: false }): Promise<void> {
  if (r.estado === 401 || r.clave === "talento.errores.sin_sesion")
    throw redirect({ to: "/entrar" });
  if (r.estado === 404) {
    await misPermisos();
    throw notFound();
  }
}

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
const A_LAS = {
  hoy: "talento.postulantes.a_las",
  ayer: "talento.postulantes.a_las",
  otro: "talento.postulantes.a_las",
} as const;
const ABIERTA = {
  hoy: "talento.postulantes.abierta_hoy",
  ayer: "talento.postulantes.abierta_ayer",
  otro: "talento.postulantes.abierta",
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

const rutaDeLaLista = (aviso: string, cursor?: string) =>
  `/api/talento/negocio/avisos/${aviso}/postulaciones${
    cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""
  }`;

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
];

/** Cuándo se abrió por primera vez, o que nadie la abrió. De la suya no se dice (CV093): la raya (EX-19). */
function abiertaDe(p: PostulacionEnLista): string {
  if (p.esSuya) return texto("formato.dato.falta");
  if (p.vistaPrimeraEn) return frase(ABIERTA, p.vistaPrimeraEn);
  return texto("talento.postulantes.sin_abrir");
}

/** Una fila: lo que la lista trae, sin datos personales y sin gastar lecturas. */
function filaDe(
  p: PostulacionEnLista,
  aviso: Aviso,
  publicadas: FichaPublica["opciones"],
  elegida: string | undefined,
  alTocar: (e: MouseEvent<HTMLAnchorElement>, id: string) => void,
): FilaDeTabla {
  // Solo por su identificador, que lo dice la ficha pública: el aviso pudo cambiar después, y una fila nunca
  // dice un sueldo al que la persona no postuló.
  const opcion = publicadas.find((o) => o.id === p.opcionId);
  const resumen = opcion ? resumenDeOpcion(opcion) : "";
  return {
    id: p.id,
    detalles: [frase(A_LAS, p.enviadaEn), ...(resumen ? [resumen] : [])],
    celdas: {
      postulacion: frase(TARJETA, p.enviadaEn),
      va: (
        <Pila>
          <Pastilla tono={TONO_EN_LA_LISTA[p.situacion]} forma="texto">
            {texto(PARA_EL_NEGOCIO[p.situacion])}
          </Pastilla>
          <EntrevistaDeLaFila p={p} />
          {p.esSuya ? (
            <Pastilla tono="cerrado" forma="texto">
              {texto("talento.postulantes.es_suya")}
            </Pastilla>
          ) : null}
        </Pila>
      ),
      abierta: abiertaDe(p),
    },
    // La que postuló antes de sumarse al negocio: no la lee ni la toca (CV093).
    ...(p.esSuya
      ? { nota: texto("talento.postulantes.es_suya_texto") }
      : {
          href: direccionDeLaFicha(aviso.id, p.id),
          elegida: p.id === elegida,
          alTocar: (e: MouseEvent<HTMLAnchorElement>) => alTocar(e, p.id),
        }),
  };
}

/** Lo que la pantalla muestra de la lista: su primera página, o por qué no se puede ver. */
interface LoLeido {
  readonly pagina: PostulacionesDelAviso | null;
  readonly fallo: Fallo | null;
  /** Las opciones con su identificador, para decir a cuál postuló cada quien. */
  readonly publicadas: FichaPublica["opciones"];
}

interface DeLaPortada {
  readonly puesto: string;
  readonly volver: { readonly texto: string; readonly href: string };
}

function Lista({ portada }: { portada: (datos: DeLaPortada) => ReactNode }) {
  const datos = postulacionesDelAviso.useLoaderData();
  const { id } = postulacionesDelAviso.useParams();
  const router = useRouter();
  const navigate = useNavigate();
  const ladoALado = useLadoALado();
  const elegida = useChildMatches({
    select: (hijos) => (hijos[0]?.params as { postulacion?: string } | undefined)?.postulacion,
  });
  const hayFicha = elegida !== undefined;
  // Panel o columna se decide al abrir la ficha y no cambia mientras siga abierta: si cambiara al girar el
  // teléfono, la ficha se armaría de nuevo y se perdería lo escrito en ella.
  const [abierta, setAbierta] = useState({ ficha: elegida, enPanel: !ladoALado });
  if (abierta.ficha !== elegida) setAbierta({ ficha: elegida, enPanel: !ladoALado });
  const enPanel = hayFicha && abierta.enPanel;
  const enColumna = hayFicha && !abierta.enPanel;
  // Quien entró directo a una ficha no pidió la lista: se pide cuando se va a ver. La pide la pantalla y no
  // el enrutador, porque volver a correr la ruta abriría otra vez la ficha y anotaría un acceso que nadie
  // pidió (RF-TAL-10).
  const [traida, setTraida] = useState<(LoLeido & { para: typeof datos }) | null>(null);
  const [pidiendo, setPidiendo] = useState<typeof datos | null>(null);
  const leido: LoLeido | null = traida?.para === datos ? traida : datos.pedida ? datos : null;
  const faltaLaLista = !leido && pidiendo !== datos && (ladoALado || !hayFicha);
  const [errorDeLaLista, setErrorDeLaLista] = useState<string | null>(null);
  const vigente = useRef(datos);
  useEffect(() => {
    vigente.current = datos;
  }, [datos]);
  const traer = useCallback(async () => {
    setPidiendo(datos);
    setErrorDeLaLista(null);
    const pagina = await pedir<PostulacionesDelAviso>(rutaDeLaLista(id));
    const publicadas = pagina.ok ? await opcionesPublicadas(datos.aviso) : [];
    // Una respuesta atrasada no pisa a la de ahora.
    if (vigente.current !== datos) return;
    if (pagina.ok) return setTraida({ para: datos, pagina: pagina.datos, fallo: null, publicadas });
    if (pagina.estado === 401) return void (await router.navigate({ to: "/entrar" }));
    // «Ya no tiene acceso» o «no existe» lo dice la ruta, como cuando pide la lista ella (RF-TAL-18).
    if (pagina.estado === 404) return void (await router.invalidate());
    if (pagina.estado === 403)
      return setTraida({ para: datos, pagina: null, fallo: pagina, publicadas });
    setErrorDeLaLista(texto(pagina.clave));
  }, [datos, id, router]);
  useEffect(() => {
    if (faltaLaLista) void traer();
  }, [faltaLaLista, traer]);

  const [filas, setFilas] = useState(leido?.pagina?.postulaciones ?? null);
  const [siguiente, setSiguiente] = useState(leido?.pagina?.siguiente ?? null);
  const [publicadas, setPublicadas] = useState(leido?.publicadas ?? []);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fallo = leido?.fallo ?? null;

  // Si la lista se lee otra vez, se lee hasta donde estaba cargada con «Ver más» (leerHasta). Cada lectura
  // lleva su turno: lo que llega de una anterior se descarta.
  const turno = useRef(0);
  const mostrada = useRef(leido);
  const cuantas = useRef(0);
  useEffect(() => {
    cuantas.current = filas?.length ?? 0;
  }, [filas]);
  useEffect(() => {
    if (!leido?.pagina || mostrada.current === leido) return;
    mostrada.current = leido;
    turno.current += 1;
    const mio = turno.current;
    const { postulaciones, siguiente: sigue } = leido.pagina;
    setCargando(true);
    void leerHasta({ filas: postulaciones, siguiente: sigue }, cuantas.current, async (cursor) => {
      const r = await pedir<PostulacionesDelAviso>(rutaDeLaLista(id, cursor));
      return r.ok ? { filas: r.datos.postulaciones, siguiente: r.datos.siguiente } : null;
    }).then((todo) => {
      if (turno.current !== mio) return;
      setFilas([...todo.filas]);
      setSiguiente(todo.siguiente);
      setPublicadas(leido.publicadas);
      setCargando(false);
    });
  }, [leido, id]);

  const anotar = useCallback((anotado: LoAnotado) => {
    setFilas((f) => f?.map((p) => filaAnotada(p, anotado)) ?? null);
  }, []);

  async function mas() {
    if (!siguiente || cargando) return;
    const mio = turno.current;
    setCargando(true);
    setError(null);
    const r = await pedir<PostulacionesDelAviso>(rutaDeLaLista(id, siguiente));
    // La lista se está leyendo otra vez: esta página era de la anterior.
    if (turno.current !== mio) return;
    setCargando(false);
    if (!r.ok) return setError(texto(r.clave));
    setFilas((f) => [...(f ?? []), ...r.datos.postulaciones]);
    setSiguiente(r.datos.siguiente);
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

  const laLista = useMemo(
    () => ({ anotar, releer: () => void traer(), enPanel }),
    [anotar, traer, enPanel],
  );

  const vacia = filas?.length === 0 && !hayFicha;
  return (
    <LaLista value={laLista}>
      {portada({
        puesto: datos.aviso.puesto,
        // La ficha en columna, ya en una pantalla angosta, tapa la lista: se vuelve a ella desde aquí.
        volver:
          enColumna && !ladoALado
            ? { texto: texto("talento.postulante.volver"), href: `/avisos/${id}/postulaciones` }
            : { texto: texto("talento.postulantes.volver"), href: `/avisos/${id}` },
      })}
      <Pagina ancho="comun">
        {/* Sin permiso de revisar en ese local se dice aquí; con una ficha abierta lo dice ella. */}
        {fallo ? (
          <AvisoDeError>{textoDelFallo(fallo)}</AvisoDeError>
        ) : vacia ? (
          <Tarjeta>
            <Parrafo>{texto("talento.postulantes.vacio")}</Parrafo>
          </Tarjeta>
        ) : filas ? (
          <>
            {/* Una sola nota: que aquí no hay datos personales y, mientras quede alguna sin abrir, que
              abrirla cuenta para el tope; se dice antes de abrir (RF-TAL-10). */}
            <Parrafo tono="suave" icono={<IconoCandado />}>
              {[
                texto("talento.postulantes.texto"),
                filas.some((p) => !p.vistaPrimeraEn && !p.esSuya)
                  ? texto("talento.postulantes.gasta")
                  : "",
              ]
                .join(" ")
                .trim()}
            </Parrafo>
          </>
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
        {fallo || vacia || !filas ? (
          // Sin lista que mostrar al lado, la ficha que se abrió por su dirección va sola.
          enColumna ? (
            <Pila>
              <Outlet />
            </Pila>
          ) : null
        ) : (
          <ListaYDetalle
            nombreDeLaLista={texto("talento.postulantes.titulo")}
            lista={
              <Tabla
                filasEnAngosto
                nombre={texto("talento.postulantes.titulo")}
                columnas={columnas()}
                filas={filas.map((p) => filaDe(p, datos.aviso, publicadas, elegida, alTocar))}
              />
            }
            pie={
              <>
                {error ? <AvisoDeError>{error}</AvisoDeError> : null}
                {siguiente ? (
                  <FilaDeBotones>
                    <Boton intent="secundario" cargando={cargando} onClick={mas}>
                      {texto("talento.postulantes.mas")}
                    </Boton>
                  </FilaDeBotones>
                ) : null}
              </>
            }
            nombreDelDetalle={texto("talento.postulantes.elegida")}
            detalle={enColumna ? <Outlet /> : null}
            claveDelDetalle={elegida}
            detalleEnPiezas
            listaAncha
            sinElegir={texto("talento.postulantes.elija")}
            iconoSinElegir={<IconoUsuario />}
          />
        )}
        {/* En el teléfono no hay lado: la ficha va en un panel encima de la lista. */}
        <PanelLateral
          abierto={enPanel}
          titulo={texto("talento.postulantes.ficha")}
          cerrar={texto("talento.postulantes.cerrar_ficha")}
          alCerrar={cerrar}
        >
          <Outlet />
        </PanelLateral>
      </Pagina>
    </LaLista>
  );
}

/** Otro aviso es otra lista: empieza de nuevo. */
function Postulantes() {
  const { id } = postulacionesDelAviso.useParams();
  return (
    <Lista
      key={id}
      portada={({ puesto, volver }) => (
        <Encabezado
          portada="baja"
          titulo={texto("talento.postulantes.titulo")}
          bajada={puesto}
          volver={volver}
        />
      )}
    />
  );
}

/**
 * Las opciones con su identificador: el aviso del negocio no lo trae, y su ficha pública sí. Solo existe con
 * el aviso publicado: si no, o si no llega, la fila no dice la opción. No cuenta como visita ni gasta lecturas.
 */
async function opcionesPublicadas(aviso: Aviso): Promise<FichaPublica["opciones"]> {
  if (aviso.situacion !== "publicado") return [];
  const r = await pedir<FichaPublica>(`/api/talento/publico/avisos/${aviso.id}`);
  return r.ok ? (r.datos.opciones ?? []) : [];
}

export const postulacionesDelAviso = createRoute({
  getParentRoute: () => raiz,
  path: "/avisos/$id/postulaciones",
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "comun", portada: true },
  loader: async ({
    params,
    location,
  }): Promise<{
    aviso: Aviso;
    pagina: PostulacionesDelAviso | null;
    fallo: Fallo | null;
    /** Si la lista se pidió: con una ficha abierta en el teléfono no se ve, y no se pide. */
    pedida: boolean;
    /** Las opciones con su identificador, para decir a cuál postuló cada quien. */
    publicadas: FichaPublica["opciones"];
  }> => {
    const conLista = hayLadoALado() || /\/postulaciones\/?$/u.test(location.pathname);
    const [aviso, pagina] = await Promise.all([
      pedir<Aviso>(`/api/talento/avisos/${params.id}`),
      conLista ? pedir<PostulacionesDelAviso>(rutaDeLaLista(params.id)) : null,
    ]);
    if (!aviso.ok) {
      await aOtraPagina(aviso);
      if (aviso.estado === 403) throw redirect({ to: "/entrar" });
      throw new Error(aviso.clave);
    }
    const base = { aviso: aviso.datos, publicadas: [] };
    if (!pagina) return { ...base, pagina: null, fallo: null, pedida: false };
    if (pagina.ok)
      return {
        ...base,
        publicadas: await opcionesPublicadas(aviso.datos),
        pagina: pagina.datos,
        fallo: null,
        pedida: true,
      };
    await aOtraPagina(pagina);
    // Sin permiso de revisar en ese local: se dice en la página, no es un error de ella.
    if (pagina.estado === 403) return { ...base, pagina: null, fallo: pagina, pedida: true };
    throw new Error(pagina.clave);
  },
  // Elegir una ficha no pide la lista otra vez ni pierde lo cargado con «Ver más».
  shouldReload: ({ cause }) => cause === "enter",
  component: Postulantes,
});

/** Cada postulación, y cada cuenta que mira, empieza de cero: ni lo marcado ni un celular pasan a otra. */
function Ficha() {
  const { postulacion: id } = postulacion.useParams();
  return <Detalle key={`${useCuentaQueMira()} ${id}`} />;
}

/**
 * La postulación que la dirección de antes acaba de leer: la de ahora no la pide otra vez. Se usa una vez.
 */
let recienLeida: PostulacionLeida | null = null;

/** Abrirla gasta una lectura del día. El op_id se reusa si la red falló, para no gastar dos. */
const leer = (id: string) =>
  operar<PostulacionLeida>(`leer:${id}`, `/api/talento/negocio/postulaciones/${id}/leer`, {});

/**
 * En qué va: su entrevista y lo que pasó. No la abre otra vez: ni gasta una lectura ni anota otro acceso.
 * Leído, ya se sabe si una invitación sin respuesta salió: su número no se usa más.
 */
async function leerSeguimiento(id: string): Promise<Respuesta<Seguimiento>> {
  const r = await pedir<Seguimiento>(`/api/talento/negocio/postulaciones/${id}/seguimiento`, {
    sinCache: true,
  });
  if (r.ok) olvidarOperacion(`invitar:${id}`);
  return r;
}

const rutaDeMensajes = (id: string) => `/api/talento/negocio/postulaciones/${id}/mensajes`;

/** Lo que se está haciendo: qué toque se envía, o a cuál se le está eligiendo motivo. */
type Toque = PostulacionLeida["pasos"][number]["toque"];

/** La dirección de antes que no se pudo abrir: sin lecturas hoy, sin permiso o con el aviso retirado. */
function NoSeAbrio({ fallo }: { fallo: Fallo }) {
  return (
    <>
      <Titulo>{texto("talento.postulantes.titulo")}</Titulo>
      <AvisoDeError>{textoDelFallo(fallo)}</AvisoDeError>
      <EnlaceALaPagina to="/avisos">{texto("talento.avisos.titulo")}</EnlaceALaPagina>
    </>
  );
}

/** La entrevista que una respuesta cancelaría, o null. */
function laVigente(s: Seguimiento | null) {
  const e = s?.entrevista;
  return e && (e.situacion === "propuesta" || e.situacion === "aceptada") ? e : null;
}

/** La entrevista que se vio, como va con la respuesta: si cambió, el servidor no la cancela (RF-TAL-14). */
type Vista = { readonly id: string; readonly version: number } | null;
const comoSeVio = (s: Seguimiento | null): Vista =>
  s?.entrevista ? { id: s.entrevista.id, version: s.entrevista.version } : null;

function Detalle() {
  const datos = postulacion.useLoaderData();
  const { puesto } = postulacionesDelAviso.useLoaderData().aviso;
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
  // La respuesta que se envió y no se supo si llegó: repetida, sale con el mismo número.
  const sinSaberse = useRef<string | null>(null);
  const formularioDelMotivo = useRef<HTMLFormElement>(null);
  const botonDelMotivo = useRef<HTMLButtonElement>(null);
  const [pidiendoMotivo, setPidiendoMotivo] = useState<Toque | null>(null);
  const [faltaMotivo, setFaltaMotivo] = useState(false);
  const [ocupado, setOcupado] = useState<Toque | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [respondida, setRespondida] = useState(false);
  // Una respuesta que cancelaría la entrevista vigente espera aquí a que se confirme.
  // Con la entrevista por la que se preguntó: la ficha puede ponerse al día por debajo.
  const [confirmando, setConfirmando] = useState<{
    toque: Toque;
    motivo: string | null;
    vista: Vista;
  } | null>(null);

  // La fila dice lo mismo que la ficha: que ya se abrió, en qué va y su entrevista.
  const abierta = datos.leida;
  const loSeguido = deAhora ? deAhora.seguimiento : datos.leida ? datos.seguimiento : null;
  useEffect(() => {
    if (!abierta) return;
    const e = loSeguido?.entrevista;
    anotar({
      id: abierta.id,
      situacion: loSeguido?.situacion ?? abierta.situacion,
      abiertaEn: new Date().toISOString(),
      entrevista: loSeguido ? (e && e.situacion !== "olvidada" ? e : null) : undefined,
    });
  }, [abierta, loSeguido, anotar]);

  if (!datos.leida) return <AvisoDeError>{textoDelFallo(datos.fallo)}</AvisoDeError>;
  const p = datos.leida;
  const { cat, falloDelSeguimiento, mensajes } = datos;
  const seguimiento = loSeguido;
  const enMeInteresa = (seguimiento?.situacion ?? p.situacion) === "me_interesa";
  // Qué toques hay y si piden motivo lo dice el servidor, desde el catálogo de
  // pasos y la versión del aviso que aceptó la persona: la pantalla no lo decide.
  const pasos = p.pasos.filter((paso) => TOQUES[paso.toque] !== undefined);
  // Desde Me interesa, toda respuesta cierra lo que se empezó con la persona:
  // ninguna va como la principal, para que no se toque por costumbre. En el panel del teléfono, tampoco:
  // el ámbar es de la página (R12, decisión 9).
  const principal =
    enMeInteresa || enPanel ? undefined : pasos.find((paso) => !paso.requiereMotivo)?.toque;
  // Responder cancela la entrevista vigente (RF-TAL-14): se pregunta antes.
  const entrevistaVigente = laVigente(seguimiento);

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

  async function responder(toque: Toque, motivo: string | null, confirmada?: Vista) {
    setError(null);
    setRespondida(false);
    let vista = confirmada ?? comoSeVio(seguimiento);
    const esta = () => JSON.stringify([toque, motivo, vista]);
    if (enMeInteresa && !confirmada && sinSaberse.current !== esta()) {
      // Otra persona del equipo pudo invitarla después de abrirse esta ficha, y responder cancela esa entrevista.
      setOcupado(toque);
      const ahora = await ponerAlDia();
      setOcupado(null);
      if (ahora.ok) vista = comoSeVio(ahora.datos);
      const freno = !ahora.ok
        ? textoDelFallo(ahora)
        : ahora.datos.situacion !== p.situacion
          ? texto("talento.errores.postulacion_cambio")
          : null;
      const vigente = ahora.ok && laVigente(ahora.datos) !== null;
      // Se cerró mientras se leía: si nada la frena, sale igual; si no, se dice que no salió.
      if (!sigueAbierta.current && !sigueSiendoQuien()) return;
      if (
        (freno || vigente) &&
        siSeCerro(
          "talento.postulante.no_se_envio",
          freno ?? texto("talento.postulante.cancela_entrevista_titulo"),
        )
      )
        return;
      if (freno) return setError(freno);
      if (vigente) return setConfirmando({ toque, motivo, vista });
    }
    setOcupado(toque);
    try {
      const r = await operar<Respondida>(
        `responder:${p.id}`,
        `/api/talento/negocio/postulaciones/${p.id}/toques`,
        { cuerpo: { toque, motivo, version: p.version, entrevista: vista } },
      );
      sinSaberse.current = quedoSinSaberse(r) ? esta() : null;
      if (!r.ok) {
        if (r.clave === "talento.errores.sin_sesion")
          return void (await router.navigate({ to: "/entrar" }));
        if (siSeCerro("talento.postulante.no_se_envio", texto(r.clave))) return;
        setError(texto(r.clave));
        // Ya la respondió alguien más: se lee lo último, y nada sale otra vez con la versión de antes.
        if (r.estado === 409) {
          setConfirmando(null);
          setPidiendoMotivo(null);
          await router.invalidate({ sync: true });
        }
        return;
      }
      // Con otra ficha abierta solo se lee la lista: leer la ruta abriría otra vez la de la otra persona.
      if (siSeCerro(null, "")) return;
      setPidiendoMotivo(null);
      setConfirmando(null);
      setRespondida(true);
      // La situación nueva y los toques que quedan los dice el servidor: se vuelve a
      // leer la postulación (releerla hoy no gasta otra lectura). Hasta que llega,
      // las respuestas esperan: ninguna sale con la versión de antes. Sin `sync`,
      // el enrutador vuelve a leer por detrás y la espera termina antes.
      await router.invalidate({ sync: true });
    } finally {
      setOcupado(null);
    }
  }

  function enviarConMotivo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!pidiendoMotivo) return;
    const form = e.currentTarget;
    const motivo = String(new FormData(form).get("motivo") ?? "");
    setFaltaMotivo(motivo === "");
    if (motivo === "")
      return void requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
    void responder(pidiendoMotivo, motivo);
  }

  // Lo que se puede hacer, junto, como en la maqueta: invitar primero y las respuestas al lado.
  const acciones = (invitar: ReactNode) =>
    pasos.length === 0 && !invitar ? (
      error ? (
        <AvisoDeError>{error}</AvisoDeError>
      ) : null
    ) : (
      <Tarjeta titulo={texto("talento.postulante.responder")}>
        <Parrafo tono="suave">{texto("talento.postulante.responder_texto")}</Parrafo>
        {error ? <AvisoDeError>{error}</AvisoDeError> : null}
        {pidiendoMotivo && pasos.some((paso) => paso.toque === pidiendoMotivo) ? (
          <>
            {/* «Invitar» sigue a la vista: al cancelar una entrevista, el foco vuelve a él. */}
            {invitar ? <FilaDeBotones>{invitar}</FilaDeBotones> : null}
            <Formulario ref={formularioDelMotivo} onSubmit={enviarConMotivo}>
              <Eleccion
                leyenda={texto("talento.postulante.motivo")}
                name="motivo"
                opciones={p.motivos.map((m) => ({ valor: m.codigo, texto: texto(m.clave) }))}
                error={faltaMotivo ? texto("talento.postulante.elija_motivo") : undefined}
              />
              <Boton
                type="submit"
                intent="secundario"
                ancho="completo"
                cargando={ocupado === pidiendoMotivo}
                disabled={ocupado !== null}
              >
                {texto("talento.postulante.enviar_no")}
              </Boton>
              <Boton
                intent="enlace"
                disabled={ocupado !== null}
                onClick={() => {
                  flushSync(() => {
                    setPidiendoMotivo(null);
                    setFaltaMotivo(false);
                  });
                  botonDelMotivo.current?.focus();
                }}
              >
                {texto("talento.postulante.cancelar")}
              </Boton>
            </Formulario>
          </>
        ) : (
          <FilaDeBotones>
            {invitar}
            {pasos.map((paso) => (
              <Boton
                key={paso.toque}
                ref={paso.requiereMotivo ? botonDelMotivo : undefined}
                intent={paso.toque === principal ? "principal" : "secundario"}
                cargando={ocupado === paso.toque}
                disabled={ocupado !== null}
                onClick={() => {
                  if (!paso.requiereMotivo) return void responder(paso.toque, null);
                  // El botón se cambia por los motivos: el foco sigue en el primero.
                  flushSync(() => setPidiendoMotivo(paso.toque));
                  formularioDelMotivo.current?.querySelector("input")?.focus();
                }}
              >
                {texto(TOQUES[paso.toque] as string)}
              </Boton>
            ))}
          </FilaDeBotones>
        )}
      </Tarjeta>
    );

  const copia = p.copia;
  return (
    <>
      {copia?.nombre ? (
        <ConIniciales nombre={copia.nombre}>
          <Titulo nivel={2}>{copia.nombre}</Titulo>
          {copia.distrito ? <Parrafo tono="suave">{copia.distrito}</Parrafo> : null}
          <Parrafo tono="suave">{frase(TARJETA, p.enviadaEn)}</Parrafo>
        </ConIniciales>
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
          <ListaDeDatos
            datos={[
              {
                etiqueta: texto("talento.copia.oficios"),
                valor: lista(copia.oficios.map((o) => nombre(cat.oficios, o))),
              },
              { etiqueta: texto("talento.publico.experiencia"), valor: copia.experiencia },
              { etiqueta: texto("talento.copia.presentacion"), valor: copia.presentacion },
            ]}
          />
        ) : (
          <Parrafo tono="suave">{texto("talento.postulante.sin_datos")}</Parrafo>
        )}
      </Tarjeta>
      {enMeInteresa && mensajes ? (
        <Tarjeta titulo={texto("talento.conversacion.titulo_negocio")}>
          <ConversacionDeLaPostulacion
            ruta={rutaDeMensajes(p.id)}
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
      <Confirmacion
        abierta={confirmando !== null && entrevistaVigente !== null}
        titulo={texto("talento.postulante.cancela_entrevista_titulo")}
        confirmar={texto("talento.postulante.cancela_entrevista_si")}
        volver={texto("talento.mis_postulaciones.volver_sin_cambios")}
        alConfirmar={() =>
          confirmando && void responder(confirmando.toque, confirmando.motivo, confirmando.vista)
        }
        alVolver={() => {
          setConfirmando(null);
          setError(null);
        }}
        cargando={ocupado !== null}
        error={confirmando ? (error ?? undefined) : undefined}
      >
        <Parrafo>{texto("talento.entrevista_negocio.cancelar_texto")}</Parrafo>
        {entrevistaVigente?.situacion === "aceptada" ? (
          <Parrafo>{texto("talento.entrevista_negocio.cancelar_revision")}</Parrafo>
        ) : null}
      </Confirmacion>
    </>
  );
}

export const postulacion = createRoute({
  getParentRoute: () => postulacionesDelAviso,
  path: "$postulacion",
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "comun", portada: true },
  // Nunca antes de tocarla: pedirla gasta una lectura (RF-TAL-10).
  preload: false,
  // Al salir de ella no queda en la memoria: ni sus datos personales, ni en qué iba la última vez.
  gcTime: 0,
  loader: async ({
    params,
  }): Promise<
    | {
        leida: PostulacionLeida;
        cat: Catalogos;
        seguimiento: Seguimiento | null;
        /** Si no llegó en qué va (la entrevista, lo que pasó), se dice en la página. */
        falloDelSeguimiento: Fallo | null;
        mensajes: PrimeraPagina | null;
        fallo: null;
      }
    | { leida: null; fallo: Fallo }
  > => {
    // Abrirla gasta una lectura del día: la lista lo dijo antes de llegar aquí.
    const anterior = recienLeida?.id === params.postulacion ? recienLeida : null;
    recienLeida = null;
    const [r, cat] = await Promise.all([
      anterior ? { ok: true as const, datos: anterior } : leer(params.postulacion),
      catalogos(),
    ]);
    if (!r.ok) {
      await aOtraPagina(r);
      // Sin lecturas hoy, sin permiso o con el aviso retirado por el equipo (409): se dice en la página.
      if ([403, 409, 422].includes(r.estado)) return { leida: null, fallo: r };
      throw new Error(r.clave);
    }
    // Una ficha pedida bajo otro aviso va al suyo, sin pedirla otra vez.
    if (r.datos.avisoId !== params.id) {
      recienLeida = r.datos;
      throw redirect({
        to: "/avisos/$id/postulaciones/$postulacion",
        params: { id: r.datos.avisoId, postulacion: r.datos.id },
        replace: true,
      });
    }
    // La entrevista y la conversación, desde «Me interesa»; leerlas no gasta lecturas.
    // Si lo leído ya dice «Me interesa», los mensajes van a la vez que lo demás.
    const conversacion = () => primerosMensajes(rutaDeMensajes(params.postulacion));
    const [seguimiento, aLaVez] = await Promise.all([
      leerSeguimiento(params.postulacion),
      r.datos.situacion === "me_interesa" ? conversacion() : null,
    ]);
    const situacion = seguimiento.ok ? seguimiento.datos.situacion : r.datos.situacion;
    const mensajes = situacion === "me_interesa" ? (aLaVez ?? (await conversacion())) : null;
    return {
      leida: r.datos,
      cat,
      seguimiento: seguimiento.ok ? seguimiento.datos : null,
      falloDelSeguimiento: seguimiento.ok ? null : seguimiento,
      mensajes,
      fallo: null,
    };
  },
  component: Ficha,
});

/** La dirección de antes: lleva a la ficha dentro de su aviso. */
export const postulacionDeAntes = createRoute({
  getParentRoute: () => raiz,
  path: "/postulaciones/$id",
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "columna" },
  preload: false,
  loader: async ({ params }): Promise<Fallo> => {
    const r = await leer(params.id);
    if (!r.ok) {
      await aOtraPagina(r);
      // Sin lecturas hoy, sin permiso o con el aviso retirado por el equipo (409): se dice en la página, porque
      // sin leerla no se sabe de qué aviso es.
      if ([403, 409, 422].includes(r.estado)) return r;
      throw new Error(r.clave);
    }
    recienLeida = r.datos;
    throw redirect({
      to: "/avisos/$id/postulaciones/$postulacion",
      params: { id: r.datos.avisoId, postulacion: r.datos.id },
      replace: true,
    });
  },
  component: SinAbrir,
});

function SinAbrir() {
  const fallo = postulacionDeAntes.useLoaderData();
  return <NoSeAbrio fallo={fallo} />;
}
