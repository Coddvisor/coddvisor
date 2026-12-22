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
  Boton,
  Confirmacion,
  Eleccion,
  Formulario,
  hayLadoALado,
  LineaDeTiempo,
  ListaDeDatos,
  Parrafo,
  Pastilla,
  Pila,
  Tarjeta,
  Titulo,
  useLadoALado,
} from "@coddvisor/ui-web";
import {
  createRoute,
  notFound,
  Outlet,
  redirect,
  useChildMatches,
  useRouter,
} from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { catalogos, nombre } from "../catalogos.ts";
import { operar, pedir, type Respuesta } from "../cliente.ts";
import {
  ConversacionDeLaPostulacion,
  type PrimeraPagina,
  primeraPagina as primerosMensajes,
} from "../conversacion.tsx";
import { EnlaceALaPagina } from "../enlaces.ts";
import { EntrevistaDeLaPostulacion } from "../entrevista-del-negocio.tsx";
import { Cargando } from "../estados.tsx";
import { type Fallo, textoDelFallo } from "../fallo.ts";
import { dia, frase, lista } from "../formato.ts";
import { misPermisos } from "../negocio.ts";
import { PARA_EL_NEGOCIO, pasoDeLaLinea, TONO, TOQUES } from "../postulaciones.ts";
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
const ABIERTA = {
  hoy: "talento.postulantes.abierta_hoy",
  ayer: "talento.postulantes.abierta_ayer",
  otro: "talento.postulantes.abierta",
} as const;

/** La entrevista de una fila, si tiene: en qué va y cuándo. */
function EntrevistaDeLaFila({ p }: { p: PostulacionEnLista }) {
  if (p.entrevistaSituacion === "propuesta" && p.entrevistaEn)
    return <Pastilla tono="espera">{frase(PROPUESTA, p.entrevistaEn)}</Pastilla>;
  if (p.entrevistaSituacion === "aceptada" && p.entrevistaEn)
    return <Pastilla tono="correcto">{frase(ACEPTADA, p.entrevistaEn)}</Pastilla>;
  if (p.entrevistaSituacion === "realizada" && p.entrevistaEn)
    return <Pastilla tono="cerrado">{frase(REALIZADA, p.entrevistaEn)}</Pastilla>;
  if (p.entrevistaSituacion === "cancelada")
    return <Pastilla tono="cerrado">{texto("talento.postulantes.entrevista_cancelada")}</Pastilla>;
  return null;
}

const rutaDeLaLista = (aviso: string, cursor?: string) =>
  `/api/talento/negocio/avisos/${aviso}/postulaciones${
    cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""
  }`;

