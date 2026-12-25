// El formulario con TanStack Form. El registro por tipo de campo lo trae la
// librería: createFormHook recibe los componentes de cada tipo
// (fieldComponents), y cada campo los ofrece ya enlazados (campo.Texto,
// campo.Casilla). Cada componente lee su valor y su error con useFieldContext.
// Las reglas son las de Zod, que TanStack Form entiende sin adaptador.
//
// Las reglas se pueden dar de dos formas, y la prueba mide las dos:
//   - «del-formulario»: el esquema entero, una sola vez, como en React Hook
//     Form. Cada revisión recorre todos los campos.
//   - «por-campo»: a cada campo, su parte del esquema. Cada tecla revisa solo
//     su campo.
import {
  createFormHook,
  createFormHookContexts,
  revalidateLogic,
  useStore,
} from "@tanstack/react-form";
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
import { type Escrito, esquema, VACIO } from "./esquema.ts";
import { contarDibujo } from "./medicion.ts";
import { opcionesConTexto, texto, textoDelError } from "./textos.ts";

const { fieldContext, formContext, useFieldContext, useFormContext } = createFormHookContexts();

/** El primer error de un campo: TanStack Form guarda lo que devuelve Zod, con su mensaje. */
function primerError(errores: readonly unknown[]): string | undefined {
  const primero = errores[0];
  if (typeof primero === "string") return primero;
  if (typeof primero === "object" && primero !== null && "message" in primero) {
    return typeof primero.message === "string" ? primero.message : undefined;
  }
  return undefined;
}

function comunes(campo: CampoDefinido, errores: readonly unknown[]) {
  return {
    nombre: campo.nombre,
    etiqueta: texto(campo.etiqueta),
    ayuda: campo.ayuda === undefined ? undefined : texto(campo.ayuda),
    error: textoDelError(primerError(errores)),
  };
}

/** Dónde se le dan las reglas a TanStack Form. */
export type DondeVanLasReglas = "del-formulario" | "por-campo";

