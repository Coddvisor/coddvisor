// Mis postulaciones (RF-TAL-09 y 15): la lista, de a una página, con el cupo
// de la persona y cuándo se libera un lugar; y cada postulación, con su línea
// de tiempo, el motivo si el negocio lo dio, lo que envió y «Retirar», que
// pregunta antes porque no se deshace. Sin sesión, a entrar.
//
// Desde R4 (RF-TAL-11, 13 y 14), cada postulación trae además su entrevista
// (aceptarla o cancelarla; la dirección exacta, solo aceptada y en el local),
// cuándo vio su celular el negocio, y la conversación, que ella puede
// silenciar, con el negocio, al que puede bloquear. La entrevista aceptada
// cuya hora ya pasó se ve realizada: ya no se cancela. Desde R5 (RF-TAL-17),
// la persona reporta el aviso desde aquí, aunque ya no esté a la vista.
import type {
  Catalogos,
  ConversacionSilenciada,
  EntrevistaCambiada,
  MiEntrevista,
  MiPostulacion,
  MisPostulaciones,
  NegocioBloqueado,
  PostulacionRetirada,
} from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  Boton,
  Casilla,
  Confirmacion,
  LineaDeTiempo,
  ListaDeDatos,
  Parrafo,
  Pastilla,
  Tarjeta,
  Titulo,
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
import { BotonALaPagina, EnlaceALaPagina } from "../enlaces.ts";
import { textoDelFallo } from "../fallo.ts";
import { dia, frase, lista, momento, numero } from "../formato.ts";
import { paisDelCatalogo } from "../pais.ts";
import { MODALIDAD, PARA_LA_PERSONA, pasoDeLaLinea, TONO } from "../postulaciones.ts";
import { ReportarAviso } from "../reportar.tsx";
import { raiz } from "./raiz.tsx";

// Las frases con fecha junto a una postulación: una clave para cada caso (EX-19).
// El plazo para responder no puede ser ayer: va con su fecha completa.
const ENVIADA = {
  hoy: "talento.mis_postulaciones.enviada_hoy",
  ayer: "talento.mis_postulaciones.enviada_ayer",
  otro: "talento.mis_postulaciones.enviada",
} as const;
const CUPO_LLENO = {
  hoy: "talento.mis_postulaciones.cupo_lleno_hoy",
  otro: "talento.mis_postulaciones.cupo_lleno",
} as const;
const RESPONDE_HASTA = {
  hoy: "talento.mis_postulaciones.responde_hasta_hoy",
  otro: "talento.mis_postulaciones.responde_hasta",
} as const;

const ruta = (cursor?: string) =>
  `/api/talento/mis-postulaciones?pais=${encodeURIComponent(paisDelCatalogo())}${
    cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""
  }`;

async function primeraPagina(): Promise<MisPostulaciones> {
  const r = await pedir<MisPostulaciones>(ruta());
  if (r.ok) return r.datos;
  if (r.estado === 401 || r.estado === 403) throw redirect({ to: "/entrar" });
  throw new Error(r.clave);
}

