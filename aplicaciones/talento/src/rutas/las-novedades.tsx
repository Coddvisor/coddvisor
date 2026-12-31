// Cómo se ve Novedades (RF-TAL-63), igual de los dos lados y como la maqueta: lo que tiene por hacer, con su flecha, y lo
// que cambió, con su día. Cada fila se toca entera. Al verla queda marcada hasta la noticia más nueva que mostró; las
// filas siguen diciendo «sin leer» hasta que la persona sale de la página. Qué dice cada fila lo pone la pantalla de cada
// lado: pantalla-de-novedades.tsx y novedades-del-negocio.tsx.
import { texto } from "@coddvisor/textos/novedades";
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
import { useRouter } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { quienMira } from "../al-volver.ts";
import { pedir } from "../cliente.ts";
import { dia } from "../formato.ts";
import { deQuien, type LadoConNovedades, rutaDeNovedades, rutaDeVistas } from "../mis-novedades.ts";

interface LoLeido<P, N> {
  readonly dias: number;
  readonly porHacer: { readonly filas: readonly P[] };
  readonly loQueCambio: { readonly filas: readonly N[]; readonly siguiente: string | null };
}
interface PropsDeLasNovedades<P, N> {
  readonly lado: LadoConNovedades;
  readonly inicial: LoLeido<P, N>;
  readonly porHacer: (p: P) => FilaDeNoticia;
  readonly loQueCambio: (n: N) => FilaDeNoticia;
  /** Lo que lleva a lo demás que hay por hacer, si no se muestra todo. */
  readonly hayMas: ReactNode;
  /** Qué puede hacer cuando no hay nada (EX-14). */
  readonly sinNada: ReactNode;
}

/** El día en que pasó, y si no lo había visto. */
export const cuandoPaso = (n: { readonly ocurridoEn: string; readonly sinLeer: boolean }) => ({
  texto: n.sinLeer
    ? texto("talento.novedades.sin_leer", { dia: dia(n.ocurridoEn) })
    : dia(n.ocurridoEn),
  instante: n.ocurridoEn,
});

export function LasNovedades<
  P,
  N extends { readonly ocurridoEn: string; readonly sinLeer: boolean },
>({ lado, inicial, porHacer, loQueCambio, hayMas, sinNada }: PropsDeLasNovedades<P, N>) {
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
    void pedir(rutaDeVistas(lado), {
      metodo: "POST",
      cuerpo: { hasta: nueva.ocurridoEn },
      ...deQuien(lado, mira),
    });
  }, [inicial, lado, router]);

  async function mas() {
    if (!siguiente) return;
    const mira = quienMira(router);
    setCargando(true);
    const r = await pedir<LoLeido<P, N>>(rutaDeNovedades(lado, siguiente), {
      sinCache: true,
      ...(mira ? deQuien(lado, mira) : {}),
    });
    if (deAhora.current !== inicial) return;
    setCargando(false);
    if (quienMira(router) !== mira) return;
    if (!r.ok) return setError(texto(r.clave));
    setError(null);
    setDesdeCual(filas.length);
    setFilas([...filas, ...r.datos.loQueCambio.filas]);
    setSiguiente(r.datos.loQueCambio.siguiente);
  }

  const pendientes = inicial.porHacer.filas;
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
          {sinNada}
        </Vacio>
      ) : null}
      {pendientes.length > 0 ? (
        <Apartado conLinea={false} titulo={texto("talento.novedades.por_hacer")}>
          <ListaDeFilas
            nombre={texto("talento.novedades.por_hacer")}
            forma="noticias"
            filas={pendientes.map(porHacer)}
          />
          {hayMas}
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
