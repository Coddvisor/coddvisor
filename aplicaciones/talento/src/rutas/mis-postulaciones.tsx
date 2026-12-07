// Mis postulaciones (RF-TAL-09 y 15): la lista, de a una página, con el cupo
// de la persona y cuándo se libera un lugar; y cada postulación, con su línea
// de tiempo, el motivo si el negocio lo dio, lo que envió y «Retirar», que
// pregunta antes porque no se deshace. Sin sesión, a entrar.
import type {
  Catalogos,
  MiPostulacion,
  MisPostulaciones,
  PostulacionRetirada,
  SituacionDePostulacion,
} from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  Boton,
  Confirmacion,
  LineaDeTiempo,
  ListaDeDatos,
  Parrafo,
  Pastilla,
  Tarjeta,
  Titulo,
} from "@coddvisor/ui-web";
import { createRoute, notFound, redirect, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { pedir } from "../api.ts";
import { catalogos, nombre } from "../catalogos.ts";
import { BotonALaPagina, EnlaceALaPagina } from "../enlaces.ts";
import { fecha, lista } from "../formato.ts";
import { paisDelCatalogo } from "../pais.ts";
import { EN_LA_LINEA, PARA_LA_PERSONA, TONO } from "../postulaciones.ts";
import { raiz } from "./raiz.tsx";

/** Desde dónde la persona todavía puede retirarla (el catálogo de pasos de la base). */
const SE_RETIRA: ReadonlySet<SituacionDePostulacion> = new Set([
  "enviada",
  "me_interesa",
  "para_la_proxima",
  "esta_vez_no",
]);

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
          <Pastilla tono="aviso">
            {texto("talento.mis_postulaciones.cupo_lleno", { fecha: fecha(cupo.seLiberaEn) })}
          </Pastilla>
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
                  etiqueta: texto("talento.mis_postulaciones.enviada", {
                    fecha: fecha(p.enviadaEn),
                  }),
                  valor: p.ocupaCupo
                    ? texto("talento.mis_postulaciones.responde_hasta", { fecha: fecha(p.venceEn) })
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
  loader: primeraPagina,
  component: Lista,
});

function Detalle() {
  const { postulacion: p, cat } = miPostulacion.useLoaderData();
  const router = useRouter();
  const [preguntando, setPreguntando] = useState(false);
  const [retirando, setRetirando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function retirar() {
    setRetirando(true);
    setError(null);
    const r = await pedir<PostulacionRetirada>(`/api/talento/mis-postulaciones/${p.id}/retirar`, {
      metodo: "POST",
      cuerpo: { opId: crypto.randomUUID() },
    });
    setRetirando(false);
    if (!r.ok) return setError(texto(r.clave));
    setPreguntando(false);
    await router.invalidate();
  }

  const copia = p.copia;
  return (
    <>
      <Titulo>{p.puesto}</Titulo>
      <Pastilla tono={TONO[p.situacion]}>{texto(PARA_LA_PERSONA[p.situacion])}</Pastilla>
      {p.ocupaCupo ? (
        <Parrafo>
          {texto("talento.mis_postulaciones.responde_hasta", { fecha: fecha(p.venceEn) })}
        </Parrafo>
      ) : null}
      {p.motivo ? (
        <Tarjeta titulo={texto("talento.mis_postulaciones.motivo")}>
          <Parrafo>{nombre(cat.motivosDeRespuesta, p.motivo)}</Parrafo>
        </Tarjeta>
      ) : null}
      <Tarjeta titulo={texto("talento.mis_postulaciones.que_paso")}>
        <LineaDeTiempo
          nombre={texto("talento.mis_postulaciones.que_paso")}
          pasos={p.eventos.map((e) => ({
            titulo: texto(EN_LA_LINEA[e.hacia]),
            detalle: fecha(e.ocurridoEn),
          }))}
        />
      </Tarjeta>
      <Tarjeta titulo={texto("talento.mis_postulaciones.lo_que_envio")}>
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
          <Parrafo tono="suave">{texto("talento.mis_postulaciones.sin_datos")}</Parrafo>
        )}
      </Tarjeta>
      {error && !preguntando ? <AvisoDeError>{error}</AvisoDeError> : null}
      {SE_RETIRA.has(p.situacion) ? (
        <Boton intent="secundario" ancho="completo" onClick={() => setPreguntando(true)}>
          {texto("talento.mis_postulaciones.retirar")}
        </Boton>
      ) : null}
      <Confirmacion
        abierta={preguntando}
        titulo={texto("talento.mis_postulaciones.retirar_titulo")}
        confirmar={texto("talento.mis_postulaciones.retirar_si")}
        volver={texto("talento.mis_postulaciones.volver_sin_cambios")}
        alConfirmar={retirar}
        alVolver={() => {
          setPreguntando(false);
          setError(null);
        }}
        cargando={retirando}
        error={error ?? undefined}
      >
        <Parrafo>{texto("talento.mis_postulaciones.retirar_texto")}</Parrafo>
      </Confirmacion>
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
  loader: async ({ params }): Promise<{ postulacion: MiPostulacion; cat: Catalogos }> => {
    const [r, cat] = await Promise.all([
      pedir<MiPostulacion>(`/api/talento/mis-postulaciones/${params.id}`),
      catalogos(),
    ]);
    if (!r.ok) {
      if (r.estado === 404) throw notFound();
      if (r.estado === 401 || r.estado === 403) throw redirect({ to: "/entrar" });
      throw new Error(r.clave);
    }
    return { postulacion: r.datos, cat };
  },
  component: Detalle,
});