export function crearFormularioConTanStack(
  c: Controles,
  reglas: DondeVanLasReglas = "del-formulario",
) {
  const porCampo = reglas === "por-campo";
  function Texto({ campo }: { readonly campo: CampoDeTextoDefinido }) {
    const enlace = useFieldContext<string>();
    return (
      <c.CampoDeTexto
        {...comunes(campo, enlace.state.meta.errors)}
        valor={enlace.state.value}
        alCambiar={enlace.handleChange}
        alSalir={enlace.handleBlur}
        inputMode={campo.inputMode}
        autoComplete={campo.autoComplete}
        enterKeyHint={campo.enterKeyHint}
      />
    );
  }

  function Area({ campo }: { readonly campo: AreaDefinida }) {
    const enlace = useFieldContext<string>();
    return (
      <c.AreaDeTexto
        {...comunes(campo, enlace.state.meta.errors)}
        valor={enlace.state.value}
        alCambiar={enlace.handleChange}
        alSalir={enlace.handleBlur}
      />
    );
  }

  function Selector({ campo }: { readonly campo: SelectorDefinido }) {
    const enlace = useFieldContext<string>();
    return (
      <c.Selector
        {...comunes(campo, enlace.state.meta.errors)}
        valor={enlace.state.value}
        alCambiar={enlace.handleChange}
        opciones={opcionesConTexto(campo.opciones)}
      />
    );
  }

  function Eleccion({ campo }: { readonly campo: EleccionDefinida }) {
    const enlace = useFieldContext<string>();
    return (
      <c.Eleccion
        {...comunes(campo, enlace.state.meta.errors)}
        valor={enlace.state.value}
        alCambiar={enlace.handleChange}
        opciones={opcionesConTexto(campo.opciones)}
      />
    );
  }

  function Casillas({ campo }: { readonly campo: CasillasDefinidas }) {
    const enlace = useFieldContext<string[]>();
    return (
      <c.GrupoDeCasillas
        {...comunes(campo, enlace.state.meta.errors)}
        valores={enlace.state.value}
        alCambiar={enlace.handleChange}
        opciones={opcionesConTexto(campo.opciones)}
      />
    );
  }

  function Casilla({ campo }: { readonly campo: CasillaDefinida }) {
    const enlace = useFieldContext<boolean>();
    return (
      <c.Casilla
        {...comunes(campo, enlace.state.meta.errors)}
        marcada={enlace.state.value}
        alCambiar={enlace.handleChange}
      />
    );
  }

  /** El aviso de «faltan datos»: se suscribe solo, para no dibujar el formulario entero. */
  function Aviso() {
    const formulario = useFormContext();
    const faltan = useStore(
      formulario.store,
      (estado) => estado.submissionAttempts > 0 && !estado.isValid,
    );
    return faltan ? <c.Aviso texto={texto(TEXTOS_DEL_FORMULARIO.faltan)} /> : null;
  }

  const { useAppForm } = createFormHook({
    fieldContext,
    formContext,
    fieldComponents: { Texto, Area, Selector, Eleccion, Casillas, Casilla },
    formComponents: { Aviso },
  });

  return function FormularioConTanStack({ validar, alEnviar }: PropsDeFormulario) {
    contarDibujo("formulario");
    const formulario = useAppForm({
      defaultValues: VACIO as Escrito,
      // Como React Hook Form: revisa al enviar y, desde ahí, en cada cambio.
      validationLogic: revalidateLogic({
        mode: validar === "al-cambiar" ? "change" : "submit",
        modeAfterSubmission: "change",
      }),
      ...(porCampo ? {} : { validators: { onDynamic: esquema } }),
      // TanStack Form entrega lo escrito: lo enviado se saca del esquema aquí.
      onSubmit: ({ value }) => alEnviar(esquema.parse(value)),
    });
    const enviar = () => void formulario.handleSubmit();

    function dibujar(campo: CampoDefinido) {
      switch (campo.tipo) {
        case "texto":
          return (
            <formulario.AppField
              key={campo.nombre}
              name={campo.nombre}
              {...(porCampo ? { validators: { onDynamic: esquema.shape[campo.nombre] } } : {})}
            >
              {(enlace) => <enlace.Texto campo={campo} />}
            </formulario.AppField>
          );
        case "area":
          return (
            <formulario.AppField
              key={campo.nombre}
              name={campo.nombre}
              {...(porCampo ? { validators: { onDynamic: esquema.shape[campo.nombre] } } : {})}
            >
              {(enlace) => <enlace.Area campo={campo} />}
            </formulario.AppField>
          );
        case "selector":
          return (
            <formulario.AppField
              key={campo.nombre}
              name={campo.nombre}
              {...(porCampo ? { validators: { onDynamic: esquema.shape[campo.nombre] } } : {})}
            >
              {(enlace) => <enlace.Selector campo={campo} />}
            </formulario.AppField>
          );
        case "eleccion":
          return (
            <formulario.AppField
              key={campo.nombre}
              name={campo.nombre}
              {...(porCampo ? { validators: { onDynamic: esquema.shape[campo.nombre] } } : {})}
            >
              {(enlace) => <enlace.Eleccion campo={campo} />}
            </formulario.AppField>
          );
        case "casillas":
          return (
            <formulario.AppField
              key={campo.nombre}
              name={campo.nombre}
              {...(porCampo ? { validators: { onDynamic: esquema.shape[campo.nombre] } } : {})}
            >
              {(enlace) => <enlace.Casillas campo={campo} />}
            </formulario.AppField>
          );
        case "casilla":
          return (
            <formulario.AppField
              key={campo.nombre}
              name={campo.nombre}
              {...(porCampo ? { validators: { onDynamic: esquema.shape[campo.nombre] } } : {})}
            >
              {(enlace) => <enlace.Casilla campo={campo} />}
            </formulario.AppField>
          );
      }
    }

    return (
      <c.Formulario alEnviar={enviar}>
        {CAMPOS.map(dibujar)}
        <formulario.AppForm>
          <formulario.Aviso />
        </formulario.AppForm>
        <c.BotonDeEnviar texto={texto(TEXTOS_DEL_FORMULARIO.enviar)} alTocar={enviar} />
      </c.Formulario>
    );
  };
}
