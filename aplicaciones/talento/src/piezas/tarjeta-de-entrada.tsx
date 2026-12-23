// La tarjeta de entrar de la maqueta (R12, T43 y T44): el lema del lado, «Entre a Talento», las píldoras
// «Busco trabajo» y «Busco gente», que llevan de Entrar a «Para negocios» y de vuelta, y lo que cada
// página pone para entrar. Entrar es solo con Google (RF-TAL-01), y la tarjeta pide abajo el correo: quien
// escribía su número en la pantalla de Google no encontraba su cuenta.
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
  camino = LADOS[lado].href,
  yaEntro = false,
  children,
}: {
  lado: keyof typeof LADOS;
  /** La dirección de esta página con lo que lleva, como el aviso al que se vuelve: tocar su píldora no lo pierde. */
  camino?: string;
  /** Quien ya entró no tiene a qué lado pasar ni necesita saber con qué se entra. */
  yaEntro?: boolean;
  children: ReactNode;
}) {
  const { lema, bajada } = LADOS[lado];
  return (
    <Tarjeta>
      <Lema>{texto(lema)}</Lema>
      <Titulo>{texto("talento.entrar.titulo")}</Titulo>
      <Parrafo>{texto(bajada)}</Parrafo>
      {yaEntro ? null : (
        <PildorasDeEnlaces
          nombre={texto("talento.entrar.quien")}
          enlaces={Object.entries(LADOS).map(([clave, l]) => ({
            texto: texto(l.pildora),
            href: clave === lado ? camino : l.href,
            actual: clave === lado,
          }))}
        />
      )}
      {children}
      {yaEntro ? null : <Parrafo tono="suave">{texto("talento.entrar.texto")}</Parrafo>}
    </Tarjeta>
  );
}
