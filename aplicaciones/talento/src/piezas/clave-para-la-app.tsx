// RF-TAL-18: preparar la app de códigos casi siempre pasa en el mismo celular
// donde está esa app. El servidor da la dirección otpauth:// completa: con ella
// se abre la app de un toque. La clave sigue a la vista y se copia con un
// botón, para quien tiene la app en otro equipo o no la abre así. La usan «Su
// equipo» y el panel del equipo de Coddvisor.
import { texto } from "@coddvisor/textos";
import { BotonEnlace, CopiarEnlace, Parrafo } from "@coddvisor/ui-web";

/** `direccion` es la otpauth:// del servidor, con la clave en «secret». */
export function ClaveParaLaApp({ direccion }: { readonly direccion: string }) {
  return (
    <>
      <Parrafo>{texto("talento.equipo.anotar_texto")}</Parrafo>
      <BotonEnlace intent="secundario" ancho="completo" href={direccion}>
        {texto("talento.equipo.abrir_app")}
      </BotonEnlace>
      <CopiarEnlace
        etiqueta={texto("talento.equipo.clave")}
        enlace={new URL(direccion).searchParams.get("secret") ?? ""}
        copiar={texto("talento.equipo.copiar_clave")}
        copiado={texto("talento.equipo.clave_copiada")}
        noSePudo={texto("talento.equipo.no_se_pudo_copiar_clave")}
      />
    </>
  );
}
