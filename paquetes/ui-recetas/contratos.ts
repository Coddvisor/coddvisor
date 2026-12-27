// Los contratos de opciones: lo que un componente recibe igual en la web y en
// el teléfono («El tema y los primeros componentes de la app», decisión 10).
// Todo componente del teléfono existe en la web con el mismo nombre y las
// mismas opciones, y cada lado cumple el `PropsComunesDe…` de aquí.
//
// Quedan fuera los eventos (`onClick` en la web, `onPress` en el teléfono), el
// valor de un campo y su evento, y lo que solo tiene un lado. Tampoco se dice
// aquí con qué se dibuja: lo que se escribe (`Contenido`) y un ícono (`Icono`)
// son de cada lado, y cada uno los nombra al cumplir el contrato.
import type { EscalaDeRadio, Producto, Tema } from "@coddvisor/tokens";
import type { FilaDelMenu } from "./logica/pestana-marcada.ts";
import type { TablaDelModelo } from "./logica/tabla.ts";
import type { PropsDeBoton, PropsDeParrafo, PropsDeTitulo } from "./recetas.ts";

/**
 * El botón. El discreto no lleva relleno ni subrayado: se reconoce por su ícono, así que no existe sin
 * él, y mide siempre lo de su palabra (EX-18). En los demás, el ícono es opcional.
 */
export type PropsComunesDeBoton<Contenido, Icono> = (
  | { readonly intent: "discreto"; readonly icono: Icono; readonly ancho?: "propio" }
  | {
      readonly intent?: Exclude<PropsDeBoton["intent"], "discreto">;
      readonly icono?: Icono;
      readonly ancho?: PropsDeBoton["ancho"];
    }
) & {
  /** Mientras espera una respuesta: queda quieto, lo anuncia y no se toca dos veces (EX-20). */
  readonly cargando?: boolean;
  /** Apagado: se ve, pero no se toca. */
  readonly disabled?: boolean;
  readonly children?: Contenido;
};

/** El teclado que abre un campo. Se llama igual y acepta lo mismo en la web y en el teléfono (prueba T4). */
export type TecladoDelCampo =
  | "none"
  | "text"
  | "decimal"
  | "numeric"
  | "tel"
  | "search"
  | "email"
  | "url";

/** Lo que dice la tecla de seguir del teclado. Igual en los dos lados (prueba T4). */
export type TeclaDeSeguir = "enter" | "done" | "go" | "next" | "previous" | "search" | "send";

/**
 * Lo que un campo le deja completar al teléfono o al navegador. Es una lista con nombre, no un texto
 * libre: la web acepta cualquier texto y el teléfono solo los de su lista, así que un valor que no esté
 * aquí podría valer en un lado y no en el otro (prueba T4). Los nombres son los de la web; el teléfono
 * traduce los dos que llama distinto, la fecha de nacimiento y el distrito.
 */
export const valoresDeAutoComplete = [
  "off",
  "name",
  "organization",
  "street-address",
  "address-level3",
  "tel",
  "bday",
  "one-time-code",
  "current-password",
] as const;
export type AutoCompleteDelCampo = (typeof valoresDeAutoComplete)[number];

/**
 * El campo de texto, controlado: su valor y su evento son de cada lado. La etiqueta va siempre a la
 * vista, y la ayuda y el error se leen con el campo (EX-18).
 */
export interface PropsComunesDeCampoDeTexto<Contenido> {
  readonly etiqueta: Contenido;
  readonly ayuda?: Contenido;
  /** Qué pasó y cómo arreglarlo. Con error, el campo se marca como inválido. */
  readonly error?: Contenido;
  /** «identificador»: el número del contribuyente. No se estira: su ancho dice cuántos números lleva. */
  readonly medida?: "identificador";
  readonly inputMode?: TecladoDelCampo;
  readonly autoComplete?: AutoCompleteDelCampo;
  readonly enterKeyHint?: TeclaDeSeguir;
}

/** El título de una pantalla o de una parte suya. */
export type PropsComunesDeTitulo<Contenido> = Pick<PropsDeTitulo, "nivel"> & {
  readonly children: Contenido;
};

