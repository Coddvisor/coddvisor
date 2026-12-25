// La pantalla de la prueba en el teléfono. Arriba, fijo, lo que el flujo de
// Maestro necesita tener siempre a mano: poner la medición en cero, leerla,
// cerrar el teclado, y lo medido y lo enviado, para copiarlos. Abajo, lo que
// corre con el dedo: los botones para elegir qué versión del formulario se mide
// y cómo, y el formulario.
//
// Los rótulos de los botones no son textos del producto, y por eso no salen del
// catálogo: son los nombres con que los flujos de Maestro los tocan. Cuatro son
// las versiones que se comparan; los demás, los modos y las órdenes de la
// prueba (cuándo valida, cómo es el campo, la carga, cero, leer y teclado).
import { type ComponentType, useCallback, useEffect, useMemo, useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  // La vista de zona segura de React Native está de salida, pero evita sumar
  // una librería nativa solo para que la franja de arriba no quede bajo la hora.
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { crearFormularioAMano } from "../comun/a-mano.tsx";
import { crearFormularioConRHF } from "../comun/con-rhf.tsx";
import { crearFormularioConTanStack } from "../comun/con-tanstack.tsx";
import type { CuandoValidar, PropsDeFormulario } from "../comun/controles.ts";
import { leerMedicionCorta, ponerCarga, reiniciarMedicion } from "../comun/medicion.ts";
import datos from "../medir/datos-de-prueba.json";
import { ajustes, controles } from "./controles.tsx";

const FORMULARIOS: Readonly<Record<string, ComponentType<PropsDeFormulario>>> = {
  "a-mano": crearFormularioAMano(controles),
  rhf: crearFormularioConRHF(controles),
  tanstack: crearFormularioConTanStack(controles),
  "tanstack-por-campo": crearFormularioConTanStack(controles, "por-campo"),
};

/** Con qué corre la app: lo copia el flujo para que el informe diga dónde se midió. */
function leerAparato(): string {
  const hermes = (
    globalThis as { HermesInternal?: { getRuntimeProperties?: () => Record<string, unknown> } }
  ).HermesInternal?.getRuntimeProperties?.();
  const rn = Platform.constants.reactNativeVersion;
  return JSON.stringify({
    sistema: Platform.OS,
    version: String(Platform.Version),
    reactNative: `${rn.major}.${rn.minor}.${rn.patch}`,
    hermes: hermes === undefined ? null : String(hermes["OSS Release Version"] ?? "sí"),
    codigoDeBytes: hermes === undefined ? null : (hermes["Bytecode Version"] ?? null),
    arquitecturaNueva: "nativeFabricUIManager" in globalThis,
    desarrollo: __DEV__,
  });
}

/**
 * El alto que ocupa el teclado en Android. Ahí el teclado tapa la pantalla en
 * vez de achicarla, y el campo donde se escribe queda escondido: la pantalla le
 * deja su lugar a mano, y el campo con el foco sube solo a la vista. En iPhone
 * ya lo hace la lista (automaticallyAdjustKeyboardInsets), y esto da siempre 0.
 */
function useLugarDelTeclado(): number {
  const [alto, setAlto] = useState(0);
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const alMostrar = Keyboard.addListener("keyboardDidShow", (e) =>
      setAlto(e.endCoordinates.height),
    );
    const alOcultar = Keyboard.addListener("keyboardDidHide", () => setAlto(0));
    return () => {
      alMostrar.remove();
      alOcultar.remove();
    };
  }, []);
  return alto;
}

/**
 * Los milisegundos de trabajo de más por tecla que se pueden elegir: sin carga,
 * o la de la prueba. La carga tiene que durar más que el tiempo entre dos teclas
 * de Maestro, o JavaScript nunca se atrasa: por eso cada sistema tiene la suya.
 */
const CARGAS = [0, Platform.OS === "android" ? datos.cargaMs.android : datos.cargaMs.ios] as const;

const s = StyleSheet.create({
  pantalla: { flex: 1, paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0 },
  fija: { borderBottomWidth: 1, paddingBottom: 4 },
  fila: { flexDirection: "row", flexWrap: "wrap", gap: 4, paddingHorizontal: 8, paddingTop: 4 },
  boton: {
    borderWidth: 1,
    borderRadius: 6,
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 8,
    justifyContent: "center",
  },
  elegido: { borderWidth: 3 },
  dato: { fontSize: 10, paddingHorizontal: 8 },
});

