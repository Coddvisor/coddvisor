// El marco de las pantallas de entrada (EX-17, EX-18): el cielo con la luz de la marca, la tarjeta de
// vidrio donde va el formulario, y en la cabecera noche y día a un toque y el botón que detiene el
// fondo (WCAG 2.2.2).
// La pantalla pone lo suyo dentro de la tarjeta y, si quiere, el gato (escena) encima: sin él, la
// pantalla se usa entera. Los textos llegan del catálogo: el marco no escribe ninguno.
//
// Abre de noche (EX-18), y lo que la persona elige (el modo y la pausa) se recuerda en ese equipo. El
// modo va también en la raíz de la página: con el equipo en oscuro, «claro» solo vale ahí.
//
// La letra la dice quien lo usa (producto, una variante de los tokens), porque es quien la carga: la web del
// sistema pide la de la entrada, Outfit, y adentro sigue con la suya. Sin decirla, queda la de la página.
import { type Producto, type Tema, temas } from "@coddvisor/tokens";
import { marcoDeEntrada } from "@coddvisor/ui-recetas";
import { createContext, type ReactNode, useLayoutEffect, useState } from "react";
import { Boton } from "./Boton.tsx";
import { IconoLuna, IconoPausa, IconoSeguir, IconoSol } from "./Iconos.tsx";
import type { EnlaceDelPie } from "./Marco.tsx";

const [claro, oscuro] = temas;

/** Dónde se recuerda, en ese equipo, lo que eligió la persona. */
const RECUERDA_MODO = "coddvisor.entrada.modo";
const RECUERDA_FONDO = "coddvisor.entrada.fondo";
const QUIETO = "quieto";
const VIVO = "vivo";

/** Si la persona detuvo el fondo: la escena del gato también deja de moverse sola. */
export const FondoDeEntrada = createContext<{ readonly quieto: boolean }>({ quieto: false });

export interface TextosDelMarcoDeEntrada {
  /** El botón que pasa al modo día, de noche. */
  readonly aDia: string;
  /** El botón que pasa al modo noche, de día. */
  readonly aNoche: string;
  /** El botón que detiene lo que se mueve en el fondo. */
  readonly detenerFondo: string;
  /** El botón que lo vuelve a mover. */
  readonly moverFondo: string;
}

export interface PropsDelMarcoDeEntrada {
  /** El nombre de la marca: lo dice el logo a quien no lo ve. */
  readonly nombre: string;
  /** El logo de palabra para el día y para la noche. */
  readonly logo: string;
  readonly logoOscuro: string;
  /**
   * Los textos de los dos botones (modo y pausa), o null en una página que se arma al compilar y no lleva programa,
   * como las legales (RF-TAL-34): el marco va de noche, con el fondo quieto, y no ofrece botones que no
   * funcionarían (WCAG 2.2.2: lo que no se puede detener, no se mueve).
   */
  readonly textos: TextosDelMarcoDeEntrada | null;
  /** El producto cuya letra lleva el marco. Sin él, la de su página. Quien lo pide carga esa letra. */
  readonly producto?: Producto;
  /** El gato (EscenaDeEntrada), sobre la tarjeta. Es adorno: sin él, la pantalla se usa entera. */
  readonly escena?: ReactNode;
  /** La frase de la marca, bajo la tarjeta. */
  readonly lema?: string | undefined;
  /** Los enlaces que van al pie de la tarjeta, como el aviso de privacidad. */
  readonly enlacesDelPie?: readonly EnlaceDelPie[] | undefined;
  readonly children: ReactNode;
}

function leer(clave: string): string | null {
  try {
    return localStorage.getItem(clave);
  } catch {
    // Sin almacenamiento (el navegador lo bloquea, o se dibuja en el servidor): lo de fábrica.
    return null;
  }
}

function recordar(clave: string, valor: string) {
  try {
    localStorage.setItem(clave, valor);
  } catch {
    // Si el navegador no deja guardar, vale para esta visita.
  }
}

export function MarcoDeEntrada({
  nombre,
  logo,
  logoOscuro,
  textos,
  producto,
  escena,
  lema,
  enlacesDelPie = [],
  children,
}: PropsDelMarcoDeEntrada) {
  const [modo, setModo] = useState<Tema>(() => (leer(RECUERDA_MODO) === claro ? claro : oscuro));
  const [quieto, setQuieto] = useState(() => textos === null || leer(RECUERDA_FONDO) === QUIETO);

  useLayoutEffect(() => {
    const raiz = document.documentElement;
    const antes = raiz.dataset.tema;
    raiz.dataset.tema = modo;
    return () => {
      if (antes === undefined) delete raiz.dataset.tema;
      else raiz.dataset.tema = antes;
    };
  }, [modo]);

  function cambiarModo() {
    const nuevo = modo === oscuro ? claro : oscuro;
    recordar(RECUERDA_MODO, nuevo);
    setModo(nuevo);
  }

  function cambiarFondo() {
    recordar(RECUERDA_FONDO, quieto ? VIVO : QUIETO);
    setQuieto(!quieto);
  }

  // escena={mostrar && <EscenaDeEntrada />} llega como false: sin gato, la tarjeta no le guarda lugar.
  const hayEscena = Boolean(escena);
  const s = marcoDeEntrada({ conEscena: hayEscena });
  return (
    <FondoDeEntrada.Provider value={{ quieto }}>
      <div
        data-tema={modo}
        data-radio="redondo"
        data-producto={producto}
        data-fondo={quieto ? QUIETO : VIVO}
        className={s.raiz()}
      >
        <div aria-hidden="true" className={s.cielo()}>
          <span className={s.luzA()} />
          <span className={s.luzB()} />
          <span className={s.luzC()} />
          <span className={s.puntos()} />
        </div>
        <header className={s.cabecera()}>
          <img src={logo} alt={nombre} className={s.logoDia()} />
          <img src={logoOscuro} alt={nombre} className={s.logoNoche()} />
          {textos ? (
            <div className={s.acciones()}>
              <Boton
                intent="secundario"
                icono={modo === oscuro ? <IconoSol /> : <IconoLuna />}
                onClick={cambiarModo}
              >
                <span className={s.textoDeUnBoton()}>
                  {modo === oscuro ? textos.aDia : textos.aNoche}
                </span>
              </Boton>
              {/* La pausa del fondo (WCAG 2.2.2), a la vista y entre los primeros Tab. Con «reducir
                  movimiento» nada se mueve, y no se ofrece. */}
              <span className={s.lugarDeLaPausa()}>
                <Boton
                  intent="secundario"
                  icono={quieto ? <IconoSeguir /> : <IconoPausa />}
                  onClick={cambiarFondo}
                >
                  <span className={s.textoDeUnBoton()}>
                    {quieto ? textos.moverFondo : textos.detenerFondo}
                  </span>
                </Boton>
              </span>
            </div>
          ) : null}
        </header>
        <main className={s.principal()}>
          <div className={s.escenario()}>
            {hayEscena ? <div className={s.lugarDeLaEscena()}>{escena}</div> : null}
            <div className={s.tarjeta()}>
              {children}
              {enlacesDelPie.length > 0 ? (
                <div className={s.pieDeLaTarjeta()}>
                  {enlacesDelPie.map((e) => (
                    <a key={e.href} href={e.href} className={s.enlace()}>
                      {e.texto}
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
          {lema ? <p className={s.lema()}>{lema}</p> : null}
        </main>
      </div>
    </FondoDeEntrada.Provider>
  );
}
