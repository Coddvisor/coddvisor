// El marco de cada página, con un título, un párrafo, un error y una tarjeta de datos.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AvisoDeError } from "./AvisoDeError.tsx";
import { ListaDeDatos, Tarjeta } from "./Composicion.tsx";
import { Marco } from "./Marco.tsx";
import { Parrafo, Titulo } from "./Texto.tsx";

const meta: Meta<typeof Marco> = {
  title: "Marco/Marco",
  component: Marco,
  args: {
    nombre: "Coddvisor Talento",
    lineaPrivada: "Servicio privado de Coddvisor. No es del Estado.",
    textoSaltar: "Ir al contenido",
    hrefInicio: "#",
    enlacesDelPie: [{ texto: "Libro de reclamaciones", href: "#" }],
  },
  parameters: { layout: "fullscreen" },
};
export default meta;

export const ConContenido: StoryObj<typeof Marco> = {
  args: {
    children: (
      <>
        <Titulo>Su cuenta</Titulo>
        <Parrafo tono="suave">Texto de muestra.</Parrafo>
        <AvisoDeError>Google no respondió. Inténtelo otra vez en un momento.</AvisoDeError>
        <Tarjeta titulo="Su negocio">
          <ListaDeDatos
            datos={[
              { etiqueta: "Razón social", valor: "Bodega de muestra" },
              { etiqueta: "RUC", valor: "20123456789" },
            ]}
          />
        </Tarjeta>
      </>
    ),
  },
};
