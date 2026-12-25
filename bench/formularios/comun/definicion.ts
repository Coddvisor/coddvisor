// El formulario de la prueba, como datos: un campo por cada tipo de campo que
// el catálogo de la web tiene hoy (paquetes/ui-web/src/Campos.tsx), y el campo
// de texto con cada teclado. Cada versión del formulario lo recorre y pide el
// control de cada tipo a su registro.
//
// Las etiquetas, las ayudas y las opciones son claves que ya existen en el
// catálogo. Las reglas de abajo (cuántos números lleva un RUC o un celular, y
// cómo se escribe un importe) son datos de la prueba: en el sistema llegan con
// el país del negocio y su moneda.
import type { Clave } from "./textos.ts";

/** Una opción de una lista: su valor y la clave de su texto. */
export interface Opcion {
  readonly valor: string;
  readonly clave: Clave;
}

const ROLES = [
  { valor: "dueno", clave: "identidad.roles.dueno" },
  { valor: "encargado", clave: "identidad.roles.encargado" },
  { valor: "vendedor", clave: "identidad.roles.vendedor" },
  { valor: "contador", clave: "identidad.roles.contador" },
] as const satisfies readonly Opcion[];

const UNIDADES = [
  { valor: "hora", clave: "talento.unidades.hora" },
  { valor: "dia", clave: "talento.unidades.dia" },
  { valor: "semana", clave: "talento.unidades.semana" },
  { valor: "mes", clave: "talento.unidades.mes" },
] as const satisfies readonly Opcion[];

const OFICIOS = [
  { valor: "tienda", clave: "talento.oficios.tienda" },
  { valor: "cocina", clave: "talento.oficios.cocina" },
  { valor: "caja", clave: "talento.oficios.caja" },
  { valor: "reparto", clave: "talento.oficios.reparto" },
  { valor: "ventas", clave: "talento.oficios.ventas" },
] as const satisfies readonly Opcion[];

/** Las reglas de la prueba: en el sistema son datos del país, no del código. */
export const REGLAS = {
  ruc: /^\d{11}$/,
  celular: /^\d{9}$/,
  sueldo: /^\d+(\.\d{1,2})?$/,
  oficiosComoMinimo: 1,
} as const;

/** Los valores del teclado que valen igual en la web y en el teléfono (medir/tipos/nombres.tipos.ts). */
export type ModoDeEntrada = "text" | "numeric" | "decimal" | "tel" | "email";
export type Autocompletar = "off" | "organization" | "email" | "tel";
export type TeclaDeSeguir = "next" | "done";

interface Comun {
  readonly etiqueta: Clave;
  readonly ayuda?: Clave;
}

export interface CampoDeTextoDefinido extends Comun {
  readonly tipo: "texto";
  readonly nombre: "ruc" | "razonSocial" | "correo" | "celular" | "sueldo";
  readonly inputMode: ModoDeEntrada;
  readonly autoComplete: Autocompletar;
  readonly enterKeyHint: TeclaDeSeguir;
}
export interface AreaDefinida extends Comun {
  readonly tipo: "area";
  readonly nombre: "presentacion";
}
export interface SelectorDefinido extends Comun {
  readonly tipo: "selector";
  readonly nombre: "rol";
  readonly opciones: readonly Opcion[];
}
export interface EleccionDefinida extends Comun {
  readonly tipo: "eleccion";
  readonly nombre: "unidad";
  readonly opciones: readonly Opcion[];
}
export interface CasillasDefinidas extends Comun {
  readonly tipo: "casillas";
  readonly nombre: "oficios";
  readonly opciones: readonly Opcion[];
}
export interface CasillaDefinida extends Comun {
  readonly tipo: "casilla";
  readonly nombre: "acepta";
}

export type CampoDefinido =
  | CampoDeTextoDefinido
  | AreaDefinida
  | SelectorDefinido
  | EleccionDefinida
  | CasillasDefinidas
  | CasillaDefinida;

/** Los diez campos, en el orden en que se ven. */
export const CAMPOS: readonly CampoDefinido[] = [
  {
    tipo: "texto",
    nombre: "ruc",
    etiqueta: "talento.abrir.ruc",
    ayuda: "talento.abrir.ruc_ayuda",
    inputMode: "numeric",
    autoComplete: "off",
    enterKeyHint: "next",
  },
  {
    tipo: "texto",
    nombre: "razonSocial",
    etiqueta: "talento.abrir.razon_social",
    ayuda: "talento.abrir.razon_social_ayuda",
    inputMode: "text",
    autoComplete: "organization",
    enterKeyHint: "next",
  },
  {
    tipo: "texto",
    nombre: "correo",
    etiqueta: "talento.integrantes.correo",
    ayuda: "talento.integrantes.correo_ayuda",
    inputMode: "email",
    autoComplete: "email",
    enterKeyHint: "next",
  },
  {
    tipo: "texto",
    nombre: "celular",
    etiqueta: "talento.perfil.celular",
    ayuda: "talento.perfil.celular_ayuda",
    inputMode: "tel",
    autoComplete: "tel",
    enterKeyHint: "next",
  },
  {
    tipo: "texto",
    nombre: "sueldo",
    etiqueta: "talento.editor.sueldo",
    ayuda: "talento.editor.sueldo_ayuda",
    inputMode: "decimal",
    autoComplete: "off",
    enterKeyHint: "done",
  },
  {
    tipo: "area",
    nombre: "presentacion",
    etiqueta: "talento.perfil.presentacion",
    ayuda: "talento.perfil.presentacion_ayuda",
  },
  { tipo: "selector", nombre: "rol", etiqueta: "identidad.invitacion.rol", opciones: ROLES },
  { tipo: "eleccion", nombre: "unidad", etiqueta: "talento.editor.unidad", opciones: UNIDADES },
  { tipo: "casillas", nombre: "oficios", etiqueta: "talento.perfil.oficios", opciones: OFICIOS },
  { tipo: "casilla", nombre: "acepta", etiqueta: "talento.consentimiento.v1" },
];

/** Los textos del formulario que no son de un campo. */
export const TEXTOS_DEL_FORMULARIO = {
  titulo: "talento.abrir.titulo",
  enviar: "talento.abrir.enviar",
  faltan: "talento.abrir.errores.faltan",
} as const satisfies Record<string, Clave>;

/** Las claves de error que usa el esquema. */
export const ERRORES = {
  obligatorio: "talento.abrir.errores.obligatorio",
  ruc: "identidad.errores.ruc_mal_escrito",
  correo: "talento.integrantes.correo_falta",
  celular: "talento.perfil.celular_no_vale",
  sueldo: "talento.editor.sueldo_no_se_entiende",
  acepta: "talento.postular.acepte",
} as const satisfies Record<string, Clave>;
