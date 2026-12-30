// Los campos: con ayuda, con error, el selector, el área de texto, la casilla y los grupos.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import {
  AreaDeTexto,
  CampoDeTexto,
  Casilla,
  Eleccion,
  GrupoDeCasillas,
  letrasDe,
  Selector,
} from "./Campos.tsx";

const meta: Meta<typeof CampoDeTexto> = {
  title: "Campos/CampoDeTexto",
  component: CampoDeTexto,
  args: { etiqueta: "RUC", ayuda: "Los once números de su RUC." },
};
export default meta;
type Historia = StoryObj<typeof CampoDeTexto>;

export const ConAyuda: Historia = {};
export const ConError: Historia = { args: { error: "Revise el RUC: tiene once números." } };
export const ConValorYError: Historia = {
  args: { defaultValue: "123", error: "Revise el RUC: tiene once números." },
};
export const UnSelector: StoryObj<typeof Selector> = {
  render: () => (
    <Selector
      etiqueta="Zona horaria"
      opciones={[
        { valor: "America/Lima", texto: "America/Lima" },
        { valor: "UTC", texto: "UTC" },
      ]}
    />
  ),
};
export const UnArea: StoryObj<typeof AreaDeTexto> = {
  render: () => <AreaDeTexto etiqueta="Su experiencia" ayuda="Dónde trabajó y cuánto tiempo." />,
};
function ConCuenta() {
  const [valor, setValor] = useState("");
  return (
    <AreaDeTexto
      etiqueta="Su mensaje"
      ayuda="Cuéntenos qué pasó o qué necesita."
      value={valor}
      onChange={(e) => setValor(e.currentTarget.value)}
      cuenta={`${letrasDe(valor)} de 1000`}
    />
  );
}
export const UnAreaQueCuenta: StoryObj<typeof AreaDeTexto> = { render: () => <ConCuenta /> };
function ConLoQueQueda() {
  const [valor, setValor] = useState("");
  return (
    <AreaDeTexto
      etiqueta="En una frase, ¿cómo es su negocio?"
      rows={2}
      value={valor}
      onChange={(e) => setValor(e.currentTarget.value)}
      cuenta={`Le quedan ${160 - letrasDe(valor)} letras`}
    />
  );
}
/** Un tope corto se dice al revés: cuántas letras quedan (R46). */
export const UnAreaQueDiceLoQueQueda: StoryObj<typeof AreaDeTexto> = {
  render: () => <ConLoQueQueda />,
};
export const UnaCasilla: StoryObj<typeof Casilla> = {
  render: () => (
    <Casilla etiqueta="Acepto que el negocio vea mis datos." error="Marque la casilla." />
  ),
};
/** El código del país va delante y no se escribe. */
export const ConPrefijo: Historia = {
  args: {
    etiqueta: "Celular",
    ayuda: "Solo lo ve un negocio con el que aceptó una entrevista.",
    prefijo: "+51",
    type: "tel",
    defaultValue: "987 654 321",
  },
};
const OFICIOS = [
  { valor: "cocina", texto: "Cocina" },
  { valor: "caja", texto: "Caja" },
];
export const UnGrupoDeCasillas: StoryObj<typeof GrupoDeCasillas> = {
  render: () => (
    <GrupoDeCasillas leyenda="Sus oficios" name="oficios" opciones={OFICIOS} elegidas={["caja"]} />
  ),
};
const MUCHOS_OFICIOS = [
  "Tienda o bodega",
  "Cocina",
  "Atención en mesas",
  "Caja",
  "Reparto",
  "Almacén",
  "Limpieza",
  "Panadería",
].map((texto) => ({ valor: texto, texto }));
export const FichasDeOficios: StoryObj<typeof GrupoDeCasillas> = {
  render: () => (
    <GrupoDeCasillas
      forma="fichas"
      leyenda="Lo que sabe hacer"
      name="oficios"
      opciones={MUCHOS_OFICIOS}
      elegidas={["Cocina", "Caja"]}
    />
  ),
};
/** Hasta tres: al llegar, las demás se apagan hasta quitar una. */
export const FichasConMaximo: StoryObj<typeof GrupoDeCasillas> = {
  render: function Historia() {
    const [elegidas, setElegidas] = useState<string[]>(["Cocina", "Caja"]);
    return (
      <GrupoDeCasillas
        forma="fichas"
        leyenda="Los trabajos que busca"
        name="oficios"
        opciones={MUCHOS_OFICIOS}
        elegidas={elegidas}
        alCambiar={setElegidas}
        maximo={3}
        alcance={`Eligió ${elegidas.length} de 3.${elegidas.length === 3 ? " Para cambiar, quite uno." : ""}`}
      />
    );
  },
};
export const UnaEleccion: StoryObj<typeof Eleccion> = {
  render: () => (
    <Eleccion leyenda="Elija una opción" name="opcion" opciones={OFICIOS} error="Elija una." />
  ),
};
/** Cada opción con lo que la explica, una idea por renglón. */
export const EleccionConDetalle: StoryObj<typeof Eleccion> = {
  render: () => (
    <Eleccion
      leyenda="Qué podrá hacer"
      name="rol"
      elegida="revisor"
      opciones={[
        { valor: "cifras", texto: "Solo cifras", detalles: ["Ve las cifras, sin nombres."] },
        {
          valor: "revisor",
          texto: "Revisor",
          detalles: ["Ve las cifras y revisa los avisos.", "Como «Líder» en el panel del sitio."],
        },
      ]}
    />
  ),
};
export const PildorasDeOpciones: StoryObj<typeof Eleccion> = {
  render: () => (
    <Eleccion
      forma="pildoras"
      leyenda="Elija una opción"
      name="opcion"
      opciones={[
        { valor: "1", texto: "Mañana, S/ 1,300 al mes" },
        { valor: "2", texto: "Tarde, S/ 60 al día" },
        {
          valor: "3",
          texto: "Fines de semana y feriados de 6 de la tarde a 2 de la mañana, S/ 80 al día",
        },
      ]}
    />
  ),
};

/** Cada filtro con cuántos hay, también en cero. */
export const PildorasConSuCuenta: StoryObj<typeof Eleccion> = {
  render: () => (
    <Eleccion
      forma="pildoras"
      leyenda="Mostrar"
      name="filtro"
      elegida="abiertos"
      opciones={[
        { valor: "abiertos", texto: "Abiertos", cuenta: "1" },
        { valor: "por_vencer", texto: "Por vencer", cuenta: "0" },
        { valor: "todos", texto: "Todos", cuenta: "1,204" },
      ]}
    />
  ),
};

/** Lo elegido vale en el momento, sin un botón de guardar. */
export const PildorasQueAvisan: StoryObj<typeof Eleccion> = {
  render: function Historia() {
    const [avisos, setAvisos] = useState<readonly string[]>(["dia"]);
    return (
      <>
        <Eleccion
          forma="pildoras"
          leyenda="Qué quiere ver"
          name="periodo"
          elegida={avisos.at(-1) ?? null}
          alElegir={(valor) => setAvisos((a) => [...a, valor])}
          opciones={[
            { valor: "dia", texto: "Hoy" },
            { valor: "semana", texto: "Semana" },
            { valor: "mes", texto: "Mes" },
          ]}
        />
        <output>{avisos.join(", ")}</output>
      </>
    );
  },
};
