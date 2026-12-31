// El marco de cada página, con los tres lados: la visita, quien busca trabajo y el negocio. Cada uno con
// la cabecera oscura, la línea privada y la firma, la franja, su menú (en la cabecera desde la
// computadora y en la barra de abajo en el teléfono), una página y el pie oscuro con el libro.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Suspense, use, useState } from "react";
import gato from "../../../marca/logo/coddvisor-isotipo-fondo-oscuro.svg";
import logotipo from "../../../marca/logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg";
import { AvisoDeError } from "./AvisoDeError.tsx";
import { Boton, EnlaceEnFrase } from "./Boton.tsx";
import { ListaDeDatos, Tarjeta } from "./Composicion.tsx";
import { Encabezado } from "./Encabezado.tsx";
import {
  IconoAjustes,
  IconoBandeja,
  IconoBuscar,
  IconoEntrar,
  IconoEnviar,
  IconoLibro,
  IconoLista,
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
import { Parrafo, Resaltado } from "./Texto.tsx";

const BASE = {
  nombre: "Coddvisor Talento",
  producto: "Talento",
  logo: gato,
  logotipo,
  medidasDelLogotipo: { width: 445, height: 67 },
  lineaPrivada: "Servicio privado de Coddvisor. No es del Estado.",
  textoSaltar: "Ir al contenido",
  hrefInicio: "#inicio",
  nombreDelMenu: "Menú",
  fraseDelPie: (
    <>
      <Resaltado>Talento</Resaltado>, trabajo cerca de su casa. Una parte de{" "}
      <EnlaceEnFrase href="#coddvisor">Coddvisor</EnlaceEnFrase>.
    </>
  ),
  enlacesDelPie: [
    { texto: "Para negocios", href: "#para-negocios", deLaMismaWeb: true },
    { texto: "Libro de reclamaciones", href: "#libro", icono: <IconoLibro /> },
  ],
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
export const ConPortada: StoryObj<typeof Marco> = {
  render: () => (
    <Marco {...BASE}>
      <Encabezado
        portada="baja"
        volver={{ texto: "Volver a los trabajos", href: "#trabajos" }}
        titulo="Ayudante de cocina"
        bajada="Pollería El Buen Sabor"
      />
      <Pagina ancho="ancha">
        <Parrafo>Lo que dice la página, debajo de su portada.</Parrafo>
      </Pagina>
    </Marco>
  ),
};

const NUNCA = new Promise<never>(() => {});

/** Una página con portada que lleva a otra que no termina de llegar. */
function PaginaQueLlevaAOtra() {
  const [salio, setSalio] = useState(false);
  if (salio) use(NUNCA);
  return (
    <>
      <Encabezado portada="baja" titulo="Mi cuenta" bajada="La página de la que se sale." />
      <Pagina ancho="ancha">
        <Boton onClick={() => setSalio(true)}>Ir a otra página</Boton>
      </Pagina>
    </>
  );
}

/**
 * Lo que se ve mientras la página siguiente carga: React deja la anterior en el documento, escondida, con su
 * portada. La franja a la vista tiene que ser la de la cabecera.
 */
export const AlSalirDeUnaPortada: StoryObj<typeof Marco> = {
  render: () => (
    <Marco {...BASE}>
      <Suspense
        fallback={
          <Pagina ancho="ancha">
            <Parrafo>Cargando</Parrafo>
          </Pagina>
        }
      >
        <PaginaQueLlevaAOtra />
      </Suspense>
    </Marco>
  ),
};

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

/** Mientras no se sabe si la persona entró: solo lo que vale para todos, y la barra guarda los otros sitios. */
export const MientrasNoSeSabeQuienMira: StoryObj<typeof Marco> = {
  render: () => (
    <ConNavegacion
      pestanas={[{ texto: "Avisos", href: "#avisos", icono: <IconoBuscar />, marcada: true }]}
      porLlegar={2}
      pieEnCamino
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

/** En Novedades (RF-TAL-63): la marca va en la campana, también en el teléfono, donde la barra no marca nada. */
export const EnNovedades: StoryObj<typeof Marco> = {
  render: () => (
    <ConNavegacion
      pestanas={[
        { texto: "Avisos", href: "#avisos", icono: <IconoBuscar /> },
        { texto: "Mis postulaciones", href: "#postulaciones", icono: <IconoEnviar /> },
      ]}
      campana={{ href: "#novedades", etiqueta: "Novedades", marcada: true }}
      cuenta={{
        nombre: "Carlos Mendoza",
        etiqueta: "Su cuenta",
        pestana: "Cuenta",
        icono: <IconoUsuario />,
        grupos: [[{ texto: "Mi perfil", href: "#perfil", icono: <IconoUsuario /> }], [salir]],
      }}
    />
  ),
};

/** La campana con lo más que dice su cifra, junto a «Publicar» y las iniciales. */
export const ConCampana: StoryObj<typeof Marco> = {
  render: () => (
    <ConNavegacion
      pestanas={[
        { texto: "Inicio", href: "#inicio-del-negocio", icono: <IconoLista /> },
        { texto: "Mis avisos", href: "#avisos", icono: <IconoMaletin />, marcada: true },
        { texto: "Postulantes", href: "#postulantes", icono: <IconoBandeja /> },
      ]}
      campana={{ href: "#novedades", etiqueta: "Novedades, más de 9 pendientes", cifra: "9+" }}
      accion={{ texto: "Publicar", href: "#publicar", icono: <IconoMas /> }}
      cuenta={{
        nombre: "Rosa Quispe",
        etiqueta: "Su cuenta",
        pestana: "Cuenta",
        icono: <IconoUsuario />,
        grupos: [[{ texto: "Mi cuenta", href: "#cuenta", icono: <IconoAjustes /> }], [salir]],
      }}
    />
  ),
};

export const ElNegocio: StoryObj<typeof Marco> = {
  render: () => (
    <ConNavegacion
      pestanas={[
        // Cuatro con la cuenta, lo más que lleva la barra: «Inicio» llega al producto con R51.
        { texto: "Inicio", href: "#inicio-del-negocio", icono: <IconoLista /> },
        { texto: "Mis avisos", href: "#avisos", icono: <IconoMaletin />, marcada: true },
        { texto: "Postulantes", href: "#postulantes", icono: <IconoBandeja /> },
      ]}
      accion={{ texto: "Publicar", href: "#publicar", icono: <IconoMas /> }}
      cuenta={{
        nombre: "Rosa Quispe",
        etiqueta: "Su cuenta",
        pestana: "Cuenta",
        icono: <IconoUsuario />,
        grupos: [
          [
            { texto: "Mi negocio", href: "#negocio", icono: <IconoTienda /> },
            { texto: "Su equipo", href: "#equipo", icono: <IconoUsuarios /> },
            { texto: "Mi cuenta", href: "#cuenta", icono: <IconoAjustes /> },
          ],
          [salir],
        ],
      }}
    />
  ),
};

/** Una página que es pestaña de la cabecera y, en el celular, fila de la cuenta: cada ancho marca la suya (R55). */
export const EnUnaPestanaDeLaComputadora: StoryObj<typeof Marco> = {
  render: () => (
    <ConNavegacion
      pestanas={[
        { texto: "Mis avisos", href: "#avisos", icono: <IconoMaletin /> },
        { texto: "Planes", href: "#planes", marcada: true, soloEnLaComputadora: true },
      ]}
      cuenta={{
        nombre: "Rosa Quispe",
        etiqueta: "Su cuenta",
        pestana: "Cuenta",
        icono: <IconoUsuario />,
        grupos: [
          [
            {
              texto: "Planes",
              href: "#planes",
              icono: <IconoLista />,
              actual: true,
              soloEnElCelular: true,
            },
            { texto: "Mi cuenta", href: "#cuenta", icono: <IconoAjustes /> },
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
