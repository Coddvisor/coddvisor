// El número de la campana (RF-TAL-63, R56). La página nunca lo espera: se pide al saber quién mira, al volver a la
// pestaña y después de guardar algo que lo cambia (cliente.ts avisa). No en cada página: sin nada de eso, el número
// es el mismo. Vale para quien lo pidió: el que llega cuando ya mira otra cuenta no se muestra.
import type { CuentaDeNovedades } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { useEffect, useState } from "react";
import { alVolverALaPestana, cuentaDe } from "./al-volver.ts";
import { alCambiarLasNovedades, pedir, type Respuesta } from "./cliente.ts";

const RUTA = "/api/talento/mis-novedades/cuenta";
/** Hasta dónde dice la cifra: desde el siguiente, «9+». El servidor cuenta hasta 10. */
const LO_MAS_QUE_DICE = 9;

/** Lo que la campana muestra y cómo se llama; `cuantas` en null si no se sabe: no dice que no hay nada. */
export function loQueDiceLaCampana(cuantas: number | null): {
  readonly etiqueta: string;
  readonly cifra?: string;
} {
  if (!cuantas) return { etiqueta: texto("talento.novedades.titulo") };
  if (cuantas > LO_MAS_QUE_DICE) {
    const tope = { cuantas: String(LO_MAS_QUE_DICE) };
    return {
      etiqueta: texto("talento.novedades.campana_muchas", tope),
      cifra: texto("talento.novedades.cifra_muchas", tope),
    };
  }
  const n = String(cuantas);
  return {
    etiqueta:
      cuantas === 1
        ? texto("talento.novedades.campana_una")
        : texto("talento.novedades.campana", { cuantas: n }),
    cifra: n,
  };
}

/** De dónde sale y cuándo se vuelve a pedir: la prueba pone los suyos. */
export interface DelNumero {
  readonly leer: () => Promise<Respuesta<CuentaDeNovedades>>;
  readonly alVolver: (hacer: () => Promise<void>) => () => void;
  readonly alCambiar: (hacer: () => Promise<void>) => () => void;
}

/** Dice de qué cuenta es: si en otra pestaña entró otra, el servidor no entrega el número de ella. */
const deLaWeb = (cuenta: string): DelNumero => ({
  leer: () => pedir<CuentaDeNovedades>(RUTA, { sinCache: true, deLaCuenta: cuenta }),
  alVolver: (hacer) => alVolverALaPestana(hacer),
  alCambiar: alCambiarLasNovedades,
});

/** Pide el número y lo vuelve a pedir cuando toca. Devuelve cómo dejar de seguirlo: desde ahí no llega nada más. */
export function seguirElNumero(
  llego: (cuantas: number) => void,
  { leer, alVolver, alCambiar }: DelNumero,
): () => void {
  let turno = 0;
  const pedirlo = async () => {
    turno += 1;
    const mio = turno;
    const r = await leer();
    // Si salió otro pedido después, manda el suyo. Si falla, queda lo último que se supo.
    if (mio === turno && r.ok && Number.isInteger(r.datos?.cuantas)) llego(r.datos.cuantas);
  };
  void pedirlo();
  const dejar = [alVolver(pedirlo), alCambiar(pedirlo)];
  return () => {
    turno = -1;
    for (const d of dejar) d();
  };
}

/** El número de quien mira, o null si no se sabe todavía. Con `de` en null no hay campana y no se pide nada. */
export function useNumeroDeNovedades(de: string | null): number | null {
  const [leido, setLeido] = useState<{ readonly de: string; readonly cuantas: number } | null>(
    null,
  );
  useEffect(
    () =>
      de === null
        ? undefined
        : seguirElNumero((cuantas) => setLeido({ de, cuantas }), deLaWeb(cuentaDe(de))),
    [de],
  );
  return leido !== null && leido.de === de ? leido.cuantas : null;
}