function Lista() {
  const datos = postulacionesDelAviso.useLoaderData();
  const { id } = postulacionesDelAviso.useParams();
  const router = useRouter();
  const ladoALado = useLadoALado();
  const hayFicha = useChildMatches().length > 0;
  // Quien entró directo a una ficha no pidió la lista: se pide cuando se va a ver.
  const faltaLaLista = !datos.pedida && (ladoALado || !hayFicha);
  useEffect(() => {
    if (faltaLaLista)
      void router.invalidate({ filter: (m) => m.routeId === postulacionesDelAviso.id });
  }, [faltaLaLista, router]);
  const [filas, setFilas] = useState(datos.pagina?.postulaciones ?? []);
  const [siguiente, setSiguiente] = useState(datos.pagina?.siguiente ?? null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Al volver a la página, el enrutador puede traer los datos de nuevo: la lista empieza otra vez.
  const [desde, setDesde] = useState(datos);
  if (desde !== datos) {
    setDesde(datos);
    setFilas(datos.pagina?.postulaciones ?? []);
    setSiguiente(datos.pagina?.siguiente ?? null);
  }

  async function mas() {
    if (!siguiente) return;
    setCargando(true);
    const r = await pedir<PostulacionesDelAviso>(rutaDeLaLista(id, siguiente));
    setCargando(false);
    if (!r.ok) return setError(texto(r.clave));
    setFilas((f) => [...f, ...r.datos.postulaciones]);
    setSiguiente(r.datos.siguiente);
  }

  if (hayFicha) return <Outlet />;
  if (!datos.pedida) return <Cargando />;

  return (
    <>
      <Titulo>{texto("talento.postulantes.titulo")}</Titulo>
      <Parrafo tono="suave">{datos.aviso.puesto}</Parrafo>
      {datos.fallo ? (
        <AvisoDeError>{textoDelFallo(datos.fallo)}</AvisoDeError>
      ) : filas.length === 0 ? (
        <Tarjeta>
          <Parrafo>{texto("talento.postulantes.vacio")}</Parrafo>
        </Tarjeta>
      ) : (
        <>
          <Parrafo>{texto("talento.postulantes.texto")}</Parrafo>
          {filas.map((p) => (
            <Tarjeta key={p.id} titulo={frase(TARJETA, p.enviadaEn)}>
              <Pastilla tono={TONO[p.situacion]}>{texto(PARA_EL_NEGOCIO[p.situacion])}</Pastilla>
              <EntrevistaDeLaFila p={p} />
              {p.esSuya ? (
                // La que postuló antes de sumarse al negocio: no la lee ni la toca (CV093).
                <>
                  <Pastilla tono="cerrado">{texto("talento.postulantes.es_suya")}</Pastilla>
                  <Parrafo tono="suave">{texto("talento.postulantes.es_suya_texto")}</Parrafo>
                </>
              ) : (
                <>
                  <Parrafo tono="suave">
                    {p.vistaPrimeraEn
                      ? frase(ABIERTA, p.vistaPrimeraEn)
                      : texto("talento.postulantes.gasta")}
                  </Parrafo>
                  <EnlaceALaPagina
                    to="/avisos/$id/postulaciones/$postulacion"
                    params={{ id, postulacion: p.id }}
                  >
                    {texto("talento.postulantes.abrir")}
                  </EnlaceALaPagina>
                </>
              )}
            </Tarjeta>
          ))}
        </>
      )}
      {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      {siguiente ? (
        <Boton intent="secundario" ancho="completo" cargando={cargando} onClick={mas}>
          {texto("talento.postulantes.mas")}
        </Boton>
      ) : null}
      <EnlaceALaPagina to="/avisos/$id" params={{ id }}>
        {texto("talento.postulantes.volver")}
      </EnlaceALaPagina>
    </>
  );
}

export const postulacionesDelAviso = createRoute({
  getParentRoute: () => raiz,
  path: "/avisos/$id/postulaciones",
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "columna" },
  loader: async ({
    params,
    location,
  }): Promise<{
    aviso: Aviso;
    pagina: PostulacionesDelAviso | null;
    fallo: Fallo | null;
    /** Si la lista se pidió: con una ficha abierta en el teléfono no se ve, y no se pide. */
    pedida: boolean;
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
    if (!pagina) return { aviso: aviso.datos, pagina: null, fallo: null, pedida: false };
    if (pagina.ok) return { aviso: aviso.datos, pagina: pagina.datos, fallo: null, pedida: true };
    await aOtraPagina(pagina);
    // Sin permiso de revisar en ese local: se dice en la página, no es un error de ella.
    if (pagina.estado === 403)
      return { aviso: aviso.datos, pagina: null, fallo: pagina, pedida: true };
    throw new Error(pagina.clave);
  },
  // Elegir una ficha no pide la lista otra vez ni pierde lo cargado con «Ver más».
  shouldReload: ({ cause }) => cause === "enter",
  component: Lista,
});

/** Cada vez que se abre una postulación se pinta de nuevo: lo marcado en una no pasa a otra. */
function Ficha() {
  const { postulacion: id } = postulacion.useParams();
  return <Detalle key={id} />;
}

/**
 * La postulación que la dirección de antes acaba de leer: la de ahora no la pide otra vez. Se usa una vez.
 */
let recienLeida: PostulacionLeida | null = null;

/** Abrirla gasta una lectura del día. El op_id se reusa si la red falló, para no gastar dos. */
const leer = (id: string) =>
  operar<PostulacionLeida>(`leer:${id}`, `/api/talento/negocio/postulaciones/${id}/leer`, {});

const rutaDeMensajes = (id: string) => `/api/talento/negocio/postulaciones/${id}/mensajes`;

/** Lo que se está haciendo: qué toque se envía, o a cuál se le está eligiendo motivo. */
type Toque = PostulacionLeida["pasos"][number]["toque"];

/** La postulación que no se pudo abrir: sin lecturas hoy o sin permiso. */
function NoSeAbrio({ fallo }: { fallo: Fallo }) {
  return (
    <>
      <Titulo>{texto("talento.postulantes.titulo")}</Titulo>
      <AvisoDeError>{textoDelFallo(fallo)}</AvisoDeError>
      <EnlaceALaPagina to="/avisos">{texto("talento.avisos.titulo")}</EnlaceALaPagina>
    </>
  );
}

function Detalle() {
  const datos = postulacion.useLoaderData();
  const { id: aviso } = postulacionesDelAviso.useParams();
  const router = useRouter();
  const [pidiendoMotivo, setPidiendoMotivo] = useState<Toque | null>(null);
  const [faltaMotivo, setFaltaMotivo] = useState(false);
  const [ocupado, setOcupado] = useState<Toque | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [respondida, setRespondida] = useState(false);
  // Una respuesta que cancelaría la entrevista vigente espera aquí a que se confirme.
  const [confirmando, setConfirmando] = useState<{ toque: Toque; motivo: string | null } | null>(
    null,
  );

  if (!datos.leida) return <NoSeAbrio fallo={datos.fallo} />;
  const p = datos.leida;
  const { cat, puesto, seguimiento, falloDelSeguimiento, mensajes } = datos;
  const enMeInteresa = (seguimiento?.situacion ?? p.situacion) === "me_interesa";
  // Qué toques hay y si piden motivo lo dice el servidor, desde el catálogo de
  // pasos y la versión del aviso que aceptó la persona: la pantalla no lo decide.
  const pasos = p.pasos.filter((paso) => TOQUES[paso.toque] !== undefined);
  // Desde Me interesa, toda respuesta cierra lo que se empezó con la persona:
  // ninguna va como la principal, para que no se toque por costumbre.
  const principal = enMeInteresa ? undefined : pasos.find((paso) => !paso.requiereMotivo)?.toque;
  // Responder cancela la entrevista vigente (RF-TAL-14): se pregunta antes.
  const entrevistaVigente =
    seguimiento?.entrevista &&
    (seguimiento.entrevista.situacion === "propuesta" ||
      seguimiento.entrevista.situacion === "aceptada")
      ? seguimiento.entrevista
      : null;

  async function responder(toque: Toque, motivo: string | null, confirmado = false) {
    if (entrevistaVigente && !confirmado) {
      setError(null);
      return setConfirmando({ toque, motivo });
    }
    setOcupado(toque);
    setError(null);
    try {
      const r = await operar<Respondida>(
        `responder:${p.id}`,
        `/api/talento/negocio/postulaciones/${p.id}/toques`,
        { cuerpo: { toque, motivo, version: p.version } },
      );
      if (!r.ok) {
        if (r.clave === "talento.errores.sin_sesion")
          return void (await router.navigate({ to: "/entrar" }));
        return setError(texto(r.clave));
      }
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

  const copia = p.copia;
  return (
    <>
      <Titulo>{puesto ?? texto("talento.postulantes.titulo")}</Titulo>
      <Parrafo tono="suave">{frase(TARJETA, p.enviadaEn)}</Parrafo>
      <Pastilla tono={TONO[p.situacion]}>{texto(PARA_EL_NEGOCIO[p.situacion])}</Pastilla>
      <Tarjeta>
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
          <Parrafo tono="suave">{texto("talento.postulante.sin_datos")}</Parrafo>
        )}
        {p.cumpleLaEdad ? null : (
          <Pastilla tono="aviso">{texto("talento.postulante.no_cumple_edad")}</Pastilla>
        )}
      </Tarjeta>
      <Anuncio>
        {respondida ? <Parrafo>{texto("talento.postulante.respondida")}</Parrafo> : null}
      </Anuncio>
      {pasos.length > 0 ? (
        <Tarjeta titulo={texto("talento.postulante.responder")}>
          <Parrafo tono="suave">{texto("talento.postulante.responder_texto")}</Parrafo>
          {error ? <AvisoDeError>{error}</AvisoDeError> : null}
          <Pila>
            {pasos.map((paso) =>
              paso.requiereMotivo && pidiendoMotivo === paso.toque ? (
                <Formulario key={paso.toque} onSubmit={enviarConMotivo}>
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
                    cargando={ocupado === paso.toque}
                    disabled={ocupado !== null}
                  >
                    {texto("talento.postulante.enviar_no")}
                  </Boton>
                  <Boton
                    intent="enlace"
                    disabled={ocupado !== null}
                    onClick={() => {
                      setPidiendoMotivo(null);
                      setFaltaMotivo(false);
                    }}
                  >
                    {texto("talento.postulante.cancelar")}
                  </Boton>
                </Formulario>
              ) : (
                <Boton
                  key={paso.toque}
                  intent={paso.toque === principal ? "principal" : "secundario"}
                  ancho="completo"
                  cargando={ocupado === paso.toque}
                  disabled={ocupado !== null}
                  onClick={() =>
                    paso.requiereMotivo
                      ? setPidiendoMotivo(paso.toque)
                      : void responder(paso.toque, null)
                  }
                >
                  {texto(TOQUES[paso.toque] as string)}
                </Boton>
              ),
            )}
          </Pila>
        </Tarjeta>
      ) : error ? (
        <AvisoDeError>{error}</AvisoDeError>
      ) : null}
      {falloDelSeguimiento ? (
        <AvisoDeError>{textoDelFallo(falloDelSeguimiento)}</AvisoDeError>
      ) : null}
      {seguimiento ? (
        <EntrevistaDeLaPostulacion
          postulacion={p.id}
          entrevista={seguimiento.entrevista}
          primeraEntrevista={seguimiento.primeraEntrevista}
          enLocal={seguimiento.enLocal}
          sePuedeInvitar={
            enMeInteresa &&
            (seguimiento.entrevista === null || seguimiento.entrevista.situacion === "realizada")
          }
        />
      ) : null}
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
      <EnlaceALaPagina to="/avisos/$id/postulaciones" params={{ id: aviso }}>
        {texto("talento.postulante.volver")}
      </EnlaceALaPagina>
      <Confirmacion
        abierta={confirmando !== null && entrevistaVigente !== null}
        titulo={texto("talento.postulante.cancela_entrevista_titulo")}
        confirmar={texto("talento.postulante.cancela_entrevista_si")}
        volver={texto("talento.mis_postulaciones.volver_sin_cambios")}
        alConfirmar={() =>
          confirmando && void responder(confirmando.toque, confirmando.motivo, true)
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
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "columna" },
  // Nunca antes de tocarla: pedirla gasta una lectura (RF-TAL-10).
  preload: false,
  loader: async ({
    params,
  }): Promise<
    | {
        leida: PostulacionLeida;
        cat: Catalogos;
        puesto: string | null;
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
      // Sin lecturas hoy o sin permiso: se dice en la página.
      if (r.estado === 422 || r.estado === 403) return { leida: null, fallo: r };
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
    // El puesto nombra la página; si no llega, la página se nombra igual. La
    // entrevista y la conversación, desde «Me interesa»; leerlas no gasta lecturas.
    // Si lo leído ya dice «Me interesa», los mensajes van a la vez que lo demás.
    const conversacion = () => primerosMensajes(rutaDeMensajes(params.postulacion));
    const [aviso, seguimiento, aLaVez] = await Promise.all([
      pedir<Aviso>(`/api/talento/avisos/${r.datos.avisoId}`),
      pedir<Seguimiento>(`/api/talento/negocio/postulaciones/${params.postulacion}/seguimiento`, {
        sinCache: true,
      }),
      r.datos.situacion === "me_interesa" ? conversacion() : null,
    ]);
    const situacion = seguimiento.ok ? seguimiento.datos.situacion : r.datos.situacion;
    const mensajes = situacion === "me_interesa" ? (aLaVez ?? (await conversacion())) : null;
    return {
      leida: r.datos,
      cat,
      puesto: aviso.ok ? aviso.datos.puesto : null,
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
      // Sin lecturas hoy o sin permiso: se dice en la página, porque sin leerla no se sabe de qué aviso es.
      if (r.estado === 422 || r.estado === 403) return r;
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
