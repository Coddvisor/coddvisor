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
