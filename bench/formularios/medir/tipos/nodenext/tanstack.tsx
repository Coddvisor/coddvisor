// Los tipos de TanStack Form, revisados como compila la web del monorepo: con
// «nodenext», igual que paquetes/ui-web y aplicaciones/talento. El resto de la
// prueba se revisa como la app del teléfono («bundler»). No corre: solo se
// compila.
import { createFormHook, createFormHookContexts, revalidateLogic } from "@tanstack/react-form";
import { z } from "zod";

const esquema = z.object({ nombre: z.string().min(1), acepta: z.boolean() });
const { fieldContext, formContext, useFieldContext } = createFormHookContexts();

function Texto() {
  const enlace = useFieldContext<string>();
  return (
    <input
      value={enlace.state.value}
      onChange={(e) => enlace.handleChange(e.currentTarget.value)}
      onBlur={enlace.handleBlur}
    />
  );
}

const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { Texto },
  formComponents: {},
});

export function Formulario() {
  const formulario = useAppForm({
    defaultValues: { nombre: "", acepta: false },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: esquema },
    onSubmit: ({ value }) => esquema.parse(value),
  });
  // @ts-expect-error: «nombree» no es un campo.
  const sinCampo = <formulario.AppField name="nombree">{() => null}</formulario.AppField>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void formulario.handleSubmit();
      }}
    >
      <formulario.AppField name="nombre">{(campo) => <campo.Texto />}</formulario.AppField>
      {sinCampo}
    </form>
  );
}
