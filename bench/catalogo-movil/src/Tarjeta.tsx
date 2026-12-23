// La tarjeta de la prueba, con las clases de su receta de verdad («tarjeta»):
// borde, fondo y esquinas de los tokens, sin sombra en reposo (EX-17).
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
      className="flex-col gap-4 rounded-card border border-border bg-card p-6"
    >
      {children}
    </View>
  );
}
