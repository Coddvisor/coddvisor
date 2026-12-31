// Cuánto se avanzó hacia un tope (EX-21): las postulaciones abiertas de un cupo, el perfil completo. El
// texto va antes y lo dice todo, con sus cifras; la barra va después y solo lo muestra, así que no se lee.
// Si ese texto ya está justo encima, en la bajada del encabezado, la barra va sin él: nunca sola (EX-21).
import { barraDeAvance } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export function BarraDeAvance({
  valor,
  maximo,
  children,
}: {
  readonly valor: number;
  readonly maximo: number;
  /** Lo que dice el avance, con sus cifras: «Tiene 3 de 12 postulaciones abiertas». Falta solo si ya va encima. */
  readonly children?: ReactNode;
}) {
  const s = barraDeAvance();
  const parte = maximo > 0 ? Math.min(1, Math.max(0, valor / maximo)) : 0;
  return (
    <div className={s.raiz()}>
      {children ? <p className={s.texto()}>{children}</p> : null}
      <span aria-hidden="true" className={s.pista()}>
        <span className={s.relleno()} style={{ width: `${Math.round(parte * 100)}%` }} />
      </span>
    </div>
  );
}
