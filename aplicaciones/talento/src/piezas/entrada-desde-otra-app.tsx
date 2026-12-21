// RF-TAL-01: lo que se dice arriba del botón de Google a quien abrió la web
// dentro de otra aplicación: que desde ahí no se entra, y el enlace para
// copiarlo y abrirlo en su navegador. En su navegador no se ve nada.
import { texto } from "@coddvisor/textos";
import { AvisoFijo, CopiarEnlace } from "@coddvisor/ui-web";
import { esNavegadorDeOtraApp } from "../navegador-de-otra-app.ts";

/** `camino` es la página a la que hay que volver, con lo que lleve después de «#». */
export function EntradaDesdeOtraApp({ camino }: { readonly camino: string }) {
  if (!esNavegadorDeOtraApp(navigator.userAgent)) return null;
  return (
    <>
      <AvisoFijo tono="aviso">{texto("talento.entrar.otra_app")}</AvisoFijo>
      <CopiarEnlace
        etiqueta={texto("talento.entrar.enlace")}
        enlace={`${location.origin}${camino}`}
        copiar={texto("talento.entrar.copiar")}
        copiado={texto("talento.entrar.copiado")}
        noSePudo={texto("talento.entrar.no_se_pudo_copiar")}
      />
    </>
  );
}
