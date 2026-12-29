// El campo que sugiere: vacío, con sugerencias al escribir y sin ninguna. Los textos y los
// puestos son de muestra: las pantallas usan el catálogo y los datos del país.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Boton } from "./Boton.tsx";
import { CampoConSugerencias, type Sugerencia } from "./CampoConSugerencias.tsx";
import { CampoDeTexto } from "./Campos.tsx";
import { Formulario } from "./Composicion.tsx";
import { Parrafo } from "./Texto.tsx";

const meta: Meta<typeof CampoConSugerencias> = {
  title: "Campos/Campo con sugerencias",
  component: CampoConSugerencias,
  parameters: { layout: "padded" },
};
export default meta;
type Historia = StoryObj<typeof CampoConSugerencias>;

const PUESTOS: readonly Sugerencia[] = [
  { valor: "caja", texto: "Cajero" },
  { valor: "caja-banco", texto: "Cajero de banco", detalle: "Contabilidad y finanzas" },
  { valor: "caja-restaurante", texto: "Cajero de restaurante", detalle: "Gastronomía" },
  { valor: "caja-super", texto: "Cajero de supermercado", detalle: "Ventas" },
  { valor: "cajista", texto: "Cajista" },
  { valor: "cajonero", texto: "Cajonero" },
  { valor: "cajetero", texto: "Cajetero" },
];

function Muestra({ error }: { error?: string }) {
  const [escrito, setEscrito] = useState("");
  const [enviado, setEnviado] = useState(0);
  const sugerencias = escrito
    ? PUESTOS.filter((p) => p.texto.toLowerCase().includes(escrito.toLowerCase()))
    : [];
  return (
    <Formulario
      onSubmit={(e) => {
        e.preventDefault();
        setEnviado((n) => n + 1);
      }}
    >
      <CampoConSugerencias
        name="puesto"
        etiqueta="¿Qué puesto busca?"
        ayuda="Escriba unas letras: cajero, mozo, contador."
        error={error}
        value={escrito}
        onChange={(e) => setEscrito(e.currentTarget.value)}
        sugerencias={sugerencias}
        resultado={
          escrito === ""
            ? undefined
            : sugerencias.length > 0
              ? `${sugerencias.length} puestos`
              : "No está en la lista. Puede dejarlo como lo escribió."
        }
        alElegir={(valor) => setEscrito(PUESTOS.find((p) => p.valor === valor)?.texto ?? "")}
      />
      <CampoDeTexto etiqueta="Lo que sigue" name="sigue" />
      <Boton type="submit" intent="principal">
        Siguiente
      </Boton>
      <Parrafo tono="suave">Enviado {enviado} veces</Parrafo>
    </Formulario>
  );
}

/** Dos distritos con el mismo nombre se distinguen por su provincia; sin la lista, se escribe. */
function Distritos({ conLista }: { conLista: boolean }) {
  const [escrito, setEscrito] = useState("");
  const [codigo, setCodigo] = useState("");
  const [enviado, setEnviado] = useState(0);
  const lista: readonly Sugerencia[] = conLista
    ? [
        { valor: "a", texto: "Miraflores", detalle: "Lima" },
        { valor: "b", texto: "Miraflores", detalle: "Arequipa" },
        { valor: "c", texto: "Mariano Melgar", detalle: "Arequipa" },
      ]
    : [];
  const sugerencias =
    escrito && !codigo
      ? lista.filter((d) => d.texto.toLowerCase().startsWith(escrito.toLowerCase()))
      : [];
  return (
    <Formulario
      onSubmit={(e) => {
        e.preventDefault();
        setEnviado((n) => n + 1);
      }}
    >
      <CampoConSugerencias
        name="distrito"
        enterEligeLaPrimera
        etiqueta="Distrito donde vive"
        value={escrito}
        onChange={(e) => {
          setEscrito(e.currentTarget.value);
          setCodigo("");
        }}
        sugerencias={sugerencias}
        resultado={sugerencias.length > 0 ? `${sugerencias.length} distritos` : undefined}
        alElegir={(valor) => {
          const d = lista.find((x) => x.valor === valor);
          setCodigo(valor);
          setEscrito(d ? `${d.texto}, ${d.detalle}` : "");
        }}
      />
      <Boton type="submit" intent="principal">
        Guardar
      </Boton>
      <Parrafo tono="suave">Enviado {enviado} veces</Parrafo>
    </Formulario>
  );
}
export const ConDistritos: Historia = { render: () => <Distritos conLista /> };
export const SinLaLista: Historia = { render: () => <Distritos conLista={false} /> };

export const AlEscribir: Historia = { render: () => <Muestra /> };
export const ConError: Historia = {
  render: () => <Muestra error="Escriba o elija un puesto." />,
};
