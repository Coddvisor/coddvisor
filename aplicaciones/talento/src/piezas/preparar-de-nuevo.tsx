// Quien preparó su app de códigos y perdió la clave antes de confirmarla, por ejemplo al recargar la
// página, prepara otra. El servidor lo deja solo hasta el primer código: la app ya confirmada no se
// cambia así. La usan «Su equipo» y el panel del equipo de Coddvisor, para que se resuelva igual.
import { texto } from "@coddvisor/textos/negocio";
import { Boton, Parrafo } from "@coddvisor/ui-web";

export function PrepararDeNuevo({
  cargando,
  alPreparar,
}: {
  readonly cargando: boolean;
  readonly alPreparar: () => void;
}) {
  return (
    <>
      <Parrafo tono="suave">{texto("talento.integrantes.preparar_de_nuevo_texto")}</Parrafo>
      <Boton intent="enlace" cargando={cargando} onClick={alPreparar}>
        {texto("talento.integrantes.preparar_de_nuevo")}
      </Boton>
    </>
  );
}
