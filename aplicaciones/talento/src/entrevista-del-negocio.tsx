// La entrevista vista por el negocio (RF-TAL-11 y 14): desde «Me interesa» y
// sin otra vigente, la invita en un diálogo (R12, T73: el día, la hora del local y si es en el local
// o por llamada; nadie escribe direcciones ni enlaces); la ve propuesta o
// aceptada y la puede cancelar, preguntando antes. Aceptada, puede ver el
// celular de la persona: cada vez se pide al servidor, que lo anota, y el
// número no se guarda en la pantalla entre visitas. Pasada la hora de una
// aceptada, se ve realizada: ya no se cancela y puede invitar a otra.
// La primera entrevista se propone por llamada o videollamada (decisión de la
// fundadora del 12-dic-2026); en el local solo si el servidor lo permite, y si
// no, se dice por qué.
import type { Contacto, EntrevistaDelNegocio, Seguimiento } from "@coddvisor/empleo/contratos";
import { esModalidadDeEntrevista, HORA_DE_ENTREVISTA } from "@coddvisor/empleo/contratos/valores";
import { texto } from "@coddvisor/textos/negocio";
import {
  Anuncio,
  AvisoDeError,
  Boton,
  CampoDeTexto,
  Confirmacion,
  Dialogo,
  Eleccion,
  Enlace,
  Formulario,
  ListaDeDatos,
  Parrafo,
  Pastilla,
  Tarjeta,
} from "@coddvisor/ui-web";
import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { operar, quedoSinSaberse, type Respuesta } from "./cliente.ts";
import { textoDelFallo } from "./fallo.ts";
import { enDias, hoy, momento } from "./formato.ts";
import {
  MODALIDAD_AL_ELEGIR,
  MODALIDAD_PARA_EL_NEGOCIO,
  MODALIDADES_EN_ORDEN,
  SIN_EN_LOCAL,
} from "./postulaciones.ts";

type Faltan = { fecha: boolean; hora: boolean; modalidad: boolean };
/** Cada cuánto se mira si el celular ya no se puede ver. */
const CADA_CUANTO_SE_MIRA_MS = 1000;
/** Lo que propone el diálogo al abrirse, como en la maqueta (EX-13): pasado mañana, a media tarde. Se cambia ahí. */
const PROPUESTA = { dias: 2, hora: "15:00" } as const;
const NADA_FALTA: Faltan = { fecha: false, hora: false, modalidad: false };

