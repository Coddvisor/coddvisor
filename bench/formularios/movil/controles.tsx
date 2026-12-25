// Los controles del teléfono: el mismo contrato que los de la web, dibujados
// con lo de React Native. No son los del sistema (esos nacen en ui-movil): son
// lo mínimo para que el formulario se pueda llenar, tocar y medir.
//
// El campo de texto se puede dibujar controlado (React le dice al TextInput qué
// texto mostrar) o no controlado (el TextInput guarda su texto y solo avisa).
// La prueba mide los dos, porque de eso depende la decisión 5 del plan.
import { useLayoutEffect } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type {
  Controles,
  PropsDeAreaDeTexto,
  PropsDeCampoDeTexto,
  PropsDeCasilla,
  PropsDeGrupoDeCasillas,
  PropsDeUnaDeVarias,
} from "../comun/controles.ts";
import {
  contarDibujo,
  gastarCarga,
  llegoUnaTecla,
  seDibujo,
  terminoElManejador,
} from "../comun/medicion.ts";

/** Cómo se dibuja el campo de texto: lo cambia la pantalla de la prueba antes de montar el formulario. */
export const ajustes: { controlado: boolean } = { controlado: true };

const MINIMO_PARA_TOCAR = 48;

const s = StyleSheet.create({
  campo: { gap: 4, paddingVertical: 8 },
  etiqueta: { fontWeight: "500" },
  entrada: {
    borderWidth: 1,
    borderRadius: 8,
    minHeight: MINIMO_PARA_TOCAR,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  area: { minHeight: MINIMO_PARA_TOCAR * 2, textAlignVertical: "top" },
  fila: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  opcion: {
    borderWidth: 1,
    borderRadius: 8,
    minHeight: MINIMO_PARA_TOCAR,
    minWidth: MINIMO_PARA_TOCAR,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  elegida: { borderWidth: 3 },
  boton: {
    borderWidth: 2,
    borderRadius: 8,
    minHeight: MINIMO_PARA_TOCAR,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 8,
  },
  formulario: { padding: 16 },
});

function Pie({
  nombre,
  ayuda,
  error,
}: {
  nombre: string;
  ayuda: string | undefined;
  error: string | undefined;
}) {
  return (
    <>
      {ayuda ? <Text>{ayuda}</Text> : null}
      {error ? (
        <Text testID={`error-${nombre}`} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </>
  );
}

function CampoDeTexto(p: PropsDeCampoDeTexto) {
  contarDibujo(`campo:${p.nombre}`);
  useLayoutEffect(() => {
    seDibujo(p.nombre);
  });
  return (
    <View style={s.campo}>
      <Text style={s.etiqueta}>{p.etiqueta}</Text>
      <TextInput
        testID={`campo-${p.nombre}`}
        accessibilityLabel={p.etiqueta}
        style={s.entrada}
        {...(ajustes.controlado ? { value: p.valor } : { defaultValue: p.valor })}
        onChange={(e) => {
          llegoUnaTecla(p.nombre, e.timeStamp);
          gastarCarga();
          p.alCambiar(e.nativeEvent.text);
          terminoElManejador();
        }}
        onBlur={p.alSalir}
        inputMode={p.inputMode}
        autoComplete={p.autoComplete}
        enterKeyHint={p.enterKeyHint}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
      />
      <Pie nombre={p.nombre} ayuda={p.ayuda} error={p.error} />
    </View>
  );
}

function AreaDeTexto(p: PropsDeAreaDeTexto) {
  contarDibujo(`campo:${p.nombre}`);
  useLayoutEffect(() => {
    seDibujo(p.nombre);
  });
  return (
    <View style={s.campo}>
      <Text style={s.etiqueta}>{p.etiqueta}</Text>
      <TextInput
        testID={`campo-${p.nombre}`}
        accessibilityLabel={p.etiqueta}
        style={[s.entrada, s.area]}
        multiline
        {...(ajustes.controlado ? { value: p.valor } : { defaultValue: p.valor })}
        onChange={(e) => {
          llegoUnaTecla(p.nombre, e.timeStamp);
          gastarCarga();
          p.alCambiar(e.nativeEvent.text);
          terminoElManejador();
        }}
        onBlur={p.alSalir}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
      />
      <Pie nombre={p.nombre} ayuda={p.ayuda} error={p.error} />
    </View>
  );
}

/** Elegir una: en el teléfono no hay lista desplegable del sistema, así que las dos formas son botones. */
function UnaDeVarias(p: PropsDeUnaDeVarias) {
  contarDibujo(`campo:${p.nombre}`);
  return (
    <View style={s.campo} accessibilityRole="radiogroup" accessibilityLabel={p.etiqueta}>
      <Text style={s.etiqueta}>{p.etiqueta}</Text>
      <View style={s.fila}>
        {p.opciones.map((o) => (
          <Pressable
            key={o.valor}
            testID={`campo-${p.nombre}-${o.valor}`}
            accessibilityRole="radio"
            accessibilityState={{ checked: p.valor === o.valor }}
            style={[s.opcion, p.valor === o.valor ? s.elegida : null]}
            onPress={() => p.alCambiar(o.valor)}
          >
            <Text>{o.texto}</Text>
          </Pressable>
        ))}
      </View>
      <Pie nombre={p.nombre} ayuda={p.ayuda} error={p.error} />
    </View>
  );
}

function GrupoDeCasillas(p: PropsDeGrupoDeCasillas) {
  contarDibujo(`campo:${p.nombre}`);
  return (
    <View style={s.campo} accessibilityLabel={p.etiqueta}>
      <Text style={s.etiqueta}>{p.etiqueta}</Text>
      <View style={s.fila}>
        {p.opciones.map((o) => {
          const marcada = p.valores.includes(o.valor);
          return (
            <Pressable
              key={o.valor}
              testID={`campo-${p.nombre}-${o.valor}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: marcada }}
              style={[s.opcion, marcada ? s.elegida : null]}
              onPress={() =>
                p.alCambiar(
                  marcada ? p.valores.filter((v) => v !== o.valor) : [...p.valores, o.valor],
                )
              }
            >
              <Text>{o.texto}</Text>
            </Pressable>
          );
        })}
      </View>
      <Pie nombre={p.nombre} ayuda={p.ayuda} error={p.error} />
    </View>
  );
}

function Casilla(p: PropsDeCasilla) {
  contarDibujo(`campo:${p.nombre}`);
  return (
    <View style={s.campo}>
      <Pressable
        testID={`campo-${p.nombre}`}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: p.marcada }}
        style={[s.opcion, p.marcada ? s.elegida : null]}
        onPress={() => p.alCambiar(!p.marcada)}
      >
        <Text>{p.etiqueta}</Text>
      </Pressable>
      <Pie nombre={p.nombre} ayuda={p.ayuda} error={p.error} />
    </View>
  );
}

export const controles: Controles = {
  CampoDeTexto,
  AreaDeTexto,
  Selector: UnaDeVarias,
  Eleccion: UnaDeVarias,
  GrupoDeCasillas,
  Casilla,
  Formulario: ({ children }) => <View style={s.formulario}>{children}</View>,
  BotonDeEnviar: ({ texto, alTocar }) => (
    <Pressable testID="enviar" accessibilityRole="button" style={s.boton} onPress={alTocar}>
      <Text>{texto}</Text>
    </Pressable>
  ),
  Aviso: ({ texto }) => (
    <Text testID="aviso" accessibilityRole="alert">
      {texto}
    </Text>
  ),
};
