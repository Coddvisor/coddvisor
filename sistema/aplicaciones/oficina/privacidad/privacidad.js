// @ts-check
// El aviso de privacidad del sistema. Todo su texto sale del catálogo (las
// claves privacidad.*) y lo pone iniciarPagina. Aquí solo se escriben tres
// cosas que salen de un dato o de dónde se llegó:
//   - la fecha de la versión (privacidad.version: AAAA-MM-DD, con «.2» si cambió
//     más de una vez ese día), escrita por el formateador del idioma (EX-19);
//   - el enlace del correo del equipo, que es el mismo texto que se lee;
//   - «Volver»: si se llegó desde otra pantalla de Coddvisor, vuelve a ella. Si
//     no, lleva a la página de espera (pronto/), que es la portada del panel
//     mientras se prepara la nueva entrada.

import { arrancar, texto } from "../comun/oficina.js";

/** La fecha de la versión, sin el «.2» de los cambios del mismo día. En UTC: es un día, no una hora. */
function fechaDeLaVersion() {
  const [anio = 0, mes = 1, dia = 1] = texto("privacidad.version").slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia));
}

/** Si se llegó desde una pantalla de Coddvisor: la dirección de antes es de este mismo origen. */
function vieneDeCoddvisor() {
  try {
    return document.referrer !== "" && new URL(document.referrer).origin === window.location.origin && window.history.length > 1;
  } catch {
    return false;
  }
}

arrancar(async () => {
  // Día, mes y año en números («29/11/2026»): el aviso se lee otro día (EX-19).
  const fecha = new Intl.DateTimeFormat(document.documentElement.lang, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(fechaDeLaVersion());
  /** @type {HTMLElement} */ (document.getElementById("vigente")).textContent = texto("privacidad.vigente", { fecha });
  /** @type {HTMLAnchorElement} */ (document.getElementById("correo")).href = `mailto:${texto("privacidad.correo")}`;
  if (vieneDeCoddvisor()) {
    /** @type {HTMLAnchorElement} */ (document.getElementById("volver")).addEventListener("click", (evento) => {
      evento.preventDefault();
      window.history.back();
    });
  }
  await Promise.resolve();
});
