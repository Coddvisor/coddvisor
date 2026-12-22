// La tarjeta de entrar de la maqueta (R12, T43 y T44): el lema del lado, «Entre a Talento», las píldoras
// «Busco trabajo» y «Busco gente», que llevan de Entrar a «Para negocios» y de vuelta, y lo que cada
// página pone para entrar. Entrar es solo con Google (RF-TAL-01), y la tarjeta lo dice abajo.
import { texto } from "@coddvisor/textos";
import { Lema, Parrafo, PildorasDeEnlaces, Tarjeta, Titulo } from "@coddvisor/ui-web";
import type { ReactNode } from "react";

const LADOS = {
  persona: {
    href: "/entrar",
    lema: "talento.inicio.antetitulo",
    bajada: "talento.entrar.bajada_persona",
    pildora: "talento.entrar.persona",
  },
  negocio: {
    href: "/para-negocios",
    lema: "talento.entrar.antetitulo_negocio",
    bajada: "talento.entrar.bajada_negocio",
    pildora: "talento.entrar.negocio",
  },
} as const;

export function TarjetaDeEntrada({
  lado,
  soloGoogle = true,
  children,
}: {
  lado: keyof typeof LADOS;
  /** Falso para quien ya entró: no necesita saber con qué se entra. */
  soloGoogle?: boolean;
  children: ReactNode;
}) {
  const { lema, bajada } = LADOS[lado];
  return (
    <Tarjeta>
      <Lema>{texto(lema)}</Lema>
      <Titulo>{texto("talento.entrar.titulo")}</Titulo>
      <Parrafo>{texto(bajada)}</Parrafo>
      <PildorasDeEnlaces
        nombre={texto("talento.entrar.quien")}
        enlaces={Object.entries(LADOS).map(([clave, l]) => ({
          texto: texto(l.pildora),
          href: l.href,
          actual: clave === lado,
        }))}
      />
      {children}
      {soloGoogle ? <Parrafo tono="suave">{texto("talento.entrar.solo_google")}</Parrafo> : null}
    </Tarjeta>
  );
}
