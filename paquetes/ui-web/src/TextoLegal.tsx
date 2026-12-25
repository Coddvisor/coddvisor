// El texto de un documento legal (RF-TAL-34): el que entrega el abogado, ya
// convertido a HTML. El único HTML que acepta es el de convertirDocumento
// (@coddvisor/textos/documentos), que escapa todo lo que no es título, párrafo
// o lista: nunca se le pasa lo que escribió una persona en la web.
import { textoLegal } from "@coddvisor/ui-recetas";

export function TextoLegal({ html }: { readonly html: string }) {
  return <div className={textoLegal()} dangerouslySetInnerHTML={{ __html: html }} />;
}
