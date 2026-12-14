// El marco de cada página: la cabecera oscura con la línea privada y la firma, la franja, una página con
// su encabezado y una tarjeta de datos, y el pie oscuro con el libro de reclamaciones.
import type { Meta, StoryObj } from "@storybook/react-vite";
import gato from "../../../marca/logo/coddvisor-isotipo-fondo-oscuro.svg";
import logotipo from "../../../marca/logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg";
import { AvisoDeError } from "./AvisoDeError.tsx";
import { ListaDeDatos, Tarjeta } from "./Composicion.tsx";
import { Encabezado } from "./Encabezado.tsx";
import { IconoLibro } from "./Iconos.tsx";
import { Marco } from "./Marco.tsx";
import { Pagina } from "./Pagina.tsx";

const meta: Meta<typeof Marco> = {
  title: "Marco/Marco",
  component: Marco,
  args: {
    nombre: "Coddvisor Talento",
    producto: "Talento",
    logo: gato,
    logotipo,
    lineaPrivada: "Servicio privado de Coddvisor. No es del Estado.",
    textoSaltar: "Ir al contenido",
    hrefInicio: "#",
    enlacesDelPie: [{ texto: "Libro de reclamaciones", href: "#libro", icono: <IconoLibro /> }],
  },
  parameters: { layout: "fullscreen" },
};
export default meta;

export const ConContenido: StoryObj<typeof Marco> = {
  args: {
    children: (
      <Pagina ancho="angosta">
        <Encabezado titulo="Su cuenta" bajada="Texto de muestra." />
        <AvisoDeError>Google no respondió. Inténtelo otra vez en un momento.</AvisoDeError>
        <Tarjeta titulo="Su negocio">
          <ListaDeDatos
            datos={[
              { etiqueta: "Razón social", valor: "Bodega de muestra" },
              { etiqueta: "RUC", valor: "20123456789" },
            ]}
          />
        </Tarjeta>
      </Pagina>
    ),
  },
};
