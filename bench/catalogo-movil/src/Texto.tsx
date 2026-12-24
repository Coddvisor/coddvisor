// El título y el párrafo de la prueba, con clases de sus recetas de verdad
// («titulo» y «parrafo»). Quedan fuera text-balance, text-pretty y
// wrap-anywhere, que acomodan el renglón en la web, y el anillo del título
// que recibe el foco.
import { Text } from "react-native";

interface PropsDeTitulo {
  readonly children: string;
  readonly nivel?: 1 | 2;
}

const NIVEL = { 1: "text-h1", 2: "text-h2" } as const;

export function Titulo({ children, nivel = 1 }: PropsDeTitulo) {
  return (
    <Text
      role="heading"
      aria-level={nivel}
      className={`font-sans font-medium tracking-title text-foreground ${NIVEL[nivel]}`}
    >
      {children}
    </Text>
  );
}

interface PropsDeParrafo {
  readonly children: string;
  readonly tono?: "normal" | "suave";
}

const TONO = {
  normal: "text-body text-foreground",
  suave: "text-small text-muted-foreground",
} as const;

export function Parrafo({ children, tono = "normal" }: PropsDeParrafo) {
  return <Text className={`font-sans leading-body ${TONO[tono]}`}>{children}</Text>;
}
