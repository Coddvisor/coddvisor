// El campo de texto de la prueba, con clases de su receta de verdad («campo»):
// la etiqueta, el control y la ayuda o el error. La receta pinta el borde del
// error con «aria-invalid:border-error», que el teléfono no entiende
// (medir/recetas-de-verdad.cjs): aquí el borde lo elige la pieza.
import { useId } from "react";
import { Text, TextInput, View } from "react-native";

interface Props {
  readonly etiqueta: string;
  readonly valor: string;
  readonly alCambiar: (valor: string) => void;
  readonly ayuda?: string;
  readonly error?: string;
  readonly testID?: string;
}

export function CampoDeTexto({ etiqueta, valor, alCambiar, ayuda, error, testID }: Props) {
  const id = useId();
  return (
    <View className="flex-col gap-2">
      <Text nativeID={`${id}-etiqueta`} className="font-sans text-body font-medium text-foreground">
        {etiqueta}
      </Text>
      <TextInput
        testID={testID}
        value={valor}
        onChangeText={alCambiar}
        aria-labelledby={`${id}-etiqueta`}
        aria-describedby={error || ayuda ? `${id}-nota` : undefined}
        aria-invalid={error ? true : undefined}
        className={`min-h-control w-full rounded-control border bg-card px-3 font-sans text-body text-foreground ${error ? "border-error" : "border-border-control"}`}
      />
      {error || ayuda ? (
        <Text
          nativeID={`${id}-nota`}
          className={`font-sans text-small ${error ? "text-error" : "text-muted-foreground"}`}
        >
          {error || ayuda}
        </Text>
      ) : null}
    </View>
  );
}
