// Los íconos del catálogo: de línea, con trazo de 2, en el color del texto que
// acompañan (design-taste-frontend). Los trazos son los de Lucide (licencia
// ISC, lucide.dev), copiados aquí para no sumar un paquete por tres íconos.
// Un ícono acompaña a un texto: es decorativo y no se anuncia.
import type { ReactNode } from "react";

function Icono({ clase, children }: { clase?: string | undefined; children: ReactNode }) {
  return (
    <svg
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

/** Entrar. */
export function IconoEntrar({ clase }: { clase?: string | undefined }) {
  return (
    <Icono clase={clase}>
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" x2="3" y1="12" y2="12" />
    </Icono>
  );
}

/** Algo salió mal. */
export function IconoAlerta({ clase }: { clase?: string | undefined }) {
  return (
    <Icono clase={clase}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </Icono>
  );
}
