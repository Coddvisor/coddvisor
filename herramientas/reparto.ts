// El reparto de «pnpm verificar» entre varias máquinas de GitHub
// (.github/workflows/cimientos.yml). En su computadora nada cambia: «pnpm
// verificar» corre todo en una.
//
// Promete: ninguna máquina espera las pruebas de otra, y la huella de cada
// prueba sigue viendo los paquetes de los que depende (sinEsperas); cada tarea
// de pruebas y de punta a punta de cada paquete corre en exactamente una parte,
// salvo los paquetes de TROZOS y TROZOS_DE_E2E, que corren repartidos en todos
// sus trozos; un paquete que nadie nombra cae en «resto», y su punta a punta en
// «navegador»; lo que «verificar» corre antes de Turbo corre en «resto» y lo que
// corre después, al juntar; juntar() frena si una parte no dejó sus resultados;
// la memoria de Turbo de main solo se arma con la de todas las partes
// (sinMemoria), y no sirve más de VIGENCIA_H horas desde que se corrió todo.
// Asume: cada parte corre en su propia máquina, sobre el mismo commit.

/**
 * Los paquetes cuyas pruebas van en máquinas propias, y en cuántos trozos
 * (Vitest reparte sus archivos). Cuando uno crezca, suba su número; otro
 * paquete que pese se agrega aquí.
 */
export const TROZOS: Readonly<Record<string, number>> = {
  "@coddvisor/base": 2,
  "@coddvisor/servidor": 3,
};

/**
 * Los paquetes cuya punta a punta va en máquinas propias, y en cuántas
 * (Playwright reparte sus archivos). Su «e2e» corre con e2e-en-trozos.mjs, que
 * parte otra vez lo de cada máquina.
 */
export const TROZOS_DE_E2E: Readonly<Record<string, number>> = {
  "@coddvisor/talento": 2,
};

export interface Parte {
  /** Corto y único: con él sube sus archivos. */
  readonly id: string;
  /** Lo que se lee en GitHub. */
  readonly nombre: string;
  /** Lo que corre, en orden. */
  readonly ordenes: readonly string[];
}

const REPARTIDAS = ["tipos", "pruebas", "e2e"];
/** El turbo.json de las máquinas de GitHub, que reparto.mjs genera de turbo.json. */
export const TURBO_DE_REPARTO = ".turbo/turbo-de-reparto.json";
const CON_ESE = `--root-turbo-json=${TURBO_DE_REPARTO}`;
// Dentro de una máquina, las pruebas van de a una: juntas se quitan el procesador.
const DE_A_UNA = `${CON_ESE} --concurrency=1`;
// Vacía los .resultados/ antes de correr, como hace «verificar».
const VACIAR = "node herramientas/requerimientos.mjs --antes";

/**
 * turbo.json sin que las pruebas de un paquete esperen a las de otro. Esa
 * espera («^pruebas») está para que en una sola máquina no se quiten el
 * procesador; en GitHub cada parte tiene la suya, y esperar encadenaba todo.
 * «^tipos» se queda, o entra: por él la huella de una prueba ve los paquetes de
 * los que depende, y sin eso una solicitud repetiría un resultado viejo.
 */
export function sinEsperas(turboJson: string): string {
  const turbo = JSON.parse(turboJson) as { tasks: Record<string, { dependsOn?: string[] }> };
  for (const tarea of Object.values(turbo.tasks)) {
    if (!tarea.dependsOn?.includes("^pruebas")) continue;
    const otras = tarea.dependsOn.filter((dependencia) => dependencia !== "^pruebas");
    tarea.dependsOn = otras.includes("^tipos") ? otras : [...otras, "^tipos"];
  }
  return `${JSON.stringify(turbo, null, 2)}\n`;
}

