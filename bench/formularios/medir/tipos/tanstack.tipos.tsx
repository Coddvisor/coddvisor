// Lo que los tipos de TanStack Form atrapan al compilar, con TypeScript 7.
// No corre: solo se compila. Cada «@ts-expect-error» dice que la línea de abajo
// tiene que fallar; si dejara de fallar, el compilador avisa. Las líneas que
// dicen «compila» son lo que los tipos dejan pasar.
import { createFormHook, createFormHookContexts, useForm } from "@tanstack/react-form";
import { z } from "zod";
import { type Escrito, esquema, VACIO } from "../../comun/esquema.ts";

const { fieldContext, formContext, useFieldContext } = createFormHookContexts();

function Texto({ etiqueta }: { readonly etiqueta: string }) {
  const enlace = useFieldContext<string>();
  return `${etiqueta}: ${enlace.state.value}`;
}

function Casilla({ etiqueta }: { readonly etiqueta: string }) {
  const enlace = useFieldContext<boolean>();
  return `${etiqueta}: ${String(enlace.state.value)}`;
}

const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { Texto, Casilla },
  formComponents: {},
});

export function Casos() {
  const formulario = useAppForm({
    defaultValues: VACIO as Escrito,
    validators: { onDynamic: esquema },
    onSubmit: ({ value }) => value.ruc,
  });

  // 1. Un nombre de campo que no existe no compila.
  // @ts-expect-error: «rucc» no es un campo.
  const sinCampo = <formulario.AppField name="rucc">{() => null}</formulario.AppField>;

  // 2. El valor de cada campo tiene su tipo, y su aviso de cambio también.
  const conTipo = (
    <formulario.AppField name="ruc">
      {(campo) => {
        const unTexto: string = campo.state.value;
        // @ts-expect-error: el valor de «ruc» no es un sí o no.
        const noEsSiONo: boolean = campo.state.value;
        // @ts-expect-error: a «ruc» no se le pone un número.
        campo.handleChange(5);
        // 7. El error es lo que devuelve Zod, y su mensaje es un texto cualquiera:
        // los tipos no saben que es una clave del catálogo.
        const mensaje: string | undefined = campo.state.meta.errors[0]?.message;
        return `${unTexto}${noEsSiONo}${mensaje}`;
      }}
    </formulario.AppField>
  );

  // 3. El registro no mira el tipo del campo: el componente de texto en un
  // campo de sí o no compila.
  const tipoCruzado = (
    <formulario.AppField name="acepta">{(campo) => <campo.Texto etiqueta="" />}</formulario.AppField>
  );

  // 4. Un componente que no está en el registro no compila.
  const fueraDelRegistro = (
    <formulario.AppField name="ruc">
      {(campo) => {
        // @ts-expect-error: «Selector» no está en el registro de este formulario.
        const Componente = campo.Selector;
        return Componente;
      }}
    </formulario.AppField>
  );

  // 5. El envío recibe lo escrito, no lo que sale del esquema.
  const conCambio = z.object({ personas: z.string().transform(Number) });
  useForm({
    defaultValues: { personas: "" },
    validators: { onSubmit: conCambio },
    onSubmit: ({ value }) => {
      const sigueSiendoTexto: string = value.personas;
      // @ts-expect-error: lo que llega al envío no pasó por el esquema.
      const noEsNumero: number = value.personas;
      return [sigueSiendoTexto, noEsNumero];
    },
  });

  // 6. Con z.literal(true), lo escrito puede abrir en «no»: compila.
  const conLiteral = z.object({ acepta: z.literal(true) });
  useForm({ defaultValues: { acepta: false as boolean }, validators: { onSubmit: conLiteral } });

  return [sinCampo, conTipo, tipoCruzado, fueraDelRegistro];
}
