// El mensaje pasajero: solo, con «Deshacer», y dentro de su región, donde lo pide una pantalla y se va solo
// (no mientras el foco o el puntero están en él).
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Boton } from "./Boton.tsx";
import { IconoCorrecto } from "./Iconos.tsx";
import { MensajePasajero, ProveedorDeMensajes, useMensajePasajero } from "./MensajePasajero.tsx";

const meta: Meta<typeof MensajePasajero> = {
  title: "Composición/Mensaje pasajero",
  component: MensajePasajero,
  parameters: { layout: "padded" },
};
export default meta;

export const Solo: StoryObj<typeof MensajePasajero> = {
  render: () => <MensajePasajero texto="Su aviso ya está publicado." icono={<IconoCorrecto />} />,
};

export const ConDeshacer: StoryObj<typeof MensajePasajero> = {
  render: () => (
    <MensajePasajero
      texto="Renovado por 30 días más. No gasta una publicación."
      icono={<IconoCorrecto />}
      deshacer={{ texto: "Deshacer", alElegir: () => {} }}
    />
  ),
};

function Botones() {
  const avisar = useMensajePasajero();
  const [deshecho, setDeshecho] = useState(false);
  return (
    <div className="flex flex-col items-start gap-4">
      <Boton
        intent="secundario"
        onClick={() => avisar({ texto: "Su aviso ya está publicado.", icono: <IconoCorrecto /> })}
      >
        Publicar
      </Boton>
      <Boton
        intent="secundario"
        onClick={() =>
          avisar({
            texto: "Renovado por 30 días más.",
            icono: <IconoCorrecto />,
            deshacer: { texto: "Deshacer", alElegir: () => setDeshecho(true) },
          })
        }
      >
        Renovar
      </Boton>
      <p>{deshecho ? "Se deshizo." : ""}</p>
    </div>
  );
}

/** Dentro de su región: lo pide una pantalla con useMensajePasajero. */
export const EnSuRegion: StoryObj<typeof MensajePasajero> = {
  render: () => (
    <ProveedorDeMensajes>
      <Botones />
    </ProveedorDeMensajes>
  ),
};
