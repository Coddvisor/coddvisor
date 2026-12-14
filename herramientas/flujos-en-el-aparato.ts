// Las órdenes de las tres corridas de los flujos de la app, iguales en Android
// y en el iPhone («La app arranca», decisiones 7 y 8): el Perú en la zona de
// Lima, Chile, y el Perú con el aparato en otra zona. Las corridas son datos,
// en herramientas/corridas-de-flujos.json; Chile vive solo ahí y en las pruebas.
//
// Promete: por cada corrida, la orden que pone la zona horaria del aparato y la
// de Maestro, que deja su informe JUnit con el nombre de la corrida
// (--test-suite-name) y le pasa el país a los flujos (-e PAIS=..). Asume: los
// flujos viven en <app>/flujos. En el iPhone, el simulador toma la zona de la
// Mac al arrancar (por confirmar en T31).

export type Plataforma = "android" | "ios";

export interface Corrida {
  readonly nombre: string;
  /** El código del país, en dos letras: PE, CL. */
  readonly pais: string;
  /** La zona horaria del aparato, como America/Lima. */
  readonly zona: string;
}

export interface Paso {
  readonly corrida: Corrida;
  readonly zona: readonly string[];
  /** La orden que lee la zona que quedó: la de poner la zona termina bien aunque falle. */
  readonly comprobar: readonly string[];
  readonly maestro: readonly string[];
  readonly informe: string;
}

const RUTA = "herramientas/corridas-de-flujos.json";

/** Las corridas, revisadas: cada una con su nombre, su país y su zona. */
export function leerCorridas(texto: string): Corrida[] {
  const datos: unknown = JSON.parse(texto);
  if (!Array.isArray(datos) || datos.length === 0) {
    throw new Error(`${RUTA}: se espera una lista de corridas.`);
  }
  return datos.map((fila: unknown) => {
    const { nombre, pais, zona } = (fila ?? {}) as Record<string, unknown>;
    if (
      typeof nombre !== "string" ||
      nombre.trim() === "" ||
      // biome-ignore lint/plugin/vf-01: typeof revisa el tipo del dato leído, no decide por país
      typeof pais !== "string" ||
      !/^[A-Z]{2}$/.test(pais) ||
      typeof zona !== "string" ||
      !Intl.supportedValuesOf("timeZone").includes(zona)
    ) {
      throw new Error(
        `${RUTA}: cada corrida lleva «nombre», «pais» en dos mayúsculas y una «zona» que existe, como America/Lima.`,
      );
    }
    return { nombre, pais, zona };
  });
}

function ordenQueLeeLaZona(plataforma: Plataforma): string[] {
  if (plataforma === "android") return ["adb", "shell", "getprop", "persist.sys.timezone"];
  return ["sudo", "systemsetup", "-gettimezone"];
}

function ordenDeLaZona(plataforma: Plataforma, zona: string): string[] {
  if (plataforma === "android") {
    return ["adb", "shell", "service", "call", "alarm", "3", "s16", zona];
  }
  return ["sudo", "systemsetup", "-settimezone", zona];
}

/** Las órdenes de cada corrida, en orden. */
export function ordenes(
  plataforma: Plataforma,
  corridas: readonly Corrida[],
  { app, salida }: { readonly app: string; readonly salida: string },
): Paso[] {
  return corridas.map((corrida, i) => {
    const informe = `${salida}/${i + 1}.xml`;
    return {
      corrida,
      zona: ordenDeLaZona(plataforma, corrida.zona),
      comprobar: ordenQueLeeLaZona(plataforma),
      maestro: [
        "maestro",
        "test",
        `${app}/flujos`,
        "--format",
        "junit",
        "--output",
        informe,
        "--test-suite-name",
        corrida.nombre,
        "-e",
        `PAIS=${corrida.pais}`,
      ],
      informe,
    };
  });
}
