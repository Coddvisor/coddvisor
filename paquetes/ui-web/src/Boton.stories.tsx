// Los botones: el principal (uno por vista), el secundario, el enlace, el discreto, ocupado
// y apagado. Los textos de las historias son de muestra: las pantallas usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { Boton, BotonEnlace } from "./Boton.tsx";
import { CampoDeTexto, Casilla } from "./Campos.tsx";
import { FilaDeBotones, Formulario } from "./Composicion.tsx";
import { IconoCorazon, IconoEntrar, IconoEstrella, IconoQuitar, IconoSalir } from "./Iconos.tsx";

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
/** Los de una tarjeta (R41): uno por respuesta, juntos, con «me interesa» en rojo. */
export const Compactos: Historia = {
  render: () => (
    <FilaDeBotones juntos>
      <Boton intent="interes" icono={<IconoCorazon />}>
        Me interesa
      </Boton>
      <Boton intent="compacto" icono={<IconoEstrella />}>
        Para la próxima
      </Boton>
      <Boton intent="compacto" icono={<IconoQuitar />}>
        Esta vez no
      </Boton>
    </FilaDeBotones>
  ),
};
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

/** La espera corre sola hasta cero, y ahí el botón se puede tocar. */
function Esperando() {
  const [faltan, setFaltan] = useState(3);
  const [toques, setToques] = useState(0);
  useEffect(() => {
    if (faltan === 0) return;
    const reloj = setTimeout(() => setFaltan((n) => n - 1), 1000);
    return () => clearTimeout(reloj);
  }, [faltan]);
  return (
    <>
      <Boton
        intent="enlace"
        espera={faltan > 0 ? `Puede pedir otro en 0:0${faltan}` : undefined}
        onClick={() => setToques((n) => n + 1)}
      >
        Enviarme otro código
      </Boton>
      <p>Toques: {toques}.</p>
    </>
  );
}
export const ConEspera: Historia = { render: () => <Esperando /> };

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
