// Los íconos del catálogo: de línea, con trazo de 2, en el color del texto que
// acompañan (design-taste-frontend). Los trazos son los de Lucide (licencia
// ISC, lucide.dev, versión 1.83.0), copiados aquí para no sumar un paquete. Su licencia
// va completa en LICENCIA-lucide.txt, y cada ícono dice en su comentario cómo se llama
// en Lucide («Lucide: log-in»): una prueba revisa las dos cosas.
// Un ícono acompaña a un texto: es decorativo y no se anuncia. Dentro de un
// botón, el botón le da su tamaño.
import type { ReactNode } from "react";

function Icono({
  nombre,
  clase,
  children,
}: {
  nombre: string;
  clase?: string | undefined;
  children: ReactNode;
}) {
  return (
    <svg
      data-icono={nombre}
      className={clase}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** Entrar. Lucide: log-in. */
export function IconoEntrar({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="entrar" clase={clase}>
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" x2="3" y1="12" y2="12" />
    </Icono>
  );
}

/** Algo salió mal. Lucide: circle-alert. */
export function IconoAlerta({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="alerta" clase={clase}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </Icono>
  );
}

/** Esperando una respuesta: un reloj de arena quieto, que se entiende sin moverse. Lucide: hourglass. */
export function IconoEspera({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="espera" clase={clase}>
      <path d="M5 22h14" />
      <path d="M5 2h14" />
      <path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22" />
      <path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />
    </Icono>
  );
}

/** Espera una respuesta. Lucide: clock. */
export function IconoReloj({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="reloj" clase={clase}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </Icono>
  );
}

/** Salió bien. Lucide: circle-check. */
export function IconoCorrecto({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="correcto" clase={clase}>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </Icono>
  );
}

/** Se cerró. Lucide: circle-x. */
export function IconoCerrado({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="cerrado" clase={clase}>
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </Icono>
  );
}

/** Un cuidado que conviene tener a la vista: un escudo. Lucide: shield. */
export function IconoEscudo({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="escudo" clase={clase}>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    </Icono>
  );
}

/** Copiar: dos hojas, una sobre otra. Lucide: copy. */
export function IconoCopiar({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="copiar" clase={clase}>
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </Icono>
  );
}

/** Pasar al modo día. Lucide: sun. */
export function IconoSol({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="sol" clase={clase}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </Icono>
  );
}

/** Pasar al modo noche. Lucide: moon. */
export function IconoLuna({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="luna" clase={clase}>
      <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />
    </Icono>
  );
}

/** Detener lo que se mueve. Lucide: pause. */
export function IconoPausa({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="pausa" clase={clase}>
      <rect x="14" y="3" width="5" height="18" rx="1" />
      <rect x="5" y="3" width="5" height="18" rx="1" />
    </Icono>
  );
}

/** Volver a mover lo que se detuvo. Lucide: play. */
export function IconoSeguir({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="seguir" clase={clase}>
      <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />
    </Icono>
  );
}

/** Ir a lo que se eligió. Lucide: chevron-right. */
export function IconoIr({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="ir" clase={clase}>
      <path d="m9 18 6-6-6-6" />
    </Icono>
  );
}

/** Un gasto: lo que se paga para atender el negocio. Lucide: receipt. */
export function IconoRecibo({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="recibo" clase={clase}>
      <path d="M12 17V7" />
      <path d="M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8" />
      <path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z" />
    </Icono>
  );
}

/** Una compra: lo que se compra para vender. Lucide: shopping-bag. */
export function IconoBolsa({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="bolsa" clase={clase}>
      <path d="M16 10a4 4 0 0 1-8 0" />
      <path d="M3.103 6.034h17.794" />
      <path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z" />
    </Icono>
  );
}

/** El alquiler del local. Lucide: house. */
export function IconoCasa({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="casa" clase={clase}>
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </Icono>
  );
}

/** La luz y el agua. Lucide: lightbulb. */
export function IconoBombilla({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="bombilla" clase={clase}>
      <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
      <path d="M9 18h6" />
      <path d="M10 22h4" />
    </Icono>
  );
}

/** Internet y teléfono. Lucide: wifi. */
export function IconoWifi({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="wifi" clase={clase}>
      <path d="M12 20h.01" />
      <path d="M2 8.82a15 15 0 0 1 20 0" />
      <path d="M5 12.859a10 10 0 0 1 14 0" />
      <path d="M8.5 16.429a5 5 0 0 1 7 0" />
    </Icono>
  );
}

/** Los pasajes. Lucide: bus. */
export function IconoBus({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="bus" clase={clase}>
      <path d="M8 6v6" />
      <path d="M15 6v6" />
      <path d="M2 12h19.6" />
      <path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3" />
      <circle cx="7" cy="18" r="2" />
      <path d="M9 18h5" />
      <circle cx="16" cy="18" r="2" />
    </Icono>
  );
}

/** Bolsas y empaques. Lucide: package. */
export function IconoPaquete({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="paquete" clase={clase}>
      <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />
      <path d="M12 22V12" />
      <polyline points="3.29 7 12 12 20.71 7" />
      <path d="m7.5 4.27 9 5.15" />
    </Icono>
  );
}

/** Sueldos y gente. Lucide: users. */
export function IconoPersonas({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="personas" clase={clase}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <path d="M16 3.128a4 4 0 0 1 0 7.744" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <circle cx="9" cy="7" r="4" />
    </Icono>
  );
}

/** Otros: lo que no está en la lista. Lucide: ellipsis. */
export function IconoPuntos({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="puntos" clase={clase}>
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
      <circle cx="5" cy="12" r="1" />
    </Icono>
  );
}

/** Añadir. Lucide: plus. */
export function IconoMas({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="mas" clase={clase}>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </Icono>
  );
}

/** Ropa. Lucide: shirt. */
export function IconoCamisa({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="camisa" clase={clase}>
      <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" />
    </Icono>
  );
}

/** Calzado. Lucide: footprints. */
export function IconoPies({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="pies" clase={clase}>
      <path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z" />
      <path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z" />
      <path d="M16 17h4" />
      <path d="M4 13h4" />
    </Icono>
  );
}

/** Accesorios. Lucide: gem. */
export function IconoJoya({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="joya" clase={clase}>
      <path d="M10.5 3 8 9l4 13 4-13-2.5-6" />
      <path d="M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z" />
      <path d="M2 9h20" />
    </Icono>
  );
}

/** Cerrar un aviso o una tarjeta. Lucide: x. */
export function IconoCerrar({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="cerrar" clase={clase}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </Icono>
  );
}

/** Un pago anulado: ya no cuenta, pero queda a la vista. Lucide: ban. */
export function IconoAnulado({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="anulado" clase={clase}>
      <circle cx="12" cy="12" r="10" />
      <path d="M4.929 4.929 19.07 19.071" />
    </Icono>
  );
}
