// Las piezas de un inicio (EX-07, R51): los accesos, la banda de cifras y lo que falta hacer.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Accesos } from "./Accesos.tsx";
import { BandaDeCifras } from "./BandaDeCifras.tsx";
import { BotonEnlace, Enlace } from "./Boton.tsx";
import { Pila } from "./Composicion.tsx";
import { Pastilla } from "./Estados.tsx";
import { IconoCasa, IconoMas, IconoMensaje, IconoReloj, IconoUsuarios } from "./Iconos.tsx";
import { ListaDeFilas } from "./ListaDeFilas.tsx";

const meta: Meta = { title: "Composición/Inicio" };
export default meta;

const PUBLICAR = {
  id: "publicar",
  titulo: "Publicar un aviso",
  detalle: "Le queda 1 este mes",
  href: "#publicar",
  icono: <IconoMas />,
};
const REVISAR = {
  id: "revisar",
  titulo: "Revisar postulantes",
  detalle: "6 esperan respuesta",
  href: "#revisar",
  icono: <IconoUsuarios />,
};
const CIFRAS = [
  {
    id: "abiertos",
    rotulo: "Avisos abiertos",
    valor: "1",
    nota: <Enlace href="#avisos">Ver avisos</Enlace>,
  },
  {
    id: "nuevos",
    rotulo: "Postulantes nuevos",
    valor: "6",
    nota: (
      <Pastilla tono="aviso" forma="texto">
        Por responder
      </Pastilla>
    ),
  },
  {
    id: "entrevistas",
    rotulo: "Entrevistas, próximos 7 días",
    valor: "1",
    nota: "30/12/2026, 15:40, Ana",
  },
];
const boton = (texto: string, id: string) => (
  <BotonEnlace href={`#${id}`} intent="secundario">
    {texto}
  </BotonEnlace>
);
const TAREAS = [
  {
    id: "1",
    apura: true,
    icono: <IconoUsuarios />,
    titulo: "2 personas esperan su respuesta",
    detalles: ["Limpieza del local. Responda hasta el 01/01/2027."],
    accion: boton("Revisar", "1"),
  },
  {
    id: "2",
    icono: <IconoMensaje />,
    titulo: "1 persona le escribió",
    detalles: ["Ayudante de panadería (turno de madrugada)."],
    accion: boton("Contestar", "2"),
  },
  {
    id: "3",
    apura: true,
    icono: <IconoReloj />,
    titulo: "Atención en tienda los fines de semana: vence mañana",
    accion: boton("Abrir el aviso", "3"),
  },
];

/** Los tres, uno debajo del otro, como en el Inicio del negocio. */
export const Completo: StoryObj = {
  render: () => (
    <Pila espacio="grande">
      <Accesos nombre="Lo que más hace" principal={PUBLICAR} otros={[REVISAR]} />
      <BandaDeCifras nombre="Sus cifras" cifras={CIFRAS} />
      <ListaDeFilas forma="tareas" nombre="Por resolver" filas={TAREAS} />
    </Pila>
  ),
};
/** Quien no publica: un solo acceso, sin ámbar, y una cifra. */
export const SinPrincipal: StoryObj = {
  render: () => (
    <Pila espacio="grande">
      <Accesos nombre="Lo que más hace" otros={[{ ...REVISAR, detalle: undefined }]} />
      <BandaDeCifras nombre="Sus cifras" cifras={CIFRAS.slice(0, 1)} />
    </Pila>
  ),
};
export const TresAccesosYCuatroCifras: StoryObj = {
  render: () => (
    <Pila espacio="grande">
      <Accesos
        nombre="Lo que más hace"
        principal={PUBLICAR}
        otros={[
          REVISAR,
          { id: "inicio", titulo: "Ver el inicio", href: "#inicio", icono: <IconoCasa /> },
        ]}
      />
      <BandaDeCifras
        nombre="Sus cifras"
        cifras={[...CIFRAS, { id: "mas", rotulo: "Le escribieron", valor: "1,240" }]}
      />
    </Pila>
  ),
};
/** Dos avisos con el mismo botón, y una cifra en cero. */
export const DosPorRevisar: StoryObj = {
  render: () => (
    <Pila espacio="grande">
      <BandaDeCifras
        nombre="Sus cifras"
        cifras={[
          ...CIFRAS.slice(0, 2),
          { id: "e", rotulo: "Entrevistas, próximos 7 días", valor: "0", nota: "Ninguna" },
        ]}
      />
      <ListaDeFilas
        forma="tareas"
        nombre="Por resolver"
        filas={[
          ...TAREAS.slice(0, 1),
          {
            id: "otra",
            apura: true,
            icono: <IconoUsuarios />,
            titulo: "3 personas esperan su respuesta",
            detalles: ["Ayudante de panadería. Responda hasta el 02/01/2027."],
            accion: boton("Revisar", "otra"),
          },
        ]}
      />
    </Pila>
  ),
};
/** El puesto más largo que se puede escribir, sin un solo espacio en una parte. */
export const TextoLargo: StoryObj = {
  render: () => (
    <Pila espacio="grande">
      <Accesos
        nombre="Lo que más hace"
        principal={{ ...PUBLICAR, detalle: "Ya usó las 3 de este mes. Vuelven el 01/01/2027" }}
        otros={[REVISAR]}
      />
      <ListaDeFilas
        forma="tareas"
        nombre="Por resolver"
        filas={[
          {
            id: "1",
            apura: true,
            icono: <IconoReloj />,
            titulo: "12 personas esperan su respuesta",
            detalles: [
              `Ayudantedecocinayatencionalpublicoenelturnodelatarde ${"y la noche ".repeat(6)}. Responda hasta el 01/01/2027.`,
            ],
            accion: boton("Revisar", "1"),
          },
        ]}
      />
    </Pila>
  ),
};
