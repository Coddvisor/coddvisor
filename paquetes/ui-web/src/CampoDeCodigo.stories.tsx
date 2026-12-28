// El código que llega por correo: vacío, a medias, con error y con otro largo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { CampoDeCodigo, type PropsDelCampoDeCodigo } from "./CampoDeCodigo.tsx";

function ConSuValor({ valor: inicial, ...resto }: Omit<PropsDelCampoDeCodigo, "alCambiar">) {
  const [valor, setValor] = useState(inicial);
  return <CampoDeCodigo {...resto} valor={valor} alCambiar={setValor} />;
}

const meta: Meta<typeof ConSuValor> = {
  title: "Campos/CampoDeCodigo",
  component: ConSuValor,
  args: {
    etiqueta: "Su código",
    ayuda: "Vale 10 minutos. Si no lo ve, mire en «Spam» o «No deseado».",
    cifras: 6,
    valor: "",
  },
};
export default meta;
type Historia = StoryObj<typeof ConSuValor>;

export const Vacio: Historia = {};
export const AMedias: Historia = { args: { valor: "482" } };
export const ConError: Historia = {
  args: { valor: "111111", error: "Ese no es el código que enviamos. Le quedan 4 intentos." },
};
export const DeOchoNumeros: Historia = { args: { cifras: 8, valor: "4829" } };
