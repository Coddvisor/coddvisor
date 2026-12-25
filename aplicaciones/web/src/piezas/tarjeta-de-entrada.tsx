// La tarjeta de las pantallas de entrar: el marco del catálogo con los logos y
// los textos de Coddvisor, y el gato encima. Cada pantalla pone lo suyo adentro.
import { texto } from "@coddvisor/textos/web";
import { type AnimoDelGato, EscenaDeEntrada, MarcoDeEntrada } from "@coddvisor/ui-web";
import type { ReactNode } from "react";
import logo from "../../../../marca/logo/coddvisor-palabra.svg";
import logoOscuro from "../../../../marca/logo/coddvisor-palabra-fondo-oscuro.svg";

export function TarjetaDeEntrada({
  animo,
  children,
}: {
  /** Lo que siente el gato: duda ante un error. */
  readonly animo?: AnimoDelGato;
  readonly children: ReactNode;
}) {
  return (
    <MarcoDeEntrada
      nombre={texto("entrada.marco.nombre")}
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
      {children}
    </MarcoDeEntrada>
  );
}
