// La escena de la bienvenida (EX-17, su segunda excepción): el gato de la marca que se asoma sobre la
// tarjeta de la entrada. Es la cabeza del gato solo del logo (C29 de la brújula), con los ojos de los
// íconos de las apps (el disco azul oscuro y su punto blanco) y con volumen: un degradado ámbar y un
// brillo. Si el logo o los íconos cambian, cambia aquí también: dos pruebas comparan esta cabeza con
// marca/logo/coddvisor-isotipo.svg y sus ojos con marca/logo/app/coddvisor-app-iphone-claro.svg.
//
// Qué hace, y para qué:
// - mira lo que tiene el foco y, en la computadora, el puntero: el punto blanco de cada ojo se corre
//   hacia allí, y vuelve a su lugar del ícono cuando no hay nada que mirar. La entrada se siente atendida;
// - parpadea cada tanto (scene.cycle.blink-min a blink-max) y flota unos píxeles: está despierto;
// - cierra los ojos mientras se escribe una contraseña: su clave es privada;
// - duda ante un error y se contenta al entrar: lo dice la pantalla con `animo`.
//
// Lo que nunca hace: moverse fuera de la vista, con la pestaña oculta o con el fondo detenido (no
// parpadea ni flota, y su movimiento queda en pausa); moverse con «reducir movimiento» (queda quieto y
// cambia de ánimo de una vez); pedir cuadros sin parar (uno por movimiento del puntero); anunciarse o
// tocarse. Sin ella, la pantalla se usa entera.
import { escenaDeEntrada } from "@coddvisor/ui-recetas";
import { useContext, useEffect, useId, useRef, useState } from "react";
import { FondoDeEntrada } from "./MarcoDeEntrada.tsx";

export type AnimoDelGato = "normal" | "duda" | "contento";

export interface PropsDeLaEscenaDeEntrada {
  /** Lo que siente el gato: duda ante un error, se contenta al entrar. Lo decide la pantalla. */
  readonly animo?: AnimoDelGato | undefined;
  /** En el teléfono, cuando el paso pide escribir: se achica para que el teclado no tape el botón. */
  readonly compacta?: boolean | undefined;
}

// La cabeza del gato solo de la marca, tal como la dibuja marca/logo/coddvisor-isotipo.svg. MARCO es
// su lienzo de 64 y LUGAR, dónde va la cabeza en él (SOLA, en marca/taller/logo/fuente.mjs). Dentro, todo
// se mide en el lienzo de 100 del ícono de la app, de donde sale la cabeza
// (marca/taller/icono-app/fuente.mjs): el contorno (CABEZA), el centro de cada ojo (OJOS), su radio
// (OJO), y su punto blanco: dónde va (PUNTOS, arriba a la derecha del centro de cada ojo) y su radio
// (PUNTO). Ninguno se inventa aquí.
const MARCO = "translate(-11.52 -13.9) scale(1.36)";
const LUGAR = "translate(-0.286 0.044) scale(0.6457)";
const CABEZA =
  "M15 59.5V27.5C15 20.5 21 18 26 22.2L39.5 33.7C42 35.8 43.5 36.3 46.5 36.3H53.5C56.5 36.3 58 35.8 60.5 33.7" +
  "L74 22.2C79 18 85 20.5 85 27.5V59.5C85 75 74 84.5 60 84.5H40C26 84.5 15 75 15 59.5Z";
// La caja de esa cabeza en su lienzo, de oreja a mentón (CABEZA_CAJA en la misma fuente): con ella, el
// párpado toma el degradado de la cara tal como cae sobre la cabeza entera, y no uno propio.
const CAJA = "translate(15 19.9) scale(70 64.6)";
const OJOS = [
  { x: 36.2, y: 54 },
  { x: 63.8, y: 54 },
] as const;
const OJO = 9;
const PUNTOS = [
  { x: 39.08, y: 50.94 },
  { x: 66.68, y: 50.94 },
] as const;
const PUNTO = 2.3;
// Lo que la escena le suma. DESCANSO: dónde queda el punto blanco desde el centro de su ojo cuando no
// hay nada que mirar (su lugar del ícono). ALCANCE: cuánto puede alejarse de ese centro al mirar, sin
// tocar el borde del ojo.
const DESCANSO = { x: 2.88, y: -3.06 } as const;
const ALCANCE = OJO - PUNTO - 1.2;
/** La altura de los ojos, como parte del alto del gato: desde ahí mira. */
const ALTURA_DE_LOS_OJOS = 0.52;

/** Una línea de ojo: cerrado (curva hacia abajo) o contento (hacia arriba). */
const linea = (o: { x: number; y: number }, curva: number) =>
  `M${o.x - 7} ${o.y + (curva > 0 ? 0 : 2.7)}q7 ${curva} 14 0`;

