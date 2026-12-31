// La pantalla de Novedades (RF-TAL-63), como la maqueta: lo que tiene por hacer, con su flecha, y lo que cambió, con su
// día. Cada fila se toca entera y abre su postulación. Al verla queda marcada hasta la noticia más nueva que mostró;
// las filas siguen diciendo «sin leer» hasta que la persona sale de la página. Baja aparte: la ruta y lo que carga
// están en novedades.tsx (RF-TAL-27).
import type {
  EntrevistaPorResponder,
  MisNovedades,
  NoticiaDeLaPersona,
} from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/cuenta";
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
import { useEffect, useRef, useState } from "react";
import { cuentaDe, quienMira } from "../al-volver.ts";
import { pedir } from "../cliente.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { dia, frase } from "../formato.ts";
import { RUTA_DE_VISTAS, rutaDeMisNovedades } from "../mis-novedades.ts";

const ruta = getRouteApi("/novedades");

const CUANDO = {
  hoy: "talento.novedades.entrevista.cuando_hoy",
  otro: "talento.novedades.entrevista.cuando",
} as const;

/** Los textos de cada fila, con su clave entera. Sin el nombre del negocio, la misma frase sin él (RF-TAL-04). */
const TEXTOS = {
  entrevista: {
    titulo: "talento.novedades.entrevista.titulo",
    conNombre: "talento.novedades.entrevista.texto",
    sinNombre: "talento.novedades.entrevista.texto_sin_nombre",
  },
  me_interesa: {
    titulo: "talento.novedades.me_interesa.titulo",
    conNombre: "talento.novedades.me_interesa.texto",
    sinNombre: "talento.novedades.me_interesa.texto_sin_nombre",
  },
  para_la_proxima: {
    titulo: "talento.novedades.para_la_proxima.titulo",
    conNombre: "talento.novedades.para_la_proxima.texto",
    sinNombre: "talento.novedades.para_la_proxima.texto_sin_nombre",
  },
  esta_vez_no: {
    titulo: "talento.novedades.esta_vez_no.titulo",
    conNombre: "talento.novedades.esta_vez_no.texto",
    sinNombre: "talento.novedades.esta_vez_no.texto_sin_nombre",
  },
  entrevista_cancelada: {
    titulo: "talento.novedades.entrevista_cancelada.titulo",
    conNombre: "talento.novedades.entrevista_cancelada.texto",
    sinNombre: "talento.novedades.entrevista_cancelada.texto_sin_nombre",
  },
  mensaje: {
    titulo: "talento.novedades.mensaje.titulo",
    conNombre: "talento.novedades.mensaje.texto",
    sinNombre: "talento.novedades.mensaje.texto_sin_nombre",
  },
  aviso_cerrado: {
    titulo: "talento.novedades.aviso_cerrado.titulo",
    conNombre: "talento.novedades.aviso_cerrado.texto",
    sinNombre: "talento.novedades.aviso_cerrado.texto_sin_nombre",
  },
  aviso_vencido: {
    titulo: "talento.novedades.aviso_vencido.titulo",
    conNombre: "talento.novedades.aviso_vencido.texto",
    sinNombre: "talento.novedades.aviso_vencido.texto_sin_nombre",
  },
} as const satisfies Readonly<Record<"entrevista" | NoticiaDeLaPersona["tipo"], object>>;

const laFrase = (
  tipo: keyof typeof TEXTOS,
  { negocio, puesto }: { readonly negocio: string | null; readonly puesto: string },
): string =>
  negocio === null
    ? texto(TEXTOS[tipo].sinNombre, { puesto })
    : texto(TEXTOS[tipo].conNombre, { negocio, puesto });

const enSuPostulacion = (id: string) => `/mis-postulaciones/${id}`;

const porHacer = (e: EntrevistaPorResponder): FilaDeNoticia => ({
  id: e.postulacionId,
  titulo: texto(TEXTOS.entrevista.titulo),
  href: enSuPostulacion(e.postulacionId),
  // El día y la hora son los del local: es cuando tiene que estar (EX-19).
  detalles: [laFrase("entrevista", e), frase(CUANDO, e.iniciaEn, {}, e.zonaHoraria)],
});

const loQueCambio = (n: NoticiaDeLaPersona): FilaDeNoticia => ({
  id: `${n.tipo} ${n.postulacionId}`,
  titulo: texto(TEXTOS[n.tipo].titulo),
  href: enSuPostulacion(n.postulacionId),
  detalles: [laFrase(n.tipo, n)],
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
    setCargando(false);
    setError(null);
  }
  // Lo que se pidió para otra lista, o para otra cuenta, no se suma a esta (RF-TAL-59).
  const deAhora = useRef(inicial);
  useEffect(() => {
    deAhora.current = inicial;
  }, [inicial]);
  // «Ver más» puede irse con lo que trae: el foco sigue en la primera fila nueva, que es lo que se pidió.
  const cambios = useRef<HTMLDivElement>(null);
  const [desdeCual, setDesdeCual] = useState<number | null>(null);
  useEffect(() => {
    if (desdeCual === null) return;
    cambios.current?.querySelectorAll<HTMLElement>("li a")[desdeCual]?.focus();
    setDesdeCual(null);
  }, [desdeCual]);

  useEffect(() => {
    const [nueva] = inicial.loQueCambio.filas;
    // De quien se leyó: si en otra pestaña entró otra cuenta, el servidor no marca las de ella.
    const mira = quienMira(router);
    if (!nueva?.sinLeer || !mira) return;
    // Si no se guarda, la campana sigue igual y se marca la próxima vez que la abra: no hay nada que decir.
    void pedir(RUTA_DE_VISTAS, {
      metodo: "POST",
      cuerpo: { hasta: nueva.ocurridoEn },
      deLaCuenta: cuentaDe(mira),
    });
  }, [inicial, router]);

  async function mas() {
    if (!siguiente) return;
    const mira = quienMira(router);
    setCargando(true);
    const r = await pedir<MisNovedades>(rutaDeMisNovedades(siguiente), {
      sinCache: true,
      ...(mira ? { deLaCuenta: cuentaDe(mira) } : {}),
    });
    if (deAhora.current !== inicial || quienMira(router) !== mira) return;
    setCargando(false);
    if (!r.ok) return setError(texto(r.clave));
    setError(null);
    setDesdeCual(filas.length);
    setFilas([...filas, ...r.datos.loQueCambio.filas]);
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
            <div ref={cambios}>
              <ListaDeFilas
                nombre={texto("talento.novedades.lo_que_cambio")}
                forma="noticias"
                filas={filas.map(loQueCambio)}
              />
            </div>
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
