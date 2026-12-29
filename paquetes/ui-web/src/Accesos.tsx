// Los accesos de un inicio (EX-07, R51): lo que más se hace, en dos o tres enlaces grandes con su ícono, su nombre y una
// línea que dice cómo va («Le queda 1 este mes»). Uno solo es el principal, en ámbar (EX-10). El detalle es parte del
// enlace: el lector de pantalla lo dice junto a su nombre.
import { accesos } from "@coddvisor/ui-recetas";
import type { ReactElement } from "react";
import { EnlaceDeLaPagina } from "./navegacion.tsx";

export interface Acceso {
  /** Lo que lo distingue en la lista. */
  readonly id: string;
  readonly titulo: string;
  /** Cómo va: cuántas quedan, cuántas esperan. Sin saberlo, no se dice. */
  readonly detalle?: string | undefined;
  readonly href: string;
  /** Decorativo. */
  readonly icono: ReactElement;
}

export interface PropsDeAccesos {
  /** Cómo se anuncia la lista. */
  readonly nombre: string;
  /** El único en ámbar: va primero. */
  readonly principal?: Acceso | undefined;
  readonly otros?: readonly Acceso[];
}

export function Accesos({ nombre, principal, otros = [] }: PropsDeAccesos) {
  const todos = [
    ...(principal ? [{ ...principal, esPrincipal: true }] : []),
    ...otros.map((a) => ({ ...a, esPrincipal: false })),
  ];
  const { raiz, elemento } = accesos();
  return (
    <ul aria-label={nombre} className={raiz()}>
      {todos.map((a) => {
        const s = accesos({ principal: a.esPrincipal });
        return (
          <li key={a.id} className={elemento()}>
            <EnlaceDeLaPagina href={a.href} className={s.enlace()}>
              <span className={s.icono()}>{a.icono}</span>
              <span className={s.cuerpo()}>
                <span className={s.titulo()}>{a.titulo}</span>{" "}
                {a.detalle ? <span className={s.detalle()}>{a.detalle}</span> : null}
              </span>
            </EnlaceDeLaPagina>
          </li>
        );
      })}
    </ul>
  );
}
