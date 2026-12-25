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

/**
 * El código del único simulador abierto, de lo que responde «xcrun simctl list
 * devices booted -j». Con ninguno o con más de uno se detiene: la zona iría a
 * uno y Maestro podría usar otro.
 */
export function simuladorAbierto(lista: string): string {
  const { devices } = JSON.parse(lista) as {
    devices: Record<string, readonly { readonly udid: string; readonly name: string }[]>;
  };
  const abiertos = Object.values(devices).flat();
  const [uno] = abiertos;
  if (uno === undefined) {
    throw new Error("No hay un simulador de iPhone abierto: abra uno con la app instalada.");
  }
  if (abiertos.length > 1) {
    throw new Error(
      `Hay ${abiertos.length} simuladores abiertos. Diga cuál con SIMULADOR=<código>:\n${abiertos
        .map(({ udid, name }) => `  ${udid}  ${name}`)
        .join("\n")}`,
    );
  }
  return uno.udid;
}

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
    simulador = "",
  }: {
    readonly app: string;
    readonly salida: string;
    /** El código del simulador, solo en el iPhone. */
    readonly simulador?: string;
  },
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
        ...(ios ? ["--udid", simulador] : []),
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

/** Lo que el programa le pide a la computadora y al aparato. */
export interface Aparato {
  /** Corre una orden a la vista. Verdadero si terminó bien. */
  readonly correr: (orden: readonly string[], entorno?: Record<string, string>) => boolean;
  /** Lo que responde una orden. */
  readonly leer: (orden: readonly string[]) => string;
  readonly esperar: () => void;
  /** El informe JUnit de una corrida, o null si Maestro no lo dejó. */
  readonly leerInforme: (ruta: string) => string | null;
  readonly decir: (texto: string) => void;
}

/**
 * Corre todas las corridas aunque una falle, para que el informe las vea todas.
 * Una corrida pasa si el aparato quedó en su zona, Maestro terminó bien y su
 * informe trae flujos: que Maestro diga que sí no alcanza. La zona se lee del
 * aparato y no de la app: los flujos no la notan, porque revisan justamente que
 * «Hoy» y «Ayer» no cambien con ella.
 */
export function correrLasCorridas({
  plataforma,
  corridas,
  app,
  salida,
  simulador = "",
  entorno,
  aparato,
}: {
  readonly plataforma: Plataforma;
  readonly corridas: readonly Corrida[];
  readonly app: string;
  readonly salida: string;
  readonly simulador?: string;
  readonly entorno: Readonly<Record<string, string | undefined>>;
  readonly aparato: Aparato;
}): { readonly pasaron: boolean; readonly informes: string[] } {
  const { correr, leer, esperar, leerInforme, decir } = aparato;
  const informes: string[] = [];
  let pasaron = true;
  if (plataforma === "ios") correr(permisoDelEnlace(simulador));
  for (const paso of ordenes(plataforma, corridas, { app, salida, simulador })) {
    const { nombre, pais, zona } = paso.corrida;
    decir(`\n== ${nombre} (${pais}, ${zona})`);
    // Poner la zona termina bien aunque no cambie: se lee la que quedó.
    correr(paso.zona);
    const leida = zonaQueQuedo(zona, () => leer(paso.comprobar), esperar);
    if (!esLaZona(leida, zona)) {
      decir(`El aparato quedó en «${leida}», no en ${zona}: la corrida no vale.`);
      pasaron = false;
      continue;
    }
    if (!correr(paso.maestro, entornoDeMaestro(plataforma, entorno))) pasaron = false;
    const informe = leerInforme(paso.informe);
    if (informe !== null) informes.push(paso.informe);
    if (informe === null || !/<testcase\b/.test(informe)) {
      decir(`${nombre}: Maestro no corrió ningún flujo, o no dejó su informe.`);
      pasaron = false;
    }
  }
  if (plataforma === "ios") correr(quitarLaZona(simulador));
  return { pasaron, informes };
}
