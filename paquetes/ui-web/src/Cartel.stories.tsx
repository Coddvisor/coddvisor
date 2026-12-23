// El cartel para la puerta, dentro del marco de una página, como lo verá el negocio: en hoja entera
// (A4) y en media hoja (A5), con el nombre del negocio y sin él (RUC de persona natural). Al imprimir
// sale solo el cartel: el marco, el párrafo y el botón se quedan en la pantalla.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Boton } from "./Boton.tsx";
import { Cartel } from "./Cartel.tsx";
import { IconoLibro } from "./Iconos.tsx";
import { Marco } from "./Marco.tsx";
import { Pagina } from "./Pagina.tsx";
import { Parrafo, Titulo } from "./Texto.tsx";

const meta: Meta<typeof Cartel> = {
  title: "Composición/Cartel",
  component: Cartel,
  args: {
    encabezado: "Buscamos gente",
    puesto: "Ayudante de cocina",
    sueldos: ["S/ 1,200.00 al mes, 48 horas a la semana", "S/ 60.00 al día, 8 horas"],
    distrito: "La Victoria, Lima",
    nombre: "Pollería El Buen Sabor",
    direccion: "https://talento.coddvisor.com/aviso/k7m2qx-ayudante-de-cocina?de=cartel",
    direccionALaVista: "talento.coddvisor.com/aviso/k7m2qx",
    etiquetaDelCodigo: "Código para abrir el aviso en el teléfono",
    llamado: "Postule desde su celular",
    instruccion: "Abra la cámara y apunte al código.",
    frases: [
      "Postular no le cuesta nada.",
      "Coddvisor Talento es un servicio privado. No es del Estado.",
      "La dirección de los avisos de Coddvisor empieza con talento.coddvisor.com.",
    ],
    papel: { anchoMm: 210, altoMm: 297 },
  },
  decorators: [
    (Historia) => (
      <Marco
        nombre="Coddvisor Talento"
        lineaPrivada="Servicio privado de Coddvisor. No es del Estado."
        textoSaltar="Ir al contenido"
        hrefInicio="#inicio"
        enlacesDelPie={[{ texto: "Libro de reclamaciones", href: "#libro", icono: <IconoLibro /> }]}
      >
        <Pagina>
          <Titulo>El cartel para su puerta</Titulo>
          <Parrafo>Lo que ve la pantalla y no el papel.</Parrafo>
          <Historia />
          <Boton intent="principal">Imprimir</Boton>
        </Pagina>
      </Marco>
    ),
  ],
};
export default meta;
type Historia = StoryObj<typeof Cartel>;

export const HojaEntera: Historia = {};
export const MediaHoja: Historia = { args: { papel: { anchoMm: 148, altoMm: 210 } } };
export const SinNombreNiDistrito: Historia = { args: { nombre: undefined, distrito: undefined } };
export const TresSueldosYUnPuestoLargo: Historia = {
  args: {
    puesto: "Ayudante de cocina y atención en mostrador para el turno de la tarde",
    sueldos: [
      "S/ 1,200.00 al mes, 48 horas a la semana",
      "S/ 60.00 al día, 8 horas",
      "S/ 8.00 la hora",
    ],
  },
};
