// Las filas de campos que se suman y se quitan, hasta un máximo. Los textos son de muestra.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Selector } from "./Campos.tsx";
import { DeDosEnDos, Tarjeta } from "./Composicion.tsx";
import { FilasDeCampos } from "./FilasDeCampos.tsx";
import { CampoDeTexto } from "./index.ts";

const meta: Meta<typeof FilasDeCampos> = {
  title: "Campos/Filas de campos",
  component: FilasDeCampos,
  parameters: { layout: "padded" },
};
export default meta;
type Historia = StoryObj<typeof FilasDeCampos>;

const OPCIONES = [
  { valor: "", texto: "Elija" },
  { valor: "a", texto: "Panadería" },
  { valor: "b", texto: "Almacén o distribuidora" },
];

export const TrabajosAnteriores: Historia = {
  render: function Historia() {
    const [claves, setClaves] = useState(["1", "2"]);
    const [ultima, setUltima] = useState(2);
    return (
      <Tarjeta titulo="Dónde trabajó antes">
        <FilasDeCampos
          filas={claves.map((clave, i) => ({
            clave,
            nombre: `Trabajo ${i + 1}`,
            campos: (
              <>
                <Selector etiqueta="Qué hizo" opciones={OPCIONES} />
                <Selector etiqueta="En qué negocio" opciones={OPCIONES} />
                <Selector etiqueta="Cuánto tiempo" opciones={OPCIONES} />
              </>
            ),
          }))}
          sumar="Sumar un trabajo"
          quitar="Quitar"
          maximo={3}
          completo="Ya puso los 3 trabajos que caben."
          alSumar={() => {
            setClaves((c) => [...c, String(ultima + 1)]);
            setUltima((n) => n + 1);
          }}
          alQuitar={(clave) => setClaves((c) => c.filter((x) => x !== clave))}
        />
      </Tarjeta>
    );
  },
};

export const CamposDeDosEnDos: Historia = {
  render: () => (
    <Tarjeta titulo="Sus datos">
      <DeDosEnDos>
        <CampoDeTexto etiqueta="Nombre y apellido" />
        <CampoDeTexto etiqueta="Distrito" ayuda="Escriba unas letras y elija el suyo." />
        <CampoDeTexto etiqueta="Celular" prefijo="+51" error="Revise el número." />
      </DeDosEnDos>
    </Tarjeta>
  ),
};
