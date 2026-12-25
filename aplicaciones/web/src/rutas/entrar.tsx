// Entrar al sistema con Google (RF-NEG-01). Aquí no se registra nadie: quien no
// tiene acceso lo lee en palabras y puede pedirlo.
//
// Si Google falla o la persona no tiene acceso, la vuelta trae ?error=<código>: se
// dice con su frase del catálogo y nunca se muestra el código. Cancelar en Google
// vuelve sin nada.
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { texto } from "@coddvisor/textos/web";
import { AvisoDeError, BotonDeGoogle, Enlace, Parrafo } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { entrarConGoogle, pedir, SIN_RED } from "../cliente.ts";
import { TarjetaDeEntrada } from "../piezas/tarjeta-de-entrada.tsx";
import { type Red, useRed } from "../red.ts";
import { raiz } from "./raiz.tsx";

/** A dónde lleva «Pida su acceso»: es un dato del servidor. Si no llegó por la red, se pide al volver. */
function useDondePedirAcceso({ hay, seFue }: Red): string | null {
  const [donde, setDonde] = useState<string | null>(null);
  useEffect(() => {
    if (!hay || donde !== null) return;
    let sigue = true;
    void pedir<{ pedirAcceso: string }>("/api/entrada").then((r) => {
      if (!sigue) return;
      if (r.ok) setDonde(r.datos.pedirAcceso);
      else if (r.estado === 0) seFue();
    });
    return () => {
      sigue = false;
    };
  }, [hay, donde, seFue]);
  return donde;
}

function Entrar() {
  const { error } = entrar.useSearch();
  const [clave, setClave] = useState(error === undefined ? null : claveDelErrorAlEntrar(error));
  const red = useRed();
  const pedirAcceso = useDondePedirAcceso(red);
  // Un solo aviso: sin internet, lo demás no importa todavía.
  const dicho = red.hay ? clave : SIN_RED;

  async function irAGoogle() {
    setClave(null);
    const falla = await entrarConGoogle("/");
    if (falla === SIN_RED) red.seFue();
    else setClave(falla);
  }

  return (
    <TarjetaDeEntrada
      titulo={texto("entrada.entrar.titulo")}
      animo={dicho === null ? "normal" : "duda"}
    >
      <Parrafo tono="suave">{texto("entrada.entrar.texto")}</Parrafo>
      {dicho === null ? null : <AvisoDeError>{texto(dicho)}</AvisoDeError>}
      <BotonDeGoogle alTocar={irAGoogle}>{texto("entrada.entrar.con_google")}</BotonDeGoogle>
      {pedirAcceso === null ? null : (
        <Parrafo tono="suave">
          {texto("entrada.entrar.sin_cuenta")}{" "}
          <Enlace href={pedirAcceso}>{texto("entrada.entrar.pedir_acceso")}</Enlace>
        </Parrafo>
      )}
    </TarjetaDeEntrada>
  );
}

export const entrar = createRoute({
  getParentRoute: () => raiz,
  path: "/entrar",
  // Lo que viene en la dirección lo escribe cualquiera: solo pasa un código, y uno desconocido dice «algo falló».
  validateSearch: (v: Record<string, unknown>): { error?: string | undefined } => ({
    error: typeof v.error === "string" ? v.error : undefined,
  }),
  component: Entrar,
});
