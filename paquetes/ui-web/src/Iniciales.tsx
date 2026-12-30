// Las iniciales de una persona en un círculo (EX-08): junto al menú de su cuenta y en las listas de
// personas. Son un adorno y no se anuncian: el nombre ya está escrito al lado, o lo dice el botón que
// las lleva (EX-18). Sin nombre, el círculo lleva el ícono de una persona. Las de un negocio van en un
// cuadro, con el ícono de una tienda si no tiene nombre (R46).
import { conIniciales, iniciales, type PropsDeIniciales } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";
import { IconoTienda, IconoUsuario } from "./Iconos.tsx";

export interface PropsDeLasIniciales extends PropsDeIniciales {
  /** El nombre de la persona o del negocio, tal como lo escribió. */
  readonly nombre: string;
}

/**
 * Las dos primeras letras del nombre. Cuentan las palabras que empiezan con mayúscula, para que «de» o
 * «los» no se vuelvan una inicial; si ninguna empieza así, cuentan todas. Una letra con tilde se queda
 * como está.
 */
export function letrasDe(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/u).filter(Boolean);
  const conMayuscula = palabras.filter((p) => /^\p{Lu}/u.test(p));
  return (conMayuscula.length > 0 ? conMayuscula : palabras)
    .slice(0, 2)
    .map((p) => Array.from(p)[0] ?? "")
    .join("")
    .toLocaleUpperCase();
}

const TONOS = ["uno", "dos", "tres", "cuatro"] as const;

/** El color de una persona en una lista: sale de su nombre, así que es siempre el mismo. */
export function tonoDe(nombre: string): (typeof TONOS)[number] {
  let suma = 0;
  for (const letra of nombre.trim()) suma += letra.codePointAt(0) ?? 0;
  return TONOS[suma % TONOS.length] ?? "uno";
}

export function Iniciales({ nombre, forma, tamano, tono }: PropsDeLasIniciales) {
  const letras = letrasDe(nombre);
  return (
    <span aria-hidden="true" className={iniciales({ forma, tamano, tono })}>
      {letras || (forma === "cuadro" ? <IconoTienda /> : <IconoUsuario />)}
    </span>
  );
}

/** Las iniciales y, al lado, lo que se sabe de la persona: su nombre y sus datos, uno debajo de otro. */
export function ConIniciales({
  nombre,
  baja,
  children,
  ...aspecto
}: PropsDeLasIniciales & {
  /** En una ficha: si el texto no cabe al lado, baja a su propio renglón en vez de partirse. */
  readonly baja?: boolean;
  readonly children: ReactNode;
}) {
  const s = conIniciales({ baja });
  return (
    <div className={s.raiz()}>
      <Iniciales nombre={nombre} {...aspecto} />
      <div className={s.cuerpo()}>{children}</div>
    </div>
  );
}
