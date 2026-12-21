// El anuncio: lo que se dice después de una acción, a la vista y en voz. Los
// textos de las historias son de muestra: las pantallas usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Anuncio } from "./Anuncio.tsx";
import { Boton } from "./Boton.tsx";
import { Parrafo } from "./Texto.tsx";

const meta: Meta<typeof Anuncio> = {
  title: "Composición/Anuncio",
  component: Anuncio,
  parameters: { layout: "padded" },
};
export default meta;

function Guardar() {
  const [guardado, setGuardado] = useState(false);
  return (
    <div className="flex flex-col items-start gap-4">
      <Anuncio>{guardado ? <Parrafo>Guardamos su perfil.</Parrafo> : null}</Anuncio>
      <Boton intent="secundario" onClick={() => setGuardado(true)}>
        Guardar
      </Boton>
    </div>
  );
}
export const DespuesDeGuardar: StoryObj<typeof Anuncio> = { render: () => <Guardar /> };

/** Una pantalla que llega con algo que decir, como la de un aviso recién guardado. */
export const YaConAlgoQueDecir: StoryObj<typeof Anuncio> = {
  render: () => (
    <Anuncio>
      <Parrafo>Guardamos su aviso.</Parrafo>
    </Anuncio>
  ),
};
