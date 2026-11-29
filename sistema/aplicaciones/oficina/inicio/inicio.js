// @ts-check
// El inicio provisional del negocio elegido: su nombre, el rol con que entra la
// persona y «Salir». El servicio abre el negocio con el portero en este pedido;
// si la sesión no tiene los dos pasos y hacen falta (un rol que los pide, como el
// del contador, o una cuenta que ya tiene su app), se va al segundo paso y se
// vuelve aquí. El dueño entra sin la app de códigos (decisión 8 ter de
// identidad): a quien entró sin ella, el inicio le recuerda «Proteja su negocio».
// El resto del sistema llega después.
//
// «Más tarde» guarda su hora en este navegador, con la membresía (una persona en
// un negocio): así no se la salta otra persona que use el mismo navegador. Cada
// cuántos días vuelve a aparecer lo dice el servicio, que lo lee de su catálogo.
// Sin dónde guardar (modo privado), el aviso vuelve a aparecer la próxima vez.

import { arrancar, avisar, avisarFallo, hayTexto, irA, PAGINAS, pedir, salir, texto, volverAEntrar } from "../comun/oficina.js";
import { conectarProteja, proteccionDe } from "./proteja.js";

/** Dónde se guarda la hora de «Más tarde»: más la membresía. */
const DONDE_SE_GUARDA = "coddvisor.proteja.";

/**
 * @typedef {{ codigo: string, nombre: string }} Rol
 */

/**
 * El nombre del rol en el catálogo de textos; si todavía no está, el de la base.
 * @param {Rol} rol
 */
function nombreDelRol(rol) {
  const clave = `rol.${rol.codigo}`;
  return hayTexto(clave) ? texto(clave) : rol.nombre;
}

/**
 * Cuándo tocó «Más tarde» esta membresía, en milisegundos, o null.
 * @param {string} membresia
 * @returns {number | null}
 */
function masTardeEn(membresia) {
  try {
    const guardado = Number(window.localStorage.getItem(DONDE_SE_GUARDA + membresia));
    return Number.isFinite(guardado) && guardado > 0 ? guardado : null;
  } catch {
    // Sin dónde guardar, no hay «Más tarde» guardado.
    return null;
  }
}

/**
 * @param {string} membresia
 * @param {number} cuando en milisegundos
 */
function guardarMasTarde(membresia, cuando) {
  try {
    window.localStorage.setItem(DONDE_SE_GUARDA + membresia, String(cuando));
  } catch {
    // Igual que arriba: sin guardar, se sigue.
  }
}

arrancar(async () => {
  const botonSalir = /** @type {HTMLButtonElement} */ (document.getElementById("salir"));
  botonSalir.addEventListener("click", () => {
    void salir();
  });

  const negocio = new URLSearchParams(window.location.search).get("negocio");
  if (negocio === null || negocio === "") {
    irA(PAGINAS.negocios);
    return;
  }

  const r = await pedir(`/api/negocio?${new URLSearchParams({ id: negocio }).toString()}`);
  if (r.estado === 401) {
    volverAEntrar();
    return;
  }
  if (r.datos["error"] === "faltan_dos_pasos") {
    irA(PAGINAS.segundoPaso, { negocio });
    return;
  }
  if (r.datos["error"] === "sin_acceso") {
    avisar("inicio.error.sin-acceso");
    return;
  }
  if (r.estado !== 200) {
    avisarFallo(r);
    return;
  }

  const datos = /** @type {{ negocio: { nombre: string }, roles: Rol[], proteccion?: unknown }} */ (/** @type {unknown} */ (r.datos));
  const nombre = datos.negocio.nombre;
  document.title = texto("inicio.titulo-de-la-pagina", { negocio: nombre });
  const titulo = /** @type {HTMLElement} */ (document.getElementById("nombre"));
  titulo.textContent = nombre;
  // La lista de roles la escribe el formateador del idioma: «Dueño y Contador».
  const roles = new Intl.ListFormat(document.documentElement.lang, { type: "conjunction" }).format(datos.roles.map(nombreDelRol));
  /** @type {HTMLElement} */ (document.getElementById("rol")).textContent = texto("inicio.rol", { roles });

  // «Proteja su negocio»: lo decide y lo conecta inicio/proteja.js. «Protegerlo
  // ahora» inscribe la app y vuelve a este negocio.
  conectarProteja(proteccionDe(datos.proteccion), {
    aviso: /** @type {HTMLElement} */ (document.getElementById("proteja")),
    proteger: /** @type {HTMLAnchorElement} */ (document.getElementById("proteger")),
    masTarde: /** @type {HTMLButtonElement} */ (document.getElementById("mas-tarde")),
    destino: `${PAGINAS.appDeCodigos}?${new URLSearchParams({ negocio }).toString()}`,
    leer: masTardeEn,
    guardar: guardarMasTarde,
    ahora: Date.now,
    // El botón desaparece: el foco vuelve al nombre del negocio, para no perderse.
    despues: () => {
      titulo.focus();
    },
  });
  /** @type {HTMLElement} */ (document.getElementById("negocio")).hidden = false;
});
