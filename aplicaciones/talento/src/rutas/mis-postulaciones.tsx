// Mis postulaciones (RF-TAL-09 y 15): la lista, de a una página, con el cupo
// de la persona como barra y cuándo se libera un lugar. Cada fila se toca
// entera, con su situación y su camino compacto (R12, T50). Cada postulación se abre en Una
// postulación (una-postulacion.tsx). Sin sesión, a entrar.
import type { MiPostulacionEnLista, MisPostulaciones } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  AvisoFijo,
  BarraDeAvance,
  Boton,
  Encabezado,
  IconoEnviar,
  ListaDeFilas,
  Pastilla,
  Vacio,
} from "@coddvisor/ui-web";
import { createRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { pedir } from "../cliente.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { frase } from "../formato.ts";
import { paisDelCatalogo } from "../pais.ts";
import { Camino } from "../piezas/camino.tsx";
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

const RESPONDER_ENTREVISTA = {
  hoy: "talento.mis_postulaciones.responder_entrevista_hoy",
  otro: "talento.mis_postulaciones.responder_entrevista",
} as const;
const IR_A_LA_ENTREVISTA = {
  hoy: "talento.mis_postulaciones.ir_a_la_entrevista_hoy",
  otro: "talento.mis_postulaciones.ir_a_la_entrevista",
} as const;

/**
 * La línea del final de la fila (RF-TAL-09): lo que pide hacer, o si no, el
 * plazo del negocio. Cuál va primero lo dice la base (loPrimero). El día y la
 * hora son los del local de la entrevista (EX-19).
 */
function notaDe(p: MiPostulacionEnLista) {
  if (p.loPrimero === "leer_mensaje") return texto("talento.mis_postulaciones.le_escribio");
  const e = p.entrevista;
  if (p.loPrimero && e) {
    const porResponder = p.loPrimero === "responder_entrevista";
    const dice = frase(
      porResponder ? RESPONDER_ENTREVISTA : IR_A_LA_ENTREVISTA,
      e.iniciaEn,
      {},
      e.zonaHoraria,
    );
    return porResponder ? (
      <Pastilla tono="aviso" forma="texto">
        {dice}
      </Pastilla>
    ) : (
      dice
    );
  }
  return p.ocupaCupo ? frase(RESPONDE_HASTA, p.venceEn) : undefined;
}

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

  const lleno = cupo.ocupadas >= cupo.cupo;
  return (
    <>
      <Encabezado
        titulo={texto("talento.mis_postulaciones.titulo")}
        bajada={texto("talento.mis_postulaciones.cupo_ayuda")}
        acciones={
          filas.length === 0 ? null : (
            <BotonALaPagina to="/" intent="secundario">
              {texto("talento.mis_postulaciones.buscar")}
            </BotonALaPagina>
          )
        }
      />
      <BarraDeAvance valor={cupo.ocupadas} maximo={cupo.cupo}>
        {texto("talento.mis_postulaciones.cupo", {
          ocupadas: String(cupo.ocupadas),
          cupo: String(cupo.cupo),
        })}
      </BarraDeAvance>
      {lleno && cupo.seLiberaEn ? (
        <AvisoFijo tono="aviso">{frase(CUPO_LLENO, cupo.seLiberaEn)}</AvisoFijo>
      ) : null}
      {filas.length === 0 ? (
        <Vacio
          titulo={texto("talento.mis_postulaciones.vacio_titulo")}
          detalle={texto("talento.mis_postulaciones.vacio_texto")}
          icono={<IconoEnviar />}
        >
          <BotonALaPagina to="/" intent="principal">
            {texto("talento.mis_postulaciones.buscar")}
          </BotonALaPagina>
        </Vacio>
      ) : (
        <ListaDeFilas
          nombre={texto("talento.mis_postulaciones.titulo")}
          filas={filas.map((p) => ({
            id: p.id,
            titulo: p.puesto,
            href: `/mis-postulaciones/${p.id}`,
            detalles: [p.distrito, frase(ENVIADA, p.enviadaEn)],
            estado: (
              <>
                <Pastilla tono={TONO[p.situacion]} forma="texto">
                  {texto(PARA_LA_PERSONA[p.situacion])}
                </Pastilla>
                <Camino compacto postulacion={{ situacion: p.situacion }} />
              </>
            ),
            nota: notaDe(p),
          }))}
        />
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
  staticData: { lado: "persona", pestana: "mis_postulaciones", ancho: "ancha" },
  loader: primeraPagina,
  component: Lista,
});
