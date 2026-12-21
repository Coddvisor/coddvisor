// Mis postulaciones (RF-TAL-09 y 15): la lista, de a una página, con el cupo
// de la persona y cuándo se libera un lugar. Cada postulación se abre en Una
// postulación (una-postulacion.tsx). Sin sesión, a entrar.
import type { MisPostulaciones } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  Boton,
  ListaDeDatos,
  Parrafo,
  Pastilla,
  Tarjeta,
  Titulo,
} from "@coddvisor/ui-web";
import { createRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { pedir } from "../cliente.ts";
import { BotonALaPagina, EnlaceALaPagina } from "../enlaces.ts";
import { frase } from "../formato.ts";
import { paisDelCatalogo } from "../pais.ts";
import { PARA_LA_PERSONA, TONO } from "../postulaciones.ts";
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
