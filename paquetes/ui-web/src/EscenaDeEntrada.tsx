// La escena de la bienvenida (EX-17, su segunda excepción): el gato de la marca que se asoma sobre la
// tarjeta de la entrada. Es la cabeza del gato solo del logo (C29 de la brújula), la misma figura y los
// mismos ojos, con volumen: un degradado ámbar, un brillo, ojos hondos y pupilas que miran. Si el logo
// cambia, cambia aquí también: una prueba compara esta cabeza con marca/logo/coddvisor-isotipo.svg.
//
// Qué hace, y para qué:
// - mira lo que tiene el foco y, en la computadora, el puntero: la entrada se siente atendida;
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
// (marca/taller/icono-app/fuente.mjs): el contorno (CABEZA), el centro de cada ojo (OJOS) y su radio
// (HUECO). Ninguno de los cinco se inventa aquí.
const MARCO = "translate(-11.52 -13.9) scale(1.36)";
const LUGAR = "translate(-0.286 0.044) scale(0.6457)";
const CABEZA =
  "M15 59.5V27.5C15 20.5 21 18 26 22.2L39.5 33.7C42 35.8 43.5 36.3 46.5 36.3H53.5C56.5 36.3 58 35.8 60.5 33.7" +
  "L74 22.2C79 18 85 20.5 85 27.5V59.5C85 75 74 84.5 60 84.5H40C26 84.5 15 75 15 59.5Z";
const OJOS = [
  { x: 36.2, y: 54 },
  { x: 63.8, y: 54 },
] as const;
const HUECO = 9;
// Lo que la escena le suma a esa cabeza, en el mismo lienzo: la pupila, y cuánto puede correrse sin
// salir del ojo (ALCANCE).
const PUPILA = 3.9;
const ALCANCE = HUECO - PUPILA - 1.35;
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
  const [mira, setMira] = useState<readonly [number, number]>([0, 0]);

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

  // Mira lo que tiene el foco y, en la computadora, el puntero. Con menos movimiento mira de frente.
  useEffect(() => {
    if (menosMovimiento) {
      setMira([0, 0]);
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
        setMira([0, 0]);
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
  const [x, y] = animo === "contento" ? [0, 0] : mira;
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
          <radialGradient id={`${id}-cuenca`} cx="0.5" cy="0.38" r="0.6">
            <stop offset="0" className={s.cuenca()} />
            <stop offset="1" className={s.cuencaHonda()} />
          </radialGradient>
          <radialGradient id={`${id}-pupila`} cx="0.4" cy="0.35" r="0.7">
            <stop offset="0" className={s.pupilaLuz()} />
            <stop offset="1" className={s.pupila()} />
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
                  <circle key={o.x} cx={o.x} cy={o.y} r={HUECO} fill={`url(#${id}-cuenca)`} />
                ))}
                <g data-mirada="" className={s.mirada()} style={{ translate: `${x}px ${y}px` }}>
                  {OJOS.map((o) => (
                    <g key={o.x}>
                      <circle cx={o.x} cy={o.y} r={PUPILA} fill={`url(#${id}-pupila)`} />
                      <circle cx={o.x - 1.35} cy={o.y - 1.35} r="1.2" className={s.chispa()} />
                    </g>
                  ))}
                </g>
                {OJOS.map((o) => (
                  <circle
                    key={o.x}
                    cx={o.x}
                    cy={o.y}
                    r={HUECO + 0.6}
                    className={s.parpado()}
                    onAnimationEnd={() => setParpadea(false)}
                  />
                ))}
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
