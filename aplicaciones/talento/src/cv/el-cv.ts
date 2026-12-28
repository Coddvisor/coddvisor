// RF-TAL-29 (R17, decisión 3): lo que la persona lleva escrito y en qué pregunta está. Cada pregunta es un paso del
// historial del navegador, así el «atrás» del teléfono vuelve una; la dirección dice solo su número. Lo escrito vive en
// la memoria de esta página: ir, volver o cambiar la primera respuesta no lo borra (EX-12).
import { useEffect, useRef, useState } from "react";
import { direccionDe, INICIO, idDe, type Paso, pasoDe, seccionDe, siguienteDe } from "./camino.ts";
import type { Cv } from "./modelo.ts";
import { crearCv } from "./modelo.ts";

/** Por qué está en esta pregunta, si no llegó por el camino. */
interface Desvio {
  /** Vino de la revisión a corregir una parte: cuántos pasos lleva desde ella. */
  readonly corrige?: number;
  /** Quiso bajar el PDF y falta esto. */
  readonly paraBajar?: boolean;
}

export interface Lugar extends Desvio {
  readonly paso: Paso;
}

/**
 * Lo que cada paso deja en el historial: solo qué tan adentro está. Su nombre se queda en esta página, porque el
 * navegador guarda el historial en su disco y «las tareas de atender» dice que respondió que sí (RF-TAL-29).
 */
interface EnElHistorial {
  readonly n: number;
}

export interface ElCv {
  readonly cv: Cv;
  readonly lugar: Lugar;
  /** Dónde está ahora mismo, para lo que se toca después desde un mensaje. */
  readonly dondeEsta: () => Lugar;
  /** Si al seguir se vuelve a la revisión. */
  readonly vuelveARevisar: boolean;
  /** Deja lo escrito así. */
  readonly cambiar: (cv: Cv) => void;
  /** Lo escrito ahora mismo, aunque la pantalla todavía no se haya vuelto a dibujar. */
  readonly ahora: () => Cv;
  /** A la pregunta que viene o, si vino a corregir una parte y ya la terminó, de vuelta a donde estaba. */
  readonly seguir: (cv?: Cv) => void;
  readonly ir: (paso: Paso, como?: Desvio & { readonly reemplaza?: boolean }) => void;
  readonly atras: () => void;
  /** En medio de una corrección, de vuelta a la revisión sin ver el resto de esa parte. */
  readonly volverARevisar: () => void;
}

/**
 * `alCambiar` recibe lo escrito en cada cambio, en el mismo toque: la página puede cerrarse enseguida. Con
 * `faltaElegir`, hay un CV guardado y la persona todavía no dijo si sigue con él: no se pasa de la entrada.
 */
export function useElCv(alCambiar: (cv: Cv) => void, faltaElegir: boolean): ElCv {
  const [cv, setCv] = useState(crearCv);
  const [lugar, setLugar] = useState<Lugar>({ paso: INICIO });
  // El historial avisa por su cuenta, y al seguir se cambia lo escrito y se va a otro paso en el mismo toque.
  const ultimo = useRef(cv);
  const dondeEsta = useRef(lugar);
  // Los pasos dados, por qué tan adentro están. Los de antes de recargar no están: de esos se vuelve a la entrada.
  const dados = useRef(new Map<number, Desvio & { readonly id: string }>());
  const adentro = useRef(0);
  // El navegador tarda en avisar que volvió: mientras tanto, otro toque no vuelve de más.
  const volviendo = useRef(false);
  const enLaPuerta = useRef(faltaElegir);
  useEffect(() => {
    enLaPuerta.current = faltaElegir;
  }, [faltaElegir]);
  const cambiar = (nuevo: Cv) => {
    ultimo.current = nuevo;
    setCv(nuevo);
    alCambiar(nuevo);
  };

  /** Va a ese paso y lo deja en el historial, con el número que tiene ahora. */
  const poner = (donde: Lugar, reemplaza: boolean) => {
    const { paso, ...desvio } = donde;
    if (!reemplaza) adentro.current++;
    dados.current.set(adentro.current, { id: idDe(paso), ...desvio });
    const estado: EnElHistorial = { n: adentro.current };
    const direccion = direccionDe(paso, ultimo.current, location.pathname);
    if (reemplaza) history.replaceState(estado, "", direccion);
    else history.pushState(estado, "", direccion);
    dondeEsta.current = donde;
    setLugar(donde);
  };

  const ir: ElCv["ir"] = (paso, { reemplaza = false, ...desvio } = {}) =>
    poner({ paso, ...desvio }, reemplaza);

  const volver = (pasos: number) => {
    if (volviendo.current) return;
    volviendo.current = true;
    history.go(-pasos);
  };

  // Se entra siempre por la puerta: una dirección a media ruta no trae nada escrito.
  useEffect(() => {
    adentro.current = (history.state as EnElHistorial | null)?.n ?? 0;
    poner({ paso: INICIO }, true);
    const alVolver = (e: PopStateEvent) => {
      const estado = e.state as EnElHistorial | null;
      // «Ir al contenido» también suma un paso al historial, sin nombre: se deshace, y se sigue donde estaba.
      if (typeof estado?.n !== "number") return volver(1);
      const haciaAtras = estado.n < adentro.current;
      adentro.current = estado.n;
      const { id, ...desvio } = dados.current.get(estado.n) ?? { id: idDe(INICIO) };
      const escrito = ultimo.current;
      const sinNada = escrito.respuesta === null && id !== "antes";
      const paso = enLaPuerta.current || sinNada ? INICIO : pasoDe(id, escrito);
      // Ese paso era de un trabajo que se quitó: se pasa de largo, y un solo «Atrás» llega al anterior que sigue.
      if (!paso && haciaAtras) {
        volviendo.current = true;
        return history.back();
      }
      volviendo.current = false;
      // El número de un paso pudo cambiar con lo que se respondió después: se vuelve a escribir.
      poner(paso ? { paso, ...desvio } : { paso: { que: "revisa" } }, true);
    };
    window.addEventListener("popstate", alVolver);
    return () => window.removeEventListener("popstate", alVolver);
  }, []);

  const sigue = siguienteDe(lugar.paso, cv);
  const vuelveARevisar = lugar.corrige !== undefined && seccionDe(sigue) !== seccionDe(lugar.paso);

  const seguir: ElCv["seguir"] = (nuevo = ultimo.current) => {
    if (volviendo.current) return;
    if (nuevo !== ultimo.current) cambiar(nuevo);
    const viene = siguienteDe(lugar.paso, nuevo);
    if (lugar.paraBajar) return volver(1);
    if (lugar.corrige === undefined) return ir(viene);
    if (seccionDe(viene) !== seccionDe(lugar.paso)) return volver(lugar.corrige);
    ir(viene, { corrige: lugar.corrige + 1 });
  };

  return {
    cv,
    lugar,
    dondeEsta: () => dondeEsta.current,
    vuelveARevisar,
    cambiar,
    ahora: () => ultimo.current,
    seguir,
    ir,
    atras: () => volver(1),
    volverARevisar: () => volver(lugar.corrige ?? 1),
  };
}
