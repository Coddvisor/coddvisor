// La raíz de las rutas de la app (Expo Router). La ruta de la muestra solo
// existe en la variante de pruebas (decisión 11): en la de las tiendas, la
// guarda la cierra, y app/muestra.tsx ni siquiera trae su pantalla.
import { Stack } from "expo-router";

export default function Raiz() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={process.env.EXPO_PUBLIC_VARIANTE === "pruebas"}>
        <Stack.Screen name="muestra" />
      </Stack.Protected>
    </Stack>
  );
}
