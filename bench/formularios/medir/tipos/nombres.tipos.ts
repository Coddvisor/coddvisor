// Las tres opciones del teclado (inputMode, autoComplete y enterKeyHint),
// comparadas con los tipos de verdad: los de React para la web (@types/react)
// y los de React Native. No corre: solo se compila. Cada constante de abajo
// compila solo si lo que dice es cierto, así que si una versión nueva de React
// o de React Native cambia un nombre o un valor, «npm run tipos» falla aquí.
import type { InputHTMLAttributes } from "react";
import type { TextInputProps } from "react-native";
import type { Autocompletar, ModoDeEntrada, TeclaDeSeguir } from "../../comun/definicion.ts";

type Web = InputHTMLAttributes<HTMLInputElement>;
type Igual<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Cabe<A, B> = [A] extends [B] ? true : false;

// 1. Los tres nombres existen en los dos lados, escritos igual.
type Nombres = "inputMode" | "autoComplete" | "enterKeyHint";
export const enLaWeb: Cabe<Nombres, keyof Web> = true;
export const enElTelefono: Cabe<Nombres, keyof TextInputProps> = true;

// 2. inputMode: los mismos ocho valores en los dos lados.
type ModoWeb = NonNullable<Web["inputMode"]>;
type ModoMovil = NonNullable<TextInputProps["inputMode"]>;
export const mismosModos: Igual<ModoWeb, ModoMovil> = true;
export const sonEstosOcho: Igual<
  ModoWeb,
  "none" | "text" | "decimal" | "numeric" | "tel" | "search" | "email" | "url"
> = true;

// 3. enterKeyHint: los mismos siete valores en los dos lados.
type TeclaWeb = NonNullable<Web["enterKeyHint"]>;
type TeclaMovil = NonNullable<TextInputProps["enterKeyHint"]>;
export const mismasTeclas: Igual<TeclaWeb, TeclaMovil> = true;
export const sonEstasSiete: Igual<
  TeclaWeb,
  "enter" | "done" | "go" | "next" | "previous" | "search" | "send"
> = true;

// 4. autoComplete: el mismo nombre, pero no los mismos valores. La web acepta
// cualquier texto; el teléfono, solo los de su lista.
type AutoWeb = NonNullable<Web["autoComplete"]>;
type AutoMovil = NonNullable<TextInputProps["autoComplete"]>;
export const laWebAceptaCualquierTexto: Cabe<string, AutoWeb> = true;
export const elTelefonoNo: Cabe<string, AutoMovil> = false;

// De los valores que la web de Talento usa hoy, estos valen también en el teléfono...
export const valenEnLosDos: Cabe<
  "off" | "name" | "organization" | "street-address" | "tel" | "one-time-code" | "current-password",
  AutoMovil
> = true;
// ...y estos dos no existen con ese nombre en el teléfono.
export const noEstanEnElTelefono: Igual<Extract<"bday" | "address-level3", AutoMovil>, never> =
  true;
// El teléfono tiene nombres propios para la fecha de nacimiento y la dirección.
export const nombresPropiosDelTelefono: Cabe<
  "birthdate-full" | "postal-address-locality" | "postal-address-region",
  AutoMovil
> = true;

// 5. Los valores del contrato común de esta prueba valen en los dos lados.
export const modoComun: Cabe<ModoDeEntrada, ModoWeb & ModoMovil> = true;
export const autoComun: Cabe<Autocompletar, AutoWeb & AutoMovil> = true;
export const teclaComun: Cabe<TeclaDeSeguir, TeclaWeb & TeclaMovil> = true;
