// Lo que se ve cuando una página tarda, no existe o falla: en palabras del dueño y
// con un paso que la persona puede tocar (EX-04). Nunca el mensaje del programa.
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { texto } from "@coddvisor/textos/web";
import { AvisoDeError, Boton } from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { SIN_RED } from "./cliente.ts";
import { BotonALaPagina } from "./enlaces.ts";
import { FalloDeLaPagina } from "./fallo-de-la-pagina.ts";
import { TarjetaDeEntrada } from "./piezas/tarjeta-de-entrada.tsx";
import { useRed } from "./red.ts";

export function Cargando() {
  return <TarjetaDeEntrada titulo={texto("entrada.cargando")}>{null}</TarjetaDeEntrada>;
}

export function NoExiste() {
  return (
    <TarjetaDeEntrada titulo={texto("entrada.no_existe.titulo")} animo="duda">
      <BotonALaPagina to="/" intent="secundario">
        {texto("entrada.no_existe.ir_al_inicio")}
      </BotonALaPagina>
    </TarjetaDeEntrada>
  );
}

export function ErrorDeLaPagina({ error }: { readonly error: unknown }) {
  const router = useRouter();
  const clave = error instanceof FalloDeLaPagina ? error.clave : claveDelErrorAlEntrar(null);
  const sinRed = clave === SIN_RED;
  const { hay } = useRed(sinRed);
  // Sin internet no hay nada que tocar: cuando vuelve, la página se pide otra vez sola.
  useEffect(() => {
    if (sinRed && hay) void router.invalidate();
  }, [sinRed, hay, router]);
  return (
    <TarjetaDeEntrada titulo={texto("entrada.error.titulo")} animo="duda">
      <AvisoDeError>{texto(clave)}</AvisoDeError>
      <Boton intent="secundario" onClick={() => router.invalidate()}>
        {texto("entrada.error.reintentar")}
      </Boton>
    </TarjetaDeEntrada>
  );
}
