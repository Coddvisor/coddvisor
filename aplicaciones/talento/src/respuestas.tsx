// Responder una postulación, con las respuestas que da el servidor (RF-TAL-12): la misma pieza en su ficha y en el
// diálogo de «Responder», desde su tarjeta (RF-TAL-49). Elige el motivo si hace falta, pregunta antes de cancelar una
// entrevista (RF-TAL-14) y no manda dos veces lo mismo si no se supo si llegó.
import type { PostulacionLeida, Respondida, Seguimiento } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/negocio";
import {
  AvisoDeError,
  Boton,
  Confirmacion,
  Eleccion,
  FilaDeBotones,
  Formulario,
  Parrafo,
} from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import { type FormEvent, type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { operar, quedoSinSaberse, type Respuesta } from "./cliente.ts";
import { textoDelFallo } from "./fallo.ts";
import { TOQUES } from "./postulaciones.ts";

/** Lo que se está haciendo: qué toque se envía, o a cuál se le está eligiendo motivo. */
type Toque = PostulacionLeida["pasos"][number]["toque"];

/** La entrevista que una respuesta cancelaría, o null. */
function laVigente(s: Seguimiento | null) {
  const e = s?.entrevista;
  return e && (e.situacion === "propuesta" || e.situacion === "aceptada") ? e : null;
}

/** La entrevista que se vio, como va con la respuesta: si cambió, el servidor no la cancela (RF-TAL-14). */
type LoVisto = { readonly id: string; readonly version: number } | null;
const comoSeVio = (s: Seguimiento | null): LoVisto =>
  s?.entrevista ? { id: s.entrevista.id, version: s.entrevista.version } : null;

/** Lo que responde el servidor si otra persona del equipo respondió antes. */
const CAMBIO = "talento.errores.postulacion_cambio";

/** De qué postulación se trata, y qué hace quien la muestra con lo que pasa. */
export interface PropsDeLasRespuestas {
  readonly id: string;
  readonly situacion: PostulacionLeida["situacion"];
  readonly version: number;
  readonly pasos: PostulacionLeida["pasos"];
  readonly motivos: PostulacionLeida["motivos"];
  /** En qué va, o null si no se sabe. */
  readonly seguimiento: Seguimiento | null;
  /** Sin botón principal: el ámbar es de la página, no de un panel ni de un diálogo (R12, decisión 9). */
  readonly sinPrincipal: boolean;
  /** Qué se dice si otra persona del equipo respondió antes. */
  readonly siCambio: string;
  /** Lee otra vez en qué va, sin gastar una lectura. */
  readonly ponerAlDia: () => Promise<Respuesta<Seguimiento>>;
  /** Lo que llega con la pantalla ya cerrada: lo dice donde se vea y responde true. */
  readonly siSeCerro: (clave: string | null, motivo: string) => boolean;
  /** Se cerró, y ahora mira otra cuenta: no sale nada a su nombre. */
  readonly cambioLaCuenta: () => boolean;
  /** Ya respondió: se lee lo nuevo. */
  readonly alResponder: () => Promise<unknown>;
  /** La persona retiró su postulación o bloqueó al negocio: ya no se ve, tampoco en la lista (RF-TAL-10). */
  readonly alNoEstar: () => void;
  /** Alguien respondió antes: se lee lo último. */
  readonly releer: () => Promise<unknown>;
  /** Se llegó con la respuesta ya elegida: arrepentirse cierra todo, en vez de mostrar las otras. */
  readonly alDejar?: (() => void) | undefined;
}

export function useRespuestas(de: PropsDeLasRespuestas) {
  const router = useRouter();
  const { seguimiento } = de;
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
  // Con la entrevista por la que se preguntó: lo que se ve puede ponerse al día por debajo.
  const [confirmando, setConfirmando] = useState<{
    toque: Toque;
    motivo: string | null;
    vista: LoVisto;
  } | null>(null);
  const enMeInteresa = (seguimiento?.situacion ?? de.situacion) === "me_interesa";
  // Qué toques hay y si piden motivo lo dice el servidor, desde el catálogo de
  // pasos y la versión del aviso que aceptó la persona: la pantalla no lo decide.
  const pasos = de.pasos.filter((paso) => TOQUES[paso.toque] !== undefined);
  // Desde Me interesa, toda respuesta cierra lo que se empezó con la persona:
  // ninguna va como la principal, para que no se toque por costumbre.
  const principal =
    enMeInteresa || de.sinPrincipal ? undefined : pasos.find((paso) => !paso.requiereMotivo)?.toque;
  // Responder cancela la entrevista vigente (RF-TAL-14): se pregunta antes.
  const entrevistaVigente = laVigente(seguimiento);

  async function responder(toque: Toque, motivo: string | null, confirmada?: LoVisto) {
    setError(null);
    setRespondida(false);
    let vista = confirmada ?? comoSeVio(seguimiento);
    const esta = () => JSON.stringify([toque, motivo, vista]);
    if (enMeInteresa && !confirmada && sinSaberse.current !== esta()) {
      // Otra persona del equipo pudo invitarla después de abrirse esta ficha, y responder cancela esa entrevista.
      setOcupado(toque);
      const ahora = await de.ponerAlDia();
      setOcupado(null);
      if (ahora.ok) vista = comoSeVio(ahora.datos);
      const freno = !ahora.ok
        ? textoDelFallo(ahora)
        : ahora.datos.situacion !== de.situacion
          ? de.siCambio
          : null;
      const vigente = ahora.ok && laVigente(ahora.datos) !== null;
      // Se cerró mientras se leía: si nada la frena, sale igual; si no, se dice que no salió.
      if (de.cambioLaCuenta()) return;
      if (
        (freno || vigente) &&
        de.siSeCerro(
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
        `responder:${de.id}`,
        `/api/talento/negocio/postulaciones/${de.id}/toques`,
        { cuerpo: { toque, motivo, version: de.version, entrevista: vista } },
      );
      sinSaberse.current = quedoSinSaberse(r) ? esta() : null;
      if (!r.ok) {
        if (r.clave === "talento.errores.sin_sesion")
          return void (await router.navigate({ to: "/entrar" }));
        if (de.siSeCerro("talento.postulante.no_se_envio", texto(r.clave))) return;
        setError(r.clave === CAMBIO ? de.siCambio : texto(r.clave));
        if (r.estado === 404) de.alNoEstar();
        // Ya la respondió alguien más: se lee lo último, y nada sale otra vez con la versión de antes.
        if (r.estado === 409) {
          setConfirmando(null);
          setPidiendoMotivo(null);
          await de.releer();
        }
        return;
      }
      // Con otra ficha abierta solo se lee la lista: leer la ruta abriría otra vez la de la otra persona.
      if (de.siSeCerro(null, "")) return;
      setPidiendoMotivo(null);
      setConfirmando(null);
      setRespondida(true);
      // La situación nueva y los toques que quedan los dice el servidor. Hasta que llegan, las respuestas
      // esperan: ninguna sale con la versión de antes.
      await de.alResponder();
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

  /** Las respuestas que quedan, con lo que vaya antes (invitar), o los motivos de una que lo pide. */
  const respuestas = (invitar: ReactNode) => (
    <>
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
              opciones={de.motivos.map((m) => ({ valor: m.codigo, texto: texto(m.clave) }))}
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
            {de.alDejar ? null : (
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
            )}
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
    </>
  );

  const confirmacion = (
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
        de.alDejar?.();
      }}
      cargando={ocupado !== null}
      error={confirmando ? (error ?? undefined) : undefined}
    >
      <Parrafo>{texto("talento.entrevista_negocio.cancelar_texto")}</Parrafo>
      {entrevistaVigente?.situacion === "aceptada" ? (
        <Parrafo>{texto("talento.entrevista_negocio.cancelar_revision")}</Parrafo>
      ) : null}
    </Confirmacion>
  );

  /** Da una respuesta sin mostrar las demás: la envía o, si pide motivo, lo pregunta. */
  function tocar(toque: Toque) {
    const paso = pasos.find((x) => x.toque === toque);
    if (paso?.requiereMotivo) setPidiendoMotivo(toque);
    else if (paso) void responder(toque, null);
  }

  return {
    pasos,
    tocar,
    /** Se está preguntando si se cancela la entrevista. */
    preguntando: confirmando !== null,
    respuestas,
    confirmacion,
    error,
    limpiarError: () => setError(null),
    /** Salió una respuesta y no se supo si llegó. */
    sinSaberse: () => sinSaberse.current !== null,
    respondida,
    ocupado: ocupado !== null,
  };
}
