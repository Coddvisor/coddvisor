// Los componentes de la web cumplen su contrato («El tema y los primeros
// componentes de la app», decisión 10). Cada componente que existe en la web y
// en el teléfono recibe las mismas opciones, las de su `PropsComunesDe…` de
// ui-recetas; los eventos y lo propio de cada lado quedan fuera del contrato.
// Lo revisa tsc: si un componente deja de cumplir, o si un caso de control
// llega a cumplir, la revisión de tipos falla. No se ejecuta.
import type {
  PropsComunesDeBoton,
  PropsComunesDeCampoDeTexto,
  PropsComunesDeParrafo,
  PropsComunesDeTitulo,
} from "@coddvisor/ui-recetas";
import type { ReactElement, ReactNode } from "react";
import type { Boton } from "../src/Boton.tsx";
import type { CampoDeTexto } from "../src/Campos.tsx";
import type { Parrafo, Titulo } from "../src/Texto.tsx";

/** Las opciones que recibe un componente. */
type OpcionesDe<Componente> = Componente extends (opciones: infer Opciones) => unknown
  ? Opciones
  : never;
/** Los nombres de las opciones, también los que solo tiene una de las formas de una unión. */
type Nombres<Opciones> = Opciones extends unknown ? keyof Opciones : never;
/**
 * Un componente cumple su contrato si quien tiene las opciones comunes se las puede dar tal cual, y si
 * conoce cada una por su nombre: una opción que el componente no declara no se la puede pasar nadie.
 */
type Cumple<Componente, Contrato> = [Contrato] extends [OpcionesDe<Componente>]
  ? [Nombres<Contrato>] extends [Nombres<OpcionesDe<Componente>>]
    ? true
    : false
  : false;

// Los componentes de la web. En la web, lo que se escribe es un nodo de React y un ícono es un elemento.
type BotonComun = PropsComunesDeBoton<ReactNode, ReactElement>;
type CampoDeTextoComun = PropsComunesDeCampoDeTexto<ReactNode>;
type TituloComun = PropsComunesDeTitulo<ReactNode>;
type ParrafoComun = PropsComunesDeParrafo<ReactNode, ReactElement>;

export const boton: Cumple<typeof Boton, BotonComun> = true;
export const campoDeTexto: Cumple<typeof CampoDeTexto, CampoDeTextoComun> = true;
export const titulo: Cumple<typeof Titulo, TituloComun> = true;
export const parrafo: Cumple<typeof Parrafo, ParrafoComun> = true;

// Los casos de control: componentes que no cumplen. Si alguno llegara a cumplir, `false` no compila.

/** Llama «ocupado» a lo que el contrato llama «cargando». */
declare function BotonConOtroNombre(
  opciones: Omit<OpcionesDe<typeof Boton>, "cargando"> & { readonly ocupado?: boolean },
): null;
export const botonConOtroNombre: Cumple<typeof BotonConOtroNombre, BotonComun> = false;

/** No deja elegir el botón discreto, que el contrato sí trae. */
declare function BotonSinDiscreto(opciones: {
  readonly intent?: "principal" | "secundario" | "enlace";
  readonly icono?: ReactNode;
  readonly ancho?: "completo" | "propio";
  readonly cargando?: boolean;
  readonly disabled?: boolean;
  readonly children?: ReactNode;
}): null;
export const botonSinDiscreto: Cumple<typeof BotonSinDiscreto, BotonComun> = false;

/** Su error es un sí o no, y el del contrato es lo que se le dice a la persona. */
declare function CampoConElErrorMudo(
  opciones: Omit<OpcionesDe<typeof CampoDeTexto>, "error"> & { readonly error?: boolean },
): null;
export const campoConElErrorMudo: Cumple<typeof CampoConElErrorMudo, CampoDeTextoComun> = false;

/** No conoce la ayuda. */
declare function CampoSinAyuda(opciones: Omit<OpcionesDe<typeof CampoDeTexto>, "ayuda">): null;
export const campoSinAyuda: Cumple<typeof CampoSinAyuda, CampoDeTextoComun> = false;

/** Solo tiene un nivel. */
declare function TituloDeUnSoloNivel(opciones: {
  readonly nivel?: 1;
  readonly children: ReactNode;
}): null;
export const tituloDeUnSoloNivel: Cumple<typeof TituloDeUnSoloNivel, TituloComun> = false;

/** No conoce el tono. */
declare function ParrafoSinTono(opciones: {
  readonly icono?: ReactElement;
  readonly children: ReactNode;
}): null;
export const parrafoSinTono: Cumple<typeof ParrafoSinTono, ParrafoComun> = false;

// Y decir que cumple, de uno que no cumple, no compila.
// @ts-expect-error el párrafo sin tono no cumple el contrato
export const noSePuedeMentir: Cumple<typeof ParrafoSinTono, ParrafoComun> = true;
