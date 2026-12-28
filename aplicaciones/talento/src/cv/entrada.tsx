// RF-TAL-29: la entrada del CV: qué es, qué no lleva y a dónde va lo que se escribe, antes de la primera pregunta.
import { texto } from "@coddvisor/textos/cv";
import {
  AvisoFijo,
  Boton,
  Encabezado,
  FilaDeBotones,
  IconoAlerta,
  IconoCorrecto,
  ListaDePuntos,
  useMensajePasajero,
} from "@coddvisor/ui-web";
import { useEffect } from "react";
import { INICIO } from "./camino.ts";
import type { ElCv } from "./el-cv.ts";
import { type ElGuardado, estaEnElTelefono } from "./guardado.ts";
import { crearCv } from "./modelo.ts";

function enfocarElTitulo() {
  const titulo = document.querySelector<HTMLElement>("main h1");
  titulo?.setAttribute("tabindex", "-1");
  titulo?.focus({ preventScroll: true });
}

/** Al volver a la entrada, el foco va a su título. Al abrir la página, no: nadie tocó nada todavía. */
function useFocoAlVolver() {
  useEffect(() => {
    if (!navigator.userActivation?.hasBeenActive) return;
    window.scrollTo({ top: 0 });
    enfocarElTitulo();
  }, []);
}

export function Entrada({ el, guardado }: { readonly el: ElCv; readonly guardado: ElGuardado }) {
  useFocoAlVolver();
  const pedirMensaje = useMensajePasajero();
  const hayUno = guardado.alEntrar !== null || estaEnElTelefono(guardado.estado);

  function seguirConEl() {
    if (guardado.alEntrar) {
      const suyo = guardado.seguirConEl();
      if (!suyo) return;
      el.cambiar(suyo);
    }
    el.ir({ que: "revisa" });
  }

  /** Aquí borrar es empezar de cero: no queda ni en el teléfono ni en la página. */
  function borrar() {
    const suyo = guardado.alEntrar ?? el.ahora();
    guardado.borrar();
    el.cambiar(crearCv());
    enfocarElTitulo();
    pedirMensaje({
      texto: texto("talento.cv.guardar.borrado"),
      deshacer: {
        texto: texto("talento.cv.guardar.deshacer"),
        alElegir: () => {
          if (!guardado.devolver(suyo)) {
            // El teléfono ya no lo dejó guardar: sigue en la página, listo para bajar.
            el.cambiar(suyo);
            el.ir({ que: "revisa" });
            return pedirMensaje({
              texto: texto("talento.cv.guardar.sin_espacio"),
              icono: <IconoAlerta />,
            });
          }
          // Si ya había empezado otro, vuelve a elegir: sigue con el suyo o lo borra.
          el.ir(INICIO, { reemplaza: true });
          enfocarElTitulo();
        },
      },
    });
  }

  return (
    <>
      <Encabezado
        titulo={texto("talento.cv.inicio.titulo")}
        bajada={texto("talento.cv.inicio.bajada")}
      />
      <ListaDePuntos
        icono={<IconoCorrecto />}
        puntos={[
          texto("talento.cv.inicio.sin_cuenta"),
          texto("talento.cv.inicio.no_lleva"),
          texto("talento.cv.inicio.nadie_lo_ve"),
          texto("talento.cv.inicio.se_borra"),
        ]}
      />
      {hayUno ? (
        <>
          <AvisoFijo tono="correcto">{texto("talento.cv.inicio.hay_guardado")}</AvisoFijo>
          <FilaDeBotones>
            <Boton intent="principal" onClick={seguirConEl}>
              {texto("talento.cv.inicio.seguir_con_el")}
            </Boton>
            <Boton onClick={borrar}>{texto("talento.cv.guardar.borrar")}</Boton>
          </FilaDeBotones>
        </>
      ) : (
        <FilaDeBotones>
          <Boton intent="principal" onClick={() => el.seguir()}>
            {texto("talento.cv.inicio.empezar")}
          </Boton>
        </FilaDeBotones>
      )}
    </>
  );
}
