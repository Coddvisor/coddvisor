// Una vista con todas las piezas juntas: es la que se captura a 375 píxeles y
// la que revisa axe, en claro y en oscuro.
import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { useState } from "react";
import { View } from "react-native";
import { Boton } from "./Boton";
import { CampoDeTexto } from "./CampoDeTexto";
import { Tarjeta } from "./Tarjeta";
import { Parrafo, Titulo } from "./Texto";

function Vista() {
  const [nombre, setNombre] = useState("Polos de algodón");
  return (
    <View className="flex-col gap-4">
      <Titulo>Productos</Titulo>
      <Parrafo>Aquí agrega lo que vende. Puede cambiarlo cuando quiera.</Parrafo>
      <Tarjeta testID="tarjeta">
        <Titulo nivel={2}>Producto nuevo</Titulo>
        <CampoDeTexto
          etiqueta="Nombre del producto"
          valor={nombre}
          alCambiar={setNombre}
          ayuda="Así lo verá en la caja y en sus reportes."
          testID="campo"
        />
        <Boton testID="guardar">Guardar</Boton>
        <Boton intent="secundario" testID="cancelar">
          Cancelar
        </Boton>
      </Tarjeta>
      <Parrafo tono="suave">Se guarda en su teléfono y se envía cuando haya internet.</Parrafo>
    </View>
  );
}

const meta = { title: "Teléfono/Muestra", component: Vista } satisfies Meta<typeof Vista>;
export default meta;

export const Todo: StoryObj<typeof meta> = {};
