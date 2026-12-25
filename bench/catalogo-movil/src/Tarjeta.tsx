// La tarjeta de la prueba, con las clases de su receta de verdad («tarjeta»),
// todas: borde, fondo y esquinas de los tokens, y la luz de un píxel arriba,
// hacia adentro, que no es una sombra en reposo (EX-17).
import type { ReactNode } from "react";
import { View } from "react-native";

interface Props {
  readonly children: ReactNode;
  readonly testID?: string;
}

export function Tarjeta({ children, testID }: Props) {
  return (
    <View
      testID={testID}
      className="flex-col gap-4 rounded-card border border-border bg-card p-6 shadow-[inset_0_var(--line-width)_0_var(--card-highlight)]"
    >
      {children}
    </View>
  );
}
