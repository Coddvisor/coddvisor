// @ts-check
// Lo que comparten las páginas de la oficina: el catálogo de textos (EX-19) y el
// aviso de algo que falló. Sin librerías: lo traen todos los navegadores desde el
// celular más viejo que se admite (Chrome 80), así que no hay espera arriba del
// módulo ni nada más nuevo que ES2020 (lo revisa tsconfig.navegador.json).
//
// Desde el 11-dic-2026 quedan la página de espera y el aviso de privacidad: las
// pantallas de entrar se retiraron, y con ellas los pedidos a /api
// (arquitectura/propuestas/retirar-la-entrada-vieja.md). Aquí solo se escriben
// textos con textContent, nunca con HTML armado.

/** @type {Readonly<Record<string, string>>} */
let catalogo = {};

/** El idioma de la página elige su catálogo: diseno/textos/<idioma>.json. */
async function pedirCatalogo() {
  const idioma = document.documentElement.lang;
  const respuesta = await fetch(`/diseno/textos/${encodeURIComponent(idioma)}.json`, { credentials: "same-origin" });
  if (!respuesta.ok) throw new Error(`No se pudo leer el catálogo de textos ${idioma}.`);
  catalogo = await respuesta.json();
}

/** Con la red lenta o cortada del celular, se intenta una vez más antes de rendirse. */
async function cargarCatalogo() {
  try {
    await pedirCatalogo();
  } catch {
    await pedirCatalogo();
  }
}

/**
 * El texto de una clave, con sus huecos llenos: «{negocio} en Coddvisor». La
 * frase entera vive en el catálogo; aquí nunca se pegan pedazos.
 * @param {string} clave
 * @param {Readonly<Record<string, string>>} [valores]
 * @returns {string}
 */
export function texto(clave, valores = {}) {
  const plantilla = catalogo[clave];
  if (plantilla === undefined) throw new Error(`Falta el texto «${clave}» en el catálogo.`);
  return plantilla.replace(/\{([a-z]+)\}/g, (hueco, nombre) => valores[nombre] ?? hueco);
}

/**
 * Pone los textos del catálogo en los elementos que los piden por su clave.
 * @param {ParentNode} raiz
 */
export function ponerTextos(raiz) {
  raiz.querySelectorAll("[data-texto]").forEach((el) => {
    el.textContent = texto(el.getAttribute("data-texto") ?? "");
  });
  raiz.querySelectorAll("[data-texto-alt]").forEach((el) => {
    el.setAttribute("alt", texto(el.getAttribute("data-texto-alt") ?? ""));
  });
  raiz.querySelectorAll("[data-texto-aria]").forEach((el) => {
    el.setAttribute("aria-label", texto(el.getAttribute("data-texto-aria") ?? ""));
  });
}

/**
 * Carga el catálogo, pone los textos y muestra la pantalla. Si el catálogo no
 * llega, la pantalla sigue escondida: mejor nada que botones y campos sin nombre.
 */
export async function iniciarPagina() {
  await cargarCatalogo();
  ponerTextos(document);
  document.body.classList.remove("cargando");
}

/**
 * Muestra el aviso de la pantalla con un texto del catálogo, si la pantalla
 * tiene dónde. El texto se escribe en el cuadro siguiente, para que el mismo
 * aviso dicho dos veces se anuncie las dos.
 * @param {string} clave
 * @param {Readonly<Record<string, string>>} [valores]
 */
export function avisar(clave, valores) {
  const aviso = document.getElementById("aviso");
  const lugar = document.getElementById("aviso-texto");
  if (aviso === null || lugar === null) return;
  const frase = texto(clave, valores);
  // Se vacía así para que sirva desde Chrome y WebView 80 (lo revisa pruebas/paginas.test.ts).
  lugar.textContent = "";
  aviso.hidden = false;
  window.requestAnimationFrame(() => {
    lugar.textContent = frase;
    aviso.scrollIntoView({ block: "nearest" });
  });
}

/**
 * Corre lo principal de una página. Sin espera arriba del módulo, que el celular más viejo no entiende.
 * @param {() => Promise<void>} principal
 */
export function arrancar(principal) {
  iniciarPagina().then(principal).catch(() => {
    try {
      avisar("comun.error.general");
    } catch {
      // Sin catálogo no hay con qué decirlo: la pantalla queda como está.
    }
  });
}
