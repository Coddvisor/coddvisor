// «Responder» desde la tarjeta de una postulación ya abierta (RF-TAL-49), sin abrir su ficha: ofrece lo mismo que ella
// (respuestas.tsx) y no gasta otra lectura, ni ese día ni otro. Al abrirse lee en qué va, porque otra persona del
// equipo pudo responderla o invitarla desde que se cargó la lista.
import type {
  EtapaDePostulacion,
  PostulacionEnLista,
  Seguimiento,
} from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  Anuncio,
  AvisoDeError,
  Boton,
  Dialogo,
  Parrafo,
  Pila,
  useMensajePasajero,
} from "@coddvisor/ui-web";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Respuesta } from "./cliente.ts";
import { NOMBRE_DE_LA_ETAPA } from "./etapas.ts";
import { textoDelFallo } from "./fallo.ts";
import { leerSeguimiento } from "./postulantes-del-aviso.ts";
import { useRespuestas } from "./respuestas.tsx";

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
  const [leido, setLeido] = useState<Respuesta<Seguimiento> | null>(null);
  const sigueAbierto = useRef(true);
  const ponerAlDia = useCallback(async () => {
    const r = await leerSeguimiento(fila.id);
    if (sigueAbierto.current) setLeido(r);
    return r;
  }, [fila.id]);
  useEffect(() => {
    sigueAbierto.current = true;
    void ponerAlDia();
    return () => {
      sigueAbierto.current = false;
    };
  }, [ponerAlDia]);
  const seguimiento = leido?.ok ? leido.datos : null;
  const { pasos, respuestas, confirmacion, error, ocupado } = useRespuestas({
    id: fila.id,
    situacion: seguimiento?.situacion ?? fila.situacion,
    version: seguimiento?.version ?? fila.version,
    pasos: seguimiento?.pasos ?? [],
    motivos: seguimiento?.motivos ?? [],
    seguimiento,
    sinPrincipal: true,
    siCambio: texto("talento.postulantes.ya_respondida"),
    ponerAlDia,
    // Mientras envía no se cierra: solo pasa si se fue a otra página, y ahí ya no hay a quién decírselo.
    siSeCerro: () => !sigueAbierto.current,
    cambioLaCuenta: () => !sigueAbierto.current,
    alResponder: async () => {
      await releer();
      avisar({ texto: texto("talento.postulantes.respuesta_enviada", { nombre }) });
      alCerrar();
    },
    releer: () => Promise.all([ponerAlDia(), releer()]),
  });

  return (
    <Dialogo
      abierto
      titulo={texto("talento.postulantes.responder_a", { nombre })}
      volver={texto("talento.mis_postulaciones.volver_sin_cambios")}
      alVolver={alCerrar}
      pie={null}
      ocupado={ocupado}
    >
      <Pila>
        {leido === null ? (
          <Parrafo tono="suave">{texto("talento.cargando")}</Parrafo>
        ) : !leido.ok ? (
          <>
            <AvisoDeError>{textoDelFallo(leido)}</AvisoDeError>
            <Boton intent="secundario" onClick={() => void ponerAlDia()}>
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
