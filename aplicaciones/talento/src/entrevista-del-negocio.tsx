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
import type {
  Contacto,
  EntrevistaCambiada,
  EntrevistaDelNegocio,
  EntrevistaPropuesta,
  Seguimiento,
} from "@coddvisor/empleo/contratos";
import { esModalidadDeEntrevista, HORA_DE_ENTREVISTA } from "@coddvisor/empleo/contratos/valores";
import { texto } from "@coddvisor/textos";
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
import { useRouter } from "@tanstack/react-router";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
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
  nombre,
  entrevista,
  sePuedeInvitar,
  primeraEntrevista,
  enLocal,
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
  const formulario = useId();
  const titulo = useRef<HTMLHeadingElement>(null);
  const botonDeInvitar = useRef<HTMLButtonElement>(null);
  const botonDelCelular = useRef<HTMLButtonElement>(null);
  // Al invitar y al cancelar, el botón que se tocó ya no está: el foco sigue en lo que quedó en su lugar.
  const [quedaEn, setQuedaEn] = useState<"entrevista" | "invitar" | null>(null);
  useEffect(() => {
    if (quedaEn === null) return;
    (quedaEn === "entrevista" ? titulo : botonDeInvitar).current?.focus();
    setQuedaEn(null);
  }, [quedaEn]);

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
    setOcupado("invitar");
    const r = await operar<EntrevistaPropuesta>(
      `invitar:${postulacion}`,
      `/api/talento/negocio/postulaciones/${postulacion}/entrevistas`,
      { cuerpo: { fecha, hora, modalidad } },
    );
    if (!r.ok) {
      setOcupado(null);
      return setError(textoDelFallo(r));
    }
    // El diálogo se cierra cuando la ficha ya dice la entrevista: hasta entonces no se puede mandar otra.
    await router.invalidate({ sync: true });
    setOcupado(null);
    setInvitando(false);
    setQuedaEn("entrevista");
  }

  async function cancelar(e: EntrevistaDelNegocio) {
    setOcupado("cancelar");
    setError(null);
    const r = await operar<EntrevistaCambiada>(
      `cancelar:${e.id}`,
      `/api/talento/negocio/entrevistas/${e.id}/cancelar`,
      { cuerpo: { version: e.version } },
    );
    if (!r.ok) {
      setOcupado(null);
      return setError(textoDelFallo(r));
    }
    // Cancelada, su celular deja de verse en el acto (RF-TAL-11).
    setCelular(null);
    await router.invalidate({ sync: true });
    setOcupado(null);
    setPreguntando(false);
    setQuedaEn("invitar");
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
      {error && !preguntando && !invitando ? <AvisoDeError>{error}</AvisoDeError> : null}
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
  return (
    <>
      {tarjeta}
      <Boton ref={botonDeInvitar} intent="secundario" ancho="completo" onClick={abrir}>
        {texto("talento.entrevista_negocio.invitar")}
      </Boton>
      <Dialogo
        abierto={invitando}
        titulo={
          nombre
            ? texto("talento.entrevista_negocio.invitar_a", { nombre })
            : texto("talento.entrevista_negocio.invitar")
        }
        volver={texto("talento.entrevista_negocio.volver")}
        alVolver={() => setInvitando(false)}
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
          {error ? <AvisoDeError>{error}</AvisoDeError> : null}
        </Formulario>
      </Dialogo>
    </>
  );
}
