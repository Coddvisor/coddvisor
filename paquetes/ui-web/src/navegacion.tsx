// Los enlaces de una página a otra dentro de la misma web, en los componentes del catálogo (el menú, el
// encabezado, el marco). El catálogo no conoce el enrutador de la web: el Marco recibe cómo navegar
// (alNavegar) y lo deja aquí para los enlaces que lleva dentro. Sin eso, el enlace es un enlace común y
// el navegador carga la página entera. Un clic con Ctrl, Mayúsculas o la rueda abre otra pestaña, como
// cualquier enlace.
import { type ComponentProps, createContext, type MouseEvent, useContext } from "react";

/** Cambia de página sin volver a cargar la web: lo da quien usa el Marco. */
export type Navegar = (href: string) => void;

export const NavegacionDelCatalogo = createContext<Navegar | undefined>(undefined);

/**
 * Si el clic es uno simple, de los que cambian de página aquí mismo: con el botón principal y sin
 * Ctrl, Cmd, Mayúsculas ni Alt. Los demás abren otra pestaña o ventana, y eso lo decide el navegador.
 */
export function esClicSimple(e: MouseEvent<HTMLAnchorElement>): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

export function EnlaceDeLaPagina({
  href,
  onClick,
  ...resto
}: Omit<ComponentProps<"a">, "href"> & { readonly href: string }) {
  const navegar = useContext(NavegacionDelCatalogo);
  const alTocar = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      !navegar ||
      e.defaultPrevented ||
      !esClicSimple(e) ||
      (resto.target !== undefined && resto.target !== "_self")
    )
      return;
    e.preventDefault();
    navegar(href);
  };
  return <a {...resto} href={href} onClick={alTocar} />;
}
