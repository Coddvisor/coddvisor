// Una postulación (RF-TAL-09, 11, 13, 14 y 17): en qué va, con su línea de
// tiempo, el motivo si el negocio lo dio, lo que envió y «Retirar», que
// pregunta antes porque no se deshace. Sin sesión, a entrar.
//
// Desde R4 (RF-TAL-11, 13 y 14), trae además su entrevista (aceptarla o
// cancelarla; la dirección exacta, solo aceptada y en el local; una invitación
// cuya hora ya pasó no se ofrece aceptar), cuándo vio su
// celular el negocio, y la conversación, que ella puede silenciar, con el
// negocio, al que puede bloquear. La entrevista aceptada cuya hora ya pasó se
// ve realizada: ya no se cancela. Desde R5 (RF-TAL-17), la persona reporta el
// aviso desde aquí, aunque ya no esté a la vista.
import type {
  Catalogos,
  ConversacionSilenciada,
  EntrevistaCambiada,
  MiEntrevista,
  MiPostulacion,
  NegocioBloqueado,
  PostulacionRetirada,
} from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  Boton,
  Casilla,
  Confirmacion,
  DosColumnas,
  Encabezado,
  LineaDeTiempo,
  ListaDeDatos,
  Parrafo,
  Pastilla,
  Tarjeta,
  useMensajePasajero,
} from "@coddvisor/ui-web";
import { createRoute, notFound, redirect, useRouter } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { catalogos, nombre } from "../catalogos.ts";
import { operar, pedir } from "../cliente.ts";
import {
  ConversacionDeLaPostulacion,
  type PrimeraPagina,
  primeraPagina as primerosMensajes,
} from "../conversacion.tsx";
import { EnlaceALaPagina } from "../enlaces.ts";
import { textoDelFallo } from "../fallo.ts";
import { dia, frase, lista, momento, numero } from "../formato.ts";
import { Camino, etapaDeHoy } from "../piezas/camino.tsx";
import { HorasDelCelular } from "../piezas/horas-del-celular.tsx";
import { MODALIDAD, PARA_LA_PERSONA, pasoDeLaLinea, TONO } from "../postulaciones.ts";
import { ReportarAviso } from "../reportar.tsx";
import { raiz } from "./raiz.tsx";

// El plazo para responder no puede ser ayer: va con su fecha completa (EX-19).
const RESPONDE_HASTA = {
  hoy: "talento.mis_postulaciones.responde_hasta_hoy",
  otro: "talento.mis_postulaciones.responde_hasta",
} as const;

/** Lo que se pregunta antes de hacerlo, porque no se deshace. */
type Pregunta = "retirar" | "cancelar" | "bloquear";
type Accion = Pregunta | "aceptar" | "silenciar";

/**
 * Hay conversación desde «Me interesa», o si quedaron mensajes de antes. Donde
 * nunca la hubo no se ofrece ni silenciarla ni bloquear al negocio.
 */
const hayConversacion = (p: MiPostulacion, mensajes: PrimeraPagina) =>
  p.situacion === "me_interesa" || (mensajes.ok && mensajes.datos.mensajes.length > 0);

/** Cómo se dice la situación de la entrevista, y su tono. */
function situacionDeLaEntrevista(e: MiEntrevista): {
  clave: string;
  tono: "correcto" | "espera" | "cerrado";
} {
  if (e.situacion === "aceptada")
    return { clave: "talento.entrevista.situacion.aceptada", tono: "correcto" };
  if (e.situacion === "realizada")
    return { clave: "talento.entrevista.situacion.realizada", tono: "cerrado" };
  if (e.situacion === "propuesta")
    return { clave: "talento.entrevista.situacion.propuesta", tono: "espera" };
  return {
    clave:
      e.canceladaPor === "persona"
        ? "talento.entrevista.situacion.cancelada_por_usted"
        : e.canceladaPor === "coddvisor"
          ? "talento.entrevista.situacion.cancelada_por_coddvisor"
          : "talento.entrevista.situacion.cancelada_por_el_negocio",
    tono: "cerrado",
  };
}

const rutaDeMensajes = (id: string) => `/api/talento/mis-postulaciones/${id}/mensajes`;

