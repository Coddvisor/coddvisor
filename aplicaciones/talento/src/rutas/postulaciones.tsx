// Quienes postulan a un aviso del negocio (RF-TAL-10 y 12). La lista no trae
// datos personales y verla no gasta lecturas; abrir una sí, y la pantalla lo
// dice antes. Abierta, se responde con uno de tres toques: «Me interesa»,
// «Para la próxima» o «Esta vez no», con un motivo de la lista.
import type {
  Aviso,
  Catalogos,
  PostulacionesDelAviso,
  PostulacionLeida,
  Respondida,
} from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  Boton,
  Eleccion,
  Formulario,
  ListaDeDatos,
  Parrafo,
  Pastilla,
  Pila,
  Tarjeta,
  Titulo,
} from "@coddvisor/ui-web";
import { createRoute, notFound, redirect, useRouter } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { pedir, type Respuesta } from "../api.ts";
import { catalogos, nombre } from "../catalogos.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { fecha, lista } from "../formato.ts";
import { PARA_EL_NEGOCIO, TONO } from "../postulaciones.ts";
import { raiz } from "./raiz.tsx";

/** Un fallo que la pantalla dice con su propio texto, sin salir de la página. */
type Fallo = { readonly clave: string; readonly detalle?: readonly string[] };

/** Lo que el negocio no puede arreglar desde aquí: a entrar, o a su cuenta si no tiene negocio. */
function aOtraPagina(r: Respuesta<unknown> & { ok: false }): never | void {
  if (r.estado === 401 || r.clave === "talento.errores.sin_sesion")
    throw redirect({ to: "/entrar" });
  if (r.estado === 404) throw notFound();
}

const textoDelFallo = (f: Fallo) =>
  f.clave === "talento.errores.sin_lecturas"
    ? texto(f.clave, { tope: f.detalle?.[0] ?? "" })
    : texto(f.clave);

const rutaDeLaLista = (aviso: string, cursor?: string) =>
  `/api/talento/negocio/avisos/${aviso}/postulaciones${
    cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""
  }`;

function Lista() {
  const datos = postulacionesDelAviso.useLoaderData();
  const { id } = postulacionesDelAviso.useParams();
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
            <Tarjeta
              key={p.id}
              titulo={texto("talento.postulantes.tarjeta", { fecha: fecha(p.enviadaEn) })}
            >
              <Pastilla tono={TONO[p.situacion]}>{texto(PARA_EL_NEGOCIO[p.situacion])}</Pastilla>
              <Parrafo tono="suave">
                {p.vistaPrimeraEn
                  ? texto("talento.postulantes.abierta", { fecha: fecha(p.vistaPrimeraEn) })
                  : texto("talento.postulantes.gasta")}
              </Parrafo>
              <EnlaceALaPagina to="/postulaciones/$id" params={{ id: p.id }}>
                {texto("talento.postulantes.abrir")}
              </EnlaceALaPagina>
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
  loader: async ({
    params,
  }): Promise<{ aviso: Aviso; pagina: PostulacionesDelAviso | null; fallo: Fallo | null }> => {
    const [aviso, pagina] = await Promise.all([
      pedir<Aviso>(`/api/talento/avisos/${params.id}`),
      pedir<PostulacionesDelAviso>(rutaDeLaLista(params.id)),
    ]);
    if (!aviso.ok) {
      aOtraPagina(aviso);
      if (aviso.estado === 403) throw redirect({ to: "/entrar" });
      throw new Error(aviso.clave);
    }
    if (pagina.ok) return { aviso: aviso.datos, pagina: pagina.datos, fallo: null };
    aOtraPagina(pagina);
    // Sin permiso de revisar en ese local: se dice en la página, no es un error de ella.
    if (pagina.estado === 403) return { aviso: aviso.datos, pagina: null, fallo: pagina };
    throw new Error(pagina.clave);
  },
  component: Lista,
});

/** Los toques del negocio sobre una postulación que espera respuesta. */
type ToqueDelNegocio = "me_interesa" | "para_la_proxima" | "esta_vez_no";

