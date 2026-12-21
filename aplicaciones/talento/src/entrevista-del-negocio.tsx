// La entrevista vista por el negocio (RF-TAL-11 y 14): desde «Me interesa» y
// sin otra vigente, la invita (el día, la hora del local y si es en el local
// o por llamada; nadie escribe direcciones ni enlaces); la ve propuesta o
// aceptada y la puede cancelar, preguntando antes. Aceptada, puede ver el
// celular de la persona: cada vez se pide al servidor, que lo anota, y el
// número no se guarda en la pantalla entre visitas. Pasada la hora de una
// aceptada, se ve realizada: ya no se cancela y puede invitar a otra.
// La primera entrevista se propone por llamada o videollamada (decisión de la
// fundadora del 12-dic-2026); en el local solo si el servidor lo permite, y si
// no, se dice por qué.
import {
  type Contacto,
  type EntrevistaCambiada,
  type EntrevistaDelNegocio,
  type EntrevistaPropuesta,
  HORA_DE_ENTREVISTA,
  ModalidadDeEntrevista,
  type Seguimiento,
} from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  Anuncio,
  AvisoDeError,
  Boton,
  CampoDeTexto,
  Confirmacion,
  Eleccion,
  Enlace,
  Formulario,
  ListaDeDatos,
  Parrafo,
  Pastilla,
  Tarjeta,
} from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import { type FormEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { operar } from "./cliente.ts";
import { textoDelFallo } from "./fallo.ts";
import { hoy, momento } from "./formato.ts";
import {
  MODALIDAD,
  MODALIDAD_AL_ELEGIR,
  MODALIDADES_EN_ORDEN,
  SIN_EN_LOCAL,
} from "./postulaciones.ts";

type Faltan = { fecha: boolean; hora: boolean; modalidad: boolean };
const NADA_FALTA: Faltan = { fecha: false, hora: false, modalidad: false };

export function EntrevistaDeLaPostulacion({
  postulacion,
  entrevista,
  sePuedeInvitar,
  primeraEntrevista,
  enLocal,
}: {
  readonly postulacion: string;
  /** La vigente (propuesta, aceptada o realizada: aceptada y su hora ya pasó), o null. */
  readonly entrevista: EntrevistaDelNegocio | null;
  /** Desde «Me interesa» y sin otra vigente (o con la vigente realizada): lo dice el servidor. */
  readonly sePuedeInvitar: boolean;
  /** Si la que se propondría es la primera: se propone por llamada. Lo dice el servidor. */
  readonly primeraEntrevista: Seguimiento["primeraEntrevista"];
  /** Si puede ser en el local, y por qué no. Lo dice el servidor. */
  readonly enLocal: Seguimiento["enLocal"];
}) {
  // En la primera, «En el local» solo se ofrece si el servidor lo permite.
  const modalidades = MODALIDADES_EN_ORDEN.filter((m) => m !== "en_local" || enLocal.permitido);
  const router = useRouter();
  const [invitando, setInvitando] = useState(false);
  const [faltan, setFaltan] = useState<Faltan>(NADA_FALTA);
  const [ocupado, setOcupado] = useState<"invitar" | "cancelar" | "celular" | null>(null);
  const [preguntando, setPreguntando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [celular, setCelular] = useState<Contacto | null>(null);
  // Cuántas veces llegó: cada una se dice otra vez, aunque sea el mismo número.
  const [vecesDelCelular, setVecesDelCelular] = useState(0);
  const titulo = useRef<HTMLHeadingElement>(null);
  const botonDelCelular = useRef<HTMLButtonElement>(null);

  function abrir() {
    setInvitando(true);
    setError(null);
    // Se abre en la misma página: el foco va al título de la hoja.
    requestAnimationFrame(() => titulo.current?.focus());
  }

  async function invitar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const fecha = String(d.get("fecha") ?? "");
    const hora = String(d.get("hora") ?? "");
    const modalidad = ModalidadDeEntrevista.safeParse(d.get("modalidad"));
    const f = {
      fecha: fecha === "",
      hora: !HORA_DE_ENTREVISTA.test(hora),
      modalidad: !modalidad.success,
    };
    setFaltan(f);
    if (f.fecha || f.hora || !modalidad.success)
      return void requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
    setOcupado("invitar");
    setError(null);
    const r = await operar<EntrevistaPropuesta>(
      `invitar:${postulacion}`,
      `/api/talento/negocio/postulaciones/${postulacion}/entrevistas`,
      { cuerpo: { fecha, hora, modalidad: modalidad.data } },
    );
    setOcupado(null);
    if (!r.ok) return setError(textoDelFallo(r));
    setInvitando(false);
    await router.invalidate();
  }

  async function cancelar(e: EntrevistaDelNegocio) {
    setOcupado("cancelar");
    setError(null);
    const r = await operar<EntrevistaCambiada>(
      `cancelar:${e.id}`,
      `/api/talento/negocio/entrevistas/${e.id}/cancelar`,
      { cuerpo: { version: e.version } },
    );
    setOcupado(null);
    if (!r.ok) return setError(textoDelFallo(r));
    setPreguntando(false);
    setCelular(null);
    await router.invalidate();
  }

  async function verCelular() {
    setOcupado("celular");
    setError(null);
    const r = await operar<Contacto>(
      `celular:${postulacion}`,
      `/api/talento/negocio/postulaciones/${postulacion}/contacto`,
      {},
    );
    // Ocupado, el botón se apagó y soltó el foco: vuelve a él. Primero se vuelve
    // a encender en la página, y recién ahí recibe el foco: un botón apagado no
    // lo acepta. Esperar el cuadro siguiente no basta: en un celular lento, ese
    // cuadro llega antes de que el botón se encienda y el foco se pierde.
    flushSync(() => setOcupado(null));
    botonDelCelular.current?.focus();
    if (!r.ok) return setError(textoDelFallo(r));
    setCelular(r.datos);
    setVecesDelCelular((n) => n + 1);
  }

  const tarjeta = entrevista ? (
    <Tarjeta titulo={texto("talento.entrevista_negocio.titulo")}>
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
            valor: texto(MODALIDAD[entrevista.modalidad]),
          },
        ]}
      />
      <Anuncio>
        {celular ? (
          <ListaDeDatos
            key={vecesDelCelular}
            datos={[
              {
                etiqueta: texto("talento.celular.etiqueta"),
                valor: <Enlace href={`tel:${celular.celular}`}>{celular.celular}</Enlace>,
              },
            ]}
          />
        ) : null}
      </Anuncio>
      {error && !preguntando ? <AvisoDeError>{error}</AvisoDeError> : null}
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
            cargando={ocupado === "celular"}
            disabled={ocupado !== null}
            onClick={() => void verCelular()}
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
        error={error ?? undefined}
      >
        <Parrafo>{texto("talento.entrevista_negocio.cancelar_texto")}</Parrafo>
        {entrevista.situacion === "aceptada" ? (
          <Parrafo>{texto("talento.entrevista_negocio.cancelar_revision")}</Parrafo>
        ) : null}
      </Confirmacion>
    </Tarjeta>
  ) : null;

  if (!sePuedeInvitar) return tarjeta;
  if (!invitando)
    return (
      <>
        {tarjeta}
        <Boton intent="secundario" ancho="completo" onClick={abrir}>
          {texto("talento.entrevista_negocio.invitar")}
        </Boton>
      </>
    );
  return (
    <>
      {tarjeta}
      <Tarjeta titulo={texto("talento.entrevista_negocio.invitar")} refDelTitulo={titulo}>
        <Parrafo tono="suave">{texto("talento.entrevista_negocio.invitar_texto")}</Parrafo>
        <Formulario onSubmit={invitar}>
          <CampoDeTexto
            type="date"
            name="fecha"
            min={hoy()}
            etiqueta={texto("talento.entrevista_negocio.fecha")}
            error={faltan.fecha ? texto("talento.entrevista_negocio.falta_fecha") : undefined}
          />
          <CampoDeTexto
            type="time"
            name="hora"
            etiqueta={texto("talento.entrevista_negocio.hora")}
            ayuda={texto("talento.entrevista_negocio.hora_ayuda")}
            error={faltan.hora ? texto("talento.entrevista_negocio.falta_hora") : undefined}
          />
          <Eleccion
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
          {error ? <AvisoDeError>{error}</AvisoDeError> : null}
          <Boton
            type="submit"
            intent="secundario"
            ancho="completo"
            cargando={ocupado === "invitar"}
          >
            {texto("talento.entrevista_negocio.enviar")}
          </Boton>
          <Boton
            intent="enlace"
            disabled={ocupado !== null}
            onClick={() => {
              setInvitando(false);
              setFaltan(NADA_FALTA);
              setError(null);
            }}
          >
            {texto("talento.postulante.cancelar")}
          </Boton>
        </Formulario>
      </Tarjeta>
    </>
  );
}
