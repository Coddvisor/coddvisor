// La conversación: vacía, con mensajes de los dos lados, para escribir, con un
// error al enviar y solo para leer; y el aviso fijo que va arriba de ella.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { AvisoFijo } from "./AvisoFijo.tsx";
import { Boton } from "./Boton.tsx";
import { Conversacion, type MensajeDeLaConversacion } from "./Conversacion.tsx";

const MENSAJES: readonly MensajeDeLaConversacion[] = [
  {
    id: "1",
    propio: false,
    texto: "Hola, ¿puede venir el martes a las 10?",
    pie: "El negocio, ayer, 09:12",
  },
  {
    id: "2",
    propio: true,
    texto: "Sí, ahí estaré.\nGracias.",
    pie: "Usted, ayer, 09:20",
  },
  {
    id: "3",
    propio: false,
    texto: "Perfecto. Pregunte por la encargada en la puerta: www.ejemplo.pe no es un enlace.",
    pie: "El negocio, hoy, 09:31",
  },
];

const meta: Meta<typeof Conversacion> = {
  title: "Conversacion/Conversacion",
  component: Conversacion,
  args: {
    nombre: "Conversación con el negocio",
    aviso:
      "No comparta su DNI, su salud ni su religión. Nunca pague para postular ni para empezar.",
    vacio: "Todavía no hay mensajes. Si el negocio le escribe, lo verá aquí.",
    mensajes: MENSAJES,
  },
};
export default meta;
type Historia = StoryObj<typeof Conversacion>;

function ConCampo({ error }: { error?: string }) {
  const [valor, setValor] = useState("");
  return (
    <Conversacion
      nombre="Conversación con el negocio"
      aviso="No comparta su DNI, su salud ni su religión. Nunca pague para postular ni para empezar."
      vacio="Todavía no hay mensajes."
      mensajes={MENSAJES}
      despues={
        <Boton intent="enlace" onClick={() => {}}>
          Buscar mensajes nuevos
        </Boton>
      }
      escribir={{
        etiqueta: "Su mensaje",
        ayuda: `${valor.length} de 1000 letras`,
        maximo: 1000,
        valor,
        alCambiar: setValor,
        alEnviar: () => setValor(""),
        enviar: "Enviar",
        frases: {
          nombre: "Frases listas",
          lista: [
            { texto: "Gracias, ahí estaré.", mensaje: "Gracias, ahí estaré." },
            { texto: "¿Podemos cambiar la hora?", mensaje: "¿Podemos cambiar la hora?" },
          ],
        },
        error,
      }}
    />
  );
}

export const Vacia: Historia = { args: { mensajes: [] } };
export const SoloParaLeer: Historia = {};
export const ParaEscribir: Historia = { render: () => <ConCampo /> };
export const ConErrorAlEnviar: Historia = {
  render: () => <ConCampo error="Hoy ya envió 200 mensajes en esta conversación." />,
};
export const UnAvisoFijo: StoryObj<typeof AvisoFijo> = {
  render: () => (
    <AvisoFijo>
      <p>No comparta su DNI, su salud ni su religión por aquí.</p>
      <p>Nunca pague para postular ni para empezar.</p>
    </AvisoFijo>
  ),
};