/** Lo que «verificar» corre antes y después de su orden de Turbo. */
export function partirVerificar(verificar: string): { antes: string[]; despues: string[] } {
  const pasos = verificar.split("&&").map((paso) => paso.trim());
  const deTurbo = pasos.filter((paso) => paso.startsWith("turbo "));
  const [orden = ""] = deTurbo;
  if (deTurbo.length !== 1 || !orden.startsWith("turbo run ")) {
    throw new Error("reparto.ts espera una sola orden «turbo run …» en «verificar».");
  }
  const tareas = orden.slice("turbo run ".length).split(/\s+/);
  const distintas = [
    ...tareas.filter((tarea) => !REPARTIDAS.includes(tarea)),
    ...REPARTIDAS.filter((tarea) => !tareas.includes(tarea)),
  ];
  if (distintas.length > 0) {
    throw new Error(
      `«verificar» y reparto.ts no hablan de las mismas tareas de Turbo (${distintas.join(", ")}): diga en qué máquina va cada una.`,
    );
  }
  const donde = pasos.indexOf(orden);
  return { antes: pasos.slice(0, donde), despues: pasos.slice(donde + 1) };
}

/**
 * Las máquinas y lo que corre cada una. Sin «--only»: con él, Turbo saca de la
 * huella de una tarea los paquetes de los que depende, y una solicitud
 * repetiría un resultado de antes del cambio.
 */
export function partes(verificar: string, trozos = TROZOS, deE2e = TROZOS_DE_E2E): Parte[] {
  const { antes } = partirVerificar(verificar);
  const corto = (paquete: string) => paquete.split("/").pop() ?? paquete;
  const sin = (repartidos: Readonly<Record<string, number>>) =>
    Object.keys(repartidos)
      .map((paquete) => ` '--filter=!${paquete}'`)
      .join("");
  const enTrozos = (
    tarea: string,
    repartidos: Readonly<Record<string, number>>,
    comoSeLlama: (paquete: string) => { id: string; nombre: string },
  ): Parte[] =>
    Object.entries(repartidos).flatMap(([paquete, de]) => {
      const { id, nombre } = comoSeLlama(corto(paquete));
      return Array.from({ length: de }, (_, i) => ({
        id: `${id}-${i + 1}`,
        nombre: `${nombre}, trozo ${i + 1} de ${de}`,
        ordenes: [
          VACIAR,
          `turbo run ${tarea} ${DE_A_UNA} --filter=${paquete} -- --shard=${i + 1}/${de}`,
        ],
      }));
    });
  return [
    {
      id: "resto",
      nombre: "formato, tipos y lo demás",
      ordenes: [
        ...antes,
        `turbo run tipos ${CON_ESE}`,
        `turbo run pruebas ${DE_A_UNA}${sin(trozos)}`,
      ],
    },
    {
      id: "navegador",
      nombre: "punta a punta en Chromium",
      ordenes: [VACIAR, `turbo run e2e ${DE_A_UNA}${sin(deE2e)}`],
    },
    // «navegador-…»: por ese nombre, el flujo les instala Chromium.
    ...enTrozos("e2e", deE2e, (paquete) => ({
      id: `navegador-${paquete}`,
      nombre: `${paquete} en Chromium`,
    })),
    ...enTrozos("pruebas", trozos, (paquete) => ({ id: paquete, nombre: paquete })),
  ];
}

/**
 * Una orden de Turbo que solo pregunta qué correría y qué hay en la memoria.
 * Lo que va después de «--» entra en la huella: se deja como está.
 */
export function enSeco(orden: string): string {
  const [turbo = "", ...paraLaTarea] = orden.split(" -- ");
  return [`${turbo} --dry=json`, ...paraLaTarea].join(" -- ");
}

/** El nombre con que cada parte sube su trozo de la memoria de Turbo. */
export const MEMORIA_DE_PARTE = "memoria-de-turbo-de-parte-";

/** Las partes que no dejaron su memoria de Turbo, según las carpetas que se bajaron. */
export function sinMemoria(carpetas: readonly string[], todas: readonly Parte[]): string[] {
  return todas
    .map((parte) => parte.id)
    .filter((id) => !carpetas.includes(`${MEMORIA_DE_PARTE}${id}`));
}

/** En la memoria, el archivo que dice cuándo nació (segundos desde 1970). */
export const NACIO = "nacio";

