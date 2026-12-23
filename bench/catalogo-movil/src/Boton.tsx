// El botón de la prueba: las clases de la parte común de la receta de verdad
// (paquetes/ui-recetas, «boton»), sin lo que solo sirve en la web, más el
// toque (active:). En React Native la caja y la letra son dos piezas.
import { Pressable, Text } from "react-native";

type Intent = "principal" | "secundario";

const CAJA: Record<Intent, string> = {
  principal: "bg-primary active:bg-primary-pressed",
  secundario: "bg-secondary",
};
const LETRA: Record<Intent, string> = {
  principal: "text-primary-foreground",
  secundario: "text-secondary-foreground",
};

interface Props {
  readonly children: string;
  readonly intent?: Intent;
  readonly deshabilitado?: boolean;
  readonly alTocar?: () => void;
  readonly testID?: string;
}

export function Boton({
  children,
  intent = "principal",
  deshabilitado = false,
  alTocar,
  testID,
}: Props) {
  return (
    <Pressable
      role="button"
      testID={testID}
      disabled={deshabilitado}
      onPress={alTocar}
      className={`min-h-control flex-row items-center justify-center gap-2 rounded-button px-6 disabled:opacity-(--opacity-disabled) ${CAJA[intent]}`}
    >
      <Text className={`font-sans text-body leading-body font-medium ${LETRA[intent]}`}>
        {children}
      </Text>
    </Pressable>
  );
}
