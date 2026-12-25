// Lo que se ve cuando una página tarda, no existe o falla: en palabras del dueño y
// con un paso que la persona puede tocar (EX-04). Nunca el mensaje del programa.
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { texto } from "@coddvisor/textos/web";
import { AvisoDeError, Boton } from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import { BotonALaPagina } from "./enlaces.ts";
import { FalloDeLaPagina } from "./fallo-de-la-pagina.ts";
import { TarjetaDeEntrada } from "./piezas/tarjeta-de-entrada.tsx";

export function Cargando() {
  return <TarjetaDeEntrada titulo={texto("entrada.adentro.cargando")}>{null}</TarjetaDeEntrada>;
}

export function NoExiste() {
  return (
    <TarjetaDeEntrada titulo={texto("entrada.no_existe.titulo")} animo="duda">
      <BotonALaPagina to="/entrar" intent="secundario">
        {texto("entrada.no_existe.ir_a_la_entrada")}
      </BotonALaPagina>
    </TarjetaDeEntrada>
  );
}

export function ErrorDeLaPagina({ error }: { readonly error: unknown }) {
  const router = useRouter();
  const clave = error instanceof FalloDeLaPagina ? error.clave : claveDelErrorAlEntrar(null);
  return (
    <TarjetaDeEntrada titulo={texto("entrada.error.titulo")} animo="duda">
      <AvisoDeError>{texto(clave)}</AvisoDeError>
      <Boton intent="secundario" onClick={() => router.invalidate()}>
        {texto("entrada.error.reintentar")}
      </Boton>
    </TarjetaDeEntrada>
  );
}
