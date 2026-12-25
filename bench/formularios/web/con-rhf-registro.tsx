// React Hook Form como se usa de costumbre en la web: los campos de texto se
// enlazan con «register» y no son controlados. El navegador guarda lo escrito y
// React Hook Form lo lee del campo, así que una tecla no vuelve a dibujar nada.
//
// Solo existe en el navegador: «register» necesita un <input>, y en React
// Native no hay. Por eso no cumple el contrato de comun/controles.ts (el campo
// controlado, igual en los dos lados): se mide para saber cuánto se deja de
// ganar al pedir el mismo campo en la web y en el teléfono.
import { useId } from "react";
import { useFormState } from "react-hook-form";
import { crearFormularioConRHF, type Enlace } from "../comun/con-rhf.tsx";
import type { AreaDefinida, CampoDeTextoDefinido } from "../comun/definicion.ts";
import {
  contarDibujo,
  gastarCarga,
  llegoUnaTecla,
  terminoElManejador,
} from "../comun/medicion.ts";
import { texto, textoDelError } from "../comun/textos.ts";
import { controles } from "./controles.tsx";

/** Lo que comparten el campo de una línea y el de varias. */
function useRegistrado({ campo, control }: Enlace<CampoDeTextoDefinido | AreaDefinida>) {
  contarDibujo(`campo:${campo.nombre}`);
  const id = useId();
  // Solo el error de este campo: el campo se dibuja otra vez cuando su error cambia.
  const { errors } = useFormState({ control, name: campo.nombre });
  const error = textoDelError(errors[campo.nombre]?.message);
  const registro = control.register(campo.nombre);
  const ayuda = campo.ayuda === undefined ? undefined : texto(campo.ayuda);
  return {
    id,
    ayuda,
    error,
    delCampo: {
      ...registro,
      id,
      "data-testid": `campo-${campo.nombre}`,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        llegoUnaTecla(campo.nombre, e.timeStamp);
        gastarCarga();
        void registro.onChange(e);
        terminoElManejador();
      },
      "aria-describedby":
        [ayuda ? `${id}-ayuda` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") ||
        undefined,
      "aria-invalid": error ? (true as const) : undefined,
    },
    pie: (
      <>
        {ayuda ? <p id={`${id}-ayuda`}>{ayuda}</p> : null}
        {error ? (
          <p id={`${id}-error`} data-testid={`error-${campo.nombre}`} role="alert">
            {error}
          </p>
        ) : null}
      </>
    ),
  };
}

function TextoRegistrado({ campo, control }: Enlace<CampoDeTextoDefinido>) {
  const r = useRegistrado({ campo, control });
  return (
    <div className="campo">
      <label htmlFor={r.id}>{texto(campo.etiqueta)}</label>
      <input
        type="text"
        {...r.delCampo}
        inputMode={campo.inputMode}
        autoComplete={campo.autoComplete}
        enterKeyHint={campo.enterKeyHint}
      />
      {r.pie}
    </div>
  );
}

function AreaRegistrada({ campo, control }: Enlace<AreaDefinida>) {
  const r = useRegistrado({ campo, control });
  return (
    <div className="campo">
      <label htmlFor={r.id}>{texto(campo.etiqueta)}</label>
      <textarea rows={3} {...r.delCampo} />
      {r.pie}
    </div>
  );
}

export const FormularioConRHFRegistrado = crearFormularioConRHF(controles, {
  Texto: TextoRegistrado,
  Area: AreaRegistrada,
});
