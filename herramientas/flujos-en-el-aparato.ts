// Las órdenes de las tres corridas de los flujos de la app, iguales en Android
// y en el iPhone («La app arranca», decisiones 7 y 8): el Perú en la zona de
// Lima, Chile, y el Perú con el aparato en otra zona. Las corridas son datos,
// en herramientas/corridas-de-flujos.json; Chile vive solo ahí y en las pruebas.
//
// Promete: por cada corrida, la orden que pone la zona horaria del aparato y la
// de Maestro, que deja su informe JUnit con el nombre de la corrida
// (--test-suite-name) y le pasa el país a los flujos (-e PAIS=..). Asume: los
// flujos viven en <app>/flujos, y el aparato ya está arrancado con la app
// instalada. En el iPhone, la zona se le pone solo al simulador (la variable TZ,
// que toda app lee al abrir): la Mac no cambia, y las tres corren en la
// computadora de quien trabaja.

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
  /** La orden que pone la zona. */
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

/** El simulador que esté abierto, cuando nadie dice cuál. */
const EL_ABIERTO = "booted";

function enElSimulador(simulador: string, ...orden: string[]): string[] {
  return ["xcrun", "simctl", "spawn", simulador, ...orden];
}

/** ¿Lo que respondió la orden que lee la zona es la zona pedida? */
export function esLaZona(leida: string, zona: string): boolean {
  return leida.trim() === zona;
}

/** Cuántas veces se lee la zona, con una espera entre una lectura y la siguiente. */
const LECTURAS_DE_LA_ZONA = 30;

/**
 * La zona en la que quedó el aparato después de ponérsela, sin el salto de
 * línea. Ponerla puede terminar antes de que el aparato la muestre: se vuelve a
 * leer hasta que sea la pedida o se acaben las lecturas. Devuelve la última
 * lectura, sea o no la pedida.
 */
export function zonaQueQuedo(
  zona: string,
  leer: () => string,
  esperar: () => void,
  lecturas: number = LECTURAS_DE_LA_ZONA,
): string {
  let leida = "";
  for (let i = 0; i < lecturas; i++) {
    if (i > 0) esperar();
    leida = leer().trim();
    if (esLaZona(leida, zona)) break;
  }
  return leida;
}

/**
 * Cuánto espera Maestro a su controlador del iPhone, en milisegundos. De
 * fábrica espera 120 segundos. En la Mac de GitHub, la primera vez tarda más, y
 * la primera corrida no llegaba a empezar («iOS driver not ready in time»).
 */
const ESPERA_DEL_CONTROLADOR_DEL_IPHONE = "300000";

/**
 * Lo que se le suma al entorno de Maestro. Lo que ya venga puesto se respeta:
 * quien lo corre puede pedir otra espera.
 */
export function entornoDeMaestro(
  plataforma: Plataforma,
  entorno: Readonly<Record<string, string | undefined>>,
): Record<string, string> {
  if (plataforma !== "ios" || entorno.MAESTRO_DRIVER_STARTUP_TIMEOUT !== undefined) return {};
  return { MAESTRO_DRIVER_STARTUP_TIMEOUT: ESPERA_DEL_CONTROLADOR_DEL_IPHONE };
}

/**
 * Deja respondida la pregunta «¿Abrir en "Coddvisor"?», que el iPhone hace la
 * primera vez que alguien abre un enlace de la app y que taparía la pantalla. Si
 * un iOS nuevo guarda la respuesta en otro lado, la pregunta vuelve a salir y
 * los flujos fallan: no pasa callado.
 */
export function permisoDelEnlace(simulador: string): string[] {
  return enElSimulador(
    simulador,
    "defaults",
    "write",
    "com.apple.launchservices.schemeapproval",
    "com.apple.CoreSimulator.CoreSimulatorBridge-->coddvisor",
    "com.coddvisor.app",
  );
}

/** Le quita la zona al simulador: vuelve a usar la de la Mac. */
export function quitarLaZona(simulador: string): string[] {
  return enElSimulador(simulador, "launchctl", "unsetenv", "TZ");
}

/** Las órdenes de cada corrida, en orden. */
export function ordenes(
  plataforma: Plataforma,
  corridas: readonly Corrida[],
  {
    app,
    salida,
    simulador = EL_ABIERTO,
  }: { readonly app: string; readonly salida: string; readonly simulador?: string },
): Paso[] {
  const ios = plataforma === "ios";
  return corridas.map((corrida, i) => {
    const informe = `${salida}/${i + 1}.xml`;
    return {
      corrida,
      zona: ios
        ? enElSimulador(simulador, "launchctl", "setenv", "TZ", corrida.zona)
        : ["adb", "shell", "service", "call", "alarm", "3", "s16", corrida.zona],
      comprobar: ios
        ? enElSimulador(simulador, "launchctl", "getenv", "TZ")
        : ["adb", "shell", "getprop", "persist.sys.timezone"],
      maestro: [
        "maestro",
        ...(ios && simulador !== EL_ABIERTO ? ["--udid", simulador] : []),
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
