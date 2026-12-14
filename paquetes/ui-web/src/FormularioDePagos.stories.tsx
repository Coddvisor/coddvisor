// Las piezas del formulario de un pago (RF-CAJ-08): las píldoras del período y
// el selector «Gasto» y «Compra», los cuadros de categorías, y los campos de
// monto, de fecha y de proveedor con sugerencias. Los nombres son de ejemplo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { CampoConSugerencias, CampoDeFecha, CampoDeMonto } from "./Campos.tsx";
import { CuadrosDeCategorias } from "./CuadrosDeCategorias.tsx";
import {
  IconoBolsa,
  IconoBombilla,
  IconoBus,
  IconoCamisa,
  IconoCasa,
  IconoJoya,
  IconoMas,
  IconoPaquete,
  IconoPersonas,
  IconoPies,
  IconoPuntos,
  IconoRecibo,
  IconoWifi,
} from "./Iconos.tsx";
import { Pildoras } from "./Pildoras.tsx";

const meta: Meta = { title: "Formulario/Pagos" };
export default meta;
type Historia = StoryObj;

const PERIODOS = [
  { valor: "hoy", texto: "Hoy" },
  { valor: "semana", texto: "Semana" },
  { valor: "mes", texto: "Mes" },
  { valor: "todo", texto: "Todo" },
  { valor: "fechas", texto: "Fechas" },
];
export const PeriodoEnPildoras: Historia = {
  render: function Periodo() {
    const [valor, setValor] = useState("mes");
    return <Pildoras nombre="Período" opciones={PERIODOS} valor={valor} alCambiar={setValor} />;
  },
};

export const SelectorGastoYCompra: Historia = {
  render: function Selector() {
    const [valor, setValor] = useState("gasto");
    return (
      <Pildoras
        forma="selector"
        nombre="Tipo de pago"
        opciones={[
          { valor: "gasto", texto: "Gasto", icono: <IconoRecibo /> },
          { valor: "compra", texto: "Compra", icono: <IconoBolsa /> },
        ]}
        valor={valor}
        alCambiar={setValor}
      />
    );
  },
};

const DE_GASTO = [
  { valor: "alquiler", texto: "Alquiler", icono: <IconoCasa /> },
  { valor: "luz", texto: "Luz y agua", icono: <IconoBombilla /> },
  { valor: "internet", texto: "Internet y teléfono", icono: <IconoWifi /> },
  { valor: "pasajes", texto: "Pasajes", icono: <IconoBus /> },
  { valor: "bolsas", texto: "Bolsas y empaques", icono: <IconoPaquete /> },
  { valor: "sueldos", texto: "Sueldos", icono: <IconoPersonas /> },
  { valor: "otros", texto: "Otros", icono: <IconoPuntos /> },
];
const DE_COMPRA = [
  { valor: "ropa", texto: "Ropa", icono: <IconoCamisa /> },
  { valor: "calzado", texto: "Calzado", icono: <IconoPies /> },
  { valor: "accesorios", texto: "Accesorios", icono: <IconoJoya /> },
  { valor: "otros-productos", texto: "Otros productos", icono: <IconoPuntos /> },
];
const ANADIR = { texto: "Añadir categoría", icono: <IconoMas />, alAnadir: () => {} };

export const CategoriasDeGasto: Historia = {
  render: function Gasto() {
    const [valor, setValor] = useState<string | null>("pasajes");
    return (
      <CuadrosDeCategorias
        nombre="Categoría"
        categorias={DE_GASTO}
        valor={valor}
        alElegir={setValor}
        anadir={ANADIR}
      />
    );
  },
};
export const CategoriasDeCompraSinElegir: Historia = {
  render: function Compra() {
    const [valor, setValor] = useState<string | null>(null);
    return (
      <CuadrosDeCategorias
        nombre="Categoría"
        categorias={DE_COMPRA}
        valor={valor}
        alElegir={setValor}
      />
    );
  },
};

export const CampoDeMontoVacio: Historia = {
  render: function Monto() {
    const [valor, setValor] = useState("");
    return (
      <CampoDeMonto
        etiqueta="Monto"
        // biome-ignore lint/plugin/vf-05: dato de ejemplo de la historia; la pantalla trae el símbolo de la moneda del negocio.
        simbolo="S/"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
      />
    );
  },
};
export const CampoDeMontoConError: Historia = {
  render: () => (
    <CampoDeMonto
      etiqueta="Monto"
      // biome-ignore lint/plugin/vf-05: dato de ejemplo de la historia; la pantalla trae el símbolo de la moneda del negocio.
      simbolo="S/"
      value="abc"
      onChange={() => {}}
      error="Ingrese el monto, por ejemplo 35 o 35.50."
    />
  ),
};

export const CampoDeFechaDePago: Historia = {
  render: function Fecha() {
    const [valor, setValor] = useState("2026-12-14");
    return (
      <CampoDeFecha
        etiqueta="Fecha de pago"
        max="2026-12-14"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
      />
    );
  },
};

const PROVEEDORES = ["Doña Rosa", "Distribuidora Lima", "Don Luis", "Dora Textiles"];
export const ProveedorConSugerencias: Historia = {
  render: function Proveedor() {
    const [valor, setValor] = useState("");
    const sugeridas = valor.trim()
      ? PROVEEDORES.filter((p) => p.toLowerCase().startsWith(valor.trim().toLowerCase()))
      : [];
    return (
      <CampoConSugerencias
        etiqueta="Proveedor (opcional)"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        sugerencias={sugeridas}
        alElegir={setValor}
      />
    );
  },
};