/** Las lecturas de un aviso que terminó sin respuesta: se quitan de la lista, no se retiran. */
const AVISO_TERMINADO: ReadonlySet<string> = new Set(["aviso_cerrado", "aviso_vencido"]);

function Detalle() {
  const { postulacion: p, cat, mensajes } = miPostulacion.useLoaderData();
  const router = useRouter();
  const avisar = useMensajePasajero();
  // El aviso ya terminó sin respuesta (RF-TAL-23): no se retira, se quita de la
  // lista, y la pregunta lo dice así. La pastilla sigue con la situación
  // guardada hasta que la pantalla muestre la lectura (solicitud 5).
  const terminado = AVISO_TERMINADO.has(p.situacionALaVista);
  const [preguntando, setPreguntando] = useState<Pregunta | null>(null);
  const [ocupado, setOcupado] = useState<Accion | null>(null);
  // El error se dice donde se tocó: en la pregunta, en la tarjeta de la
  // entrevista o en la de la conversación, nunca lejos de la vista.
  const [fallo, setFallo] = useState<{ que: Accion; texto: string } | null>(null);
  const errorDe = (que: Accion) => (fallo?.que === que ? fallo.texto : null);
  const tituloDeLaEntrevista = useRef<HTMLHeadingElement>(null);
  const tituloDelAviso = useRef<HTMLHeadingElement>(null);
  const tituloDeLaConversacion = useRef<HTMLHeadingElement>(null);

  /**
   * Una operación de la persona: al terminar bien, la página se vuelve a leer.
   * Sigue ocupada hasta que llega lo nuevo: mientras tanto, ningún botón manda
   * otro pedido. Sin `sync`, el enrutador vuelve a leer por detrás y la espera
   * termina antes.
   */
  async function hacer<T>(
    que: Accion,
    clave: string,
    ruta: string,
    cuerpo: Record<string, unknown>,
    // Si la página se vuelve a leer: no, cuando lo hecho la quita de la lista.
    releer: (datos: T) => boolean = () => true,
  ): Promise<T | null> {
    setOcupado(que);
    setFallo(null);
    try {
      const r = await operar<T>(clave, ruta, { cuerpo });
      if (!r.ok) {
        setFallo({ que, texto: textoDelFallo(r) });
        // La base no aceptó: lo que se ve ya no es lo que hay. Se vuelve a leer
        // para no seguir ofreciendo lo que va a negar. Sin respuesta o con el
        // servidor caído, la ficha se queda como está.
        if (que === "aceptar" && r.estado >= 400 && r.estado < 500) {
          await router.invalidate({ sync: true });
          tituloDeLaEntrevista.current?.focus();
        }
        return null;
      }
      setPreguntando(null);
      if (!releer(r.datos)) return r.datos;
      await router.invalidate({ sync: true });
      // El botón que se tocó ya no está: el foco va al título de su tarjeta, no se pierde.
      if (que === "aceptar" || que === "cancelar") tituloDeLaEntrevista.current?.focus();
      if (que === "retirar") tituloDelAviso.current?.focus();
      if (que === "bloquear") tituloDeLaConversacion.current?.focus();
      return r.datos;
    } finally {
      setOcupado(null);
    }
  }

  // Retirar ya se lo dijo al negocio: el mensaje lo cuenta, sin «Deshacer» (decisión 10 del plan), y
  // promete un lugar del cupo solo si la postulación lo ocupaba.
  const retirar = async () => {
    // Se lee antes: después de retirar, la postulación ya no ocupa cupo.
    const liberaCupo = p.ocupaCupo;
    const hecho = await hacer<PostulacionRetirada>(
      "retirar",
      `retirar:${p.id}`,
      `/api/talento/mis-postulaciones/${p.id}/retirar`,
      // Se retira desde lo que la persona vio: si ya cambió, la base no hace
      // nada y responde cómo está, y la página se vuelve a leer (RF-TAL-23).
      { desde: p.situacionALaVista },
      // Lo que se quitó de la lista ya no existe para ella: no se vuelve a leer.
      (d) => !(terminado && d.situacion === p.situacionALaVista),
    );
    if (!hecho) return;
    if (hecho.situacion === "retirada")
      return avisar({
        texto: texto(
          liberaCupo
            ? "talento.mis_postulaciones.retirada"
            : "talento.mis_postulaciones.retirada_sin_cupo",
        ),
      });
    if (terminado && hecho.situacion === p.situacionALaVista) {
      avisar({ texto: texto("talento.mis_postulaciones.quitada") });
      return void (await router.navigate({ to: "/mis-postulaciones" }));
    }
    // Cambió mientras la tenía abierta: la página ya se volvió a leer.
    avisar({ texto: texto("talento.mis_postulaciones.cambio_al_retirar") });
  };
  const bloquear = () =>
    hacer<NegocioBloqueado>(
      "bloquear",
      `bloquear:${p.id}`,
      `/api/talento/mis-postulaciones/${p.id}/bloquear`,
      {},
    );
  /**
   * Silenciar se hace sin preguntar y se puede deshacer (EX-11): a nadie le llega nada. Lo dice un mensaje
   * pasajero con «Deshacer». Lo que deshace no ofrece deshacer otra vez. Retirar y bloquear, en cambio,
   * preguntan antes y no tienen «Deshacer».
   */
  async function silenciar(silenciada: boolean, deshaciendo = false) {
    const hecho = await hacer<ConversacionSilenciada>(
      "silenciar",
      `silenciar:${p.id}`,
      `/api/talento/mis-postulaciones/${p.id}/silenciar`,
      { silenciada },
    );
    if (!hecho) return;
    avisar({
      texto: texto(
        silenciada ? "talento.conversacion.silenciada" : "talento.conversacion.ya_no_silenciada",
      ),
      deshacer: deshaciendo
        ? undefined
        : {
            texto: texto("talento.mensaje.deshacer"),
            alElegir: () => void silenciar(!silenciada, true),
          },
    });
  }
  const aceptar = (e: MiEntrevista) =>
    hacer<EntrevistaCambiada>(
      "aceptar",
      `aceptar:${e.id}`,
      `/api/talento/entrevistas/${e.id}/aceptar`,
      {
        version: e.version,
      },
    );
  const cancelar = (e: MiEntrevista) =>
    hacer<EntrevistaCambiada>(
      "cancelar",
      `cancelar:${e.id}`,
      `/api/talento/entrevistas/${e.id}/cancelar`,
      {
        version: e.version,
      },
    );

  const volver = () => {
    setPreguntando(null);
    setFallo(null);
  };

  const copia = p.copia;
  const e = p.entrevista && p.entrevista.situacion !== "olvidada" ? p.entrevista : null;
  const vigente = e && (e.situacion === "propuesta" || e.situacion === "aceptada") ? e : null;
  const conConversacion = hayConversacion(p, mensajes);
  // Una invitación cuya hora ya pasó sigue vigente (se puede cancelar), pero se
  // dice como lo que es.
  const yaPaso = vigente?.yaPaso === true;
  const situacion = e
    ? situacionDeLaEntrevista(yaPaso ? { ...e, situacion: "realizada" } : e)
    : null;
  // Una sola condición para «Aceptar» y para lo que se promete «al aceptar».
  const sePuedeAceptar =
    vigente?.situacion === "propuesta" &&
    !yaPaso &&
    !vigente.direccionPorRevisar &&
    !vigente.procesoDetenido;
  // Por qué ya no se puede aceptar, si la ficha lo sabe. La hora pasada manda:
  // las otras dos hablan de una invitación que todavía podría darse. Detenido el
  // proceso, el negocio no puede invitar a otra: no se le manda acordarla.
  const impedimento = yaPaso
    ? vigente?.procesoDetenido
      ? "talento.entrevista.ya_paso_y_detenido"
      : "talento.entrevista.ya_paso"
    : e?.direccionPorRevisar
      ? "talento.entrevista.direccion_por_revisar"
      : vigente?.procesoDetenido
        ? "talento.entrevista.proceso_detenido"
        : null;
  // Lo que la tarjeta explica de la entrevista.
  const explicacion =
    impedimento ??
    (vigente
      ? vigente.modalidad === "por_llamada"
        ? "talento.entrevista.le_llaman"
        : vigente.situacion === "propuesta"
          ? "talento.entrevista.direccion_al_aceptar"
          : "talento.entrevista.hora_del_local"
      : null);
  // Si la base negó aceptar y la ficha, ya releída, sabe por qué, se dice una
  // sola vez: la explicación, como aviso, para que también se anuncie.
  const errorAlAceptar = errorDe("aceptar");
  const avisoAlAceptar = errorAlAceptar && impedimento ? texto(impedimento) : errorAlAceptar;
  // Una pasada no se hizo: el camino no dice que está en la entrevista, igual que la lista.
  const entrevistaEnElCamino = yaPaso ? null : (e?.situacion ?? null);
  // Las horas de la ventana del celular: sin política vigente no se dice un número.
  const horas = e?.horasCelularDespues ?? null;
  const escribible = p.situacion === "me_interesa" && !p.negocioBloqueado;
  // Lo que dice cada hito del camino, debajo de su nombre.
  const detalles = {
    enviada: dia(p.enviadaEn),
    // La de una entrevista cancelada no va: ya no es un paso del camino.
    entrevista:
      e && e.situacion !== "cancelada" && !yaPaso ? momento(e.iniciaEn, e.zonaHoraria) : undefined,
    respuesta: p.ocupaCupo ? frase(RESPONDE_HASTA, p.venceEn) : undefined,
  };
  const lado = (
    <>
      {e ? (
        <Tarjeta titulo={texto("talento.entrevista.titulo")} refDelTitulo={tituloDeLaEntrevista}>
          {situacion ? <Pastilla tono={situacion.tono}>{texto(situacion.clave)}</Pastilla> : null}
          <ListaDeDatos
            datos={[
              {
                etiqueta: texto("talento.entrevista.cuando"),
                valor: momento(e.iniciaEn, e.zonaHoraria),
              },
              { etiqueta: texto("talento.entrevista.como"), valor: texto(MODALIDAD[e.modalidad]) },
              { etiqueta: texto("talento.publico.distrito"), valor: e.distrito },
              { etiqueta: texto("talento.entrevista.local"), valor: e.local },
              ...((e.situacion === "aceptada" || e.situacion === "realizada") &&
              e.modalidad === "en_local" &&
              !e.direccionPorRevisar
                ? [{ etiqueta: texto("talento.entrevista.direccion"), valor: e.direccion }]
                : []),
            ]}
          />
          {explicacion && !(errorAlAceptar && impedimento) ? (
            <Parrafo tono="suave">{texto(explicacion)}</Parrafo>
          ) : null}
          {sePuedeAceptar && horas ? (
            <HorasDelCelular clave="talento.entrevista.celular_al_aceptar" horas={horas} />
          ) : null}
          {avisoAlAceptar ? <AvisoDeError>{avisoAlAceptar}</AvisoDeError> : null}
          {vigente && sePuedeAceptar ? (
            <Boton
              intent="principal"
              ancho="completo"
              cargando={ocupado === "aceptar"}
              disabled={ocupado !== null}
              onClick={() => void aceptar(vigente)}
            >
              {texto("talento.entrevista.aceptar")}
            </Boton>
          ) : null}
          {vigente ? (
            <Boton
              intent="secundario"
              ancho="completo"
              disabled={ocupado !== null}
              onClick={() => setPreguntando("cancelar")}
            >
              {texto("talento.entrevista.cancelar")}
            </Boton>
          ) : null}
        </Tarjeta>
      ) : null}
      {p.celularVistoVeces > 0 || e?.aceptadaEn ? (
        <Tarjeta titulo={texto("talento.celular_visto.titulo")}>
          <Parrafo>
            {p.celularVistoVeces === 0
              ? texto("talento.celular_visto.ninguna")
              : p.celularVistoVeces === 1
                ? texto("talento.celular_visto.una")
                : texto("talento.celular_visto.veces", { veces: numero(p.celularVistoVeces) })}
          </Parrafo>
          {p.celularVistoEn.length > 0 ? (
            <LineaDeTiempo
              nombre={texto("talento.celular_visto.ultimas")}
              pasos={p.celularVistoEn.map((v) => ({ titulo: momento(v) }))}
            />
          ) : null}
          {horas ? <HorasDelCelular clave="talento.celular_visto.texto" horas={horas} /> : null}
        </Tarjeta>
      ) : null}
      <Tarjeta titulo={texto("talento.mis_postulaciones.el_aviso")} refDelTitulo={tituloDelAviso}>
        <EnlaceALaPagina to="/trabajos/$id" params={{ id: p.avisoId }}>
          {texto("talento.mis_postulaciones.ver_aviso")}
        </EnlaceALaPagina>
      </Tarjeta>
      {p.sePuedeRetirar ? (
        <Boton intent="secundario" ancho="completo" onClick={() => setPreguntando("retirar")}>
          {texto(
            terminado ? "talento.mis_postulaciones.quitar" : "talento.mis_postulaciones.retirar",
          )}
        </Boton>
      ) : null}
      <ReportarAviso
        clave={`reportar-postulacion:${p.id}`}
        ruta={`/api/talento/mis-postulaciones/${p.id}/reportar`}
        cat={cat}
      />
    </>
  );
  return (
    <>
      <Encabezado
        titulo={p.puesto}
        volver={{ texto: texto("talento.mis_postulaciones.volver"), href: "/mis-postulaciones" }}
        bajada={
          <>
            {p.distrito}{" "}
            <Pastilla tono={TONO[p.situacion]}>{texto(PARA_LA_PERSONA[p.situacion])}</Pastilla>
          </>
        }
      />
      {/* El camino va arriba: en el teléfono, la entrevista, con lo que hay que decidir, va justo después
          y no al fondo (T59). */}
      <DosColumnas
        lado={lado}
        nombreDelLado={texto("talento.mis_postulaciones.al_lado")}
        arriba={
          etapaDeHoy({ situacion: p.situacion, entrevista: entrevistaEnElCamino }) ? (
            <Tarjeta titulo={texto("talento.camino.titulo")}>
              <Camino
                postulacion={{ situacion: p.situacion, entrevista: entrevistaEnElCamino }}
                detalles={detalles}
              />
            </Tarjeta>
          ) : null
        }
      >
        {conConversacion ? (
          <Tarjeta
            titulo={texto("talento.conversacion.titulo")}
            refDelTitulo={tituloDeLaConversacion}
          >
            <ConversacionDeLaPostulacion
              ruta={rutaDeMensajes(p.id)}
              lado="persona"
              inicial={mensajes}
              nombre={texto("talento.conversacion.titulo")}
              escribible={escribible}
            />
            {escribible ? null : (
              <Parrafo tono="suave">
                {texto(
                  p.negocioBloqueado ? "talento.bloquear.hecho" : "talento.conversacion.cerrada",
                )}
              </Parrafo>
            )}
            {p.negocioBloqueado ? null : (
              <>
                {errorDe("silenciar") ? <AvisoDeError>{errorDe("silenciar")}</AvisoDeError> : null}
                <Casilla
                  etiqueta={texto("talento.conversacion.silenciar")}
                  ayuda={texto("talento.conversacion.silenciar_ayuda")}
                  checked={p.silenciada}
                  cargando={ocupado === "silenciar"}
                  disabled={ocupado !== null}
                  onChange={(ev) => void silenciar(ev.currentTarget.checked)}
                />
                <Boton
                  intent="enlace"
                  disabled={ocupado !== null}
                  onClick={() => setPreguntando("bloquear")}
                >
                  {texto("talento.bloquear.boton")}
                </Boton>
              </>
            )}
          </Tarjeta>
        ) : null}
        {p.motivo ? (
          <Tarjeta titulo={texto("talento.mis_postulaciones.motivo")}>
            <Parrafo>{nombre(cat.motivosDeRespuesta, p.motivo)}</Parrafo>
          </Tarjeta>
        ) : null}
        <Tarjeta titulo={texto("talento.mis_postulaciones.que_paso")}>
          <LineaDeTiempo
            nombre={texto("talento.mis_postulaciones.que_paso")}
            pasos={p.eventos.map((ev) => ({
              titulo: texto(pasoDeLaLinea(ev, "persona")),
              detalle: dia(ev.ocurridoEn),
            }))}
          />
        </Tarjeta>
        <Tarjeta titulo={texto("talento.mis_postulaciones.lo_que_envio")}>
          {copia ? (
            <ListaDeDatos
              datos={[
                { etiqueta: texto("talento.copia.nombre"), valor: copia.nombre },
                { etiqueta: texto("talento.publico.distrito"), valor: copia.distrito },
                {
                  etiqueta: texto("talento.copia.oficios"),
                  valor: lista(copia.oficios.map((o) => nombre(cat.oficios, o))),
                },
                { etiqueta: texto("talento.publico.experiencia"), valor: copia.experiencia },
                { etiqueta: texto("talento.copia.presentacion"), valor: copia.presentacion },
              ]}
            />
          ) : (
            <Parrafo tono="suave">{texto("talento.mis_postulaciones.sin_datos")}</Parrafo>
          )}
        </Tarjeta>
      </DosColumnas>
      <Confirmacion
        abierta={preguntando === "retirar"}
        titulo={texto(
          terminado
            ? "talento.mis_postulaciones.quitar_titulo"
            : "talento.mis_postulaciones.retirar_titulo",
        )}
        confirmar={texto(
          terminado
            ? "talento.mis_postulaciones.quitar_si"
            : "talento.mis_postulaciones.retirar_si",
        )}
        volver={texto("talento.mis_postulaciones.volver_sin_cambios")}
        alConfirmar={retirar}
        alVolver={volver}
        cargando={ocupado === "retirar"}
        error={errorDe("retirar") ?? undefined}
      >
        <Parrafo>
          {texto(
            terminado
              ? "talento.mis_postulaciones.quitar_texto"
              : p.ocupaCupo
                ? "talento.mis_postulaciones.retirar_texto"
                : "talento.mis_postulaciones.retirar_texto_sin_cupo",
          )}
        </Parrafo>
      </Confirmacion>
      <Confirmacion
        abierta={preguntando === "cancelar" && vigente !== null}
        titulo={texto("talento.entrevista.cancelar_titulo")}
        confirmar={texto("talento.entrevista.cancelar_si")}
        volver={texto("talento.mis_postulaciones.volver_sin_cambios")}
        alConfirmar={() => vigente && void cancelar(vigente)}
        alVolver={volver}
        cargando={ocupado === "cancelar"}
        error={errorDe("cancelar") ?? undefined}
      >
        <Parrafo>{texto("talento.entrevista.cancelar_texto")}</Parrafo>
      </Confirmacion>
      <Confirmacion
        abierta={preguntando === "bloquear"}
        titulo={texto("talento.bloquear.titulo")}
        confirmar={texto("talento.bloquear.si")}
        volver={texto("talento.mis_postulaciones.volver_sin_cambios")}
        alConfirmar={bloquear}
        alVolver={volver}
        cargando={ocupado === "bloquear"}
        error={errorDe("bloquear") ?? undefined}
      >
        <Parrafo>{texto("talento.bloquear.texto")}</Parrafo>
      </Confirmacion>
    </>
  );
}

export const miPostulacion = createRoute({
  getParentRoute: () => raiz,
  path: "/mis-postulaciones/$id",
  staticData: { lado: "persona", pestana: "mis_postulaciones", ancho: "ancha" },
  loader: async ({
    params,
  }): Promise<{ postulacion: MiPostulacion; cat: Catalogos; mensajes: PrimeraPagina }> => {
    // Siempre lo vigente: la entrevista y el celular cambian del otro lado.
    const [r, cat, mensajes] = await Promise.all([
      pedir<MiPostulacion>(`/api/talento/mis-postulaciones/${params.id}`, { sinCache: true }),
      catalogos(),
      primerosMensajes(rutaDeMensajes(params.id)),
    ]);
    if (!r.ok) {
      if (r.estado === 404) throw notFound();
      if (r.estado === 401 || r.estado === 403) throw redirect({ to: "/entrar" });
      throw new Error(r.clave);
    }
    return { postulacion: r.datos, cat, mensajes };
  },
  component: Detalle,
});
