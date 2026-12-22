// La pantalla de muestra de los formatos («La app arranca», T27): un importe,
// uno de millones, una fecha, «Hoy», «Ayer» y un dato que falta, para ver de un
// vistazo que la app escribe igual que la web. Solo existe en la variante de
// pruebas (app/muestra.tsx) y solo la usa su ruta (.dependency-cruiser.cjs).
//
// El país llega en la dirección (coddvisor://muestra?pais=CL), como lo pasan
// los flujos de Maestro; sin él, el primero de sus datos. Los textos salen del
// catálogo de la app (@coddvisor/textos/movil); el formato de cada país, de la
// entrada de pruebas de textos, que además del Perú trae a Chile. La zona del
// local y «ahora» son datos de la muestra: un teléfono en otra zona no cambia
// «Hoy» ni «Ayer».
//
// Excepción declarada (biome.json): usa Text y ScrollView de react-native
// hasta que exista paquetes/ui-movil; la quita «Tema y componentes de la app».
import { dineroDesdeTexto, monedaDesdeCatalogo } from "@coddvisor/nucleo";
import { conFecha, fechaCompleta, importe, texto } from "@coddvisor/textos/movil";
import { formatoDe } from "@coddvisor/textos/pruebas";
import { useLocalSearchParams } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import datos from "./datos.json";

interface DatosDeUnPais {
  readonly zona: string;
  readonly moneda: { readonly codigo: string; readonly decimales: number };
  readonly importe: string;
  readonly millones: string;
  readonly ahora: string;
  readonly fecha: string;
  readonly hoy: string;
  readonly ayer: string;
}

const PAISES: Readonly<Record<string, DatosDeUnPais>> = datos.paises;

const CUANDO = {
  hoy: "movil.muestra.cuando.hoy",
  ayer: "movil.muestra.cuando.ayer",
  otro: "movil.muestra.cuando.otro",
} as const;

/** Un dato de la muestra que no se puede leer es un error de quien la escribió. */
function exigir<T>(r: { ok: true; value: T } | { ok: false; error: unknown }): T {
  if (!r.ok) throw new Error(`Un dato de la muestra no se puede leer: ${String(r.error)}`);
  return r.value;
}

/**
 * Las filas de la muestra, ya escritas con el formato del país. Sin país, el
 * primero de sus datos; un país que la muestra no tiene es un error, para que
 * un flujo con otro país no vea al Perú sin darse cuenta.
 */
export function filasDeLaMuestra(pais: string | undefined) {
  const codigo = pais === undefined ? Object.keys(PAISES)[0] : pais.toUpperCase();
  const d = PAISES[codigo ?? ""];
  if (d === undefined) {
    throw new Error(
      `La muestra no tiene datos del país «${codigo ?? ""}» (src/muestra/datos.json).`,
    );
  }
  const formato = formatoDe(codigo ?? "");
  const moneda = exigir(monedaDesdeCatalogo(d.moneda.codigo, d.moneda.decimales));
  const dinero = (valor: string) => exigir(dineroDesdeTexto(d.moneda.codigo, valor));
  const cuando = (instante: string) => conFecha(CUANDO, instante, d.zona, formato, d.ahora);
  return [
    {
      id: "importe",
      titulo: "movil.muestra.importe",
      valor: importe(dinero(d.importe), moneda, formato),
    },
    {
      id: "millones",
      titulo: "movil.muestra.millones",
      valor: importe(dinero(d.millones), moneda, formato),
    },
    { id: "fecha", titulo: "movil.muestra.fecha", valor: fechaCompleta(d.fecha, d.zona, formato) },
    { id: "hoy", titulo: "movil.muestra.de_hoy", valor: cuando(d.hoy) },
    { id: "ayer", titulo: "movil.muestra.de_ayer", valor: cuando(d.ayer) },
    { id: "falta", titulo: "movil.muestra.falta", valor: importe(null, moneda, formato) },
  ] as const;
}

export function Muestra() {
  const { pais } = useLocalSearchParams<{ pais?: string }>();
  return (
    <SafeAreaView testID="muestra-pantalla">
      <ScrollView>
        <Text accessibilityRole="header">{texto("movil.muestra.titulo")}</Text>
        <Text>{texto("movil.muestra.explicacion")}</Text>
        {filasDeLaMuestra(pais).map((fila) => (
          <View key={fila.id}>
            <Text>{texto(fila.titulo)}</Text>
            <Text testID={`muestra-${fila.id}`}>{fila.valor}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
