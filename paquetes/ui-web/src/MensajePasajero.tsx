// El mensaje pasajero (EX-08, EX-11): lo que el sistema dice después de una acción y se va solo. El Marco
// pone la región donde se anuncia (ProveedorDeMensajes); una pantalla pide un mensaje con
// useMensajePasajero() y no se ocupa de más. Es un estado, no una alerta: se anuncia con cortesía (polite),
// sin quitarle el foco a nadie. Se va solo, pero no mientras la persona lo está usando: si el foco está
// dentro (en «Deshacer») o el puntero encima, el tiempo espera, y corre entero cuando los suelta. Escape lo
// cierra. Con «Deshacer» se queda más: la persona necesita tiempo para decidir.
import { mensajePasajero } from "@coddvisor/ui-recetas";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export interface MensajeDeLaPantalla {
  readonly texto: string;
  /** Un ícono que acompaña al texto; decorativo. */
  readonly icono?: ReactNode;
  /** Optativo: deshace lo que acaba de pasar. */
  readonly deshacer?: { readonly texto: string; readonly alElegir: () => void } | undefined;
}

// Cuánto se queda un mensaje (milisegundos): lo justo para leer una frase y, con «Deshacer», para decidir.
const TIEMPO_SIN_DESHACER = 4500;
const TIEMPO_CON_DESHACER = 7000;

export interface PropsDelMensajePasajero extends MensajeDeLaPantalla {
  /** Se llama al elegir «Deshacer», con el mensaje ya cerrado. */
  readonly alElegir?: (() => void) | undefined;
}

/** El mensaje, tal como se ve: el ícono, el texto y, si lo hay, «Deshacer». */
export function MensajePasajero({ texto, icono, deshacer, alElegir }: PropsDelMensajePasajero) {
  const s = mensajePasajero();
  return (
    <div className={s.mensaje()}>
      {icono ? <span className={s.icono()}>{icono}</span> : null}
      <span className={s.texto()}>{texto}</span>
      {deshacer ? (
        <button
          type="button"
          className={s.deshacer()}
          onClick={() => {
            alElegir?.();
            deshacer.alElegir();
          }}
        >
          {deshacer.texto}
        </button>
      ) : null}
    </div>
  );
}

const Pedir = createContext<((m: MensajeDeLaPantalla) => void) | null>(null);

/** Pide un mensaje pasajero. Solo dentro del Marco (o de un ProveedorDeMensajes). */
export function useMensajePasajero(): (m: MensajeDeLaPantalla) => void {
  const pedir = useContext(Pedir);
  if (!pedir) throw new Error("useMensajePasajero va dentro del Marco");
  return pedir;
}

/** La región de los mensajes: siempre en la página, vacía hasta que llega uno. Uno a la vez: el nuevo reemplaza al viejo. */
export function ProveedorDeMensajes({
  de,
  children,
}: {
  /** Para quién son. Al cambiar, el que está a la vista se va: puede nombrar a alguien (RF-TAL-10). */
  readonly de?: string | undefined;
  readonly children: ReactNode;
}) {
  const [actual, setActual] = useState<{ id: number; mensaje: MensajeDeLaPantalla } | null>(null);
  const [quieto, setQuieto] = useState(false);
  const [dePara, setDePara] = useState(de);
  if (dePara !== de) {
    setDePara(de);
    setActual(null);
  }
  const pedir = useCallback((mensaje: MensajeDeLaPantalla) => {
    setQuieto(false);
    setActual((a) => ({ id: (a?.id ?? 0) + 1, mensaje }));
  }, []);
  const cerrar = useCallback(() => {
    setQuieto(false);
    setActual(null);
  }, []);

  const hayDeshacer = Boolean(actual?.mensaje.deshacer);
  const id = actual?.id;
  useEffect(() => {
    if (id === undefined || quieto) return;
    const t = setTimeout(cerrar, hayDeshacer ? TIEMPO_CON_DESHACER : TIEMPO_SIN_DESHACER);
    return () => clearTimeout(t);
  }, [id, quieto, hayDeshacer, cerrar]);

  const s = mensajePasajero();
  const valor = useMemo(() => pedir, [pedir]);
  return (
    <Pedir.Provider value={valor}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className={s.region()}
        onFocus={() => setQuieto(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setQuieto(false);
        }}
        onMouseEnter={() => setQuieto(true)}
        onMouseLeave={() => setQuieto(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") cerrar();
        }}
      >
        {actual ? (
          <MensajePasajero
            key={actual.id}
            texto={actual.mensaje.texto}
            icono={actual.mensaje.icono}
            deshacer={actual.mensaje.deshacer}
            alElegir={cerrar}
          />
        ) : null}
      </div>
    </Pedir.Provider>
  );
}
