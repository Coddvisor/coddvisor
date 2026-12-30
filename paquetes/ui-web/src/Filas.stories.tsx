// La lista de filas, el panel lateral abierto y copiar un enlace: las piezas
// de la pantalla del equipo de un negocio (RF-TAL-18).
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Boton } from "./Boton.tsx";
import { Casilla } from "./Campos.tsx";
import { Tarjeta } from "./Composicion.tsx";
import { CopiarEnlace } from "./CopiarEnlace.tsx";
import { Pastilla } from "./Estados.tsx";
import { IconoEnviar, IconoTienda, IconoUsuario } from "./Iconos.tsx";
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
/** Filas que se tocan enteras: el título es el enlace, y la nota dice lo que sigue. */
export const ConEnlace: StoryObj<typeof ListaDeFilas> = {
  args: {
    nombre: "Mis postulaciones",
    filas: [
      {
        id: "1",
        titulo: "Ayudante de cocina",
        href: "#1",
        detalles: ["Pollería del Centro, Comas. Postuló hoy."],
        estado: <Pastilla>Esperando respuesta</Pastilla>,
        nota: "Lo que sigue: el negocio tiene hasta el 24/12/2026 para responderle.",
      },
      {
        id: "2",
        titulo: "Cajera de fin de semana",
        href: "#2",
        detalles: ["Bodega San Juan, Los Olivos. Postuló ayer."],
        estado: <Pastilla tono="correcto">Le interesa al negocio</Pastilla>,
      },
    ],
  },
};
/** La fila abierta al lado de la lista: con fondo y un filete, no solo con color. */
export const ConUnaElegida: StoryObj<typeof ListaDeFilas> = {
  args: {
    nombre: "Quienes postulan",
    filas: [
      {
        id: "1",
        titulo: "Postulación de hoy",
        href: "#1",
        elegida: true,
        detalles: ["S/ 1,300.00 al mes"],
        estado: <Pastilla tono="espera">Sin responder</Pastilla>,
      },
      {
        id: "2",
        titulo: "Postulación de ayer",
        href: "#2",
        detalles: ["S/ 1,300.00 al mes"],
        estado: <Pastilla tono="correcto">Me interesa</Pastilla>,
      },
    ],
  },
};
/** Los accesos a otras pantallas, dentro de una tarjeta: cada fila se toca entera y lleva su flecha. */
export const Accesos: StoryObj<typeof ListaDeFilas> = {
  render: () => (
    <Tarjeta titulo="Si busca trabajo">
      <ListaDeFilas
        forma="accesos"
        nombre="Si busca trabajo"
        filas={[
          { id: "1", titulo: "Mi perfil", href: "#perfil", icono: <IconoUsuario /> },
          { id: "2", titulo: "Mis postulaciones", href: "#postulaciones", icono: <IconoEnviar /> },
        ]}
      />
    </Tarjeta>
  ),
};
export const AccesosConNombreLargo: StoryObj<typeof ListaDeFilas> = {
  render: () => (
    <ListaDeFilas
      forma="accesos"
      nombre="Su negocio"
      filas={[
        {
          id: "1",
          titulo: "Restaurante y pollería Los Hermanos Quispe Huamán de San Juan de Lurigancho",
          href: "#negocio",
          icono: <IconoTienda />,
          detalles: ["Con un dato debajo"],
        },
      ]}
    />
  ),
};
/** Lo que falta hacer y lo que pasó, como en Novedades (RF-TAL-63). */
export const Noticias: StoryObj<typeof ListaDeFilas> = {
  render: () => (
    <ListaDeFilas
      nombre="Lo que cambió"
      forma="noticias"
      filas={[
        {
          id: "entrevista",
          titulo: "Le proponen una entrevista",
          href: "#entrevista",
          detalles: ["Bodega de muestra, para Reponedor.", "Es hoy a las 10:00. Respóndala."],
        },
        {
          id: "mensaje",
          titulo: "Tiene un mensaje",
          href: "#mensaje",
          detalles: [
            "Bodega de muestra le escribió por Ayudante de cocina para el turno de la noche.",
          ],
          cuando: { texto: "Ayer, sin leer", instante: "2026-12-29T15:00:00Z" },
        },
      ]}
    />
  ),
};

export const UnPanelLateral: StoryObj<typeof PanelLateral> = {
  render: () => (
    <PanelLateral abierto titulo="Invitar a alguien" cerrar="Cerrar" alCerrar={() => {}}>
      <p>El formulario va aquí.</p>
    </PanelLateral>
  ),
};
export const UnPanelLateralConPie: StoryObj<typeof PanelLateral> = {
  render: () => (
    <PanelLateral
      abierto
      titulo="Postular a Ayudante de cocina"
      cerrar="Cerrar"
      alCerrar={() => {}}
      pie={<Boton intent="secundario">Enviar</Boton>}
    >
      <Casilla name="acepto" etiqueta="Acepto" />
      {Array.from({ length: 40 }, (_, i) => (
        <p key={`linea-${String(i)}`}>Línea {i + 1}</p>
      ))}
    </PanelLateral>
  ),
};
/** Un panel que cambia por dentro: al pasar de paso empieza arriba y el foco va al título. */
export const UnPanelPorPasos: StoryObj<typeof PanelLateral> = {
  render: function Historia() {
    const [paso, setPaso] = useState<"datos" | "revision">("datos");
    return (
      <PanelLateral
        abierto
        paso={paso}
        titulo={paso === "datos" ? "Los datos" : "La revisión"}
        cerrar="Cerrar"
        alCerrar={() => {}}
      >
        {Array.from({ length: 40 }, (_, i) => (
          <p key={`${paso}-${String(i)}`}>Línea {i + 1}</p>
        ))}
        <Boton intent="secundario" onClick={() => setPaso(paso === "datos" ? "revision" : "datos")}>
          Seguir
        </Boton>
      </PanelLateral>
    );
  },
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
