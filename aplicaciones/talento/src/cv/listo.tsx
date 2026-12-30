// RF-TAL-29: «Su CV está listo»: bajar el PDF y, si no bajó, qué hacer. El navegador no dice si el archivo llegó: la
// ayuda sale apenas se toca, y lo escrito sigue aquí.
import { texto } from "@coddvisor/textos/cv";
import {
  Anuncio,
  Apartado,
  AvisoFijo,
  Boton,
  Enlace,
  FilaDeBotones,
  IconoBajar,
  ListaDePuntos,
  Parrafo,
  Tarjeta,
} from "@coddvisor/ui-web";
import { useState } from "react";
import { TRABAJOS } from "../ancla-de-los-trabajos.ts";
import { bajarElPdf } from "./bajar.ts";
import type { CvDePais } from "./datos.ts";
import type { ElCv } from "./el-cv.ts";
import { type ElGuardado, estaEnElTelefono } from "./guardado.ts";
import { GuardarEnElTelefono } from "./guardar.tsx";
import { armarDocumento, conLasLetrasDelPdf } from "./modelo.ts";
import { EncabezadoDelPaso } from "./pregunta.tsx";

export function Listo({
  el,
  datos,
  guardado,
}: {
  readonly el: ElCv;
  readonly datos: CvDePais;
  readonly guardado: ElGuardado;
}) {
  const [archivo, setArchivo] = useState<string | null>(null);

  function bajar() {
    const doc = armarDocumento(conLasLetrasDelPdf(el.ahora()), datos);
    // Sin su nombre no hay CV: a esa pregunta, y de vuelta aquí.
    const [falta] = doc.falta;
    if (falta) return el.ir({ que: falta }, { paraBajar: true });
    setArchivo(bajarElPdf(doc, datos));
  }

  return (
    <>
      <EncabezadoDelPaso
        el={el}
        titulo={texto("talento.cv.listo.pregunta")}
        ayuda={texto("talento.cv.listo.ayuda")}
      />
      <FilaDeBotones>
        <Boton intent="principal" icono={<IconoBajar />} onClick={bajar}>
          {texto("talento.cv.listo.bajar")}
        </Boton>
      </FilaDeBotones>
      <Anuncio>
        {archivo ? (
          <AvisoFijo tono="correcto">
            {texto("talento.cv.listo.bajando", { archivo })} {texto("talento.cv.listo.prestado")}
          </AvisoFijo>
        ) : null}
      </Anuncio>
      {archivo ? (
        <Tarjeta titulo={texto("talento.cv.listo.no_bajo")}>
          <ListaDePuntos
            puntos={[
              texto("talento.cv.listo.no_bajo_otra_vez"),
              texto("talento.cv.listo.no_bajo_espacio"),
              texto("talento.cv.listo.no_bajo_navegador"),
            ]}
          />
        </Tarjeta>
      ) : null}
      <GuardarEnElTelefono el={el} guardado={guardado} />
      {/* En otra pestaña, para no perder lo escrito, y sin decir de dónde viene: a Talento no llega nada del CV. */}
      <Apartado titulo={texto("talento.cv.final.titulo")}>
        <Parrafo>{texto("talento.cv.final.texto")}</Parrafo>
        <Parrafo tono="suave">
          {texto("talento.cv.final.otra_pestana")}
          {/* El teléfono puede cerrar esta pestaña mientras mira la otra: que no pierda lo que armó. */}
          {archivo || estaEnElTelefono(guardado.estado)
            ? null
            : ` ${texto("talento.cv.final.antes")}`}
        </Parrafo>
        <Parrafo>
          <Enlace href={`/#${TRABAJOS}`} target="_blank" rel="noreferrer">
            {texto("talento.cv.final.enlace")}
          </Enlace>
        </Parrafo>
      </Apartado>
    </>
  );
}
