// El botón de la prueba, con clases de su receta de verdad (paquetes/ui-recetas,
// «boton»): la caja, la letra, los dos intentos de más uso y el borde tostado
// hacia adentro del principal, escrito tal cual está en la receta. Quedan
// fuera lo que la receta marca para la web (hover:, focus-visible:, cursor-*,
// transition-*, motion-*:, aria-*:, [&>svg]:) y los otros intentos. El toque
// (active:) es el de la capa del teléfono. En React Native la caja y la letra
// son dos piezas. Qué clases de las recetas llegan al teléfono lo mide
// medir/recetas-de-verdad.cjs.
import { Pressable, Text } from "react-native";

type Intent = "principal" | "secundario";

const CAJA: Record<Intent, string> = {
  principal:
    "bg-primary active:bg-primary-pressed shadow-[inset_0_calc(var(--line-primary-edge)*-1)_0_var(--primary-edge)]",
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
