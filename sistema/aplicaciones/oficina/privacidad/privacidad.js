// @ts-check
// El aviso de privacidad del sistema. Todo su texto sale del catálogo (las
// claves privacidad.*) y lo pone iniciarPagina. Aquí solo se escriben dos
// cosas que salen de un dato: la fecha desde la que rige, que es la de su
// versión (privacidad.version: AAAA-MM-DD, con «.2» si cambió más de una vez
// ese día), escrita por el formateador del idioma de la página (EX-19); y el
// enlace del correo del equipo, que es el mismo texto que se lee.

import { arrancar, texto } from "../comun/oficina.js";

/** La fecha de la versión, sin el «.2» de los cambios del mismo día. En UTC: es un día, no una hora. */
function fechaDeLaVersion() {
  const [anio = 0, mes = 1, dia = 1] = texto("privacidad.version").slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia));
}

arrancar(async () => {
  const fecha = new Intl.DateTimeFormat(document.documentElement.lang, { dateStyle: "long", timeZone: "UTC" }).format(fechaDeLaVersion());
  /** @type {HTMLElement} */ (document.getElementById("vigente")).textContent = texto("privacidad.vigente", { fecha });
  /** @type {HTMLAnchorElement} */ (document.getElementById("correo")).href = `mailto:${texto("privacidad.correo")}`;
  await Promise.resolve();
});
