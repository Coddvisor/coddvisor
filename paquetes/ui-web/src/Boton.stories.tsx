// Los botones: el principal (uno por vista), el secundario, el enlace, el discreto, ocupado
// y apagado. Los textos de las historias son de muestra: las pantallas usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Boton, BotonEnlace } from "./Boton.tsx";
import { CampoDeTexto, Casilla } from "./Campos.tsx";
import { Formulario } from "./Composicion.tsx";
import { IconoEntrar, IconoQuitar, IconoSalir } from "./Iconos.tsx";

const meta: Meta<typeof Boton> = {
  title: "Botones/Boton",
  component: Boton,
  args: { children: "Guardar" },
};
export default meta;
type Historia = StoryObj<typeof Boton>;

export const Principal: Historia = { args: { intent: "principal" } };
export const Secundario: Historia = { args: { intent: "secundario" } };
export const Contorno: Historia = { args: { intent: "contorno" } };
export const Compacto: Historia = { args: { intent: "compacto" } };
export const Interes: Historia = { args: { intent: "interes" } };
export const Enlace: Historia = { args: { intent: "enlace" } };
export const Discreto: Historia = {
  render: () => (
    <>
      <Boton intent="discreto" icono={<IconoSalir />}>
        Salir de su cuenta
      </Boton>
      <br />
      <BotonEnlace intent="discreto" icono={<IconoEntrar />} href="#entrar">
        Entrar con otra cuenta
      </BotonEnlace>
      <br />
      <Boton intent="discreto" icono={<IconoQuitar />}>
        Quitar
      </Boton>
    </>
  ),
};
export const Ocupado: Historia = { args: { intent: "principal", cargando: true } };
export const Apagado: Historia = { args: { disabled: true } };
export const ATodoElAncho: Historia = { args: { intent: "principal", ancho: "completo" } };
export const ConIcono: Historia = {
  args: { intent: "principal", ancho: "completo", icono: <IconoEntrar /> },
};
export const ConIconoOcupado: Historia = {
  args: { intent: "principal", ancho: "completo", icono: <IconoEntrar />, cargando: true },
};

/** Se queda trabajando: cuenta cuántas veces se envió o se marcó. */
function Trabajando() {
  const [envios, setEnvios] = useState(0);
  const [marcas, setMarcas] = useState(0);
  return (
    <div className="flex flex-col items-start gap-4">
      <Formulario
        onSubmit={(e) => {
          e.preventDefault();
          setEnvios((n) => n + 1);
        }}
      >
        <CampoDeTexto name="puesto" etiqueta="Puesto" />
        <Boton type="submit" intent="principal" cargando={envios > 0} disabled={envios > 0}>
          Publicar
        </Boton>
      </Formulario>
      <Casilla
        etiqueta="Silenciar"
        checked={false}
        cargando={marcas > 0}
        disabled={marcas > 0}
        onChange={() => setMarcas((n) => n + 1)}
      />
      <p>
        Envíos: {envios}. Marcas: {marcas}.
      </p>
    </div>
  );
}
export const AlTrabajar: Historia = { render: () => <Trabajando /> };
