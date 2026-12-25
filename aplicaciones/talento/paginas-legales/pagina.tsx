// Las páginas /privacidad/ y /terminos/ (RF-TAL-34), escritas al compilar: HTML
// fijo, sin JavaScript, que se lee sin cuenta y con la base caída. No son una
// pantalla de la web: no pasan por el enrutador ni suman peso a las demás
// (RF-TAL-27). Todo lo que dicen sale del catálogo y de los documentos.
//
// Promete: una página por cada una que tenga texto; una sin ninguna versión no
// se escribe. De cada documento van la versión que rige al compilar y las que
// vienen. Asume que los documentos ya pasaron por leerDocumentos.
import { fechaCompleta, formatoDe, IDIOMA, texto } from "@coddvisor/textos";
import {
  convertirDocumento,
  type Documento,
  type DocumentoLegal,
} from "@coddvisor/textos/documentos";
import { Apartado, MarcoDeEntrada, Parrafo, TextoLegal, Titulo } from "@coddvisor/ui-web";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

export interface LoQueLlevanLasPaginas {
  readonly documentos: readonly DocumentoLegal[];
  /** El instante de la compilación: con él se sabe qué versión rige. */
  readonly ahora: Date;
  /** Las direcciones de lo que la compilación ya emitió. */
  readonly estilos: readonly string[];
  readonly logo: string;
  readonly logoOscuro: string;
  readonly icono: string;
}

export interface Pagina {
  readonly archivo: string;
  readonly html: string;
}

/** La versión que rige y las que vienen; si ninguna rige todavía, todas. */
function aLaVista(
  documentos: readonly DocumentoLegal[],
  documento: Documento,
  ahora: Date,
): readonly DocumentoLegal[] {
  // El país es el del catálogo que se sirve: un documento de otro país no se mezcla.
  const pais = new Intl.Locale(IDIOMA).maximize().region;
  const serie = documentos.filter((d) => d.documento === documento && d.pais === pais);
  const rige = serie.findLastIndex((d) => Date.parse(d.rigeDesde) <= ahora.getTime());
  return serie.slice(Math.max(rige, 0));
}

function versiones(serie: readonly DocumentoLegal[], nivel: 2 | 3): ReactNode {
  return serie.map((d) => (
    <article key={d.numero}>
      <Parrafo tono="suave">
        {texto("talento.legal.version", {
          numero: String(d.numero),
          // La fecha escrita en el registro, que ya es la del país: sin pasarla por otra zona.
          fecha: fechaCompleta(`${d.rigeDesde.slice(0, 10)}T12:00:00Z`, "UTC", formatoDe(d.pais)),
        })}
      </Parrafo>
      <TextoLegal html={convertirDocumento(d.texto, nivel)} />
    </article>
  ));
}

function pagina(
  entrada: LoQueLlevanLasPaginas,
  archivo: string,
  titulo: string,
  contenido: ReactNode,
): Pagina {
  const html = renderToStaticMarkup(
    <html lang={IDIOMA} data-producto="talento" data-tema="oscuro">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="dark" />
        <title>{titulo}</title>
        <link rel="icon" href={entrada.icono} type="image/svg+xml" />
        {entrada.estilos.map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
      </head>
      <body>
        <MarcoDeEntrada
          nombre={texto("talento.marco.nombre")}
          logo={entrada.logo}
          logoOscuro={entrada.logoOscuro}
          textos={null}
        >
          <Titulo>{titulo}</Titulo>
          {contenido}
        </MarcoDeEntrada>
      </body>
    </html>,
  );
  return { archivo, html: `<!doctype html>${html}` };
}

export function armarPaginasLegales(entrada: LoQueLlevanLasPaginas): Pagina[] {
  const { documentos, ahora } = entrada;
  const paginas: Pagina[] = [];

  const privacidad = aLaVista(documentos, "privacidad", ahora);
  if (privacidad.length > 0)
    paginas.push(
      pagina(
        entrada,
        "privacidad/index.html",
        texto("talento.legal.privacidad"),
        versiones(privacidad, 2),
      ),
    );

  const secciones = (
    [
      ["terminos-persona", "talento.legal.persona"],
      ["terminos-negocio", "talento.legal.negocio"],
    ] as const
  )
    .map(([documento, clave]) => ({ clave, serie: aLaVista(documentos, documento, ahora) }))
    .filter((s) => s.serie.length > 0);
  if (secciones.length > 0)
    paginas.push(
      pagina(
        entrada,
        "terminos/index.html",
        texto("talento.legal.terminos"),
        secciones.map((s) => (
          <Apartado key={s.clave} titulo={texto(s.clave)}>
            {versiones(s.serie, 3)}
          </Apartado>
        )),
      ),
    );

  return paginas;
}
