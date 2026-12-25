// El formulario con React Hook Form. El registro por tipo de campo se arma a
// mano: un componente por tipo, que se enlaza a su campo con useController y
// le pasa el valor y el error al control del catálogo. Las reglas son las de
// Zod, con el validador oficial (@hookform/resolvers/zod).
import { zodResolver } from "@hookform/resolvers/zod";
import type { ComponentType } from "react";
import { type Control, useController, useForm, useFormState } from "react-hook-form";
import type { Controles, PropsDeFormulario } from "./controles.ts";
import {
  type AreaDefinida,
  CAMPOS,
  type CampoDefinido,
  type CampoDeTextoDefinido,
  type CasillaDefinida,
  type CasillasDefinidas,
  type EleccionDefinida,
  type SelectorDefinido,
  TEXTOS_DEL_FORMULARIO,
} from "./definicion.ts";
import { type Enviado, type Escrito, esquema, VACIO } from "./esquema.ts";
import { contarDibujo } from "./medicion.ts";
import { opcionesConTexto, texto, textoDelError } from "./textos.ts";

export type ControlDelFormulario = Control<Escrito, unknown, Enviado>;

/** Lo que recibe el componente de un tipo de campo: su definición y el formulario al que se enlaza. */
export interface Enlace<C extends CampoDefinido> {
  readonly campo: C;
  readonly control: ControlDelFormulario;
}

/** El registro por tipo de campo: qué componente dibuja cada tipo. */
export interface Registro {
  readonly Texto: ComponentType<Enlace<CampoDeTextoDefinido>>;
  readonly Area: ComponentType<Enlace<AreaDefinida>>;
  readonly Selector: ComponentType<Enlace<SelectorDefinido>>;
  readonly Eleccion: ComponentType<Enlace<EleccionDefinida>>;
  readonly Casillas: ComponentType<Enlace<CasillasDefinidas>>;
  readonly Casilla: ComponentType<Enlace<CasillaDefinida>>;
}

function comunes(campo: CampoDefinido, mensaje: string | undefined) {
  return {
    nombre: campo.nombre,
    etiqueta: texto(campo.etiqueta),
    ayuda: campo.ayuda === undefined ? undefined : texto(campo.ayuda),
    error: textoDelError(mensaje),
  };
}

/**
 * `propios` cambia el componente de algún tipo: lo usa la versión de la web
 * que enlaza los campos de texto con «register» (web/con-rhf-registro.tsx).
 */
export function crearFormularioConRHF(c: Controles, propios: Partial<Registro> = {}) {
  function Texto({ campo, control }: Enlace<CampoDeTextoDefinido>) {
    const { field, fieldState } = useController({ name: campo.nombre, control });
    return (
      <c.CampoDeTexto
        {...comunes(campo, fieldState.error?.message)}
        valor={field.value}
        alCambiar={field.onChange}
        alSalir={field.onBlur}
        inputMode={campo.inputMode}
        autoComplete={campo.autoComplete}
        enterKeyHint={campo.enterKeyHint}
      />
    );
  }

  function Area({ campo, control }: Enlace<AreaDefinida>) {
    const { field, fieldState } = useController({ name: campo.nombre, control });
    return (
      <c.AreaDeTexto
        {...comunes(campo, fieldState.error?.message)}
        valor={field.value}
        alCambiar={field.onChange}
        alSalir={field.onBlur}
      />
    );
  }

  function Selector({ campo, control }: Enlace<SelectorDefinido>) {
    const { field, fieldState } = useController({ name: campo.nombre, control });
    return (
      <c.Selector
        {...comunes(campo, fieldState.error?.message)}
        valor={field.value}
        alCambiar={field.onChange}
        opciones={opcionesConTexto(campo.opciones)}
      />
    );
  }

  function Eleccion({ campo, control }: Enlace<EleccionDefinida>) {
    const { field, fieldState } = useController({ name: campo.nombre, control });
    return (
      <c.Eleccion
        {...comunes(campo, fieldState.error?.message)}
        valor={field.value}
        alCambiar={field.onChange}
        opciones={opcionesConTexto(campo.opciones)}
      />
    );
  }

  function Casillas({ campo, control }: Enlace<CasillasDefinidas>) {
    const { field, fieldState } = useController({ name: campo.nombre, control });
    return (
      <c.GrupoDeCasillas
        {...comunes(campo, fieldState.error?.message)}
        valores={field.value}
        alCambiar={field.onChange}
        opciones={opcionesConTexto(campo.opciones)}
      />
    );
  }

  function Casilla({ campo, control }: Enlace<CasillaDefinida>) {
    const { field, fieldState } = useController({ name: campo.nombre, control });
    return (
      <c.Casilla
        {...comunes(campo, fieldState.error?.message)}
        marcada={field.value}
        alCambiar={field.onChange}
      />
    );
  }

  /** El aviso de «faltan datos»: se suscribe solo, para no dibujar el formulario entero. */
  function Aviso({ control }: { readonly control: ControlDelFormulario }) {
    const { errors } = useFormState({ control });
    return Object.keys(errors).length > 0 ? (
      <c.Aviso texto={texto(TEXTOS_DEL_FORMULARIO.faltan)} />
    ) : null;
  }

  const r: Registro = { Texto, Area, Selector, Eleccion, Casillas, Casilla, ...propios };

  function dibujar(campo: CampoDefinido, control: ControlDelFormulario) {
    switch (campo.tipo) {
      case "texto":
        return <r.Texto key={campo.nombre} campo={campo} control={control} />;
      case "area":
        return <r.Area key={campo.nombre} campo={campo} control={control} />;
      case "selector":
        return <r.Selector key={campo.nombre} campo={campo} control={control} />;
      case "eleccion":
        return <r.Eleccion key={campo.nombre} campo={campo} control={control} />;
      case "casillas":
        return <r.Casillas key={campo.nombre} campo={campo} control={control} />;
      case "casilla":
        return <r.Casilla key={campo.nombre} campo={campo} control={control} />;
    }
  }

  return function FormularioConRHF({ validar, alEnviar }: PropsDeFormulario) {
    contarDibujo("formulario");
    const { control, handleSubmit } = useForm<Escrito, unknown, Enviado>({
      defaultValues: VACIO,
      resolver: zodResolver(esquema),
      // «onSubmit» revisa al enviar y, desde ahí, en cada cambio (reValidateMode).
      mode: validar === "al-cambiar" ? "onChange" : "onSubmit",
    });
    const enviar = () => void handleSubmit((enviado) => alEnviar(enviado))();
    return (
      <c.Formulario alEnviar={enviar}>
        {CAMPOS.map((campo) => dibujar(campo, control))}
        <Aviso control={control} />
        <c.BotonDeEnviar texto={texto(TEXTOS_DEL_FORMULARIO.enviar)} alTocar={enviar} />
      </c.Formulario>
    );
  };
}