/** Un párrafo. Con un ícono del catálogo al lado, decorativo. */
export type PropsComunesDeParrafo<Contenido, Icono> = Pick<PropsDeParrafo, "tono"> & {
  readonly icono?: Icono;
  readonly children: Contenido;
};

/** El modo de color que elige la persona: claro, oscuro o «como el teléfono» (EX-18). */
export type ModoDelTema = Tema | "aparato";

/**
 * El tema: el modo de la persona, las esquinas del negocio y el producto, con los nombres que dan los
 * tokens. De fábrica, claro y con la primera escala de esquinas (EX-17, EX-18).
 */
export interface PropsComunesDeTema<Contenido> {
  readonly modo?: ModoDelTema;
  readonly radios?: EscalaDeRadio;
  readonly producto?: Producto;
  readonly children: Contenido;
}

/** Una fila del menú, como la dibuja el marco: con su nombre y su ícono. */
export interface FilaDelMarco<Icono> extends FilaDelMenu {
  /** Su nombre, ya escrito en el idioma de la persona. */
  readonly nombre: string;
  readonly icono: Icono;
}

/**
 * El marco con menú (EX-26). `aqui` es obligatoria: el marco siempre sabe dónde está la persona, y con
 * barra siempre marca una pestaña, y solo una (logica/pestana-marcada.ts). Lo que ocupa toda la
 * pantalla, como la caja del punto de venta, va sin la barra.
 */
export interface PropsComunesDeMarcoConMenu<Contenido, Icono> {
  /** «pestanas»: con la barra de abajo. «ninguna»: sin ella. */
  readonly barra: "pestanas" | "ninguna";
  /** El código de la fila de la pantalla donde está la persona, o null si no es de ninguna fila. */
  readonly aqui: string | null;
  /** Las filas del menú, en su orden. */
  readonly filas: readonly FilaDelMarco<Icono>[];
  /** Las que tienen pestaña en la barra de abajo: el código de una fila o de un grupo. */
  readonly pestanas: readonly string[];
  readonly children: Contenido;
}

/**
 * Los cuatro estados de una pantalla que no tiene qué mostrar (EX-18). Cada uno dice qué pasó y qué
 * hacer; sus textos llegan por sus opciones, ya escritos. Reintentar es un evento, y es de cada lado.
 */
export type PropsComunesDeEstadoDeLaPantalla<Contenido> =
  | {
      /** Todavía no hay nada: para qué sirve la pantalla y cuál es el primer paso. */
      readonly estado: "vacia";
      readonly titulo: string;
      readonly paraQue: string;
      readonly primerPaso?: Contenido;
    }
  | {
      /** Trayendo los datos. El avance se ve después de un segundo, para no parpadear. */
      readonly estado: "cargando";
      readonly texto: string;
    }
  | {
      /** Algo falló, o no hay internet: qué pasó, qué hacer y cómo se llama el botón para reintentar. */
      readonly estado: "con-error" | "sin-internet";
      readonly titulo: string;
      readonly queHacer: string;
      readonly reintentar: string;
    };

/** Una columna de la tabla. */
export interface ColumnaDeLaTabla<Fila, Contenido> {
  readonly clave: string;
  /** El encabezado de la columna. */
  readonly titulo: string;
  readonly celda: (fila: Fila) => Contenido;
  /** La del importe principal: va a la derecha y, en el teléfono, queda fija como la primera. */
  readonly importe?: boolean;
}

/**
 * La tabla (EX-29): una fila por registro y una columna por dato, las mismas en la computadora y en el
 * celular. La primera columna queda fija. Si es entera o por páginas, y si lleva total, lo dice su
 * modelo (logica/tabla.ts). Tocar una fila abre su registro: ese evento es de cada lado.
 */
export interface PropsComunesDeTabla<Fila, Contenido> {
  /** El nombre de la tabla, para quien no la ve. */
  readonly nombre: string;
  readonly columnas: readonly ColumnaDeLaTabla<Fila, Contenido>[];
  readonly tabla: TablaDelModelo<Fila>;
  /** Lo que distingue una fila de otra: su identificador. */
  readonly idDe: (fila: Fila) => string;
}
