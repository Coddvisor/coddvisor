// @ts-check
// La página de espera de app.coddvisor.com, mientras se prepara la nueva entrada
// (arquitectura/propuestas/retirar-la-entrada-vieja.md). Todo su texto sale del
// catálogo (las claves pronto.*) y lo pone iniciarPagina. Aquí solo se escriben
// las dos direcciones que salen de un texto del catálogo, como hace el aviso de
// privacidad con su correo: la del sitio y la del correo del equipo. No llama a
// /api: el repartidor ya no la reenvía.

import { arrancar, texto } from "../comun/oficina.js";

arrancar(async () => {
  /** @type {HTMLAnchorElement} */ (document.getElementById("sitio")).href = `https://${texto("pronto.sitio")}/`;
  /** @type {HTMLAnchorElement} */ (document.getElementById("correo")).href = `mailto:${texto("pronto.correo")}`;
  await Promise.resolve();
});