/**
 * Cuánto sirve una memoria desde la corrida que lo corrió todo. Main la hereda
 * de una unión a otra, así que lo que Turbo no ve (la fecha de hoy, otra versión
 * de PostgreSQL en Docker) solo se comprueba en esa corrida: la diaria
 * (cimientos.yml, «schedule»). Un poco más de un día, por si GitHub la arranca
 * tarde. Si no llegó a correr, la unión siguiente no encuentra memoria, corre
 * todo y deja una nueva.
 */
export const VIGENCIA_H = 26;

/** Cuándo nació una memoria, o null si no se entiende. */
export function nacimiento(texto: string | undefined): number | null {
  const limpio = texto?.trim() ?? "";
  return /^\d+$/.test(limpio) ? Number(limpio) : null;
}

/** Si una memoria todavía sirve. Ante la duda (sin fecha, o del futuro), no. */
export function vigente(texto: string | undefined, ahora: number): boolean {
  const nacio = nacimiento(texto);
  // Una hora de margen: los relojes de dos máquinas no son iguales.
  if (nacio === null || nacio > ahora + 3600) return false;
  return ahora - nacio < VIGENCIA_H * 3600;
}

export interface Hoja {
  /** El id de la parte que la dejó. */
  readonly parte: string;
  /** Desde la raíz del repositorio: paquetes/base/.resultados/paquetes-base.json. */
  readonly ruta: string;
  readonly texto: string;
}

function pruebasDe(hoja: Hoja): unknown[] {
  const datos = JSON.parse(hoja.texto) as { pruebas?: unknown };
  if (!Array.isArray(datos.pruebas)) {
    throw new Error(`${hoja.parte}: ${hoja.ruta} no trae su lista de «pruebas».`);
  }
  return datos.pruebas;
}

/** La tarea y el paquete de una parte que es un trozo («e2e @coddvisor/talento»), o null. */
function trozoDe(parte: Parte): string | null {
  const orden = parte.ordenes.find((o) => o.includes("--shard="));
  const [, tarea, paquete] = orden?.match(/^turbo run (\S+) .*--filter=(\S+)/) ?? [];
  return tarea && paquete ? `${tarea} ${paquete}` : null;
}

/**
 * Las hojas de resultados de todas las máquinas, como las habría dejado una
 * sola: por cada ruta, una hoja, con las pruebas de cada trozo seguidas.
 */
export function juntar(hojas: readonly Hoja[], todas: readonly Parte[]): Map<string, string> {
  const porId = new Map(todas.map((parte) => [parte.id, parte]));
  const ajena = hojas.find((hoja) => !porId.has(hoja.parte));
  if (ajena)
    throw new Error(`Hay resultados de «${ajena.parte}», que no es una parte del reparto.`);

  const porRuta = new Map<string, Hoja[]>();
  for (const hoja of hojas) porRuta.set(hoja.ruta, [...(porRuta.get(hoja.ruta) ?? []), hoja]);

  // Una parte sin ninguna hoja no corrió, o no subió lo suyo.
  for (const parte of todas) {
    const suyas = hojas.filter((hoja) => hoja.parte === parte.id);
    if (suyas.length === 0) throw new Error(`La parte «${parte.id}» no dejó sus resultados.`);
  }

  const juntas = new Map<string, string>();
  for (const [ruta, deLaRuta] of porRuta) {
    const quienes = deLaRuta.map((hoja) => hoja.parte);
    const [primera = ""] = quienes;
    const trozo = trozoDe(porId.get(primera) as Parte);
    const debidas = trozo
      ? todas.filter((parte) => trozoDe(parte) === trozo).map((parte) => parte.id)
      : [primera];
    const faltan = debidas.filter((id) => !quienes.includes(id));
    const sobran = quienes.filter((id) => !debidas.includes(id));
    if (faltan.length > 0 || sobran.length > 0) {
      throw new Error(
        `${ruta}: faltan los resultados de «${faltan.join(", ") || "ninguna"}» y sobran los de «${sobran.join(", ") || "ninguna"}».`,
      );
    }
    const enOrden = debidas.flatMap((id) => deLaRuta.filter((hoja) => hoja.parte === id));
    juntas.set(ruta, `${JSON.stringify({ pruebas: enOrden.flatMap(pruebasDe) }, null, 2)}\n`);
  }
  return juntas;
}
