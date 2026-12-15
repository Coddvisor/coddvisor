// El menú de la cuenta, con las iniciales en su botón: arriba, como en la cabecera, y abajo, como la
// última pestaña del teléfono, donde se abre hacia arriba.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { IconoUsuario } from "./Iconos.tsx";
import { Iniciales } from "./Iniciales.tsx";
import { Menu, type PropsDelMenu } from "./Menu.tsx";

function ConLoElegido(props: Omit<PropsDelMenu, "grupos">) {
  const [elegido, setElegido] = useState("");
  return (
    <>
      <Menu
        {...props}
        grupos={[
          [
            { texto: "Mi perfil", href: "#perfil" },
            { texto: "Mi cuenta", href: "#cuenta" },
            { texto: "Ir a mi negocio", href: "#negocio" },
          ],
          [{ texto: "Salir", alElegir: () => setElegido("Salir") }],
        ]}
      />
      <p>{elegido ? `Eligió: ${elegido}` : ""}</p>
    </>
  );
}

const meta: Meta<typeof Menu> = {
  title: "Composición/Menú",
  component: Menu,
  parameters: { layout: "fullscreen" },
};
export default meta;

export const DeLaCuenta: StoryObj<typeof Menu> = {
  render: () => (
    <div className="flex justify-end p-4">
      <ConLoElegido
        etiqueta="Su cuenta"
        titulo="Rosa Quispe"
        boton={<Iniciales nombre="Rosa Quispe" />}
      />
    </div>
  ),
};

export const DesdeAbajo: StoryObj<typeof Menu> = {
  render: () => (
    <div className="flex min-h-dvh items-end">
      <div className="flex w-full">
        <ConLoElegido
          forma="pestana"
          marcado
          boton={
            <>
              <IconoUsuario />
              <span>Cuenta</span>
            </>
          }
        />
      </div>
    </div>
  ),
};