export function EntrevistaDeLaPostulacion({
  postulacion,
  nombre,
  entrevista,
  sePuedeInvitar,
  primeraEntrevista,
  enLocal,
  ponerAlDia,
  siSeCerro,
  sinVerlo,
  acciones,
}: {
  readonly postulacion: string;
  /** Cómo se llama la persona, o null si su copia no lo trae. */
  readonly nombre: string | null;
  /** La vigente (propuesta, aceptada o realizada: aceptada y su hora ya pasó), o null. */
  readonly entrevista: EntrevistaDelNegocio | null;
  /** Desde «Me interesa» y sin otra vigente (o con la vigente realizada): lo dice el servidor. */
  readonly sePuedeInvitar: boolean;
  /** Si la que se propondría es la primera: se propone por llamada. Lo dice el servidor. */
  readonly primeraEntrevista: Seguimiento["primeraEntrevista"];
  /** Si puede ser en el local, y por qué no. Lo dice el servidor. */
  readonly enLocal: Seguimiento["enLocal"];
  /** Vuelve a leer en qué va, sin abrir otra vez la postulación. */
  readonly ponerAlDia: () => Promise<Respuesta<Seguimiento>>;
  /** Si la ficha ya se cerró: con una clave, el fallo se dice en el marco. */
  readonly siSeCerro: (clave: string | null, motivo: string) => boolean;
  /** Se hizo, pero no se pudo volver a leer: la ficha lo dice en lugar de la entrevista. */
  readonly sinVerlo: () => void;
  /** Lo que se puede hacer con la persona: la ficha pone «Invitar» junto a las respuestas. */
  readonly acciones: (invitar: ReactNode) => ReactNode;
}) {
  // En la primera, «En el local» solo se ofrece si el servidor lo permite.
  const modalidades = MODALIDADES_EN_ORDEN.filter((m) => m !== "en_local" || enLocal.permitido);
  const [invitando, setInvitando] = useState(false);
  const [faltan, setFaltan] = useState<Faltan>(NADA_FALTA);
  const [ocupado, setOcupado] = useState<"invitar" | "cancelar" | null>(null);
  // Aparte: mientras llega el celular se puede invitar, y que llegue no suelta lo que se está enviando.
  const [pidiendoCelular, setPidiendoCelular] = useState(false);
  const [preguntando, setPreguntando] = useState(false);
  // Con lo que falló, para decirlo donde se hizo.
  const [error, setError] = useState<{
    readonly en: "invitar" | "cancelar" | "celular";
    readonly dicho: string;
  } | null>(null);
  // El celular es de la entrevista por la que se entregó: con otra, o si esa se cancela, no se ve (RF-TAL-11).
  const [celular, setCelular] = useState<{
    readonly de: string;
    readonly numero: string | null;
    /** Si todavía no llega la hora hasta la que se puede ver. */
    readonly seVe: () => boolean;
  } | null>(null);
  // Al llegar esa hora deja de verse, con la ficha abierta. Se mira cada segundo: un solo temporizador no cuenta
  // con el equipo dormido ni pasa de 24 días. Sin una hora que se entienda, tampoco se ve.
  useEffect(() => {
    if (!celular) return;
    const cada = setInterval(() => celular.seVe() || setCelular(null), CADA_CUANTO_SE_MIRA_MS);
    return () => clearInterval(cada);
  }, [celular]);
  // Cuántas veces llegó: cada una se dice otra vez, aunque sea el mismo número.
  const [vecesDelCelular, setVecesDelCelular] = useState(0);
  const pedidoDelCelular = useRef(0);
  const formulario = useId();
  const titulo = useRef<HTMLHeadingElement>(null);
  const botonDeInvitar = useRef<HTMLButtonElement>(null);
  const botonDelCelular = useRef<HTMLButtonElement>(null);
  // Al invitar y al cancelar, el botón que se tocó ya no está: el foco sigue en lo que quedó en su lugar.
  const [quedaEn, setQuedaEn] = useState<"entrevista" | "invitar" | null>(null);
  useEffect(() => {
    if (quedaEn === null) return;
    const [primero, segundo] =
      quedaEn === "entrevista" ? [titulo, botonDeInvitar] : [botonDeInvitar, titulo];
    (primero.current ?? segundo.current)?.focus();
    setQuedaEn(null);
  }, [quedaEn]);
  // Lo que se preguntaba dejó de poder hacerse al ponerse al día la ficha: se cierra, y no se abre solo después.
  if (invitando && !sePuedeInvitar) setInvitando(false);
  if (preguntando && (!entrevista || entrevista.situacion === "realizada")) setPreguntando(false);

  function abrir() {
    setInvitando(true);
    setFaltan(NADA_FALTA);
    setError(null);
  }

  async function invitar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const fecha = String(d.get("fecha") ?? "");
    const hora = String(d.get("hora") ?? "");
    const modalidad = d.get("modalidad");
    const f = {
      fecha: fecha === "",
      hora: !HORA_DE_ENTREVISTA.test(hora),
      modalidad: !esModalidadDeEntrevista(modalidad),
    };
    setFaltan(f);
    setError(null);
    if (f.fecha || f.hora || f.modalidad) return;
    await enviar(
      "invitar",
      `invitar:${postulacion}`,
      `/api/talento/negocio/postulaciones/${postulacion}/entrevistas`,
      { fecha, hora, modalidad },
      () => setInvitando(false),
      (ahora) => ahora !== null && ahora.id !== entrevista?.id,
    );
  }

  async function cancelar(e: EntrevistaDelNegocio) {
    // Cancelada, su celular deja de verse en el acto (RF-TAL-11); también si no llega a saberse.
    setCelular(null);
    pedidoDelCelular.current++;
    await enviar(
      "cancelar",
      `cancelar:${e.id}`,
      `/api/talento/negocio/entrevistas/${e.id}/cancelar`,
      { version: e.version },
      () => setPreguntando(false),
      (ahora) => ahora?.id !== e.id,
    );
  }

  /** Invita o cancela, y pone la ficha al día. `seHizo` lo dice con la entrevista de ahora, si la respuesta se perdió. */
  async function enviar(
    en: "invitar" | "cancelar",
    clave: string,
    ruta: string,
    cuerpo: Record<string, unknown>,
    cerrar: () => void,
    seHizo: (ahora: EntrevistaDelNegocio | null) => boolean,
  ) {
    setOcupado(en);
    setError(null);
    const r = await operar(clave, ruta, { cuerpo });
    const dudoso = quedoSinSaberse(r);
    const dicho = r.ok ? "" : textoDelFallo(r);
    const alCerrarse = r.ok
      ? null
      : dudoso
        ? "talento.entrevista_negocio.no_se_sabe"
        : "talento.entrevista_negocio.no_se_hizo";
    if (siSeCerro(alCerrarse, dicho)) return;
    // Hecho, el diálogo se cierra ya: si la ficha tarda en ponerse al día, no parece que falló.
    if (r.ok) cerrar();
    // Con un 409 otra persona se adelantó, y sin respuesta quizá sí se hizo: la ficha dice lo de ahora.
    const ahora = r.ok || dudoso || r.estado === 409 ? await ponerAlDia() : null;
    const cambio = ahora?.ok === true && seHizo(ahora.datos.entrevista);
    // También pudo cerrarse mientras se ponía al día.
    if (siSeCerro(dudoso && cambio ? null : alCerrarse, dicho)) return;
    setOcupado(null);
    if (r.ok && !ahora?.ok) return sinVerlo();
    if (r.ok || (dudoso && cambio)) {
      cerrar();
      return setQuedaEn(en === "invitar" ? "entrevista" : "invitar");
    }
    setError({
      en,
      dicho:
        en === "invitar" && dudoso && !ahora?.ok
          ? texto("talento.entrevista_negocio.invitar_sin_red")
          : dicho,
    });
    // La ficha ya dice cómo está: se decide otra vez con eso a la vista.
    if (!dudoso && ahora?.ok && (cambio || en === "cancelar")) {
      cerrar();
      setQuedaEn("entrevista");
    }
  }

  async function verCelular(e: EntrevistaDelNegocio) {
    setPidiendoCelular(true);
    setError(null);
    const mio = ++pedidoDelCelular.current;
    const [reloj, marcha] = [Date.now(), performance.now()];
    const r = await operar<Contacto>(
      `celular:${postulacion}`,
      `/api/talento/negocio/postulaciones/${postulacion}/contacto`,
      {},
    );
    // Ocupado, el botón se apagó y soltó el foco: vuelve a él. Primero se vuelve
    // a encender en la página, y recién ahí recibe el foco: un botón apagado no
    // lo acepta. Esperar el cuadro siguiente no basta: en un celular lento, ese
    // cuadro llega antes de que el botón se encienda y el foco se pierde.
    flushSync(() => setPidiendoCelular(false));
    // Se canceló mientras llegaba: ni el número ni su fallo se muestran.
    if (mio !== pedidoDelCelular.current) return;
    botonDelCelular.current?.focus();
    if (r.ok) {
      const { celular: numero, visibleHasta, vistoEn } = r.datos;
      // Lo que falta lo dicen las dos horas del servidor. Lo que pasó, el que más avanzó: la hora del equipo se puede
      // corregir con la ficha abierta, y la marcha se detiene con el equipo dormido.
      const falta = Date.parse(visibleHasta) - Date.parse(vistoEn);
      const seVe = () => Math.max(Date.now() - reloj, performance.now() - marcha) < falta;
      setCelular({ de: e.id, numero, seVe });
      return setVecesDelCelular((n) => n + 1);
    }
    setError({ en: "celular", dicho: textoDelFallo(r) });
    if (quedoSinSaberse(r)) return;
    // El servidor ya no lo entrega: el que estaba a la vista se va, y la ficha dice en qué quedó.
    setCelular(null);
    if (r.estado === 409) await ponerAlDia();
  }

  const suCelular =
    celular?.seVe() && entrevista?.id === celular.de && entrevista.situacion !== "propuesta"
      ? celular.numero
      : null;
  const enSuDialogo =
    (error?.en === "invitar" && invitando) || (error?.en === "cancelar" && preguntando);
  const loQueFallo = error && !enSuDialogo ? <AvisoDeError>{error.dicho}</AvisoDeError> : null;

  const tarjeta = entrevista ? (
    <Tarjeta titulo={texto("talento.entrevista_negocio.titulo")} refDelTitulo={titulo}>
      <Pastilla
        tono={
          entrevista.situacion === "aceptada"
            ? "correcto"
            : entrevista.situacion === "realizada"
              ? "cerrado"
              : "espera"
        }
      >
        {texto(
          entrevista.situacion === "aceptada"
            ? "talento.entrevista_negocio.aceptada"
            : entrevista.situacion === "realizada"
              ? "talento.entrevista_negocio.realizada"
              : "talento.entrevista_negocio.propuesta",
        )}
      </Pastilla>
      <ListaDeDatos
        datos={[
          {
            etiqueta: texto("talento.entrevista.cuando"),
            valor: momento(entrevista.iniciaEn, entrevista.zonaHoraria),
          },
          {
            etiqueta: texto("talento.entrevista.como"),
            valor: texto(MODALIDAD_PARA_EL_NEGOCIO[entrevista.modalidad]),
          },
        ]}
      />
      <Anuncio>
        {suCelular ? (
          <ListaDeDatos
            key={vecesDelCelular}
            datos={[
              {
                etiqueta: texto("talento.celular.etiqueta"),
                valor: <Enlace href={`tel:${suCelular}`}>{suCelular}</Enlace>,
              },
            ]}
          />
        ) : null}
      </Anuncio>
      {loQueFallo}
      {entrevista.direccionPorRevisar ? (
        <Parrafo tono="suave">{texto("talento.entrevista_negocio.direccion_por_revisar")}</Parrafo>
      ) : null}
      {entrevista.situacion === "realizada" ? (
        <Parrafo tono="suave">{texto("talento.entrevista_negocio.realizada_texto")}</Parrafo>
      ) : null}
      {entrevista.situacion === "aceptada" || entrevista.situacion === "realizada" ? (
        <>
          <Parrafo tono="suave">{texto("talento.celular.nota")}</Parrafo>
          {/* Se queda a la vista después de tocarlo: el foco no se pierde y cada vez
                se vuelve a pedir, y a anotar. */}
          <Boton
            ref={botonDelCelular}
            intent="secundario"
            ancho="completo"
            cargando={pidiendoCelular}
            disabled={ocupado !== null || pidiendoCelular}
            onClick={() => void verCelular(entrevista)}
          >
            {texto("talento.celular.ver")}
          </Boton>
        </>
      ) : null}
      {entrevista.situacion === "realizada" ? null : (
        <Boton
          intent="enlace"
          disabled={ocupado !== null}
          onClick={() => {
            setError(null);
            setPreguntando(true);
          }}
        >
          {texto("talento.entrevista.cancelar")}
        </Boton>
      )}
      <Confirmacion
        abierta={preguntando}
        titulo={texto("talento.entrevista.cancelar_titulo")}
        confirmar={texto("talento.entrevista.cancelar_si")}
        volver={texto("talento.mis_postulaciones.volver_sin_cambios")}
        alConfirmar={() => void cancelar(entrevista)}
        alVolver={() => {
          setPreguntando(false);
          setError(null);
        }}
        cargando={ocupado === "cancelar"}
        error={error?.en === "cancelar" ? error.dicho : undefined}
      >
        <Parrafo>{texto("talento.entrevista_negocio.cancelar_texto")}</Parrafo>
        {entrevista.situacion === "aceptada" ? (
          <Parrafo>{texto("talento.entrevista_negocio.cancelar_revision")}</Parrafo>
        ) : null}
      </Confirmacion>
    </Tarjeta>
  ) : (
    loQueFallo
  );

  if (!sePuedeInvitar)
    return (
      <>
        {acciones(null)}
        {tarjeta}
      </>
    );
  return (
    <>
      {acciones(
        <Boton
          ref={botonDeInvitar}
          intent="secundario"
          cargando={ocupado === "invitar"}
          disabled={ocupado !== null}
          onClick={abrir}
        >
          {texto("talento.entrevista_negocio.invitar")}
        </Boton>,
      )}
      {tarjeta}
      <Dialogo
        abierto={invitando}
        titulo={
          nombre
            ? texto("talento.entrevista_negocio.invitar_a", { nombre })
            : texto("talento.entrevista_negocio.invitar")
        }
        volver={texto("talento.mis_postulaciones.volver_sin_cambios")}
        alVolver={() => {
          setInvitando(false);
          setError(null);
        }}
        ocupado={ocupado === "invitar"}
        pie={
          <Boton
            type="submit"
            form={formulario}
            intent="secundario"
            ancho="completo"
            cargando={ocupado === "invitar"}
          >
            {texto("talento.entrevista_negocio.enviar")}
          </Boton>
        }
      >
        <Parrafo tono="suave">{texto("talento.entrevista_negocio.invitar_texto")}</Parrafo>
        <Formulario id={formulario} onSubmit={invitar}>
          <CampoDeTexto
            type="date"
            name="fecha"
            min={hoy()}
            defaultValue={enDias(PROPUESTA.dias)}
            etiqueta={texto("talento.entrevista_negocio.fecha")}
            error={faltan.fecha ? texto("talento.entrevista_negocio.falta_fecha") : undefined}
          />
          <CampoDeTexto
            type="time"
            name="hora"
            defaultValue={PROPUESTA.hora}
            etiqueta={texto("talento.entrevista_negocio.hora")}
            ayuda={texto("talento.entrevista_negocio.hora_ayuda")}
            error={faltan.hora ? texto("talento.entrevista_negocio.falta_hora") : undefined}
          />
          <Eleccion
            forma="pildoras"
            leyenda={texto("talento.entrevista_negocio.modalidad")}
            name="modalidad"
            elegida="por_llamada"
            ayuda={
              primeraEntrevista ? texto("talento.entrevista_negocio.conocerse_primero") : undefined
            }
            opciones={modalidades.map((m) => ({
              valor: m,
              texto: texto(MODALIDAD_AL_ELEGIR[m]),
            }))}
            error={
              faltan.modalidad ? texto("talento.entrevista_negocio.falta_modalidad") : undefined
            }
          />
          {enLocal.motivo ? (
            <Parrafo tono="suave">{texto(SIN_EN_LOCAL[enLocal.motivo])}</Parrafo>
          ) : null}
          {error?.en === "invitar" ? <AvisoDeError>{error.dicho}</AvisoDeError> : null}
        </Formulario>
      </Dialogo>
    </>
  );
}
