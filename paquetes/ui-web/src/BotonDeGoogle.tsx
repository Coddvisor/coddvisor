// El botón para entrar con la cuenta de Google (EX-10, EX-18). Su logo es la «G» oficial, tal cual: un
// archivo aparte (recursos/google-g.svg) que nadie recolorea. Sus colores y su letra son los de las
// reglas de marca de Google (developers.google.com/identity/branding-guidelines, leídas el
// 12-dic-2026), que guardan los tokens color.google-* y font.family.google. Es la única excepción a los
// logos de otras empresas (CLAUDE.md). El texto llega del catálogo: el botón no escribe ninguno.
//
// Trabajando no se toca otra vez: mientras va a Google se anuncia (aria-busy), queda quieto sin
// apagarse y suma el reloj de arena al final (EX-20), sin quitar ni mover el logo. Si no pudo ir,
// deja de trabajar para que la pantalla diga el error. Y si el navegador trae la página de su memoria
// al volver con «atrás», también: la persona puede intentar otra vez.
import { botonDeGoogle } from "@coddvisor/ui-recetas";
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from "react";
import { IconoEspera } from "./Iconos.tsx";
import logoDeGoogle from "./recursos/google-g.svg";

export interface PropsDelBotonDeGoogle
  extends Omit<ComponentProps<"button">, "className" | "style" | "type" | "onClick" | "children"> {
  /** El texto, del catálogo: «Continuar con Google». */
  readonly children: ReactNode;
  /**
   * Ir a Google. Mientras lo que devuelve no termina, el botón trabaja: si el navegador se va, no
   * termina nunca; si vuelve (no pudo ir), el botón deja de trabajar.
   */
  readonly alTocar?: (() => unknown) | undefined;
  /** Trabajando por algo de afuera. */
  readonly cargando?: boolean | undefined;
}

export function BotonDeGoogle({
  children,
  alTocar,
  cargando = false,
  disabled,
  ...resto
}: PropsDelBotonDeGoogle) {
  const [yendo, setYendo] = useState(false);
  // Dos toques en el mismo instante llegan antes de que React pinte el primero: el segundo se frena aquí.
  const enCurso = useRef(false);

  useEffect(() => {
    const alVolver = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      enCurso.current = false;
      setYendo(false);
    };
    window.addEventListener("pageshow", alVolver);
    return () => window.removeEventListener("pageshow", alVolver);
  }, []);

  async function tocar() {
    if (enCurso.current || cargando) return;
    enCurso.current = true;
    setYendo(true);
    try {
      await alTocar?.();
    } finally {
      enCurso.current = false;
      setYendo(false);
    }
  }

  const trabajando = cargando || yendo;
  const s = botonDeGoogle();
  return (
    <button
      type="button"
      {...resto}
      // Trabajando, aria-disabled y no disabled: así no suelta el foco (WCAG 2.4.3).
      disabled={disabled}
      aria-disabled={trabajando || undefined}
      aria-busy={trabajando || undefined}
      onClick={() => void tocar()}
      className={s.raiz()}
    >
      <img src={logoDeGoogle} alt="" className={s.logo()} />
      {children}
      {trabajando ? <IconoEspera clase={s.espera()} /> : null}
    </button>
  );
}
