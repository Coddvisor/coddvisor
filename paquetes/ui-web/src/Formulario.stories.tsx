// El formulario con sus errores: al pintarse uno, el foco va al primer campo
// marcado, que se lee con su error (EX-04, EX-18). Los textos de las historias
// son de muestra: las pantallas usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { Boton } from "./Boton.tsx";
import { CampoDeTexto } from "./Campos.tsx";
import { Formulario } from "./Composicion.tsx";

const meta: Meta<typeof Formulario> = {
  title: "Composición/Formulario",
  component: Formulario,
  parameters: { layout: "padded" },
};
export default meta;

/** El error llega después, como el de un servidor: un código que no vale. */
function ErrorDelServidor() {
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  return (
    <Formulario
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        setEnviando(true);
        setTimeout(() => {
          setEnviando(false);
          setError("Ese código no vale.");
        }, 300);
      }}
    >
      <CampoDeTexto name="codigo" etiqueta="Código" error={error ?? undefined} />
      <Boton type="submit" intent="principal" cargando={enviando}>
        Enviar
      </Boton>
    </Formulario>
  );
}
export const ConErrorDelServidor: StoryObj<typeof Formulario> = {
  render: () => <ErrorDelServidor />,
};

/** La pantalla revisa antes de enviar y marca el campo que falta. */
function FaltaUnCampo() {
  const [faltan, setFaltan] = useState<ReadonlySet<string>>(new Set());
  return (
    <Formulario
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        setFaltan(new Set(["nombre", "correo"].filter((c) => !datos.get(c))));
      }}
    >
      <CampoDeTexto
        name="nombre"
        etiqueta="Nombre"
        error={faltan.has("nombre") ? "Escriba el nombre." : undefined}
      />
      <CampoDeTexto
        name="correo"
        etiqueta="Correo"
        error={faltan.has("correo") ? "Escriba el correo." : undefined}
      />
      <Boton type="submit" intent="principal">
        Enviar
      </Boton>
    </Formulario>
  );
}
export const ConCamposQueFaltan: StoryObj<typeof Formulario> = { render: () => <FaltaUnCampo /> };

/** El botón que envía está fuera, como en una confirmación: pide el envío del formulario. */
function BotonDeFuera() {
  const formulario = useRef<HTMLFormElement>(null);
  const [falta, setFalta] = useState(false);
  return (
    <div className="flex flex-col items-start gap-4">
      <Formulario
        ref={formulario}
        onSubmit={(e) => {
          e.preventDefault();
          setFalta(!new FormData(e.currentTarget).get("motivo"));
        }}
      >
        <CampoDeTexto
          name="motivo"
          etiqueta="Motivo"
          error={falta ? "Escriba el motivo." : undefined}
        />
      </Formulario>
      <Boton intent="secundario" onClick={() => formulario.current?.requestSubmit()}>
        Reportar
      </Boton>
    </div>
  );
}
export const ConElBotonFuera: StoryObj<typeof Formulario> = { render: () => <BotonDeFuera /> };