function Boton({
  id,
  elegido = false,
  alTocar,
}: {
  id: string;
  elegido?: boolean;
  alTocar: () => void;
}) {
  return (
    <Pressable
      testID={id}
      accessibilityRole="button"
      accessibilityState={{ selected: elegido }}
      style={[s.boton, elegido ? s.elegido : null]}
      onPress={alTocar}
    >
      <Text>{id}</Text>
    </Pressable>
  );
}

/** Un dato para copiar: se ve en un renglón, y quien lo copia lo recibe entero. */
function Dato({ id, valor }: { id: string; valor: string }) {
  return (
    <Text testID={id} style={s.dato} numberOfLines={1} accessibilityLabel={valor}>
      {valor}
    </Text>
  );
}

export default function App() {
  const [variante, setVariante] = useState<string | null>(null);
  const [validar, setValidar] = useState<CuandoValidar>("al-enviar");
  const [controlado, setControlado] = useState(true);
  const [carga, setCarga] = useState<number>(0);
  const [vez, setVez] = useState(0);
  const [medido, setMedido] = useState("");
  const [enviado, setEnviado] = useState("");
  const [aparato] = useState(leerAparato);
  const lugarDelTeclado = useLugarDelTeclado();

  /** Cada elección monta el formulario de nuevo, con la medición en cero. */
  function elegir(cambio: () => void) {
    cambio();
    setMedido("");
    setEnviado("");
    setVez((v) => v + 1);
    reiniciarMedicion();
  }

  const alEnviar = useCallback((valores: unknown) => setEnviado(JSON.stringify(valores)), []);
  const Formulario = variante === null ? undefined : FORMULARIOS[variante];
  // El formulario no se vuelve a dibujar cuando cambia lo de esta pantalla.
  const formulario = useMemo(() => {
    if (Formulario === undefined) return null;
    ajustes.controlado = controlado;
    ponerCarga(carga);
    return <Formulario key={vez} validar={validar} alEnviar={alEnviar} />;
  }, [Formulario, vez, validar, controlado, carga, alEnviar]);

  return (
    <SafeAreaView style={[s.pantalla, { paddingBottom: lugarDelTeclado }]}>
      <View style={s.fija}>
        <View style={s.fila}>
          {/* «cero» no cambia nada de la pantalla: así no cuenta ningún dibujo. */}
          <Boton id="cero" alTocar={reiniciarMedicion} />
          <Boton id="leer" alTocar={() => setMedido(leerMedicionCorta())} />
          <Boton id="teclado" alTocar={Keyboard.dismiss} />
        </View>
        <Dato id="medido" valor={medido} />
        <Dato id="enviado" valor={enviado} />
        <Dato id="aparato" valor={aparato} />
      </View>
      <ScrollView
        testID="pantalla"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View style={s.fila}>
          {Object.keys(FORMULARIOS).map((v) => (
            <Boton key={v} id={v} elegido={variante === v} alTocar={() => elegir(() => setVariante(v))} />
          ))}
        </View>
        <View style={s.fila}>
          <Boton
            id="al-enviar"
            elegido={validar === "al-enviar"}
            alTocar={() => elegir(() => setValidar("al-enviar"))}
          />
          <Boton
            id="al-cambiar"
            elegido={validar === "al-cambiar"}
            alTocar={() => elegir(() => setValidar("al-cambiar"))}
          />
          <Boton
            id="controlado"
            elegido={controlado}
            alTocar={() => elegir(() => setControlado(true))}
          />
          <Boton
            id="no-controlado"
            elegido={!controlado}
            alTocar={() => elegir(() => setControlado(false))}
          />
          {CARGAS.map((ms) => (
            <Boton
              key={ms}
              id={`carga-${ms}`}
              elegido={carga === ms}
              alTocar={() => elegir(() => setCarga(ms))}
            />
          ))}
        </View>
        {formulario}
      </ScrollView>
    </SafeAreaView>
  );
}
