// El marco de cada página, con los tres lados: la visita, quien busca trabajo y el negocio. Cada uno con
// la cabecera oscura, la línea privada y la firma, la franja, su menú (en la cabecera desde la
// computadora y en la barra de abajo en el teléfono), una página y el pie oscuro con el libro.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import gato from "../../../marca/logo/coddvisor-isotipo-fondo-oscuro.svg";
import logotipo from "../../../marca/logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg";
import { AvisoDeError } from "./AvisoDeError.tsx";
import { Boton } from "./Boton.tsx";
import { ListaDeDatos, Tarjeta } from "./Composicion.tsx";
import { Encabezado } from "./Encabezado.tsx";
import {
  IconoBuscar,
  IconoEntrar,
  IconoEnviar,
  IconoLibro,
  IconoMaletin,
  IconoMas,
  IconoSalir,
  IconoTienda,
  IconoUsuario,
  IconoUsuarios,
} from "./Iconos.tsx";
import { Marco, type PropsDelMarco } from "./Marco.tsx";
import { useMensajePasajero } from "./MensajePasajero.tsx";
import { Pagina } from "./Pagina.tsx";
import { Parrafo } from "./Texto.tsx";

const BASE = {
  nombre: "Coddvisor Talento",
  producto: "Talento",
  logo: gato,
  logotipo,
  lineaPrivada: "Servicio privado de Coddvisor. No es del Estado.",
  textoSaltar: "Ir al contenido",
  hrefInicio: "#inicio",
  nombreDelMenu: "Menú",
  enlacesDelPie: [{ texto: "Libro de reclamaciones", href: "#libro", icono: <IconoLibro /> }],
} as const;

/** El marco con lo que se elige en su menú escrito en la página: así se ve que navega sin recargar. */
function ConNavegacion(props: Omit<PropsDelMarco, "children" | keyof typeof BASE>) {
  const [donde, setDonde] = useState("");
  return (
    <Marco {...BASE} {...props} alNavegar={setDonde}>
      <Pagina ancho="angosta">
        <Encabezado titulo="Su página" bajada="Texto de muestra." />
        <Parrafo>{donde ? `Fue a ${donde}` : "Todavía no eligió nada del menú."}</Parrafo>
        <Tarjeta titulo="Su negocio">
          <ListaDeDatos
            datos={[
              { etiqueta: "Razón social", valor: "Bodega de muestra" },
              { etiqueta: "RUC", valor: "20123456789" },
            ]}
          />
        </Tarjeta>
      </Pagina>
    </Marco>
  );
}

const salir = { texto: "Salir", icono: <IconoSalir />, alElegir: () => {} };

const meta: Meta<typeof Marco> = {
  title: "Marco/Marco",
  component: Marco,
  args: { ...BASE },
  parameters: { layout: "fullscreen" },
};
export default meta;

export const ConContenido: StoryObj<typeof Marco> = {
  args: {
    children: (
      <Pagina ancho="angosta">
        <Encabezado titulo="Su cuenta" bajada="Texto de muestra." />
        <AvisoDeError>Google no respondió. Inténtelo otra vez en un momento.</AvisoDeError>
      </Pagina>
    ),
  },
};

/** Una página con portada: la cabecera y la portada son un solo bloque, con una sola franja, al pie. */
const conPortada = (ancho: "comun" | "ancha") => (
  <Marco {...BASE} ancho={ancho}>
    <Encabezado
      portada="baja"
      volver={{ texto: "Volver a los trabajos", href: "#trabajos" }}
      titulo="Ayudante de cocina"
      bajada="Pollería El Buen Sabor"
    />
    <Pagina ancho={ancho}>
      <Parrafo>Lo que dice la página, debajo de su portada.</Parrafo>
    </Pagina>
  </Marco>
);
export const ConPortada: StoryObj<typeof Marco> = { render: () => conPortada("comun") };
export const ConPortadaAncha: StoryObj<typeof Marco> = { render: () => conPortada("ancha") };

export const LaVisita: StoryObj<typeof Marco> = {
  render: () => (
    <ConNavegacion
      pestanas={[
        { texto: "Avisos", href: "#avisos", icono: <IconoBuscar />, marcada: true },
        { texto: "Para negocios", href: "#para-negocios", icono: <IconoTienda /> },
      ]}
      accion={{ texto: "Entrar", href: "#entrar", icono: <IconoEntrar /> }}
    />
  ),
};

export const QuienBuscaTrabajo: StoryObj<typeof Marco> = {
  render: () => (
    <ConNavegacion
      pestanas={[
        { texto: "Avisos", href: "#avisos", icono: <IconoBuscar /> },
        { texto: "Mis postulaciones", href: "#postulaciones", icono: <IconoEnviar /> },
      ]}
      cuenta={{
        nombre: "Carlos Mendoza",
        etiqueta: "Su cuenta",
        pestana: "Cuenta",
        icono: <IconoUsuario />,
        grupos: [
          [
            { texto: "Mi perfil", href: "#perfil", icono: <IconoUsuario /> },
            { texto: "Mi cuenta", href: "#cuenta" },
          ],
          [salir],
        ],
      }}
    />
  ),
};

export const ElNegocio: StoryObj<typeof Marco> = {
  render: () => (
    <ConNavegacion
      pestanas={[
        { texto: "Mis avisos", href: "#avisos", icono: <IconoMaletin />, marcada: true },
        { texto: "Su equipo", href: "#equipo", icono: <IconoUsuarios /> },
      ]}
      accion={{ texto: "Publicar", href: "#publicar", icono: <IconoMas /> }}
      cuenta={{
        nombre: "Rosa Quispe",
        etiqueta: "Su cuenta",
        pestana: "Cuenta",
        icono: <IconoUsuario />,
        grupos: [
          [
            { texto: "Mi cuenta", href: "#cuenta" },
            { texto: "Buscar trabajo", href: "#avisos-publicos", icono: <IconoBuscar /> },
          ],
          [salir],
        ],
      }}
    />
  ),
};

function PedirMensaje() {
  const avisar = useMensajePasajero();
  return (
    <Boton
      intent="secundario"
      onClick={() =>
        avisar({
          texto: "Renovado por 30 días más.",
          deshacer: { texto: "Deshacer", alElegir: () => {} },
        })
      }
    >
      Renovar
    </Boton>
  );
}

/** El mensaje pasajero dentro del marco: en el teléfono queda sobre la barra de abajo, sin tapar sus pestañas. */
export const ConMensaje: StoryObj<typeof Marco> = {
  render: () => (
    <Marco
      {...BASE}
      pestanas={[
        { texto: "Mis avisos", href: "#avisos", icono: <IconoMaletin />, marcada: true },
        { texto: "Su equipo", href: "#equipo", icono: <IconoUsuarios /> },
      ]}
      cuenta={{
        nombre: "Rosa Quispe",
        etiqueta: "Su cuenta",
        pestana: "Cuenta",
        icono: <IconoUsuario />,
        grupos: [[salir]],
      }}
    >
      <Pagina ancho="angosta">
        <Encabezado titulo="Mis avisos" />
        <PedirMensaje />
      </Pagina>
    </Marco>
  ),
};
