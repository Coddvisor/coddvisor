// El diálogo con algo que llenar: abierto desde su botón, y mientras envía.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Boton } from "./Boton.tsx";
import { Eleccion } from "./Campos.tsx";
import { Dialogo } from "./Dialogo.tsx";

const MOTIVOS = [
  "Cobra o pide dinero a quien postula",
  "Discrimina por edad, sexo, origen, apariencia u otra razón",
  "No es un trabajo con sueldo",
  "El sueldo o los datos no son los que dice el aviso",
  "Pide datos que no debería pedir, como claves, fotos o documentos",
  "Puede ser trata o explotación de personas",
].map((texto) => ({ valor: texto, texto }));

const meta: Meta<typeof Dialogo> = { title: "Mensajes/Diálogo", component: Dialogo };
export default meta;

function Ejemplo({ enviando = false }: { enviando?: boolean }) {
  const [abierto, setAbierto] = useState(enviando);
  return (
    <>
      <Boton intent="enlace" onClick={() => setAbierto(true)}>
        Reportar
      </Boton>
      <Dialogo
        abierto={abierto}
        titulo="¿Por qué reporta este aviso?"
        volver="Volver"
        alVolver={() => setAbierto(false)}
        ocupado={enviando}
        pie={
          <Boton intent="secundario" ancho="completo" cargando={enviando}>
            Enviar
          </Boton>
        }
      >
        <p>El negocio no sabrá quién lo reportó.</p>
        <Eleccion forma="pildoras" leyenda="Motivo del reporte" name="motivo" opciones={MOTIVOS} />
      </Dialogo>
    </>
  );
}

export const ConFormulario: StoryObj<typeof Dialogo> = { render: () => <Ejemplo /> };
export const Enviando: StoryObj<typeof Dialogo> = { render: () => <Ejemplo enviando /> };
