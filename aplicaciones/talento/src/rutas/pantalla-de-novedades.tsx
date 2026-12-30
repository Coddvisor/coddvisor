// La pantalla de Novedades (RF-TAL-63), como la maqueta: lo que tiene por hacer, con su flecha, y lo que cambió, con su
// día. Cada fila se toca entera y abre su postulación. Al verla queda marcada hasta la noticia más nueva que mostró;
// las filas siguen diciendo «sin leer» hasta que la persona sale de la página. Baja aparte: la ruta y lo que carga
// están en novedades.tsx (RF-TAL-27).
import type {
  EntrevistaPorResponder,
  MisNovedades,
  NoticiaDeLaPersona,
} from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  Apartado,
  AvisoDeError,
  Boton,
  Encabezado,
  type FilaDeNoticia,
  IconoCampana,
  ListaDeFilas,
  Parrafo,
  Vacio,
} from "@coddvisor/ui-web";
import { getRouteApi, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { quienMira } from "../al-volver.ts";
import { pedir } from "../cliente.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { dia, frase } from "../formato.ts";
import { RUTA_DE_VISTAS, rutaDeMisNovedades } from "../mis-novedades.ts";

const ruta = getRouteApi("/novedades");

const CUANDO = {
  hoy: "talento.novedades.entrevista.cuando_hoy",
  otro: "talento.novedades.entrevista.cuando",
} as const;

/** Con el nombre del negocio, si lo muestra; si no, la misma frase sin él (RF-TAL-04). */
function conNombre(
  tipo: "entrevista" | NoticiaDeLaPersona["tipo"],
  { negocio, puesto }: { readonly negocio: string | null; readonly puesto: string },
): string {
  return negocio === null
    ? texto(`talento.novedades.${tipo}.texto_sin_nombre`, { puesto })
    : texto(`talento.novedades.${tipo}.texto`, { negocio, puesto });
}

const enSuPostulacion = (id: string) => `/mis-postulaciones/${id}`;

const porHacer = (e: EntrevistaPorResponder): FilaDeNoticia => ({
  id: e.postulacionId,
  titulo: texto("talento.novedades.entrevista.titulo"),
  href: enSuPostulacion(e.postulacionId),
  // El día y la hora son los del local: es cuando tiene que estar (EX-19).
  detalles: [conNombre("entrevista", e), frase(CUANDO, e.iniciaEn, {}, e.zonaHoraria)],
});

const loQueCambio = (n: NoticiaDeLaPersona): FilaDeNoticia => ({
  id: `${n.tipo} ${n.postulacionId}`,
  titulo: texto(`talento.novedades.${n.tipo}.titulo`),
  href: enSuPostulacion(n.postulacionId),
  detalles: [conNombre(n.tipo, n)],
  cuando: {
    texto: n.sinLeer
      ? texto("talento.novedades.sin_leer", { dia: dia(n.ocurridoEn) })
      : dia(n.ocurridoEn),
    instante: n.ocurridoEn,
  },
});

export function Novedades() {
  const inicial = ruta.useLoaderData();
  const router = useRouter();
  const [filas, setFilas] = useState(inicial.loQueCambio.filas);
  const [siguiente, setSiguiente] = useState(inicial.loQueCambio.siguiente);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Al volver a la página, el enrutador puede traer los datos de nuevo: la lista empieza otra vez.
  const [desde, setDesde] = useState(inicial);
  if (desde !== inicial) {
    setDesde(inicial);
    setFilas(inicial.loQueCambio.filas);
    setSiguiente(inicial.loQueCambio.siguiente);
  }

  useEffect(() => {
    const [nueva] = inicial.loQueCambio.filas;
    // De quien se leyó: si en otra pestaña entró otra cuenta, el servidor no marca las de ella.
    const cuenta = quienMira(router)?.split(" ")[0];
    if (!nueva?.sinLeer || !cuenta) return;
    // Si no se guarda, la campana sigue igual y se marca la próxima vez que la abra: no hay nada que decir.
    void pedir(RUTA_DE_VISTAS, {
      metodo: "POST",
      cuerpo: { hasta: nueva.ocurridoEn },
      deLaCuenta: cuenta,
    });
  }, [inicial, router]);

  async function mas() {
    if (!siguiente) return;
    setCargando(true);
    const r = await pedir<MisNovedades>(rutaDeMisNovedades(siguiente), { sinCache: true });
    setCargando(false);
    if (!r.ok) return setError(texto(r.clave));
    setError(null);
    setFilas((f) => [...f, ...r.datos.loQueCambio.filas]);
    setSiguiente(r.datos.loQueCambio.siguiente);
  }

  const pendientes = inicial.porHacer.filas;
  const quedan = inicial.porHacer.total - pendientes.length;
  const nada = pendientes.length === 0 && filas.length === 0;
  return (
    <>
      <Encabezado
        titulo={texto("talento.novedades.titulo")}
        bajada={texto("talento.novedades.bajada")}
      />
      {nada ? (
        <Vacio
          titulo={texto("talento.novedades.vacio_titulo")}
          detalle={texto("talento.novedades.vacio_texto", { dias: String(inicial.dias) })}
          icono={<IconoCampana />}
        >
          <BotonALaPagina to="/" intent="secundario">
            {texto("talento.mis_postulaciones.buscar")}
          </BotonALaPagina>
        </Vacio>
      ) : null}
      {pendientes.length > 0 ? (
        <Apartado conLinea={false} titulo={texto("talento.novedades.por_hacer")}>
          <ListaDeFilas
            nombre={texto("talento.novedades.por_hacer")}
            forma="noticias"
            filas={pendientes.map(porHacer)}
          />
          {quedan > 0 ? (
            <BotonALaPagina to="/mis-postulaciones" intent="secundario">
              {texto("talento.novedades.hay_mas", { cuantas: String(quedan) })}
            </BotonALaPagina>
          ) : null}
        </Apartado>
      ) : null}
      {nada ? null : (
        <Apartado conLinea={false} titulo={texto("talento.novedades.lo_que_cambio")}>
          {filas.length > 0 ? (
            <ListaDeFilas
              nombre={texto("talento.novedades.lo_que_cambio")}
              forma="noticias"
              filas={filas.map(loQueCambio)}
            />
          ) : (
            <Parrafo tono="suave">{texto("talento.novedades.nada_mas")}</Parrafo>
          )}
          {error ? <AvisoDeError>{error}</AvisoDeError> : null}
          {siguiente ? (
            <Boton intent="secundario" ancho="completo" cargando={cargando} onClick={mas}>
              {texto("talento.novedades.mas")}
            </Boton>
          ) : null}
        </Apartado>
      )}
    </>
  );
}
