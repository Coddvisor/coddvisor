// Lo que la prueba cuenta mientras alguien escribe: cuántas veces se vuelve a
// dibujar cada parte y cuánto tarda cada tecla. Es el mismo código en el
// navegador y en el teléfono. No usa nada de React: los controles de cada lado
// le avisan.
//
// La demora de una tecla va desde que JavaScript recibe el cambio hasta que
// React termina de dibujar el campo con la letra nueva (su efecto de diseño,
// que corre al terminar de dibujar). No incluye lo que tarda el aparato en
// pintar la pantalla ni lo que tardó el teclado en avisarle a JavaScript.
//
// React puede juntar varias teclas seguidas en un solo dibujo (pasa en el
// teléfono cuando llegan muy juntas): todas las que esperaban quedan dibujadas
// en ese momento, cada una con su propia demora.

const reloj = (): number => globalThis.performance.now();

const dibujos = new Map<string, number>();
const demoras: number[] = [];
const manejadores: number[] = [];
const esperas: number[] = [];
/** Las teclas que JavaScript ya recibió y React todavía no dibujó. */
let esperando: number[] = [];
let ultimoCampo: string | null = null;
let ultimaLlegada = 0;
let teclas = 0;
let cargaMs = 0;

/** Un componente se dibujó: el formulario («formulario») o un campo («campo:ruc»). */
export function contarDibujo(nombre: string): void {
  dibujos.set(nombre, (dibujos.get(nombre) ?? 0) + 1);
}

/**
 * JavaScript recibió una tecla de un campo de texto. `horaDelEvento` es la
 * hora que trae el evento, si la trae y es del mismo reloj.
 */
export function llegoUnaTecla(campo: string, horaDelEvento?: number): void {
  // Otro campo: lo que esperaba del anterior ya no se va a dibujar.
  if (campo !== ultimoCampo) esperando = [];
  const llego = reloj();
  if (typeof horaDelEvento === "number" && horaDelEvento > 0 && horaDelEvento <= llego) {
    esperas.push(llego - horaDelEvento);
  }
  ultimoCampo = campo;
  ultimaLlegada = llego;
  teclas += 1;
  esperando.push(llego);
}

/** Terminó el manejador del cambio (todavía sin dibujar). */
export function terminoElManejador(): void {
  manejadores.push(reloj() - ultimaLlegada);
}

/** React terminó de dibujar un campo de texto. */
export function seDibujo(campo: string): void {
  if (campo !== ultimoCampo || esperando.length === 0) return;
  const ahora = reloj();
  for (const llego of esperando) demoras.push(ahora - llego);
  esperando = [];
}

/** Los milisegundos de trabajo de más por tecla, para imitar un aparato lento. */
export function ponerCarga(ms: number): void {
  cargaMs = ms;
}

/** Ocupa a JavaScript lo que diga la carga. */
export function gastarCarga(): void {
  if (cargaMs <= 0) return;
  const fin = reloj() + cargaMs;
  while (reloj() < fin) {
    // Trabajo de mentira: solo ocupa el hilo.
  }
}

export interface Resumen {
  readonly cuantas: number;
  readonly mediana: number;
  readonly p95: number;
  readonly maximo: number;
}

function redondear(ms: number): number {
  return Math.round(ms * 1000) / 1000;
}

function resumir(valores: readonly number[]): Resumen {
  if (valores.length === 0) return { cuantas: 0, mediana: 0, p95: 0, maximo: 0 };
  const orden = [...valores].sort((a, b) => a - b);
  // Por el rango más cercano: de 20 muestras, la mediana es la 10.ª y el p95 la 19.ª.
  const en = (parte: number) => orden[Math.max(0, Math.ceil(parte * orden.length) - 1)] ?? 0;
  return {
    cuantas: orden.length,
    mediana: redondear(en(0.5)),
    p95: redondear(en(0.95)),
    maximo: redondear(orden[orden.length - 1] ?? 0),
  };
}

export interface Medicion {
  /** Cuántos cambios de texto recibió JavaScript desde el último reinicio. */
  readonly teclas: number;
  /** El último campo de texto donde se escribió. */
  readonly campo: string | null;
  /** Cuántas veces se dibujó cada parte desde el último reinicio. */
  readonly dibujos: Readonly<Record<string, number>>;
  /** Milisegundos desde que JavaScript recibe la tecla hasta que el campo queda dibujado. */
  readonly demora: Resumen;
  /** Milisegundos dentro del manejador del cambio, sin el dibujo. */
  readonly manejador: Resumen;
  /** Milisegundos entre la hora del evento y su llegada a JavaScript, si el evento la trae. */
  readonly espera: Resumen;
  /** Teclas que todavía no volvieron a dibujar su campo. */
  readonly sinDibujar: number;
  readonly cargaMs: number;
}

export function leerMedicion(): Medicion {
  return {
    teclas,
    campo: ultimoCampo,
    dibujos: Object.fromEntries([...dibujos].sort(([a], [b]) => a.localeCompare(b))),
    demora: resumir(demoras),
    manejador: resumir(manejadores),
    espera: resumir(esperas),
    sinDibujar: esperando.length,
    cargaMs,
  };
}

export function reiniciarMedicion(): void {
  dibujos.clear();
  demoras.length = 0;
  manejadores.length = 0;
  esperas.length = 0;
  esperando = [];
  ultimoCampo = null;
  ultimaLlegada = 0;
  teclas = 0;
}

/** Lo medido en pocas letras, para que quepa en un renglón de la pantalla del teléfono. */
export function leerMedicionCorta(): string {
  const m = leerMedicion();
  const delCampo = m.campo === null ? 0 : (m.dibujos[`campo:${m.campo}`] ?? 0);
  const deLosCampos = Object.entries(m.dibujos)
    .filter(([nombre]) => nombre.startsWith("campo:"))
    .reduce((suma, [, veces]) => suma + veces, 0);
  const lista = (r: Resumen) => [r.cuantas, r.mediana, r.p95, r.maximo];
  return JSON.stringify({
    teclas: m.teclas,
    formulario: m.dibujos.formulario ?? 0,
    campo: delCampo,
    otros: deLosCampos - delCampo,
    sinDibujar: m.sinDibujar,
    // Cada lista: cuántas, mediana, p95 y máximo, en milisegundos.
    demora: lista(m.demora),
    manejador: lista(m.manejador),
    espera: lista(m.espera),
  });
}
