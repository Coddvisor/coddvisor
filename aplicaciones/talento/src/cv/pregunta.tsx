// RF-TAL-29, EX-10: el armado de cada pantalla del CV: «Atrás», cuánto falta, una sola pregunta, lo que la responde y un
// botón para seguir. Lo que se puede saltar lo dice y tiene su botón. Al llegar, el foco va a la pregunta, que se oye
// con su número (EX-18).
import { texto } from "@coddvisor/textos/cv";
import { BarraDeAvance, Boton, Encabezado, FilaDeBotones, Formulario } from "@coddvisor/ui-web";
import { type ReactNode, useEffect, useRef } from "react";
import { avanceDe, direccionDe, siguienteDe } from "./camino.ts";
import type { ElCv } from "./el-cv.ts";

/** Lleva el foco y la vista al principio de lo que acaba de llegar. */
export function useFocoAlLlegar<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    // Si llegó con algo que falta, a su campo.
    const campo = document.querySelector<HTMLElement>('main [aria-invalid="true"]');
    (campo ?? ref.current)?.focus({ preventScroll: true });
  }, []);
  return ref;
}

/** Si el botón que tenía el foco se va, sigue en la pregunta y no al principio de la página. */
export function enfocarLaPregunta(): void {
  document.querySelector<HTMLElement>('main h2[tabindex="-1"]')?.focus({ preventScroll: true });
}

export function EncabezadoDelPaso({
  el,
  titulo,
  ayuda,
}: {
  readonly el: ElCv;
  readonly titulo: string;
  readonly ayuda?: string | undefined;
}) {
  const ref = useFocoAlLlegar<HTMLHeadingElement>();
  const { paso } = el.lugar;
  const avance = avanceDe(paso, el.cv);
  return (
    <Encabezado
      titulo={texto("talento.cv.titulo")}
      volver={{
        texto: texto("talento.cv.atras"),
        // Quien lo abre en otra pestaña llega a la entrada; al tocarlo, vuelve un paso (pagina.tsx).
        href: direccionDe(paso, el.cv, location.pathname),
      }}
      pasos={
        // Con el CV ya listo no queda ningún paso.
        paso.que === "listo" ? undefined : (
          <BarraDeAvance valor={avance?.numero ?? 1} maximo={avance?.total ?? 1}>
            {avance
              ? texto("talento.cv.pregunta_de", {
                  numero: String(avance.numero),
                  total: String(avance.total),
                })
              : texto("talento.cv.ultimo_paso")}
          </BarraDeAvance>
        )
      }
      pregunta={titulo}
      refDeLaPregunta={ref}
      bajada={ayuda}
    />
  );
}

export function Pregunta({
  el,
  titulo,
  ayuda,
  alSeguir,
  sigue,
  saltar,
  otro,
  children,
}: {
  readonly el: ElCv;
  readonly titulo: string;
  readonly ayuda?: string | undefined;
  /** Al tocar «Seguir» o Enter en un campo. Quien no puede seguir se queda aquí, y lo dice. */
  readonly alSeguir: () => void;
  /** Lo que dice el botón, si no es «Seguir». */
  readonly sigue?: string | undefined;
  /** Si se puede saltar: si ya respondió algo, y cómo se deja en blanco. */
  readonly saltar?: { readonly hayAlgo: boolean; readonly dejarEnBlanco: () => void } | undefined;
  /** Otro botón en lugar de «Saltar». */
  readonly otro?: ReactNode;
  readonly children?: ReactNode;
}) {
  const alCv = siguienteDe(el.lugar.paso, el.cv).que === "revisa";
  return (
    <>
      <EncabezadoDelPaso el={el} titulo={titulo} ayuda={ayuda} />
      <Formulario
        // Tampoco las opciones y las tarjetas: el navegador anota en su disco lo tocado, para reponerlo.
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          alSeguir();
        }}
      >
        {children}
        <FilaDeBotones>
          <Boton type="submit" intent="principal">
            {el.vuelveARevisar
              ? texto("talento.cv.volver_a_mi_cv")
              : (sigue ?? texto(alCv ? "talento.cv.horarios.seguir" : "talento.cv.seguir"))}
          </Boton>
          {saltar ? (
            <Boton onClick={saltar.dejarEnBlanco}>
              {texto(saltar.hayAlgo ? "talento.cv.en_blanco" : "talento.cv.saltar")}
            </Boton>
          ) : (
            (otro ??
            (el.lugar.corrige !== undefined && !el.vuelveARevisar ? (
              <Boton onClick={el.volverARevisar}>{texto("talento.cv.volver_a_mi_cv")}</Boton>
            ) : null))
          )}
        </FilaDeBotones>
      </Formulario>
    </>
  );
}
