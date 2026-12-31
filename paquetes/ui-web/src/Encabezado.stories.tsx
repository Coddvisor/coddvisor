// El encabezado de una página: con «Volver», título, bajada y acciones; solo el título; y sus portadas
// oscuras, con la franja al pie: la alta del inicio, la baja de una página y la de una persona.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Boton } from "./Boton.tsx";
import { Encabezado } from "./Encabezado.tsx";
import { Parrafo } from "./Texto.tsx";

const meta: Meta<typeof Encabezado> = {
  title: "Marco/Encabezado",
  component: Encabezado,
  args: { titulo: "Mis avisos" },
};
export default meta;
type Historia = StoryObj<typeof Encabezado>;

export const Completo: Historia = {
  args: {
    volver: { texto: "Volver a su cuenta", href: "#cuenta" },
    bajada: "Lo que publicó su negocio, con lo que falta para que se vea.",
    acciones: <Boton>Invitar a alguien</Boton>,
  },
};
export const SoloElTitulo: Historia = {};
export const Portada: Historia = {
  args: {
    portada: "alta",
    titulo: "Encuentre gente para su negocio.",
    bajada: "Si tiene un negocio, publique aquí sus avisos de trabajo.",
    acciones: <Boton intent="principal">Entrar o crear su cuenta</Boton>,
    lado: (
      <>
        <Parrafo>Registre su negocio</Parrafo>
        <Parrafo tono="suave">Con su RUC y la dirección de su local.</Parrafo>
      </>
    ),
  },
  parameters: { layout: "fullscreen" },
};
export const PortadaBaja: Historia = {
  args: {
    portada: "baja",
    volver: { texto: "Volver a los trabajos", href: "#trabajos" },
    titulo: "Ayudante de cocina",
    bajada: "Pollería El Buen Sabor",
  },
  parameters: { layout: "fullscreen" },
};
export const PortadaDeUnaPersona: Historia = {
  args: {
    portada: "baja",
    persona: "Ana Flores Rojas",
    titulo: "Mi cuenta",
    bajada: "ana@ejemplo.pe",
  },
  parameters: { layout: "fullscreen" },
};
/** La página de una sola cosa (R41): la firma de la marca, el sueldo a la vista y lo que se puede hacer con ella. */
export const DeUnAviso: Historia = {
  args: {
    firmado: true,
    titulo: "Ayudante de panadería",
    dato: "S/ 1,250.00 al mes",
    bajada: "y 1 opción más",
  },
};
/** La página de un negocio (R46): sus iniciales en un cuadro y la firma de la marca sobre el título. */
export const DeUnNegocio: Historia = {
  args: {
    negocio: "Panadería Trigo Dorado",
    titulo: "Mi negocio",
    bajada: "Lo que lee de su negocio quien busca trabajo, en cada uno de sus avisos.",
  },
};
