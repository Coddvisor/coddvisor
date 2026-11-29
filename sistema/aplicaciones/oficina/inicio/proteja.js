// @ts-check
// Lo que decide el inicio sobre «Proteja su negocio»: si toca mostrarlo ahora, y
// cómo se conecta con la página. Como entrar/rubros.js, no toca la página ni el
// navegador por su cuenta: recibe lo que dijo el servicio, la hora en que se tocó
// «Más tarde», la de ahora y las piezas de la página, para que las pruebas la
// puedan llamar sin navegador.
//
// Nada fijo: a quién se le recuerda y cada cuántos días lo dice el servicio, que
// lo lee de su catálogo en la base (identidad.recordatorio_de_app, por rol).

/**
 * Lo que manda el servicio con el inicio: si se recuerda, cada cuántos días y la
 * membresía con que la página guarda la hora de «Más tarde».
 * @typedef {{ recordar: boolean, cadaDias: number | null, membresia: string }} Proteccion
 */

/** Un día, en milisegundos: una constante del calendario, no un dato. */
export const MS_POR_DIA = 24 * 60 * 60 * 1000;

/**
 * La protección que mandó el servicio, si tiene la forma esperada. Un servicio
 * de antes no la manda: entonces no se recuerda nada.
 * @param {unknown} valor
 * @returns {Proteccion | null}
 */
export function proteccionDe(valor) {
  if (typeof valor !== "object" || valor === null) return null;
  const { recordar, cadaDias, membresia } = /** @type {Record<string, unknown>} */ (valor);
  if (typeof recordar !== "boolean" || typeof membresia !== "string" || membresia === "") return null;
  if (cadaDias !== null && (typeof cadaDias !== "number" || !Number.isInteger(cadaDias) || cadaDias < 1)) return null;
  return { recordar, cadaDias, membresia };
}

/**
 * Si toca mostrar el recordatorio: el servicio dice que se recuerda, y nunca se
 * tocó «Más tarde» o ya pasaron los días que manda el servicio.
 * @param {Proteccion | null} proteccion
 * @param {number | null} masTardeEn la hora de «Más tarde», en milisegundos, o null
 * @param {number} ahora en milisegundos
 */
export function tocaRecordar(proteccion, masTardeEn, ahora) {
  if (proteccion === null || !proteccion.recordar || proteccion.cadaDias === null) return false;
  return masTardeEn === null || ahora - masTardeEn >= proteccion.cadaDias * MS_POR_DIA;
}

/**
 * Las piezas de la página y del navegador que usa «Proteja su negocio». En la
 * página son los elementos de inicio/index.html y la memoria del navegador; en
 * las pruebas, objetos que hacen de ellos. (El hidden de un elemento también
 * acepta un texto, «until-found»: aquí solo se pone verdadero o falso.)
 * @typedef {{
 *   aviso: { hidden: boolean | string },
 *   proteger: { href: string },
 *   masTarde: { addEventListener: (tipo: "click", alTocar: () => void) => void },
 *   destino: string,
 *   leer: (membresia: string) => number | null,
 *   guardar: (membresia: string, cuando: number) => void,
 *   ahora: () => number,
 *   despues: () => void,
 * }} PiezasDeProteja
 */

/** Dónde se guarda la hora de «Más tarde» en la memoria del navegador: más la membresía. */
export const DONDE_SE_GUARDA = "coddvisor.proteja.";

/**
 * Lo que usa de la memoria del navegador: lo mismo que tiene window.localStorage.
 * @typedef {{ getItem: (clave: string) => string | null, setItem: (clave: string, valor: string) => void }} Memoria
 */

/**
 * Leer y guardar la hora de «Más tarde» en la memoria del navegador, con la
 * membresía (una persona en un negocio): así no se la salta otra persona que use
 * el mismo navegador. `memoria` es una función porque en el navegador hasta pedir
 * la memoria puede fallar (modo privado, o un navegador que la bloquea): entonces
 * no hay «Más tarde» guardado y el aviso vuelve a aparecer la próxima vez.
 * @param {() => Memoria} memoria
 * @returns {Pick<PiezasDeProteja, "leer" | "guardar">}
 */
export function masTardeEnLaMemoria(memoria) {
  return {
    leer(membresia) {
      try {
        const guardado = Number(memoria().getItem(DONDE_SE_GUARDA + membresia));
        return Number.isFinite(guardado) && guardado > 0 ? guardado : null;
      } catch {
        return null;
      }
    },
    guardar(membresia, cuando) {
      try {
        memoria().setItem(DONDE_SE_GUARDA + membresia, String(cuando));
      } catch {
        // Sin dónde guardar, se sigue: el aviso volverá la próxima vez.
      }
    },
  };
}

/**
 * Conecta «Proteja su negocio» con la página: si toca recordar, muestra el aviso
 * y hace que «Protegerlo ahora» lleve a `destino`; al tocar «Más tarde», guarda
 * la hora con la membresía, esconde el aviso y llama a `despues` (la página
 * devuelve el foco al nombre del negocio). Si no toca, no cambia nada: el aviso
 * nace escondido.
 * @param {Proteccion | null} proteccion lo que mandó el servicio, ya revisado con proteccionDe
 * @param {PiezasDeProteja} piezas
 * @returns {boolean} si mostró el aviso
 */
export function conectarProteja(proteccion, piezas) {
  if (proteccion === null || !tocaRecordar(proteccion, piezas.leer(proteccion.membresia), piezas.ahora())) return false;
  const { membresia } = proteccion;
  piezas.proteger.href = piezas.destino;
  piezas.masTarde.addEventListener("click", () => {
    piezas.guardar(membresia, piezas.ahora());
    piezas.aviso.hidden = true;
    piezas.despues();
  });
  piezas.aviso.hidden = false;
  return true;
}