function Detalle() {
  const datos = postulacion.useLoaderData();
  const router = useRouter();
  const [situacion, setSituacion] = useState(datos.leida?.situacion ?? null);
  const [diciendoNo, setDiciendoNo] = useState(false);
  const [faltaMotivo, setFaltaMotivo] = useState(false);
  const [ocupado, setOcupado] = useState<ToqueDelNegocio | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [respondida, setRespondida] = useState(false);

  if (!datos.leida)
    return (
      <>
        <Titulo>{texto("talento.postulantes.titulo")}</Titulo>
        <AvisoDeError>{textoDelFallo(datos.fallo)}</AvisoDeError>
        <EnlaceALaPagina to="/avisos">{texto("talento.avisos.titulo")}</EnlaceALaPagina>
      </>
    );
  const p = datos.leida;
  const { cat, pideExperiencia } = datos;
  // Un motivo que pide algo del aviso solo vale si el aviso lo pide (la base lo revisa otra vez).
  const motivos = cat.motivosDeRespuesta.filter(
    (m) =>
      m.requiereDelAviso === null || (m.requiereDelAviso === "pide_experiencia" && pideExperiencia),
  );

  async function responder(toque: ToqueDelNegocio, motivo: string | null) {
    setOcupado(toque);
    setError(null);
    const r = await pedir<Respondida>(`/api/talento/negocio/postulaciones/${p.id}/toques`, {
      metodo: "POST",
      cuerpo: { opId: crypto.randomUUID(), toque, motivo, version: p.version },
    });
    setOcupado(null);
    if (!r.ok) {
      if (r.clave === "talento.errores.sin_sesion")
        return void (await router.navigate({ to: "/entrar" }));
      return setError(texto(r.clave));
    }
    setSituacion(r.datos.situacion);
    setDiciendoNo(false);
    setRespondida(true);
  }

  function enviarNo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const motivo = String(new FormData(form).get("motivo") ?? "");
    setFaltaMotivo(motivo === "");
    if (motivo === "")
      return void requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
    void responder("esta_vez_no", motivo);
  }

  const copia = p.copia;
  const actual = situacion ?? p.situacion;
  return (
    <>
      <Titulo>{texto("talento.postulantes.tarjeta", { fecha: fecha(p.enviadaEn) })}</Titulo>
      <Pastilla tono={TONO[actual]}>{texto(PARA_EL_NEGOCIO[actual])}</Pastilla>
      <Tarjeta>
        {copia ? (
          <ListaDeDatos
            datos={[
              { etiqueta: texto("talento.copia.nombre"), valor: copia.nombre ?? "" },
              { etiqueta: texto("talento.publico.distrito"), valor: copia.distrito ?? "" },
              {
                etiqueta: texto("talento.copia.oficios"),
                valor: lista(copia.oficios.map((o) => nombre(cat.oficios, o))),
              },
              { etiqueta: texto("talento.publico.experiencia"), valor: copia.experiencia ?? "" },
              { etiqueta: texto("talento.copia.presentacion"), valor: copia.presentacion ?? "" },
            ].filter((d) => d.valor !== "")}
          />
        ) : (
          <Parrafo tono="suave">{texto("talento.postulante.sin_datos")}</Parrafo>
        )}
        {p.cumpleLaEdad ? null : (
          <Pastilla tono="aviso">{texto("talento.postulante.no_cumple_edad")}</Pastilla>
        )}
      </Tarjeta>
      {respondida ? <Parrafo>{texto("talento.postulante.respondida")}</Parrafo> : null}
      {actual === "enviada" ? (
        <Tarjeta titulo={texto("talento.postulante.responder")}>
          <Parrafo tono="suave">{texto("talento.postulante.responder_texto")}</Parrafo>
          {error ? <AvisoDeError>{error}</AvisoDeError> : null}
          <Pila>
            <Boton
              intent="principal"
              ancho="completo"
              cargando={ocupado === "me_interesa"}
              disabled={ocupado !== null}
              onClick={() => responder("me_interesa", null)}
            >
              {texto("talento.postulante.me_interesa")}
            </Boton>
            <Boton
              intent="secundario"
              ancho="completo"
              cargando={ocupado === "para_la_proxima"}
              disabled={ocupado !== null}
              onClick={() => responder("para_la_proxima", null)}
            >
              {texto("talento.postulante.para_la_proxima")}
            </Boton>
            {diciendoNo ? (
              <Formulario onSubmit={enviarNo}>
                <Eleccion
                  leyenda={texto("talento.postulante.motivo")}
                  name="motivo"
                  opciones={motivos.map((m) => ({ valor: m.codigo, texto: texto(m.clave) }))}
                  error={faltaMotivo ? texto("talento.postulante.elija_motivo") : undefined}
                />
                <Boton
                  type="submit"
                  intent="secundario"
                  ancho="completo"
                  cargando={ocupado === "esta_vez_no"}
                  disabled={ocupado !== null}
                >
                  {texto("talento.postulante.enviar_no")}
                </Boton>
              </Formulario>
            ) : (
              <Boton
                intent="secundario"
                ancho="completo"
                disabled={ocupado !== null}
                onClick={() => setDiciendoNo(true)}
              >
                {texto("talento.postulante.esta_vez_no")}
              </Boton>
            )}
          </Pila>
        </Tarjeta>
      ) : error ? (
        <AvisoDeError>{error}</AvisoDeError>
      ) : null}
      <EnlaceALaPagina to="/avisos/$id/postulaciones" params={{ id: p.avisoId }}>
        {texto("talento.postulante.volver")}
      </EnlaceALaPagina>
    </>
  );
}

export const postulacion = createRoute({
  getParentRoute: () => raiz,
  path: "/postulaciones/$id",
  loader: async ({
    params,
  }): Promise<
    | { leida: PostulacionLeida; cat: Catalogos; pideExperiencia: boolean; fallo: null }
    | { leida: null; fallo: Fallo }
  > => {
    // Abrirla gasta una lectura del día: la lista lo dijo antes de llegar aquí.
    const [r, cat] = await Promise.all([
      pedir<PostulacionLeida>(`/api/talento/negocio/postulaciones/${params.id}/leer`, {
        metodo: "POST",
        cuerpo: { opId: crypto.randomUUID() },
      }),
      catalogos(),
    ]);
    if (!r.ok) {
      aOtraPagina(r);
      // Sin lecturas hoy o sin permiso: se dice en la página.
      if (r.estado === 422 || r.estado === 403) return { leida: null, fallo: r };
      throw new Error(r.clave);
    }
    const aviso = await pedir<Aviso>(`/api/talento/avisos/${r.datos.avisoId}`);
    return {
      leida: r.datos,
      cat,
      pideExperiencia: aviso.ok ? aviso.datos.pideExperiencia : false,
      fallo: null,
    };
  },
  component: Detalle,
});
