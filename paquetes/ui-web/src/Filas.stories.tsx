// La lista de filas, el panel lateral abierto y copiar un enlace: las piezas
// de la pantalla del equipo de un negocio (RF-TAL-18).
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Boton } from "./Boton.tsx";
import { CopiarEnlace } from "./CopiarEnlace.tsx";
import { Pastilla } from "./Estados.tsx";
import { ListaDeFilas } from "./ListaDeFilas.tsx";
import { PanelLateral } from "./PanelLateral.tsx";

const meta: Meta<typeof ListaDeFilas> = {
  title: "Composición/Lista de filas",
  component: ListaDeFilas,
  args: {
    nombre: "Personas de su equipo",
    filas: [
      {
        id: "1",
        titulo: <Boton intent="enlace">Rosa Quispe</Boton>,
        detalles: ["rosa@example.com", "Dueño en todo el negocio"],
        estado: <Pastilla tono="correcto">Con acceso</Pastilla>,
      },
      {
        id: "2",
        titulo: <Boton intent="enlace">Lucía Ramos</Boton>,
        detalles: ["lucia@example.com", "Encargado en Comas"],
        estado: <Pastilla tono="cerrado">Acceso suspendido</Pastilla>,
      },
    ],
  },
};
export default meta;

export const Personas: StoryObj<typeof ListaDeFilas> = {};
export const UnPanelLateral: StoryObj<typeof PanelLateral> = {
  render: () => (
    <PanelLateral abierto titulo="Invitar a alguien" cerrar="Cerrar" alCerrar={() => {}}>
      <p>El formulario va aquí.</p>
    </PanelLateral>
  ),
};
export const UnEnlaceParaCopiar: StoryObj<typeof CopiarEnlace> = {
  render: () => (
    <CopiarEnlace
      etiqueta="Enlace de la invitación"
      enlace="https://talento.example/invitacion#un-negocio.un-codigo"
      copiar="Copiar el enlace"
      copiado="Enlace copiado"
      noSePudo="No se pudo copiar. Mantenga presionado el enlace y elija Copiar."
      compartir={{ texto: "Enviar por WhatsApp", href: "https://wa.me/?text=hola" }}
    />
  ),
};
