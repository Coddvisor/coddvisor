// La tarjeta de las pantallas de entrar: el marco del catálogo con los logos y
// los textos de Coddvisor, el gato encima y el título, que nombra también la
// pestaña del navegador: los dos no pueden decir cosas distintas (WCAG 2.4.2).
// Cada pantalla pone lo suyo adentro.
import { texto } from "@coddvisor/textos/web";
import { type AnimoDelGato, EscenaDeEntrada, MarcoDeEntrada, Titulo } from "@coddvisor/ui-web";
import { type ReactNode, useEffect } from "react";
import logo from "../../../../marca/logo/coddvisor-palabra.svg";
import logoOscuro from "../../../../marca/logo/coddvisor-palabra-fondo-oscuro.svg";

export function TarjetaDeEntrada({
  titulo,
  animo,
  children,
}: {
  readonly titulo: string;
  /** Lo que siente el gato: duda ante un error. */
  readonly animo?: AnimoDelGato;
  readonly children: ReactNode;
}) {
  const nombre = texto("entrada.marco.nombre");
  useEffect(() => {
    document.title = texto("entrada.marco.pestana", { titulo, nombre });
  }, [titulo, nombre]);
  return (
    <MarcoDeEntrada
      nombre={nombre}
      logo={logo}
      logoOscuro={logoOscuro}
      textos={{
        aDia: texto("entrada.marco.a_dia"),
        aNoche: texto("entrada.marco.a_noche"),
        detenerFondo: texto("entrada.marco.detener_fondo"),
        moverFondo: texto("entrada.marco.mover_fondo"),
      }}
      lema={texto("entrada.marco.lema")}
      escena={<EscenaDeEntrada animo={animo} />}
    >
      <Titulo>{titulo}</Titulo>
      {children}
    </MarcoDeEntrada>
  );
}
