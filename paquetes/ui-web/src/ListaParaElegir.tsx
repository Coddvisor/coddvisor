// Una lista para elegir una cosa de pocas (EX-18): los negocios donde trabaja la persona, con el que
// usó la última vez primero. Cada opción es un botón entero, con su nombre, su detalle (el rol) y una
// nota, y se toca en todo su ancho. Es una lista de verdad: el lector de pantalla dice cuántas hay.
//
// Con el teclado: Tab pasa de una a otra, las flechas las recorren (Inicio y Fin van a la primera y a
// la última), y Enter o la barra eligen. Mientras abre una, esa trabaja y las demás no se tocan; si no
// pudo abrirla, o el navegador trae la página de su memoria con «atrás», se puede elegir otra vez.
import { listaParaElegir } from "@coddvisor/ui-recetas";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { IconoEspera, IconoIr } from "./Iconos.tsx";

export interface OpcionParaElegir {
  /** Lo que distingue a la opción: lo recibe alElegir. */
  readonly id: string;
  readonly titulo: string;
  /** Su dato, en el texto apagado: el rol de la persona en ese negocio. */
  readonly detalle?: string | undefined;
  /** Una nota corta, como «El último que usó». */
  readonly nota?: string | undefined;
}

export interface PropsDeListaParaElegir {
  /** Cómo se anuncia la lista: el mismo texto que la nombra en la pantalla. */
  readonly nombre: string;
  readonly opciones: readonly OpcionParaElegir[];
  /** Abrir la elegida. Mientras lo que devuelve no termina, esa opción trabaja. */
  readonly alElegir: (id: string) => unknown;
  /** La que se está abriendo por algo de afuera. */
  readonly abriendo?: string | undefined;
}

const TECLAS = new Set(["ArrowDown", "ArrowUp", "Home", "End"]);

export function ListaParaElegir({ nombre, opciones, alElegir, abriendo }: PropsDeListaParaElegir) {
  const [eligiendo, setEligiendo] = useState<string | null>(null);
  // Dos toques en el mismo instante llegan antes de que React pinte el primero: el segundo se frena aquí.
  const enCurso = useRef(false);
  const lista = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const alVolver = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      enCurso.current = false;
      setEligiendo(null);
    };
    window.addEventListener("pageshow", alVolver);
    return () => window.removeEventListener("pageshow", alVolver);
  }, []);

  const ocupada = abriendo ?? eligiendo;

  async function elegir(id: string) {
    if (enCurso.current || ocupada !== null) return;
    enCurso.current = true;
    setEligiendo(id);
    try {
      await alElegir(id);
    } finally {
      enCurso.current = false;
      setEligiendo(null);
    }
  }

  function recorrer(e: KeyboardEvent<HTMLButtonElement>) {
    if (!TECLAS.has(e.key)) return;
    const botones = [...(lista.current?.querySelectorAll("button") ?? [])];
    const aqui = botones.indexOf(e.currentTarget);
    const ultimo = botones.length - 1;
    const destino =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? ultimo
          : Math.min(ultimo, Math.max(0, aqui + (e.key === "ArrowDown" ? 1 : -1)));
    e.preventDefault();
    botones[destino]?.focus();
  }

  const s = listaParaElegir();
  return (
    <ul ref={lista} aria-label={nombre} className={s.raiz()}>
      {opciones.map((o) => (
        <li key={o.id} className={s.fila()}>
          <button
            type="button"
            // La que abre no suelta el foco (aria-disabled); las demás no se tocan.
            disabled={ocupada !== null && ocupada !== o.id}
            aria-disabled={ocupada === o.id || undefined}
            aria-busy={ocupada === o.id || undefined}
            onClick={() => void elegir(o.id)}
            onKeyDown={recorrer}
            className={s.opcion()}
          >
            <span className={s.cuerpo()}>
              <span className={s.titulo()}>{o.titulo}</span>
              {o.detalle ? <span className={s.detalle()}>{o.detalle}</span> : null}
              {o.nota ? <span className={s.nota()}>{o.nota}</span> : null}
            </span>
            {ocupada === o.id ? <IconoEspera clase={s.icono()} /> : <IconoIr clase={s.icono()} />}
          </button>
        </li>
      ))}
    </ul>
  );
}
