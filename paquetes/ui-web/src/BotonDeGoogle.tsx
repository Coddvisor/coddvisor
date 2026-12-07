// Entrar con Google: el botón principal de la pantalla de entrar. Lleva un
// ícono genérico de entrar, nunca el logo de Google (CLAUDE.md: no se usan
// logos de otras empresas; se nombra la plataforma para decir por dónde se entra).
import { Boton, type PropsDelBoton } from "./Boton.tsx";
import { IconoEntrar } from "./Iconos.tsx";

export function BotonDeGoogle(props: Omit<PropsDelBoton, "intent" | "ancho" | "icono">) {
  return (
    <Boton
      {...props}
      intent="principal"
      ancho="completo"
      icono={<IconoEntrar clase="size-icon" />}
    />
  );
}
