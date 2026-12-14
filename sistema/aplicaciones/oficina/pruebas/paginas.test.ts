// Las páginas de la oficina cumplen lo que se puede revisar solo de
// 04-experiencia.md. Desde el 11-dic-2026 son la página de espera (pronto/) y el
// aviso de privacidad: las pantallas de entrar y el inicio se retiraron
// (arquitectura/propuestas/retirar-la-entrada-vieja.md), y estas revisiones
// siguen sobre lo que queda y sobre la hoja común. Lo que revisan: todo texto sale del catálogo con su clave (EX-19), sin
// punto medio ni frases largas (EX-02), un solo botón ámbar por pantalla
// (EX-10), objetivos táctiles de 48 px (EX-18), colores solo por su papel y con
// contraste AA en claro y en oscuro (EX-17, EX-18), nada con sombra en reposo
// (EX-17), los colores de estado solo en un estado y los enlaces subrayados
// (EX-18), el movimiento con sus medidas y quieto con «reducir movimiento»
// (EX-17), y poco JavaScript (EX-20).
// También, que sus programas no usen lo que la página no tiene en el celular
// más viejo que se admite (Chrome y WebView 80).

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const OFICINA = fileURLToPath(new URL("../", import.meta.url));
const SISTEMA = path.resolve(OFICINA, "../..");
const leer = (...partes: string[]): string => readFileSync(path.join(...partes), "utf8");

function archivos(carpeta: string, extension: string): string[] {
  return readdirSync(carpeta, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(extension) && !e.parentPath.includes(`${path.sep}pruebas`))
    .map((e) => path.join(e.parentPath, e.name));
}

const catalogo = JSON.parse(leer(SISTEMA, "diseno/textos/es-PE.json")) as Record<string, string>;
const paginas = archivos(OFICINA, ".html").map((f) => ({ archivo: path.relative(OFICINA, f), html: readFileSync(f, "utf8") }));
const programas = archivos(OFICINA, ".js").map((f) => ({ archivo: path.relative(OFICINA, f), js: readFileSync(f, "utf8") }));
const estilos = leer(OFICINA, "comun/oficina.css");
const medidas = leer(SISTEMA, "diseno/medidas.css");
const colores = leer(SISTEMA, "../marca/colores.css");

/** Las familias del catálogo que no usan las páginas de la oficina. */
// Los textos de la comunidad los usan las páginas que arma el servicio: los revisa
// aplicaciones/servicio/comunidad/pruebas/textos.test.ts. Los del repartidor, los
// avisos fijos que arma su despliegue: los revisa
// herramientas/repartidor/pruebas/despliegue.test.ts.
const FAMILIAS = ["comunidad.", "repartidor."];
/**
 * Las notas que las pantallas de entrar mostraban junto al aviso de privacidad.
 * Ninguna página las muestra desde que se retiraron, pero son parte de lo que se
 * informó con la versión vigente del aviso: su huella las lee
 * (aplicaciones/servicio/pruebas/aviso.test.ts, NOTAS_DE_LAS_PANTALLAS). Se van
 * del catálogo cuando el aviso cambie de versión.
 */
const NOTAS_DEL_AVISO = ["comun.privacidad", "entrar.google-nota", "abrir.google.privacidad"];
const CLAVE = /^(?:marca|comun|pronto|privacidad)\.[a-z0-9.-]+$/;

const sinCodigo = (html: string): string => html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style)\b[\s\S]*?<\/\1>/g, "");
const clavesDelHtml = (html: string): string[] => [...html.matchAll(/data-texto(?:-alt|-aria)?="([^"]*)"/g)].map((m) => m[1] ?? "");
const literalesDelJs = (js: string): string[] => [...js.matchAll(/"([^"\\\n]*)"/g)].map((m) => m[1] ?? "").filter((t) => CLAVE.test(t));

