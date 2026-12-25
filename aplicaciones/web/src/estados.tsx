// Lo que se ve cuando una página no existe o falla: en palabras del dueño y con
// un paso que la persona puede tocar (EX-04). Nunca el mensaje del programa.
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { texto } from "@coddvisor/textos/web";
import { AvisoDeError, Boton, Titulo } from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import { BotonALaPagina } from "./enlaces.ts";
import { TarjetaDeEntrada } from "./piezas/tarjeta-de-entrada.tsx";

export function NoExiste() {
  return (
    <TarjetaDeEntrada animo="duda">
      <Titulo>{texto("entrada.no_existe.titulo")}</Titulo>
      <BotonALaPagina to="/entrar" intent="secundario">
        {texto("entrada.no_existe.ir_a_la_entrada")}
      </BotonALaPagina>
    </TarjetaDeEntrada>
  );
}

export function ErrorDeLaPagina() {
  const router = useRouter();
  return (
    <TarjetaDeEntrada animo="duda">
      <Titulo>{texto("entrada.error.titulo")}</Titulo>
      <AvisoDeError>{texto(claveDelErrorAlEntrar(null))}</AvisoDeError>
      <Boton intent="secundario" onClick={() => router.invalidate()}>
        {texto("entrada.error.reintentar")}
      </Boton>
    </TarjetaDeEntrada>
  );
}
