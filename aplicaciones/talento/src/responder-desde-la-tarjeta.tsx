// «Responder» desde la tarjeta de una postulación ya abierta (RF-TAL-49), sin abrir su ficha: ofrece lo mismo que ella
// (respuestas.tsx) y no gasta otra lectura, ni ese día ni otro. Al abrirse lee en qué va, porque otra persona del
// equipo pudo responderla o invitarla desde que se cargó la lista.
import type {
  EtapaDePostulacion,
  PostulacionEnLista,
  Seguimiento,
} from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/negocio";
import {
  Anuncio,
  AvisoDeError,
  Boton,
  Dialogo,
  Parrafo,
  Pila,
  useMensajePasajero,
} from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { quienMira } from "./al-volver.ts";
import type { Respuesta } from "./cliente.ts";
import { NOMBRE_DE_LA_ETAPA } from "./etapas.ts";
import { textoDelFallo } from "./fallo.ts";
import { leerSeguimiento } from "./postulantes-del-aviso.ts";
import { useRespuestas } from "./respuestas.tsx";

/** La entrevista en pie: si no la hay, no importa por qué. */
const enPie = (situacion: string | null | undefined) =>
  situacion === "propuesta" || situacion === "aceptada" ? situacion : null;

/** Si ya no es lo que dice la tarjeta. */
const cambio = (fila: PostulacionEnLista, s: Seguimiento) =>
  s.situacion !== fila.situacion ||
  enPie(s.entrevista?.situacion) !== enPie(fila.entrevistaSituacion);

export function ResponderDesdeLaTarjeta({
  fila,
  nombre,
  etapa,
  releer,
  alCerrar,
}: {
  /** La tarjeta, como estaba al tocar «Responder». */
  readonly fila: PostulacionEnLista;
  readonly nombre: string;
  /** Dónde está ahora, según la última lectura de la lista. */
  readonly etapa: EtapaDePostulacion | undefined;
  /** Lee otra vez la lista: la etapa y las cantidades las dice el servidor. */
  readonly releer: () => Promise<unknown>;
  readonly alCerrar: () => void;
}) {
  const avisar = useMensajePasajero();
  const router = useRouter();
  const [abiertoPor] = useState(() => quienMira(router));
  const [leido, setLeido] = useState<Respuesta<Seguimiento> | null>(null);
  const sigueAbierto = useRef(true);
  const releerLaLista = useRef(releer);
  useEffect(() => {
    releerLaLista.current = releer;
  }, [releer]);
  const ponerAlDia = useCallback(async () => {
    const r = await leerSeguimiento(fila.id);
    if (!sigueAbierto.current) return r;
    setLeido(r);
    // Se retiró o bloqueó: su tarjeta, con su nombre, sale de la lista (RF-TAL-10). Y si otra persona del equipo la
    // respondió o la invitó, la lista también lo dice.
    if (r.ok ? cambio(fila, r.datos) : r.estado === 404) void releerLaLista.current();
    return r;
  }, [fila]);
  useEffect(() => {
    sigueAbierto.current = true;
    void ponerAlDia();
    return () => {
      sigueAbierto.current = false;
    };
  }, [ponerAlDia]);
  const seguimiento = leido?.ok ? leido.datos : null;
  const mismaCuenta = () => abiertoPor !== null && quienMira(router) === abiertoPor;
  const { pasos, respuestas, confirmacion, error, limpiarError, sinSaberse, ocupado } =
    useRespuestas({
      id: fila.id,
      situacion: seguimiento?.situacion ?? fila.situacion,
      version: seguimiento?.version ?? fila.version,
      pasos: seguimiento?.pasos ?? [],
      motivos: seguimiento?.motivos ?? [],
      seguimiento,
      sinPrincipal: true,
      siCambio: texto("talento.postulantes.ya_respondida"),
      ponerAlDia,
      // Mientras envía no se cierra: solo pasa si se fue a otra página. Si no salió, se le dice ahí, y solo a ella.
      siSeCerro: (clave, motivo) => {
        if (sigueAbierto.current) return false;
        if (clave && mismaCuenta()) avisar({ texto: texto(clave, { nombre, motivo }) });
        return true;
      },
      cambioLaCuenta: () => !sigueAbierto.current && !mismaCuenta(),
      alResponder: async () => {
        await releer();
        // Mientras tanto pudo entrar otra cuenta: a ella no se le dice el nombre (RF-TAL-10).
        if (!sigueAbierto.current) return;
        avisar({ texto: texto("talento.postulantes.respuesta_enviada", { nombre }) });
        alCerrar();
      },
      alNoEstar: () => void releer(),
      releer: () => Promise.all([ponerAlDia(), releer()]),
    });
  // Lo que se tocó pudo irse con lo que llegó: el foco vuelve al título del diálogo, no a la página (EX-18).
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (leido !== null && !ocupado && document.activeElement === document.body)
      caja.current?.closest("dialog")?.querySelector("h2")?.focus();
  }, [leido, ocupado]);

  return (
    <Dialogo
      abierto
      titulo={texto("talento.postulantes.responder_a", { nombre })}
      volver={texto("talento.mis_postulaciones.volver_sin_cambios")}
      alVolver={() => {
        // Si no se supo si llegó, la lista dice cómo quedó.
        if (sinSaberse()) void releer();
        alCerrar();
      }}
      pie={null}
      ocupado={ocupado}
    >
      <Pila>
        <div ref={caja} hidden />
        {leido === null ? (
          <Parrafo tono="suave">{texto("talento.cargando")}</Parrafo>
        ) : !leido.ok ? (
          <>
            <AvisoDeError>{textoDelFallo(leido)}</AvisoDeError>
            <Boton
              intent="secundario"
              onClick={() => {
                limpiarError();
                void ponerAlDia();
              }}
            >
              {texto("talento.error.reintentar")}
            </Boton>
          </>
        ) : pasos.length > 0 ? (
          respuestas(null)
        ) : (
          <AvisoDeError>{error ?? texto("talento.postulantes.ya_respondida")}</AvisoDeError>
        )}
        {/* Si alguien respondió antes, dónde quedó. */}
        <Anuncio>
          {etapa && etapa !== fila.etapa ? (
            <Parrafo>
              {texto("talento.postulantes.ahora_esta_en", {
                etapa: texto(NOMBRE_DE_LA_ETAPA[etapa]),
              })}
            </Parrafo>
          ) : null}
        </Anuncio>
      </Pila>
      {confirmacion}
    </Dialogo>
  );
}