describe("el catálogo de textos (EX-19)", () => {
  it("las páginas no escriben ningún texto: solo claves del catálogo", () => {
    for (const { archivo, html } of paginas) {
      const visible = sinCodigo(html).replace(/<[^>]*>/g, " ").trim();
      assert.equal(visible, "", `${archivo} escribe texto a mano: «${visible.slice(0, 60)}»`);
      for (const atributo of ["alt", "aria-label", "title", "placeholder", "value"]) {
        assert.doesNotMatch(html, new RegExp(`\\s${atributo}="[^"]+"`), `${archivo}: ${atributo} va con data-texto-*`);
      }
    }
  });

  it("toda clave que piden las páginas y sus programas existe", () => {
    const pedidas = [...paginas.flatMap((p) => clavesDelHtml(p.html)), ...programas.flatMap((p) => literalesDelJs(p.js))];
    assert.ok(pedidas.length > 30);
    assert.deepEqual(pedidas.filter((c) => !(c in catalogo)), []);
  });

  it("los programas no escriben HTML armado ni frases: solo textContent con texto() del catálogo", () => {
    for (const { archivo, js } of programas) {
      assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(/, archivo);
      // Vaciar un lugar con textContent = "" sí: no escribe nada.
      assert.doesNotMatch(js, /textContent\s*=\s*(?!(?:""|''|``)\s*;)["'`]/, archivo);
    }
  });

  it("no sobra ninguna clave", () => {
    const usadas = new Set([...paginas.flatMap((p) => clavesDelHtml(p.html)), ...programas.flatMap((p) => literalesDelJs(p.js))]);
    assert.deepEqual(Object.keys(catalogo).filter((c) => !usadas.has(c) && !FAMILIAS.some((f) => c.startsWith(f)) && !NOTAS_DEL_AVISO.includes(c)), []);
    // Las notas del aviso siguen en el catálogo mientras su versión siga vigente.
    assert.deepEqual(NOTAS_DEL_AVISO.filter((c) => !(c in catalogo)), []);
  });

  it("sin punto medio, sin espacios sobrantes y ninguna frase de más de 25 palabras (EX-02)", () => {
    for (const [clave, valor] of Object.entries(catalogo)) {
      assert.ok(!valor.includes("\u00b7"), clave);
      assert.equal(valor, valor.trim(), clave);
      for (const frase of valor.split(/[.!?:]\s/)) assert.ok(frase.split(/\s+/).length <= 25, `${clave}: ${frase}`);
    }
  });
});

describe("el celular más viejo que se admite (Chrome y WebView 80)", () => {
  // tsconfig.navegador.json frena lo que llegó a JavaScript después de ES2020,
  // pero no lo que llegó a la página: sus tipos (DOM) son los de hoy. Esto es lo
  // de la página que llegó después de Chrome 80 y ya se usó o es fácil de usar.
  const DESPUES_DE_CHROME_80: ReadonlyArray<readonly [RegExp, string]> = [
    [/\.replaceChildren\(/, "replaceChildren (Chrome 86): para vaciar, textContent = \"\""],
    [/\bstructuredClone\(/, "structuredClone (Chrome 98)"],
    [/\bAbortSignal\.timeout\(/, "AbortSignal.timeout (Chrome 103)"],
  ];

  it("los programas no usan lo que la página no tiene en Chrome 80", () => {
    // La página de espera, el aviso de privacidad y lo común.
    assert.ok(programas.length >= 3);
    for (const { archivo, js } of programas) {
      for (const [patron, que] of DESPUES_DE_CHROME_80) assert.doesNotMatch(js, patron, `${archivo}: ${que}`);
    }
  });
});

describe("cómo se ve y cómo se toca", () => {
  it("el campo del código acepta «123 456» o «123-456» pegado: el programa lo limpia después (EX-13)", () => {
    for (const { archivo, html } of paginas) {
      for (const m of html.matchAll(/<input\b[^>]*autocomplete="one-time-code"[^>]*>/g)) {
        const tope = Number(/maxlength="(\d+)"/.exec(m[0])?.[1] ?? Number.POSITIVE_INFINITY);
        assert.ok(tope > "123 456".length, `${archivo}: ${m[0]}`);
      }
    }
  });

  it("un solo botón ámbar por pantalla (EX-10)", () => {
    for (const { archivo, html } of paginas) assert.ok((html.match(/boton-principal/g) ?? []).length <= 1, archivo);
  });

  const px = (nombre: string): number => Number(new RegExp(`--${nombre}:\\s*(\\d+)px`).exec(medidas)?.[1]);

  it("lo que se toca mide al menos 24 px, y botones, enlaces y campos 48 (EX-18)", () => {
    assert.ok(px("toque") >= 48);
    assert.ok(px("toque-minimo") >= 24);
    assert.match(estilos, /a, button, input \{ min-height: var\(--toque-minimo\); \}/);
    for (const componente of [".enlace", ".boton", ".campo input", ".negocio", ".opcion"]) {
      const regla = new RegExp(`(^|\\n)${componente.replace(".", "\\.")} \\{[^}]*min-height: var\\(--toque\\)`);
      assert.match(estilos, regla, componente);
    }
    // Todo lo que se toca en las páginas es uno de esos componentes.
    for (const { archivo, html } of paginas) {
      for (const m of html.matchAll(/<(a|button)\b([^>]*)>/g)) assert.match(m[2] ?? "", /class="[^"]*\b(boton|enlace|negocio)\b/, `${archivo}: <${m[1] ?? ""}${m[2] ?? ""}>`);
    }
  });

  it("los colores salen solo de los papeles de marca/colores.css (EX-17)", () => {
    for (const [, propiedad, valor] of estilos.matchAll(/(?:^|[;{\s])((?:background|color|border(?:-[a-z]+)?|outline)):\s*([^;}]+)/g)) {
      if (propiedad === undefined || valor === undefined) continue;
      const sinMedidas = valor.replace(/var\(--[a-z0-9-]+\)/g, "").replace(/\b(solid|none|transparent|inherit|currentColor|0)\b/g, "").trim();
      assert.equal(sinMedidas, "", `${propiedad}: ${valor}`);
    }
  });

  // ---------- La profundidad, los estados y los enlaces ----------

  /** Las reglas de la hoja, en su orden: el selector y lo que declara. */
  const reglas = [...estilos.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selector: (m[1] ?? "").trim(),
    declara: new Map([...(m[2] ?? "").matchAll(/([a-z-]+)\s*:\s*([^;]+)/g)].map((d) => [d[1] ?? "", (d[2] ?? "").trim()])),
  }));

  /** Lo que flota sobre la pantalla (un diálogo, un menú) puede llevar sombra. Hoy nada flota en la oficina. */
  const FLOTA: readonly string[] = [];

  it("nada lleva sombra en reposo: la profundidad sale del fondo y del borde (EX-17)", () => {
    for (const { selector, declara } of reglas) {
      const filtro = declara.get("filter") ?? "";
      const sombra = declara.get("box-shadow") ?? (filtro.includes("drop-shadow") ? filtro : "none");
      // Una sombra hacia adentro es una línea, como el borde tostado del botón principal: no levanta nada.
      const permitida = sombra === "none" || sombra.startsWith("inset") || selector.includes(":hover") || FLOTA.some((f) => selector.includes(f));
      assert.ok(permitida, `${selector} { ${sombra} }`);
    }
  });

  // ---------- El movimiento (EX-17, EX-20) ----------

  const hoja = estilos.replace(/\/\*[\s\S]*?\*\//g, "");
  /**
   * Lo que hay dentro de los @media cuya condición dice este texto, y la hoja sin ellos.
   * Un @media con coma, «or» o «not» queda fuera aunque nombre el texto: la coma y «or» son «o»,
   * y «not» da vuelta la condición, así que ese bloque también se aplica sin ella.
   */
  function partirPorMedia(css: string, condicion: string): { dentro: string; fuera: string } {
    let dentro = "";
    let fuera = "";
    let desde = 0;
    for (const m of css.matchAll(/@media\s*([^{]*)\{/g)) {
      if (m.index < desde || !(m[1] ?? "").includes(condicion) || /,|\b(not|or)\b/i.test(m[1] ?? "")) continue;
      let nivel = 1;
      let i = m.index + m[0].length;
      for (; nivel > 0 && i < css.length; i++) nivel += css[i] === "{" ? 1 : css[i] === "}" ? -1 : 0;
      fuera += css.slice(desde, m.index);
      dentro += css.slice(m.index + m[0].length, i - 1);
      desde = i;
    }
    return { dentro, fuera: fuera + css.slice(desde) };
  }
  /** Cada declaración de un trozo de la hoja, con su selector. */
  const declaraciones = (css: string): Array<{ selector: string; propiedad: string; valor: string }> =>
    [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap((m) =>
      [...(m[2] ?? "").matchAll(/([a-z-]+)\s*:\s*([^;]+)/g)].map((d) => ({ selector: (m[1] ?? "").trim(), propiedad: d[1] ?? "", valor: (d[2] ?? "").trim() })));
  const declaraDe = (css: string, selector: string): Map<string, string> =>
    new Map(declaraciones(css).filter((d) => d.selector === selector).map((d) => [d.propiedad, d.valor]));
  const conMovimiento = partirPorMedia(hoja, "prefers-reduced-motion: no-preference");
  const sinMovimiento = partirPorMedia(hoja, "prefers-reduced-motion: reduce").dentro;

  // Las revisiones del movimiento van en funciones para probarlas también con hojas
  // de muestra: así se sabe que ven la falla, aunque la hoja de hoy no la tenga.
  // Esta parte es igual en aplicaciones/servicio/comunidad/pruebas/paginas.test.ts.

  /** Una medida con nombre de diseno/medidas.css: el único tiempo o curva que puede escribir la hoja. */
  const MEDIDA_DE_MOVIMIENTO = /var\(--(duracion|curva)-[a-z-]+\)/g;
  /** Lo único que se puede mover: la forma, la opacidad y el color. */
  const SE_PUEDE_MOVER = /^(transform|opacity|color|background-color|border-color)$/;
  /** La propiedad sin el prefijo de un navegador: -webkit-transition también es transition. */
  const sinPrefijo = (propiedad: string): string => propiedad.replace(/^-[a-z]+-/, "");
  const soloMedidas = (texto: string): boolean => texto.replace(MEDIDA_DE_MOVIMIENTO, "").replace(/[,\s]/g, "") === "";

  /** Las propiedades propias de la hoja que guardan un tiempo o una curva, también el valor inicial de un @property. */
  function tiemposPropios(css: string): string[] {
    const tiempo = /(^|[\s,(:])[+-]?(\d+\.?\d*|\.\d+)m?s\b/i;
    const curva = /(^|[^\w-])(ease(-in|-out|-in-out)?|linear|step-start|step-end)(?![\w-])|(cubic-bezier|steps|linear)\(/i;
    return [...css.matchAll(/(?:^|[\s;{])(--[\w-]+|initial-value)\s*:\s*([^;{}]*)/g)]
      .filter((m) => /^--(duracion|curva)-/i.test(m[1] ?? "") || tiempo.test(m[2] ?? "") || curva.test(m[2] ?? ""))
      .map((m) => `${m[1] ?? ""}: ${(m[2] ?? "").trim()}`);
  }

  /** Lo que mueve otra cosa que la forma, la opacidad o el color, o con un tiempo o una curva sin nombre. */
  function movimientoDeMas(css: string): string[] {
    const todas = declaraciones(css);
    const malas: string[] = [];
    for (const { selector, propiedad, valor: v } of todas) {
      const p = sinPrefijo(propiedad);
      if (!/^(transition|animation)/.test(p)) continue;
      let bien: boolean;
      if (p === "transition") {
        // Sin propiedad, una transición mueve todo («all»): también el ancho, el alto y los márgenes.
        // En CSS, la propiedad puede ir antes o después del tiempo y la curva.
        bien = v === "none" || v.split(",").every((tramo) => {
          const resto = tramo.replace(MEDIDA_DE_MOVIMIENTO, " ").trim().split(/\s+/);
          return resto.length === 1 && SE_PUEDE_MOVER.test(resto[0] ?? "");
        });
      } else if (p === "transition-property") {
        bien = v.split(",").every((cual) => SE_PUEDE_MOVER.test(cual.trim()) || cual.trim() === "none");
      } else if (p.startsWith("transition-")) {
        // El tiempo, la curva o la espera, sueltos, valen solo junto a la propiedad que mueven.
        bien = todas.some((d) => d.selector === selector && sinPrefijo(d.propiedad) === "transition-property") && soloMedidas(v);
      } else {
        bien = soloMedidas(v.replace(/\bnone\b/g, ""));
      }
      if (!bien) malas.push(`${selector} { ${propiedad}: ${v} }`);
    }
    return malas;
  }

  /** Lo que se mueve igual con «reducir movimiento»: se le pasa la hoja sin el bloque no-preference. */
  function seMueveAlReducir(fuera: string): string[] {
    const malas: string[] = [];
    for (const { selector, propiedad, valor: v } of declaraciones(fuera)) {
      const p = sinPrefijo(propiedad);
      const mueve =
        (/^(transition|animation|transform|translate|scale|rotate)(-|$)/.test(p) && v !== "none") ||
        // Un estado (presionar, pasar el puntero, el foco) no corre ni agranda la caja.
        (/:(active|hover|focus)/.test(selector) && /^(top|right|bottom|left|inset|margin|padding|(min-|max-)?(width|height))(-|$)/.test(p)) ||
        // «position: relative» sola no corre nada (lo que corre es top, left o inset); las demás sacan la caja de su lugar.
        (/:(active|hover|focus)/.test(selector) && p === "position" && v !== "relative") ||
        // El desplazamiento suave también es movimiento.
        (p === "scroll-behavior" && /\bsmooth\b/.test(v));
      if (mueve) malas.push(`${selector} { ${propiedad}: ${v} }`);
    }
    return malas;
  }

  it("los tiempos son pocos y con nombre, ninguno pasa de 200 ms, y hay una sola curva (EX-17, EX-20)", () => {
    const tiempos = [...medidas.matchAll(/--(duracion-[a-z-]+):\s*([^;]+);/g)];
    assert.ok(tiempos.length > 0);
    for (const [, nombre, v] of tiempos) assert.ok(/^\d+ms$/.test(v ?? "") && Number.parseInt(v ?? "", 10) <= 200, `--${nombre ?? ""}: ${v ?? ""}`);
    assert.equal([...medidas.matchAll(/--curva-[a-z-]+:/g)].length, 1);
  });

  it("la hoja no guarda un tiempo ni una curva propios: solo diseno/medidas.css los define (EX-17, EX-20)", () => {
    assert.deepEqual(tiemposPropios(hoja), []);
    // La revisión ve un tiempo o una curva escondidos en una propiedad propia, y el que pisa una medida.
    for (const muestra of [
      ":root { --duracion-presion: 400ms; }", ":root { --duracion-lenta: 400ms; }", ".a { --curva-salida: var(--otra); }",
      ".a { --espera: .4s; }", ".a { --Lento: 1S; }", ".a { --suave: ease-in; }", ".a { --rebote: cubic-bezier(0.3, 1.5, 0.6, 1); }",
      ".a { --pasos: steps(4); }", ".a { color: red; --recta: linear; }", ".a { --x: +.4s; }",
      '@property --duracion-lenta { syntax: "<time>"; inherits: true; initial-value: 400ms; }',
      '@property --suave { syntax: "*"; inherits: false; initial-value: ease-out; }',
    ]) assert.notDeepEqual(tiemposPropios(muestra), [], muestra);
    for (const muestra of [
      ".a { transition: transform var(--duracion-presion) var(--curva-salida); }", ".a { --franja: linear-gradient(90deg, red 0 10%); }", ".a { --ancho: 10px; }",
      '@property --giro { syntax: "<angle>"; inherits: false; initial-value: 0deg; }',
    ]) assert.deepEqual(tiemposPropios(muestra), [], muestra);
  });

  it("lo que se mueve usa solo esas medidas, y solo mueve la forma, la opacidad y el color (EX-17, EX-20)", () => {
    assert.deepEqual(movimientoDeMas(hoja), []);
    // La revisión ve una transición sin propiedad (que en CSS es «all»), la que nombra «all» o el ancho,
    // un tiempo o una curva sin nombre, y un tiempo suelto sin la propiedad que mueve.
    for (const muestra of [
      ".a { transition: var(--duracion-puntero) var(--curva-salida); }", ".a { transition: all var(--duracion-puntero); }",
      ".a { transition: width var(--duracion-puntero); }", ".a { transition: transform 300ms ease; }",
      ".a { transition: transform var(--duracion-presion), all var(--duracion-panel); }", ".a { transition: none, all var(--duracion-panel); }",
      ".a { transition-duration: var(--duracion-panel); }", ".a { transition-property: all; }", ".a { transition-property: transform; transition-duration: 300ms; }",
      ".a { -webkit-transition: all var(--duracion-panel); }", ".a { animation: latido var(--duracion-panel); }",
      ".a { transition: var(--duracion-presion) all var(--curva-salida); }", ".a { transition: opacity width var(--duracion-puntero); }",
    ]) assert.notDeepEqual(movimientoDeMas(muestra), [], muestra);
    // Y acepta la propiedad antes o después del tiempo y la curva: en CSS, el atajo transition no tiene orden.
    for (const muestra of [
      ".a { transition: transform var(--duracion-presion) var(--curva-salida); }", ".a { transition: none; }",
      ".a { transition: opacity var(--duracion-puntero) var(--curva-salida), color var(--duracion-puntero-sale) var(--curva-salida); }",
      ".a { transition-property: transform, opacity; transition-duration: var(--duracion-panel); }",
      ".a { transition: var(--duracion-puntero) opacity var(--curva-salida); }",
    ]) assert.deepEqual(movimientoDeMas(muestra), [], muestra);
  });

  it("solo se mueve sin «reducir movimiento»: con él, nada sube, baja ni se encoge (EX-17)", () => {
    assert.deepEqual(seMueveAlReducir(conMovimiento.fuera), []);
    // La revisión ve lo que se mueve fuera del bloque no-preference: también un estado que corre
    // o agranda la caja y el desplazamiento suave.
    const fueraDe = (css: string): string => partirPorMedia(css, "prefers-reduced-motion: no-preference").fuera;
    for (const muestra of [
      ".a { transform: translateY(1px); }", ".a { -webkit-transform: scale(0.98); }", ".a { transition: transform var(--duracion-presion); }",
      ".boton:active { position: relative; top: 1px; }", ".a:hover { margin-top: 2px; }", ".a:focus-visible { padding: 4px; }",
      ".a:hover { min-height: 60px; }", ".a:active { left: 1px; }", "html { scroll-behavior: smooth; }",
      "@media (min-width: 40rem) { .a:hover { width: 110%; } }", ".a:hover { position: absolute; }",
      // En un @media, la coma y «or» son «o», y «not» da vuelta la condición: esos bloques se aplican
      // también con «reducir movimiento».
      "@media screen, (prefers-reduced-motion: no-preference) { .a { transform: translateY(1px); } }",
      "@media not all and (prefers-reduced-motion: no-preference) { .a { transform: translateY(1px); } }",
      "@media (prefers-reduced-motion: no-preference) or (min-width: 0) { .a { transform: translateY(1px); } }",
      "@media screen, (prefers-reduced-motion: no-preference) { html { scroll-behavior: smooth; } }",
    ]) assert.notDeepEqual(seMueveAlReducir(fueraDe(muestra)), [], muestra);
    for (const muestra of [
      ".a:focus-visible { outline: 2px solid; }", ".nota { margin-top: 8px; }", ".a { transition: none; }", "html { scroll-behavior: auto; }",
      ".a:hover { border-color: red; }", "@media (prefers-reduced-motion: no-preference) { html { scroll-behavior: smooth; } .a:active { top: 1px; } }",
      // Subir el campo con foco sobre sus vecinos, para que su borde se vea entero, no lo corre.
      ".campo:focus { position: relative; z-index: 1; }",
      "@media screen and (prefers-reduced-motion: no-preference) { .a:active { transform: translateY(1px); } }",
    ]) assert.deepEqual(seMueveAlReducir(fueraDe(muestra)), [], muestra);
  });

  it("al presionarlo, el principal se hunde lo que mide su filete, y los demás botones, apenas; con «reducir movimiento», el principal se oscurece sin moverse (EX-17)", () => {
    assert.equal(declaraDe(conMovimiento.fuera, ".boton-principal").get("box-shadow"), "inset 0 calc(-1 * var(--filete)) 0 var(--ambar-tostado)");
    assert.equal(declaraDe(conMovimiento.dentro, ".boton").get("transition"), "transform var(--duracion-presion) var(--curva-salida)");
    assert.equal(declaraDe(conMovimiento.dentro, ".boton:not([disabled]):active").get("transform"), "translateY(var(--presion-baja)) scale(var(--presion-escala))");
    const principal = declaraDe(conMovimiento.dentro, ".boton-principal:not([disabled]):active");
    assert.equal(principal.get("transform"), "translateY(var(--filete))");
    assert.equal(principal.get("box-shadow"), "none");
    // El principal va después: si no, la presión de los demás le ganaría.
    assert.ok(conMovimiento.dentro.indexOf(".boton-principal:not([disabled]):active") > conMovimiento.dentro.indexOf(".boton:not([disabled]):active"));
    assert.equal(declaraDe(sinMovimiento, ".boton-principal:not([disabled]):active").get("background"), "var(--boton-presionado)");
  });

  it("un botón apagado no se hunde ni cambia de tono: no hace como que aceptó el toque", () => {
    // Chrome marca :active también en un botón apagado, aunque no le llegue el clic.
    const presiones = declaraciones(hoja).filter((d) => d.selector.includes(":active"));
    assert.ok(presiones.length > 0);
    for (const { selector } of presiones) for (const s of selector.split(",")) assert.match(s, /:not\(\[disabled\]\):active/, s.trim());
  });

  it("al presionarlo, el botón baja o se achica, pero el lugar donde estaba sigue siendo suyo: un clic que empezó en su borde no se pierde", () => {
    assert.equal(declaraDe(conMovimiento.fuera, ".boton").get("position"), "relative");
    // Con top, right, bottom y left: «inset» no existe en Chrome 80, el más viejo que se admite.
    const borde = "calc(-1 * var(--espacio-3))";
    const relleno = declaraDe(conMovimiento.dentro, ".boton:not([disabled]):active::after");
    assert.deepEqual(["content", "position", "top", "right", "bottom", "left"].map((p) => relleno.get(p)), ['""', "absolute", borde, borde, borde, borde]);
    assert.ok(!/(^|[;{\s])inset\s*:/.test(hoja), "«inset» no existe en Chrome 80");
    // El relleno se achica con el botón y aun así cubre lo que el botón más ancho deja libre a cada lado y arriba.
    const px = (nombre: string): number => {
      const v = medidas.match(new RegExp(`--${nombre}:\\s*([\\d.]+)(rem|px);`));
      assert.ok(v, `--${nombre}`);
      return Number.parseFloat(v[1] ?? "") * (v[2] === "rem" ? 16 : 1);
    };
    const escala = Number.parseFloat(medidas.match(/--presion-escala:\s*([\d.]+);/)?.[1] ?? "");
    const cubre = px("espacio-3") * escala;
    assert.ok(cubre >= (px("ancho-del-escritorio") * (1 - escala)) / 2, "a los lados");
    assert.ok(cubre >= px("presion-baja") + (px("toque") * (1 - escala)) / 2, "arriba, los demás botones");
    assert.ok(px("espacio-3") >= px("filete"), "arriba, el principal");
  });

  it("los colores de estado marcan solo un estado: nunca un botón, un título ni un adorno (EX-18)", () => {
    // Un componente de estado lleva «aviso» o «estado» en su clase.
    for (const { selector, declara } of reglas) {
      if (![...declara.values()].some((v) => /var\(--(correcto|aviso|error)(-fondo)?\)/.test(v))) continue;
      assert.match(selector, /\.(aviso|estado)\b/, selector);
      assert.doesNotMatch(selector, /\.boton|(^|[\s,>+~])h[1-6]\b/, selector);
    }
  });

  /** Lo que la hoja le da a un elemento por su etiqueta o por cada una de sus clases, en el orden de la hoja. */
  function estiloDe(etiqueta: string, clases: readonly string[]): Map<string, string> {
    const estilo = new Map<string, string>(etiqueta === "a" ? [["text-decoration", "underline"]] : []);
    for (const { selector, declara } of reglas) {
      const lo = selector.split(",").map((s) => s.trim());
      if (lo.includes(etiqueta) || clases.some((c) => lo.includes(`.${c}`))) for (const [p, v] of declara) estilo.set(p, v);
    }
    return estilo;
  }
  const sinForma = (v: string | undefined): boolean => v === undefined || /^(none|0)$|transparent/.test(v);

  it("un enlace se ve subrayado, no solo por su color (EX-18)", () => {
    for (const { archivo, html } of paginas) {
      for (const m of html.matchAll(/<(a|button)\b([^>]*)>/g)) {
        const clases = /class="([^"]*)"/.exec(m[2] ?? "")?.[1]?.split(/\s+/) ?? [];
        const estilo = estiloDe(m[1] ?? "", clases);
        // Un botón o una tarjeta se reconocen por su forma; un enlace suelto o en una frase, por el subrayado.
        if (estilo.get("color") !== "var(--enlace)" || !sinForma(estilo.get("background")) || !sinForma(estilo.get("border"))) continue;
        assert.match(estilo.get("text-decoration") ?? "none", /underline/, `${archivo}: <${m[1] ?? ""}${m[2] ?? ""}>`);
      }
    }
  });

  // ---------- Contraste ----------

  function papeles(bloque: string): Map<string, string> {
    return new Map([...bloque.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1] ?? "", (m[2] ?? "").replace(/\/\*.*?\*\//g, "").trim()]));
  }
  const claro = papeles(/:root\s*\{([^}]*)\}/.exec(colores)?.[1] ?? "");
  const oscuro = new Map([...claro, ...papeles(/\[data-tema="oscuro"\]\s*\{([^}]*)\}/.exec(colores)?.[1] ?? "")]);

  function valor(tema: ReadonlyMap<string, string>, papel: string, vueltas = 0): string {
    const v = tema.get(papel);
    if (v === undefined || vueltas > 5) throw new Error(`El papel --${papel} no está en marca/colores.css.`);
    const otro = /^var\(--([a-z0-9-]+)\)$/.exec(v)?.[1];
    return otro === undefined ? v : valor(tema, otro, vueltas + 1);
  }
  function luminancia(hex: string): number {
    const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
  }
  const contraste = (a: string, b: string): number => {
    const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
    return ((x ?? 0) + 0.05) / ((y ?? 0) + 0.05);
  };

  // Cada pareja de papeles que se pinta junta en las pantallas, con su mínimo (WCAG 2.2 AA):
  // 4.5 para el texto y 3 para un borde que dice dónde está un campo o un botón.
  const PAREJAS: ReadonlyArray<readonly [string, string, number]> = [
    ["tinta", "fondo", 4.5], ["tinta", "tarjeta", 4.5], ["texto-2", "fondo", 4.5], ["texto-2", "tarjeta", 4.5],
    ["enlace", "fondo", 4.5], ["enlace", "tarjeta", 4.5], ["boton-texto", "boton", 4.5], ["boton-2-texto", "boton-2", 4.5],
    // El principal presionado, con «reducir movimiento»: un tono más hondo, con su texto igual de legible.
    ["boton-texto", "boton-presionado", 4.5],
    ["error", "error-fondo", 4.5], ["aviso", "aviso-fondo", 4.5], ["texto-3", "tarjeta", 3], ["texto-3", "fondo", 3], ["boton-2-texto", "fondo", 3],
    // El relleno de la barra de avance sobre su riel (un indicador: 3 a 1).
    ["enlace", "borde", 3],
    // El código QR: oscuro sobre claro en los dos temas, para que la cámara lo lea.
    ["qr", "qr-fondo", 4.5],
  ];

  it("cada pareja de texto y fondo pasa AA, en claro y en oscuro (EX-18)", () => {
    for (const [nombre, tema] of [["claro", claro], ["oscuro", oscuro]] as const) {
      for (const [texto, fondo, minimo] of PAREJAS) {
        const c = contraste(valor(tema, texto), valor(tema, fondo));
        assert.ok(c >= minimo, `${nombre}: --${texto} sobre --${fondo} da ${c.toFixed(2)}, pide ${String(minimo)}`);
      }
    }
  });

  /** Dónde usa la hoja un papel en una propiedad que no se le permite. */
  function usosFueraDe(css: string, papel: string, permitida: RegExp): string[] {
    const uso = new RegExp(`var\\(--${papel}\\s*[,)]`, "g");
    const veces = (texto: string): number => (texto.match(uso) ?? []).length;
    const todas = declaraciones(css);
    const malas = todas.filter((d) => veces(d.valor) > 0 && !permitida.test(sinPrefijo(d.propiedad))).map((d) => `${d.selector} { ${d.propiedad}: ${d.valor} }`);
    // Un uso que no está en ninguna declaración que se reconozca tampoco pasa.
    if (veces(css) !== todas.reduce((n, d) => n + veces(d.valor), 0)) malas.push(`--${papel} fuera de una declaración que se reconozca`);
    return malas;
  }

  it("todo papel de color que usa la oficina está medido en una pareja", () => {
    // El borde no lleva texto encima.
    const medidos = new Set(PAREJAS.flatMap(([a, b]) => [a, b]).concat(["borde"]));
    // El filete tostado del botón principal es una línea sin texto: va solo en una sombra, nunca de letra ni de fondo.
    const SOLO_FILETE = "ambar-tostado";
    const usados = new Set([...estilos.matchAll(/var\(--([a-z0-9-]+)\s*[,)]/g)].map((m) => m[1] ?? "").filter((p) => claro.has(p)));
    assert.deepEqual([...usados].filter((p) => !medidos.has(p) && p !== SOLO_FILETE), []);
    assert.deepEqual(usosFueraDe(hoja, SOLO_FILETE, /^box-shadow$/), []);
    // La revisión ve el filete usado como letra o como fondo.
    for (const muestra of [".cabecera { color: var(--ambar-tostado); }", ".a { background: var(--ambar-tostado, #b05008); }", ".a { box-shadow: none; outline: 1px solid var(--ambar-tostado); }"]) {
      assert.notDeepEqual(usosFueraDe(muestra, SOLO_FILETE, /^box-shadow$/), [], muestra);
    }
    assert.deepEqual(usosFueraDe(".a { box-shadow: inset 0 -2px 0 var(--ambar-tostado); }", SOLO_FILETE, /^box-shadow$/), []);
  });
});

describe("la guía de marca usa las mismas medidas de movimiento que el sistema (EX-17)", () => {
  const guia = leer(SISTEMA, "../marca/identidad-de-marca.html");
  /** Los tiempos, la curva y el filete que define una hoja, sin comentarios ni espacios. */
  const movimiento = (css: string): Map<string, string> =>
    new Map([...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(--(?:duracion-[a-z-]+|curva-[a-z-]+|filete))\s*:\s*([^;}]+)/g)].map((m) => [m[1] ?? "", (m[2] ?? "").replace(/\s+/g, "")]));
  const delSistema = movimiento(medidas);
  const deLaGuia = movimiento(guia);

  it("la guía repite cada tiempo, la curva y el filete de diseno/medidas.css, con su mismo nombre y valor, y ninguno más", () => {
    assert.ok(delSistema.size > 0, "diseno/medidas.css no define ningún tiempo");
    assert.deepEqual([...deLaGuia].sort(), [...delSistema].sort());
  });

  /** Las filas de una tabla que nombran un tiempo: su tiempo en ms y el nombre de la medida. */
  const filasDeTiempos = (html: string): (readonly [string | undefined, string | undefined])[] =>
    [...html.matchAll(/<tr\b[^>]*>((?:(?!<\/tr>)[\s\S])*?<code>(--duracion-[a-z-]+)<\/code>(?:(?!<\/tr>)[\s\S])*?)<\/tr>/g)]
      .map(([, fila, nombre]) => [/<td>\s*(\d+)(?:\s|&nbsp;|&#160;)*ms\s*<\/td>/.exec(fila ?? "")?.[1], nombre] as const);

  it("la tabla «Los tiempos» de la guía dice el tiempo de cada medida, y ninguno pasa de 200 ms", () => {
    // La revisión misma: lee la fila escrita como se escriba, y ve la que no dice su tiempo.
    for (const [muestra, esperado] of [
      ["<tr><td>Abrir un menú o un panel</td><td>240&nbsp;ms</td><td><code>--duracion-panel</code></td></tr>", [["240", "--duracion-panel"]]],
      ["<tr>\n  <td>Abrir</td>\n  <td> 240 ms </td>\n  <td><code>--duracion-panel</code></td>\n</tr>", [["240", "--duracion-panel"]]],
      ["<tr><td>Cerrarlo</td><td>rápido</td><td><code>--duracion-cierre</code></td></tr>", [[undefined, "--duracion-cierre"]]],
      ['<tr class="destacada"><td>Abrir</td><td>240 ms</td><td><code>--duracion-panel</code></td></tr>', [["240", "--duracion-panel"]]],
    ] as const) assert.deepEqual(filasDeTiempos(muestra), esperado, muestra);
    const filas = filasDeTiempos(guia);
    assert.deepEqual([...new Set(filas.map(([, nombre]) => nombre))].sort(), [...delSistema.keys()].filter((k) => k.startsWith("--duracion-")).sort(), "la tabla nombra cada tiempo de medidas.css");
    for (const [ms, nombre] of filas) {
      assert.ok(ms !== undefined, `${nombre}: la fila no dice su tiempo en ms`);
      assert.ok(Number(ms) <= 200, `${nombre}: ${ms} ms pasa de 200 ms`);
      assert.equal(`${ms}ms`, delSistema.get(nombre ?? ""), `${nombre}: la tabla dice ${ms} ms`);
    }
  });
});

describe("la guía de marca enseña la calma que pide: fondos que alternan, títulos de un color y nada que brille (marca/LEEME.md, reglas 5 a 7; EX-18)", () => {
  const guia = leer(SISTEMA, "../marca/identidad-de-marca.html");
  const hojaDeLaGuia = (html: string): string =>
    [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1] ?? "").join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
  const cuerpo = (html: string): string => html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style)\b[\s\S]*?<\/\1>/g, "");
  type Declaracion = { selector: string; propiedad: string; valor: string };
  /** Cada declaración de una hoja, con su selector. */
  const reglasDe = (css: string): Declaracion[] =>
    [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap((m) =>
      [...(m[2] ?? "").matchAll(/([a-z-]+)\s*:\s*([^;]+)/g)].map((d) => ({ selector: (m[1] ?? "").trim().replace(/^@media[^{]*$/, ""), propiedad: d[1] ?? "", valor: (d[2] ?? "").trim() })));
  /** Las declaraciones de cada atributo style; el selector lleva las clases del elemento, para reconocer el ejemplo «así no». */
  const enLinea = (html: string): Declaracion[] =>
    [...cuerpo(html).matchAll(/<[a-z0-9]+\b([^>]*)>/g)].flatMap((m) => {
      const atributos = m[1] ?? "";
      const estilo = /\sstyle="([^"]*)"/.exec(atributos)?.[1];
      if (estilo === undefined) return [];
      const clases = (/\sclass="([^"]*)"/.exec(atributos)?.[1] ?? "").split(/\s+/).filter(Boolean).map((c) => `.${c}`).join("");
      return reglasDe(`[style]${clases}{${estilo}}`);
    });
  const todas = (html: string): Declaracion[] => [...reglasDe(hojaDeLaGuia(html)), ...enLinea(html)];

  /** Los títulos con una parte marcada o en otro color: em, strong, b, i, mark o span dentro de un h1, h2 o h3, o un enlace con su propio estilo. */
  const titulosEnDosColores = (html: string): string[] =>
    [...cuerpo(html).matchAll(/<(h[1-3])\b[^>]*>([\s\S]*?)<\/\1>/g)].filter((m) => /<(em|strong|b|i|mark|span)\b|<a\b[^>]*\b(style|class)=/.test(m[2] ?? "")).map((m) => m[0]);
  /** Las sombras que no se permiten: solo una línea hacia adentro, la del menú que flota o el ejemplo «así no». También la de filter. */
  const sombrasDeMas = (html: string): string[] =>
    todas(html).filter((d) => !/\.asi-no\b/.test(d.selector) && ((/^(box-shadow|text-shadow)$/.test(d.propiedad) && !/^(none|inset\b.*|var\(--sombra-menu\))$/.test(d.valor)) || (d.propiedad === "filter" && /drop-shadow\(/.test(d.valor)))).map((d) => `${d.selector} { ${d.propiedad}: ${d.valor} }`);
  /** Los radios fuera de la escala: 8, 12, 20 y la píldora; el círculo y la forma del ícono de la app. */
  const radiosDeMas = (html: string): string[] =>
    todas(html).filter((d) => d.propiedad === "border-radius" && !d.valor.split(/\s+/).every((v) => /^(0|8px|12px|20px|999px|50%|22%|var\(--radio-[a-z-]+\))$/.test(v))).map((d) => `${d.selector} { border-radius: ${d.valor} }`);
  /** El peso de cada título: todo selector que termina en h1, h2 o h3. */
  const pesosDeTitulos = (html: string): string[] =>
    reglasDe(hojaDeLaGuia(html)).filter((d) => d.propiedad === "font-weight" || d.propiedad === "font").flatMap((d) =>
      d.selector.split(",").map((x) => x.trim()).filter((x) => /(^|[\s>+~])h[1-3]$/.test(x)).map((x) => `${x}: ${d.propiedad === "font" ? (/^(\d{3})\b/.exec(d.valor)?.[1] ?? d.valor) : d.valor}`));

  it("ningún título va en dos colores, y la etiqueta de estado va junto al título, no dentro", () => {
    assert.deepEqual(
      titulosEnDosColores('<h2>Pocas medidas, <em>siempre las mismas.</em></h2><h3>Bien</h3><h3>Uno <span class="etq">dos</span></h3><h3><a href="#x">Bien</a></h3><h3><b>Mal</b></h3>'),
      ['<h2>Pocas medidas, <em>siempre las mismas.</em></h2>', '<h3>Uno <span class="etq">dos</span></h3>', "<h3><b>Mal</b></h3>"],
    );
    assert.deepEqual(titulosEnDosColores(guia), []);
  });

  it("los títulos van a peso 500; solo el de la tarjeta de lectura, que es chico, va a 600", () => {
    assert.deepEqual(pesosDeTitulos("<style>h1{font-weight:500}.caja h3,.x{font-weight:700}.y h2{font:600 20px/1 a}</style>"), ["h1: 500", ".caja h3: 700", ".y h2: 600"]);
    const pesos = pesosDeTitulos(guia);
    assert.deepEqual(pesos.filter((x) => !/: 500$/.test(x)), [".lectura h3: 600"]);
    for (const t of ["h1", "h2", "h3"]) assert.ok(pesos.includes(`${t}: 500`), `${t} no dice su peso`);
  });

  it("nada lleva sombra en reposo, vidrio ni desenfoque, tampoco escritos en la página", () => {
    assert.deepEqual(
      sombrasDeMas('<style>.a{box-shadow:0 14px 30px -16px rgba(11,24,65,.5)}.b{box-shadow:inset 0 -4px 0 var(--ambar-tostado)}</style><img style="filter:drop-shadow(1px 1px 1px #000)"><img class="asi-no" style="filter:drop-shadow(1px 1px 1px #000)">'),
      [".a { box-shadow: 0 14px 30px -16px rgba(11,24,65,.5) }", "[style] { filter: drop-shadow(1px 1px 1px #000) }"],
    );
    assert.deepEqual(sombrasDeMas(guia), []);
    const borrosas = todas(guia).filter((d) => /^(backdrop-filter|-webkit-backdrop-filter)$/.test(d.propiedad) || /blur\(/.test(d.valor));
    assert.deepEqual(borrosas, []);
    assert.equal(todas('<p style="filter:blur(4px)"></p>').filter((d) => /blur\(/.test(d.valor)).length, 1);
  });

  it("los radios son los de la escala: 8, 12, 20 y la píldora", () => {
    assert.deepEqual(radiosDeMas('<p style="border-radius:9px"></p>'), ["[style] { border-radius: 9px }"]);
    assert.deepEqual(radiosDeMas(guia), []);
  });

  it("el único degradado es la franja de siete tonos, escrita una sola vez", () => {
    const degradados = todas(guia).filter((d) => /gradient\(/.test(d.valor));
    assert.deepEqual(degradados.map((d) => d.propiedad), ["--franja"]);
  });

  it("las secciones respiran con la misma medida y alternan su fondo, con un solo bloque cobalto, cuyo contenido toma el tema oscuro", () => {
    const relleno = reglasDe(hojaDeLaGuia(guia)).filter((d) => d.selector === "section" && d.propiedad === "padding").map((d) => d.valor);
    assert.deepEqual(relleno, ["var(--espacio-seccion) 0"]);
    const secciones = [...cuerpo(guia).matchAll(/<section\b([^>]*)>/g)].map((m) => /class="[^"]*\bseccion--alterna\b/.test(m[1] ?? ""));
    assert.ok(secciones.length > 4, "la guía tiene pocas secciones");
    for (let i = 1; i < secciones.length; i++) assert.notEqual(secciones[i], secciones[i - 1], `las secciones ${String(i)} y ${String(i + 1)} tienen el mismo fondo`);
    const bloques = [...cuerpo(guia).matchAll(/<([a-z]+)\b[^>]*class="[^"]*\bbloque-fuerte\b[^"]*"[^>]*>\s*<([a-z]+)\b([^>]*)>/g)];
    assert.equal(bloques.length, 1);
    assert.match(bloques[0]?.[3] ?? "", /data-tema="oscuro"/, "lo que va dentro del bloque fuerte no toma el tema oscuro");
  });

  it("la tarjeta de lectura no lleva caja: un solo enlace, en su título, la cubre entera y se subraya al pasar el puntero y al recibir el foco (EX-18)", () => {
    const tarjetas = [...cuerpo(guia).matchAll(/<div class="lectura">([\s\S]*?)<\/div>/g)].map((m) => m[1] ?? "");
    assert.ok(tarjetas.length >= 3, "la guía muestra pocas tarjetas de lectura");
    for (const t of tarjetas) {
      assert.equal((t.match(/<a\b/g) ?? []).length, 1, `una tarjeta tiene más de un enlace o ninguno: ${t.slice(0, 80)}`);
      assert.match(t, /<h3><a\b[^>]*>[^<]+<\/a><\/h3>/, `el enlace de la tarjeta no es su título: ${t.slice(0, 80)}`);
    }
    const hoja = reglasDe(hojaDeLaGuia(guia));
    const de = (selector: string): Declaracion[] => hoja.filter((d) => d.selector.split(",").map((x) => x.trim()).includes(selector));
    assert.ok(de(".lectura").every((d) => !/^(border|box-shadow|background)$/.test(d.propiedad)), "la tarjeta de lectura lleva caja");
    assert.ok(de(".lectura h3 a::after").some((d) => d.propiedad === "position" && d.valor === "absolute"), "el enlace no cubre la tarjeta");
    for (const s of [".lectura:hover h3 a", ".lectura h3 a:focus-visible"]) assert.ok(de(s).some((d) => d.propiedad === "text-decoration" && /underline/.test(d.valor)), `${s} no subraya el título`);
    assert.ok(de(".lectura:has(a:focus-visible)").some((d) => d.propiedad === "outline" && /\b3px\b/.test(d.valor)), "la tarjeta no muestra el foco");
  });
});

describe("una tarjeta, un tema, una cifra (EX-21)", () => {
  it("toda barra de avance la nombra un texto que va antes: la barra acompaña, nunca va sola", () => {
    for (const { archivo, html } of paginas) {
      for (const m of html.matchAll(/<[a-z]+\b[^>]*role="progressbar"[^>]*>/g)) {
        const id = /aria-labelledby="([^"]+)"/.exec(m[0])?.[1];
        assert.ok(id !== undefined, `${archivo}: ${m[0]}`);
        const texto = html.indexOf(`id="${id}"`);
        assert.ok(texto !== -1 && texto < m.index, `${archivo}: el texto #${id} va antes de la barra`);
      }
    }
  });

  /** Las clases de cada etiqueta de un trozo de HTML, en su orden. */
  const clasesDe = (html: string): string[][] => [...html.matchAll(/<[a-z][a-z0-9]*\b[^>]*?\sclass=(["'])(.*?)\1[^>]*>/gi)].map((m) => (m[2] ?? "").split(/\s+/));

  /** Cada tarjeta de una página, entera: desde su etiqueta hasta la que la cierra, con lo que lleva anidado. */
  function tarjetas(html: string): string[] {
    const halladas: string[] = [];
    for (const m of html.matchAll(/<(section|article|div)\b[^>]*>/gi)) {
      if (!(clasesDe(m[0])[0] ?? []).includes("tarjeta")) continue;
      // Se cierra contando su propia etiqueta: +1 al abrir otra igual, −1 al cerrar, hasta volver a 0.
      const marca = new RegExp(`<(/?)${m[1] ?? ""}\\b[^>]*>`, "gi");
      marca.lastIndex = m.index;
      let nivel = 0;
      let fin = html.length;
      for (let t = marca.exec(html); t !== null; t = marca.exec(html)) {
        nivel += t[1] === "/" ? -1 : 1;
        if (nivel === 0) {
          fin = t.index + t[0].length;
          break;
        }
      }
      halladas.push(html.slice(m.index, fin));
    }
    return halladas;
  }
  /** Las cifras de un trozo de HTML: cada etiqueta con la clase cifra. */
  const cifras = (html: string): number => clasesDe(html).filter((c) => c.includes("cifra")).length;

  /** Lo que una hoja le da a un selector, en su orden: la última declaración gana, como en el navegador. */
  function loQueLeDa(css: string, selector: string): Map<string, string> {
    const dado = new Map<string, string>();
    for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!(m[1] ?? "").split(",").map((s) => s.trim()).includes(selector)) continue;
      for (const d of (m[2] ?? "").matchAll(/([a-z-]+)\s*:\s*([^;]+)/g)) dado.set(d[1] ?? "", (d[2] ?? "").trim());
    }
    return dado;
  }

  it("toda cifra se ve con la letra de las cifras y sus números alineados", () => {
    const cifra = loQueLeDa(estilos, ".cifra");
    assert.equal(cifra.get("font-family"), "var(--letra-cifras)");
    assert.equal(cifra.get("font-variant-numeric"), "tabular-nums");
    // La revisión misma: lee la regla con sus declaraciones en otro orden, en varias líneas o junto a otra clase,
    // y ve la que la pisa más abajo.
    const bien = [["font-family", "var(--letra-cifras)"], ["font-variant-numeric", "tabular-nums"]];
    for (const muestra of [
      ".cifra { font-variant-numeric: tabular-nums; font-family: var(--letra-cifras); }",
      ".cifra {\n  font-family: var(--letra-cifras);\n  font-variant-numeric: tabular-nums;\n}",
      ".cifra, .importe { font-family: var(--letra-cifras); font-variant-numeric: tabular-nums; }",
    ]) assert.deepEqual([...loQueLeDa(muestra, ".cifra")].sort(), bien, muestra);
    const pisada = ".cifra { font-family: var(--letra-cifras); font-variant-numeric: tabular-nums; }\n.cifra { font-family: var(--letra); }";
    assert.equal(loQueLeDa(pisada, ".cifra").get("font-family"), "var(--letra)");
    assert.equal(loQueLeDa("/* .cifra { font-family: var(--letra-cifras); } */ .cuadro { color: red; }", ".cifra").size, 0);
  });

  it("ninguna tarjeta muestra más de una cifra: si pide dos, son dos tarjetas", () => {
    // Una cifra se marca con la clase cifra (04-experiencia.md, EX-21); una cifra sin ella la ve el revisor.
    // Desde el 11-dic-2026 ninguna página tiene una tarjeta (las tenían las pantallas de
    // entrar): la revisión corre sobre las que haya, y las muestras de abajo prueban que ve la falla.
    const halladas = paginas.flatMap(({ archivo, html }) => tarjetas(html).map((t) => ({ archivo, t })));
    for (const { archivo, t } of halladas) assert.ok(cifras(t) <= 1, `${archivo}: ${t.slice(0, 80)}`);
    // La revisión misma: encuentra la tarjeta con otra etiqueta adentro, con otro atributo antes de class
    // y con otra clase antes de «tarjeta», y la cierra donde se cierra.
    for (const muestra of [
      '<div class="tarjeta"><span class="cifra">S/ 120</span><span class="cifra">S/ 80</span></div>',
      '<div class="tarjeta"><div class="fila"><span class="cifra">S/ 120</span></div><span class="cifra">S/ 80</span></div>',
      '<section id="t" class="tarjeta"><span class="cifra">S/ 120</span><span class="cifra">S/ 80</span></section>',
      '<article class="aviso tarjeta"><p>Ventas <strong class="cifra">S/ 120</strong></p><p>Gastos <strong class="numero cifra">S/ 80</strong></p></article>',
    ]) assert.deepEqual(tarjetas(muestra).map(cifras), [2], muestra);
    assert.deepEqual(tarjetas('<div class="tarjeta"><p>Ventas <strong class="cifra">S/ 120</strong></p></div>').map(cifras), [1]);
    assert.deepEqual(tarjetas('<div class="tarjeta"><div><span class="cifra">1</span></div></div><span class="cifra">2</span>').map(cifras), [1]);
    assert.deepEqual(tarjetas('<div class="tarjetas"><span class="cifra">1</span><span class="cifra">2</span></div>'), []);
  });
});

describe("la página de espera (pronto/)", () => {
  const espera = paginas.find((p) => p.archivo === path.join("pronto", "index.html"))?.html ?? "";
  const js = programas.find((p) => p.archivo === path.join("pronto", "pronto.js"))?.js ?? "";

  it("dice que se prepara la nueva entrada, sin pedir nada: ni campos ni formulario", () => {
    assert.match(espera, /<h1 data-texto="pronto\.titulo"><\/h1>/);
    assert.match(catalogo["pronto.titulo"] ?? "", /nueva entrada/);
    assert.doesNotMatch(espera, /<(form|input|textarea|select|button)\b/);
  });

  it("no llama a /api ni guarda nada en el navegador: el repartidor ya no la reenvía", () => {
    // Sin los comentarios, que sí pueden nombrar /api.
    const codigo = (texto: string): string => texto.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    const comun = programas.find((p) => p.archivo === path.join("comun", "oficina.js"))?.js ?? "";
    assert.ok(js.length > 0 && comun.length > 0);
    assert.doesNotMatch(codigo(js), /\/api\b|fetch\(|sessionStorage|localStorage|document\.cookie/);
    assert.doesNotMatch(codigo(comun), /\/api\b|sessionStorage|localStorage|document\.cookie/);
  });

  it("lleva al sitio, al aviso de privacidad y al correo del equipo, y las dos direcciones salen del catálogo", () => {
    assert.match(espera, /<a class="boton boton-principal boton-ancho" id="sitio" data-texto="pronto\.conocer"><\/a>/);
    assert.match(espera, /<a class="boton boton-secundario boton-ancho" href="\/privacidad\/" data-texto="pronto\.privacidad"><\/a>/);
    assert.match(espera, /<a class="enlace" id="correo" data-texto="pronto\.correo"><\/a>/);
    assert.ok(js.includes('.href = `https://${texto("pronto.sitio")}/`;'));
    assert.ok(js.includes('.href = `mailto:${texto("pronto.correo")}`;'));
    assert.match(catalogo["pronto.sitio"] ?? "", /^[a-z0-9.-]+\.[a-z]+$/);
    assert.match(catalogo["pronto.correo"] ?? "", /^[^@\s]+@[^@\s]+$/);
  });

  // Las palabras del tuteo que más se cuelan. Se compara palabra por palabra: en
  // JavaScript, \b no ve las letras con tilde, y «tú» pasaría.
  const TUTEO: ReadonlySet<string> = new Set(["tú", "tu", "tus", "te", "ti", "contigo", "puedes", "tienes", "quieres", "eres", "estás", "entra", "conoce", "lee", "escríbenos", "contáctanos", "escribe"]);
  const palabras = (texto: string): string[] => texto.toLowerCase().split(/[^\p{L}]+/u).filter((p) => p !== "");
  const tutea = (texto: string): boolean => palabras(texto).some((p) => TUTEO.has(p));

  it("habla de usted y sin signos de admiración", () => {
    const textos = Object.entries(catalogo).filter(([clave]) => clave.startsWith("pronto."));
    assert.ok(textos.length > 0);
    for (const [clave, valor] of textos) {
      assert.doesNotMatch(valor, /[!¡]/, clave);
      assert.ok(!tutea(valor), `${clave}: ${valor}`);
    }
    // La revisión misma: ve el tuteo con tilde y al comienzo, y deja pasar el usted.
    for (const muestra of ["Si tú quieres, entra aquí", "Escríbenos a equipo@ejemplo.test", "¿Tienes una pregunta?", "Conoce Coddvisor"]) assert.ok(tutea(muestra), muestra);
    for (const muestra of ["¿Tiene una pregunta? Escríbanos a", "Conocer Coddvisor", "Leer el aviso de privacidad", "Estamos preparando la nueva entrada"]) assert.ok(!tutea(muestra), muestra);
  });
});

describe("qué tan liviano (EX-20)", () => {
  // La meta de una pantalla de la oficina: unos 300 KiB de JavaScript.
  const TOPE_DE_JAVASCRIPT = 300 * 1024;
  it("cada página carga menos JavaScript que el tope", () => {
    for (const { archivo, html } of paginas) {
      const propio = [...html.matchAll(/<script[^>]*src="\/([^"]+)"/g)].map((m) => path.join(OFICINA, m[1] ?? ""));
      const conSusImportaciones = new Set(propio);
      for (const f of propio) for (const m of readFileSync(f, "utf8").matchAll(/from "(\.[^"]+)"/g)) conSusImportaciones.add(path.resolve(path.dirname(f), m[1] ?? ""));
      const bytes = [...conSusImportaciones].reduce((suma, f) => suma + readFileSync(f).length, 0);
      assert.ok(bytes > 0 && bytes < TOPE_DE_JAVASCRIPT, `${archivo}: ${String(bytes)} bytes`);
    }
  });
  // Desde el 11-dic-2026 ninguna página pide la prueba de Turnstile: la pedían las pantallas de entrar.
  it("ninguna página carga nada de otro sitio", () => {
    for (const { archivo, html } of paginas) {
      const ajenos = [...html.matchAll(/(?:src|href)="((?:https?:)?\/\/[^"]*)"/g)].map((m) => m[1]);
      assert.deepEqual(ajenos, [], archivo);
    }
  });
});
