// RF-TAL-29: los datos del CV del país del catálogo que se sirve («PE» para es-PE). Vienen con la página: elegir un
// oficio no pide nada, así que ningún pedido dice cuál eligió la persona. Es la misma regla que src/pais.ts, que esta
// página no puede importar porque trae los textos de toda la web (RF-TAL-27).
import { IDIOMA } from "@coddvisor/textos/cv";
import { type CvDePais, leerCvDePais } from "./datos.ts";
import generado from "./generado/cv.json" with { type: "json" };

/** Los datos del país de un idioma. Un país sin los suyos es un error de quien lo sumó: lo frena su prueba. */
export function datosDelCv(idioma = IDIOMA): CvDePais {
  const pais = new Intl.Locale(idioma).maximize().region ?? "";
  return leerCvDePais((generado.paises as Readonly<Record<string, unknown>>)[pais], pais);
}
