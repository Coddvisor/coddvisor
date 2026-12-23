// Las órdenes de las tres corridas de los flujos de la app, iguales en Android
// y en el iPhone («La app arranca», decisiones 7 y 8): el Perú en la zona de
// Lima, Chile, y el Perú con el aparato en otra zona. Las corridas son datos,
// en herramientas/corridas-de-flujos.json; Chile vive solo ahí y en las pruebas.
//
// Promete: por cada corrida, la orden que pone la zona horaria del aparato y la
// de Maestro, que deja su informe JUnit con el nombre de la corrida
// (--test-suite-name) y le pasa el país a los flujos (-e PAIS=..). Asume: los
// flujos viven en <app>/flujos. En el iPhone, el simulador toma la zona de la
// Mac al arrancar (por confirmar en T31). Por eso, en GitHub, cada corrida le
// cambia la zona a la Mac; en la computadora de quien trabaja no se toca: corren
// solo las corridas de su zona, y las demás quedan para GitHub.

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
  /** La orden que pone la zona. Vacía cuando la zona no se toca. */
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
  // Sin «sudo»: /etc/localtime apunta a la zona de la Mac, como
  // /var/db/timezone/zoneinfo/America/Lima.
  return ["readlink", "/etc/localtime"];
}

/**
 * ¿Lo que respondió la orden que lee la zona es la zona pedida? Una Mac
 * responde su ruta (/var/db/timezone/zoneinfo/America/Lima) y un Android, el
 * nombre solo.
 */
export function esLaZona(leida: string, zona: string): boolean {
  const limpia = leida.trim();
  return limpia === zona || limpia.endsWith(`/${zona}`);
}

/** Cuántas veces se lee la zona, con una espera entre una lectura y la siguiente. */
const LECTURAS_DE_LA_ZONA = 30;

/**
 * La zona en la que quedó el aparato después de ponérsela, sin el salto de
 * línea. En la Mac de GitHub, «systemsetup» termina antes de que
 * /etc/localtime cambie: se vuelve a leer hasta que sea la pedida o se acaben
 * las lecturas. Devuelve la última lectura, sea o no la pedida.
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
 * En la computadora de quien trabaja: las corridas de la zona de la Mac, que
 * corren sin tocarla, y las que quedan para GitHub. `zonaLeida` es lo que
 * responde la orden que lee la zona.
 */
export function corridasDeAqui(
  corridas: readonly Corrida[],
  zonaLeida: string,
): { readonly corren: Corrida[]; readonly quedan: Corrida[] } {
  const deAqui = (corrida: Corrida) => esLaZona(zonaLeida, corrida.zona);
  return {
    corren: corridas.filter(deAqui),
    quedan: corridas.filter((corrida) => !deAqui(corrida)),
  };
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
  {
    app,
    salida,
    sinCambiarLaZona = false,
  }: { readonly app: string; readonly salida: string; readonly sinCambiarLaZona?: boolean },
): Paso[] {
  return corridas.map((corrida, i) => {
    const informe = `${salida}/${i + 1}.xml`;
    return {
      corrida,
      zona: sinCambiarLaZona ? [] : ordenDeLaZona(plataforma, corrida.zona),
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