function Lista() {
  const inicial = misPostulaciones.useLoaderData();
  const [filas, setFilas] = useState(inicial.postulaciones);
  const [siguiente, setSiguiente] = useState(inicial.siguiente);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { cupo } = inicial;
  // Al volver a la página, el enrutador puede traer los datos de nuevo: la lista empieza otra vez.
  const [desde, setDesde] = useState(inicial);
  if (desde !== inicial) {
    setDesde(inicial);
    setFilas(inicial.postulaciones);
    setSiguiente(inicial.siguiente);
  }

  async function mas() {
    if (!siguiente) return;
    setCargando(true);
    const r = await pedir<MisPostulaciones>(ruta(siguiente));
    setCargando(false);
    if (!r.ok) return setError(texto(r.clave));
    setFilas((f) => [...f, ...r.datos.postulaciones]);
    setSiguiente(r.datos.siguiente);
  }

  return (
    <>
      <Titulo>{texto("talento.mis_postulaciones.titulo")}</Titulo>
      <Tarjeta titulo={texto("talento.mis_postulaciones.cupo_titulo")}>
        <Parrafo>
          {texto("talento.mis_postulaciones.cupo", {
            ocupadas: String(cupo.ocupadas),
            cupo: String(cupo.cupo),
          })}
        </Parrafo>
        {cupo.ocupadas >= cupo.cupo && cupo.seLiberaEn ? (
          <Pastilla tono="aviso">{frase(CUPO_LLENO, cupo.seLiberaEn)}</Pastilla>
        ) : null}
        <Parrafo tono="suave">{texto("talento.mis_postulaciones.cupo_ayuda")}</Parrafo>
      </Tarjeta>
      {filas.length === 0 ? (
        <Tarjeta>
          <Titulo nivel={2}>{texto("talento.mis_postulaciones.vacio_titulo")}</Titulo>
          <Parrafo>{texto("talento.mis_postulaciones.vacio_texto")}</Parrafo>
          <BotonALaPagina to="/" intent="principal" ancho="completo">
            {texto("talento.mis_postulaciones.buscar")}
          </BotonALaPagina>
        </Tarjeta>
      ) : (
        filas.map((p) => (
          <Tarjeta key={p.id} titulo={p.puesto}>
            <Pastilla tono={TONO[p.situacion]}>{texto(PARA_LA_PERSONA[p.situacion])}</Pastilla>
            <ListaDeDatos
              datos={[
                { etiqueta: texto("talento.publico.distrito"), valor: p.distrito },
                {
                  etiqueta: frase(ENVIADA, p.enviadaEn),
                  valor: p.ocupaCupo
                    ? frase(RESPONDE_HASTA, p.venceEn)
                    : texto(PARA_LA_PERSONA[p.situacion]),
                },
              ]}
            />
            <EnlaceALaPagina to="/mis-postulaciones/$id" params={{ id: p.id }}>
              {texto("talento.mis_postulaciones.ver")}
            </EnlaceALaPagina>
          </Tarjeta>
        ))
      )}
      {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      {siguiente ? (
        <Boton intent="secundario" ancho="completo" cargando={cargando} onClick={mas}>
          {texto("talento.mis_postulaciones.mas")}
        </Boton>
      ) : null}
    </>
  );
}

export const misPostulaciones = createRoute({
  getParentRoute: () => raiz,
  path: "/mis-postulaciones",
  staticData: { lado: "persona", pestana: "mis_postulaciones", ancho: "columna" },
  loader: primeraPagina,
  component: Lista,
});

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

function Detalle() {
  const { postulacion: p, cat, mensajes } = miPostulacion.useLoaderData();
  const router = useRouter();
  const [preguntando, setPreguntando] = useState<Pregunta | null>(null);
  const [ocupado, setOcupado] = useState<Accion | null>(null);
  // El error se dice donde se tocó: en la pregunta, en la tarjeta de la
  // entrevista o en la de la conversación, nunca lejos de la vista.
  const [fallo, setFallo] = useState<{ que: Accion; texto: string } | null>(null);
  const errorDe = (que: Accion) => (fallo?.que === que ? fallo.texto : null);
  const tituloDeLaEntrevista = useRef<HTMLHeadingElement>(null);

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
  ) {
    setOcupado(que);
    setFallo(null);
    try {
      const r = await operar<T>(clave, ruta, { cuerpo });
      if (!r.ok) return setFallo({ que, texto: textoDelFallo(r) });
      setPreguntando(null);
      await router.invalidate({ sync: true });
      // El botón que se tocó ya no está: el foco va al título de la entrevista, no se pierde.
      if (que === "aceptar" || que === "cancelar") tituloDeLaEntrevista.current?.focus();
    } finally {
      setOcupado(null);
    }
  }

  const retirar = () =>
    hacer<PostulacionRetirada>(
      "retirar",
      `retirar:${p.id}`,
      `/api/talento/mis-postulaciones/${p.id}/retirar`,
      {},
    );
  const bloquear = () =>
    hacer<NegocioBloqueado>(
      "bloquear",
      `bloquear:${p.id}`,
      `/api/talento/mis-postulaciones/${p.id}/bloquear`,
      {},
    );
  const silenciar = (silenciada: boolean) =>
    hacer<ConversacionSilenciada>(
      "silenciar",
      `silenciar:${p.id}`,
      `/api/talento/mis-postulaciones/${p.id}/silenciar`,
      { silenciada },
    );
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
  const situacion = e ? situacionDeLaEntrevista(e) : null;
  // Las horas de la ventana del celular: sin política vigente no se dice un número.
  const horas = e?.horasCelularDespues == null ? null : numero(e.horasCelularDespues);
  const escribible = p.situacion === "me_interesa" && !p.negocioBloqueado;
  return (
    <>
      <Titulo>{p.puesto}</Titulo>
      <Pastilla tono={TONO[p.situacion]}>{texto(PARA_LA_PERSONA[p.situacion])}</Pastilla>
      {p.ocupaCupo ? <Parrafo>{frase(RESPONDE_HASTA, p.venceEn)}</Parrafo> : null}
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
          {e.direccionPorRevisar ? (
            <Parrafo tono="suave">{texto("talento.entrevista.direccion_por_revisar")}</Parrafo>
          ) : vigente ? (
            <Parrafo tono="suave">
              {texto(
                vigente.modalidad === "por_llamada"
                  ? "talento.entrevista.le_llaman"
                  : vigente.situacion === "propuesta"
                    ? "talento.entrevista.direccion_al_aceptar"
                    : "talento.entrevista.hora_del_local",
              )}
            </Parrafo>
          ) : null}
          {vigente?.situacion === "propuesta" && horas ? (
            <Parrafo tono="suave">
              {texto("talento.entrevista.celular_al_aceptar", { horas })}
            </Parrafo>
          ) : null}
          {errorDe("aceptar") ? <AvisoDeError>{errorDe("aceptar")}</AvisoDeError> : null}
          {vigente?.situacion === "propuesta" && !vigente.direccionPorRevisar ? (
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
          {horas ? (
            <Parrafo tono="suave">{texto("talento.celular_visto.texto", { horas })}</Parrafo>
          ) : null}
        </Tarjeta>
      ) : null}
      {conConversacion ? (
        <Tarjeta titulo={texto("talento.conversacion.titulo")}>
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
      {p.sePuedeRetirar ? (
        <Boton intent="secundario" ancho="completo" onClick={() => setPreguntando("retirar")}>
          {texto("talento.mis_postulaciones.retirar")}
        </Boton>
      ) : null}
      <Confirmacion
        abierta={preguntando === "retirar"}
        titulo={texto("talento.mis_postulaciones.retirar_titulo")}
        confirmar={texto("talento.mis_postulaciones.retirar_si")}
        volver={texto("talento.mis_postulaciones.volver_sin_cambios")}
        alConfirmar={retirar}
        alVolver={volver}
        cargando={ocupado === "retirar"}
        error={errorDe("retirar") ?? undefined}
      >
        <Parrafo>{texto("talento.mis_postulaciones.retirar_texto")}</Parrafo>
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
      <ReportarAviso
        clave={`reportar-postulacion:${p.id}`}
        ruta={`/api/talento/mis-postulaciones/${p.id}/reportar`}
        cat={cat}
      />
      <EnlaceALaPagina to="/trabajos/$id" params={{ id: p.avisoId }}>
        {texto("talento.mis_postulaciones.ver_aviso")}
      </EnlaceALaPagina>
      <EnlaceALaPagina to="/mis-postulaciones">
        {texto("talento.mis_postulaciones.volver")}
      </EnlaceALaPagina>
    </>
  );
}

export const miPostulacion = createRoute({
  getParentRoute: () => raiz,
  path: "/mis-postulaciones/$id",
  staticData: { lado: "persona", pestana: "mis_postulaciones", ancho: "columna" },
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
