// El contrato de los controles: las mismas opciones en la web y en el teléfono.
// Cada lado los dibuja con lo suyo (web/controles.tsx con <input>,
// movil/controles.tsx con TextInput), y las tres versiones del formulario
// reciben el juego de controles de su lado. Los controles son controlados: el
// valor y su aviso de cambio llegan de quien los usa (decisión 5 del plan).
import type { ComponentType, ReactNode } from "react";
import type { Autocompletar, ModoDeEntrada, TeclaDeSeguir } from "./definicion.ts";

/** Lo que todo campo muestra. Los textos llegan ya resueltos del catálogo. */
interface Comunes {
  /** El nombre del campo: también es con lo que la medición lo encuentra. */
  readonly nombre: string;
  readonly etiqueta: string;
  readonly ayuda?: string | undefined;
  readonly error?: string | undefined;
}

export interface OpcionConTexto {
  readonly valor: string;
  readonly texto: string;
}

export interface PropsDeCampoDeTexto extends Comunes {
  readonly valor: string;
  readonly alCambiar: (valor: string) => void;
  readonly alSalir: () => void;
  readonly inputMode: ModoDeEntrada;
  readonly autoComplete: Autocompletar;
  readonly enterKeyHint: TeclaDeSeguir;
}

export interface PropsDeAreaDeTexto extends Comunes {
  readonly valor: string;
  readonly alCambiar: (valor: string) => void;
  readonly alSalir: () => void;
}

/** Elegir una de una lista: el selector (lista larga) y la elección (pocas a la vista). */
export interface PropsDeUnaDeVarias extends Comunes {
  readonly valor: string;
  readonly alCambiar: (valor: string) => void;
  readonly opciones: readonly OpcionConTexto[];
}

export interface PropsDeGrupoDeCasillas extends Comunes {
  readonly valores: readonly string[];
  readonly alCambiar: (valores: string[]) => void;
  readonly opciones: readonly OpcionConTexto[];
}

export interface PropsDeCasilla extends Comunes {
  readonly marcada: boolean;
  readonly alCambiar: (marcada: boolean) => void;
}

/** El juego de controles de un lado. */
export interface Controles {
  readonly CampoDeTexto: ComponentType<PropsDeCampoDeTexto>;
  readonly AreaDeTexto: ComponentType<PropsDeAreaDeTexto>;
  readonly Selector: ComponentType<PropsDeUnaDeVarias>;
  readonly Eleccion: ComponentType<PropsDeUnaDeVarias>;
  readonly GrupoDeCasillas: ComponentType<PropsDeGrupoDeCasillas>;
  readonly Casilla: ComponentType<PropsDeCasilla>;
  readonly Formulario: ComponentType<{
    readonly alEnviar: () => void;
    readonly children: ReactNode;
  }>;
  readonly BotonDeEnviar: ComponentType<{ readonly texto: string; readonly alTocar: () => void }>;
  readonly Aviso: ComponentType<{ readonly texto: string }>;
}

/** Cuándo se revisa lo escrito. */
export type CuandoValidar = "al-enviar" | "al-cambiar";

/** Lo que recibe cada versión del formulario. */
export interface PropsDeFormulario {
  /** «al-enviar»: revisa al enviar y, desde ahí, en cada cambio. «al-cambiar»: siempre en cada cambio. */
  readonly validar: CuandoValidar;
  /** Recibe lo que salió del esquema, cuando todo está bien. */
  readonly alEnviar: (enviado: unknown) => void;
}
