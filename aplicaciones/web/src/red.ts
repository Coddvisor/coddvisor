// Si hay internet, para decirlo con un solo aviso que se va solo (EX-04).
//
// El navegador avisa cuando se corta la red, pero con un wifi sin internet cree que
// la hay: eso solo se sabe cuando un pedido no sale (`seFue`). Para saber que volvió
// se pregunta al servidor cada pocos segundos, y apenas el navegador dice que volvió.
// Cualquier respuesta suya, también una falla, quiere decir que hay red.
import { useCallback, useEffect, useState } from "react";
import { pedir } from "./cliente.ts";

/** Cada cuánto se vuelve a preguntar lo que no llegó, en milisegundos. */
export const CADA_CUANTO = 4_000;

export interface Red {
  readonly hay: boolean;
  /** Un pedido no salió. */
  readonly seFue: () => void;
}

/** `cayo`: ya se sabe que no hay, porque un pedido no salió antes de mostrar esto. */
export function useRed(cayo = false): Red {
  const [hay, setHay] = useState(() => navigator.onLine && !cayo);

  useEffect(() => {
    const seCorto = () => setHay(false);
    window.addEventListener("offline", seCorto);
    return () => window.removeEventListener("offline", seCorto);
  }, []);

  useEffect(() => {
    if (hay) return;
    let sigue = true;
    const preguntar = async () => {
      const r = await pedir("/api/salud");
      if (sigue && (r.ok || r.estado !== 0)) setHay(true);
    };
    const reloj = setInterval(preguntar, CADA_CUANTO);
    window.addEventListener("online", preguntar);
    return () => {
      sigue = false;
      clearInterval(reloj);
      window.removeEventListener("online", preguntar);
    };
  }, [hay]);

  const seFue = useCallback(() => setHay(false), []);
  return { hay, seFue };
}