/** Un tiempo de los tokens («4s», «180ms») en milisegundos, o null si no llegó. */
function milisegundos(valor: string): number | null {
  const n = Number.parseFloat(valor);
  if (!Number.isFinite(n)) return null;
  return valor.trim().endsWith("ms") ? n : n * 1000;
}

export function EscenaDeEntrada({ animo = "normal", compacta = false }: PropsDeLaEscenaDeEntrada) {
  const { quieto: fondoQuieto } = useContext(FondoDeEntrada);
  const raiz = useRef<HTMLDivElement>(null);
  // Los degradados se nombran por gato: dos en la misma página no comparten los suyos.
  const id = `gato-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [seVe, setSeVe] = useState(true);
  const [oculta, setOculta] = useState(false);
  const [menosMovimiento, setMenosMovimiento] = useState(false);
  const [tapa, setTapa] = useState(false);
  const [parpadea, setParpadea] = useState(false);
  // Hacia dónde mira: cuánto se aleja el punto blanco del centro del ojo. Sin nada que mirar (null),
  // el punto descansa donde lo pone el ícono.
  const [mira, setMira] = useState<readonly [number, number] | null>(null);

  // Lo que se repite solo (parpadear, flotar) se detiene si no se ve, si la pestaña está oculta, si
  // la persona detuvo el fondo o pidió menos movimiento. Mirar solo se detiene en los tres primeros.
  const quieta = !seVe || oculta || menosMovimiento || fondoQuieto;
  const atenta = seVe && !oculta && !menosMovimiento;

  useEffect(() => {
    const el = raiz.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observador = new IntersectionObserver(([e]) => setSeVe(e?.isIntersecting ?? true), {
      threshold: 0.05,
    });
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  useEffect(() => {
    const alCambiar = () => setOculta(document.hidden);
    alCambiar();
    document.addEventListener("visibilitychange", alCambiar);
    return () => document.removeEventListener("visibilitychange", alCambiar);
  }, []);

  useEffect(() => {
    const consulta = matchMedia("(prefers-reduced-motion: reduce)");
    const alCambiar = () => setMenosMovimiento(consulta.matches);
    alCambiar();
    consulta.addEventListener("change", alCambiar);
    return () => consulta.removeEventListener("change", alCambiar);
  }, []);

  // Parpadea cada tanto, entre los dos tiempos de los tokens, solo mientras puede moverse solo.
  useEffect(() => {
    if (quieta || tapa || animo !== "normal") return;
    let espera: number | undefined;
    const programar = () => {
      const el = raiz.current;
      if (!el) return;
      const estilo = getComputedStyle(el);
      const menor = milisegundos(estilo.getPropertyValue("--scene-cycle-blink-min"));
      const mayor = milisegundos(estilo.getPropertyValue("--scene-cycle-blink-max"));
      // Sin los tiempos de los tokens no inventa unos suyos: no parpadea.
      if (menor === null || mayor === null) return;
      espera = window.setTimeout(
        () => {
          setParpadea(true);
          programar();
        },
        menor + Math.random() * Math.max(0, mayor - menor),
      );
    };
    programar();
    return () => window.clearTimeout(espera);
  }, [quieta, tapa, animo]);

  // Cierra los ojos mientras el foco está en una contraseña. Responde siempre, también con menos
  // movimiento: ahí cambia de una vez, sin moverse.
  useEffect(() => {
    const alFoco = () => {
      const activo = document.activeElement;
      setTapa(activo instanceof HTMLInputElement && activo.type === "password");
    };
    const alSalirDelFoco = () => window.setTimeout(alFoco, 0);
    alFoco();
    document.addEventListener("focusin", alFoco);
    document.addEventListener("focusout", alSalirDelFoco);
    return () => {
      document.removeEventListener("focusin", alFoco);
      document.removeEventListener("focusout", alSalirDelFoco);
    };
  }, []);

  // Mira lo que tiene el foco y, en la computadora, el puntero. Con menos movimiento no mira: el punto
  // blanco se queda donde lo pone el ícono.
  useEffect(() => {
    if (menosMovimiento) {
      setMira(null);
      return;
    }
    if (!atenta) return;

    function mirarA(x: number, y: number) {
      const el = raiz.current;
      if (!el) return;
      const caja = el.getBoundingClientRect();
      const dx = x - (caja.left + caja.width / 2);
      const dy = y - (caja.top + caja.height * ALTURA_DE_LOS_OJOS);
      const distancia = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, distancia / (caja.width * 1.6)) * ALCANCE;
      setMira([(dx / distancia) * k, (dy / distancia) * k]);
    }

    function alFoco() {
      const activo = document.activeElement;
      if (!activo || activo === document.body) {
        setMira(null);
        return;
      }
      const caja = activo.getBoundingClientRect();
      mirarA(caja.left + caja.width / 2, caja.top + caja.height / 2);
    }
    const alSalirDelFoco = () => window.setTimeout(alFoco, 0);

    let puntero: { x: number; y: number } | null = null;
    let pedido = false;
    function alMover(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      puntero = { x: e.clientX, y: e.clientY };
      if (pedido) return;
      pedido = true;
      requestAnimationFrame(() => {
        pedido = false;
        // Con un campo para escribir, mira el campo, no el puntero.
        if (document.activeElement instanceof HTMLInputElement || !puntero) return;
        mirarA(puntero.x, puntero.y);
      });
    }

    alFoco();
    document.addEventListener("focusin", alFoco);
    document.addEventListener("focusout", alSalirDelFoco);
    document.addEventListener("pointermove", alMover, { passive: true });
    return () => {
      document.removeEventListener("focusin", alFoco);
      document.removeEventListener("focusout", alSalirDelFoco);
      document.removeEventListener("pointermove", alMover);
    };
  }, [atenta, menosMovimiento]);

  const s = escenaDeEntrada();
  // Lo que se corre el punto blanco desde su lugar del ícono.
  const [x, y] =
    animo === "contento" || !mira ? [0, 0] : [mira[0] - DESCANSO.x, mira[1] - DESCANSO.y];
  return (
    <div
      ref={raiz}
      data-escena=""
      data-animo={animo}
      data-tapa={tapa ? "" : undefined}
      // Quieta, ni un parpadeo que ya estaba por empezar.
      data-parpadea={parpadea && !quieta ? "" : undefined}
      data-quieta={quieta ? "" : undefined}
      data-compacta={compacta ? "" : undefined}
      aria-hidden="true"
      className={s.raiz()}
    >
      <span className={s.halo()} />
      <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={s.dibujo()}>
        <defs>
          <linearGradient id={`${id}-cara`} x1="0.15" y1="0" x2="0.85" y2="1">
            <stop offset="0" className={s.tonoArriba()} />
            <stop offset="0.5" className={s.tono()} />
            <stop offset="1" className={s.tonoAbajo()} />
          </linearGradient>
          <radialGradient id={`${id}-brillo`} cx="0.3" cy="0.22" r="0.55">
            <stop offset="0" className={s.brillo()} />
            <stop offset="1" className={s.brilloFin()} />
          </radialGradient>
          {/* La cara y su brillo, medidos en el lienzo de la cabeza: los pinta cada párpado. */}
          <linearGradient
            id={`${id}-cara-fija`}
            href={`#${id}-cara`}
            gradientUnits="userSpaceOnUse"
            gradientTransform={CAJA}
          />
          <radialGradient
            id={`${id}-brillo-fijo`}
            href={`#${id}-brillo`}
            gradientUnits="userSpaceOnUse"
            gradientTransform={CAJA}
          />
          {/* El ojo recoge algo de luz abajo, al centro, como en los íconos. */}
          <radialGradient id={`${id}-ojo`} cx="0.5" cy="0.82" r="0.45">
            <stop offset="0" className={s.ojoLuz()} />
            <stop offset="1" className={s.ojo()} />
          </radialGradient>
        </defs>
        <g className={s.cuerpo()}>
          <g transform={MARCO}>
            <g className={s.cabeza()}>
              <g transform={LUGAR}>
                {/* Sin borde: la cabeza ya trae sus puntas redondas, y un borde la engordaría. */}
                <path d={CABEZA} fill={`url(#${id}-cara)`} />
                <path d={CABEZA} fill={`url(#${id}-brillo)`} />
                {OJOS.map((o) => (
                  <circle key={o.x} cx={o.x} cy={o.y} r={OJO} fill={`url(#${id}-ojo)`} />
                ))}
                <g data-mirada="" className={s.mirada()} style={{ translate: `${x}px ${y}px` }}>
                  {PUNTOS.map((o) => (
                    <circle key={o.x} cx={o.x} cy={o.y} r={PUNTO} className={s.punto()} />
                  ))}
                </g>
                {/* El párpado es la misma cara, con su brillo: cerrado, no deja un disco de otro tono. */}
                {OJOS.flatMap((o) =>
                  ["cara-fija", "brillo-fijo"].map((tono) => (
                    <circle
                      key={`${o.x}-${tono}`}
                      cx={o.x}
                      cy={o.y}
                      r={OJO + 0.6}
                      fill={`url(#${id}-${tono})`}
                      className={s.parpado()}
                      onAnimationEnd={() => setParpadea(false)}
                    />
                  )),
                )}
                {OJOS.map((o) => (
                  <path
                    key={o.x}
                    d={linea(o, 4.8)}
                    strokeWidth="2.7"
                    strokeLinecap="round"
                    className={s.lineaCerrada()}
                  />
                ))}
                {OJOS.map((o) => (
                  <path
                    key={o.x}
                    d={linea(o, -5.4)}
                    strokeWidth="2.7"
                    strokeLinecap="round"
                    className={s.lineaContenta()}
                  />
                ))}
              </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
