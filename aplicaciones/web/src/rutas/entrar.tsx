// Entrar al sistema con Google (RF-NEG-01). Aquí no se registra nadie: quien no
// tiene acceso lo lee en palabras y puede pedirlo.
//
// Si Google falla o la persona no tiene acceso, la vuelta trae ?error=<código>: se
// dice con su frase del catálogo y nunca se muestra el código. Cancelar en Google
// vuelve sin nada.
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { texto } from "@coddvisor/textos/web";
import { AvisoDeError, BotonDeGoogle, Enlace, Parrafo } from "@coddvisor/ui-web";
import { createRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { entrarConGoogle, pedir, SIN_RED } from "../cliente.ts";
import { TarjetaDeEntrada } from "../piezas/tarjeta-de-entrada.tsx";
import { CADA_CUANTO, type Red, useRed } from "../red.ts";
import { raiz } from "./raiz.tsx";

/** Quien ya tiene su sesión abierta no entra otra vez: va adentro. Se pregunta sin demorar la entrada. */
function useSiYaEntro(preguntar: boolean): void {
  const ir = useNavigate();
  useEffect(() => {
    if (!preguntar) return;
    let sigue = true;
    void pedir("/api/cuenta").then((r) => {
      if (sigue && r.ok) void ir({ to: "/", replace: true });
    });
    return () => {
      sigue = false;
    };
  }, [preguntar, ir]);
}

/**
 * A dónde lleva «Pida su acceso»: es un dato del servidor. Mientras no llegue se vuelve a
 * pedir: sin él, «Pídalo y le enviaremos una invitación» no tiene dónde.
 */
function useDondePedirAcceso({ hay, seFue }: Red): string | null {
  const [donde, setDonde] = useState<string | null>(null);
  useEffect(() => {
    if (!hay || donde !== null) return;
    let sigue = true;
    let otraVez: ReturnType<typeof setTimeout> | undefined;
    const preguntar = async () => {
      const r = await pedir<{ pedirAcceso: string }>("/api/entrada");
      if (!sigue) return;
      if (r.ok) setDonde(r.datos.pedirAcceso);
      else if (r.estado === 0) seFue();
      else otraVez = setTimeout(preguntar, CADA_CUANTO);
    };
    void preguntar();
    return () => {
      sigue = false;
      clearTimeout(otraVez);
    };
  }, [hay, donde, seFue]);
  return donde;
}

function Entrar() {
  const { error } = entrar.useSearch();
  const [clave, setClave] = useState(error === undefined ? null : claveDelErrorAlEntrar(error));
  const red = useRed();
  const pedirAcceso = useDondePedirAcceso(red);
  useSiYaEntro(error === undefined);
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
      {/* El enlace guarda su lugar desde el principio, sin llevar a ningún lado hasta que llega el dato:
          si apareciera después, la tarjeta crecería y el botón se movería bajo el dedo (EX-17). */}
      <Parrafo tono="suave">
        {texto("entrada.entrar.sin_cuenta")}{" "}
        <Enlace href={pedirAcceso ?? undefined}>{texto("entrada.entrar.pedir_acceso")}</Enlace>
      </Parrafo>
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
