// El borde tostado del botón principal, escrito de dos maneras que en la web
// valen lo mismo: como está hoy en la receta («boton», en paquetes/ui-recetas),
// con el borde por menos uno, y con los factores al revés. Uniwind 1.14.0
// compila mal la primera para el teléfono. Lo miden
// pruebas-navegador/bordes.e2e.ts y pruebas/preparado/bordes.test.tsx.
import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { Text, View } from "react-native";

const CAJA = "min-h-control items-center justify-center rounded-button bg-primary px-6";
const LETRA = "font-sans text-body font-medium text-primary-foreground";

function Vista() {
  return (
    <View className="flex-col gap-4">
      <View
        testID="como-la-receta"
        className={`${CAJA} shadow-[inset_0_calc(var(--line-primary-edge)*-1)_0_var(--primary-edge)]`}
      >
        <Text className={LETRA}>Como está en la receta</Text>
      </View>
      <View
        testID="factores-al-reves"
        className={`${CAJA} shadow-[inset_0_calc(-1*var(--line-primary-edge))_0_var(--primary-edge)]`}
      >
        <Text className={LETRA}>Con los factores al revés</Text>
      </View>
    </View>
  );
}

const meta = { title: "Teléfono/Bordes", component: Vista } satisfies Meta<typeof Vista>;
export default meta;

export const DelBotonPrincipal: StoryObj<typeof meta> = {};
