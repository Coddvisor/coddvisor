// RF-TAL-29: guardar el CV en este teléfono, solo si la persona lo toca, con «Borrar» a la vista. Lo que no se pudo
// guardar se dice, y el CV se baja igual (EX-04).
import { texto } from "@coddvisor/textos/cv";
import {
  Anuncio,
  AvisoFijo,
  Boton,
  FilaDeBotones,
  IconoAlerta,
  Parrafo,
  Tarjeta,
  useMensajePasajero,
} from "@coddvisor/ui-web";
import { useEffect, useState } from "react";
import type { ElCv } from "./el-cv.ts";
import { type ElGuardado, type EstadoDelGuardado, estaEnElTelefono } from "./guardado.ts";

const DICE = {
  guardado: { tono: "correcto", clave: "talento.cv.guardar.guardado" },
  sin_espacio: { tono: "aviso", clave: "talento.cv.guardar.sin_espacio" },
  cambio_sin_guardar: { tono: "aviso", clave: "talento.cv.guardar.cambio_sin_guardar" },
  ya_no: { tono: "aviso", clave: "talento.cv.guardar.ya_no" },
} as const;

export function GuardarEnElTelefono({
  el,
  guardado: { estado, guardar, borrar },
}: {
  readonly el: ElCv;
  readonly guardado: ElGuardado;
}) {
  // El botón que se toca se va: el foco pasa a lo que se dice. Al llegar a la pantalla, no.
  const [toco, setToco] = useState(false);
  const quedo = estaEnElTelefono(estado);
  const dice = estado === "no" ? null : DICE[estado];
  return (
    <Tarjeta titulo={texto("talento.cv.guardar.titulo")}>
      {quedo ? null : <Parrafo>{texto("talento.cv.guardar.ayuda")}</Parrafo>}
      <Anuncio key={estado} conFoco={toco}>
        {dice ? (
          <AvisoFijo tono={dice.tono}>{texto(dice.clave)}</AvisoFijo>
        ) : toco ? (
          <AvisoFijo tono="correcto">{texto("talento.cv.guardar.borrado_aqui")}</AvisoFijo>
        ) : null}
      </Anuncio>
      <FilaDeBotones>
        {quedo ? (
          <Boton
            onClick={() => {
              borrar();
              setToco(true);
            }}
          >
            {texto("talento.cv.guardar.borrar")}
          </Boton>
        ) : (
          <Boton
            onClick={() => {
              guardar(el.ahora());
              setToco(true);
            }}
          >
            {texto("talento.cv.guardar.boton")}
          </Boton>
        )}
      </FilaDeBotones>
    </Tarjeta>
  );
}

/** Se guardaba solo y ya no (sin espacio, o por otra pestaña): se dice una vez, en la pregunta donde esté. */
export function AvisoDelCambio({ estado }: { readonly estado: EstadoDelGuardado }) {
  const pedirMensaje = useMensajePasajero();
  useEffect(() => {
    if (estado !== "cambio_sin_guardar" && estado !== "ya_no") return;
    pedirMensaje({ texto: texto(DICE[estado].clave), icono: <IconoAlerta /> });
  }, [estado, pedirMensaje]);
  return null;
}
