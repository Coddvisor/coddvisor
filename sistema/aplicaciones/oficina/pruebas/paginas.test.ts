// Las páginas de la oficina cumplen lo que se puede revisar solo de
// 04-experiencia.md: todo texto sale del catálogo con su clave (EX-19), sin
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
import { fileURLToPath, pathToFileURL } from "node:url";
import { LIMITES_DE_CONFIGURACION } from "#modulos/configuracion";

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

/** Los roles del catálogo de la base: cada uno necesita su nombre en el catálogo de textos. */
const roles = [...leer(SISTEMA, "base-de-datos/migraciones/20261126180200_identidad.sql").matchAll(/\('([a-z_]+)', '[^']+', (?:true|false), (?:true|false)\)/g)].map((m) => m[1] ?? "");

/** Los rubros y los regímenes de los catálogos de la base: cada uno necesita su nombre en el catálogo de textos. */
const sqlDe = (archivo: string): string => leer(SISTEMA, "base-de-datos/migraciones", archivo);
// Los ocho del 26-nov-2026 (con «servicios», que se archivó y sigue en el catálogo) y los seis del 28-nov-2026.
const rubros = ["20261126231200_configuracion_rubros.sql", "20261128231000_rubros_con_detalle_y_orden.sql"]
  .flatMap((archivo) => [...sqlDe(archivo).matchAll(/\('([a-z_]+)', \d+\)/g)].map((m) => m[1] ?? ""));
/** Los rubros que ofrece el Perú con RUC y sin RUC (configuracion.orden_del_rubro), en su orden. */
const ordenDelPeru = (conRuc: boolean): string[] =>
  [...sqlDe("20261128231100_paquete_peru_orden_de_rubros.sql").matchAll(/\('PE', (true|false), '([a-z_]+)', \d+\)/g)]
    .filter((m) => m[1] === String(conRuc)).map((m) => m[2] ?? "");
const regimenes = [...sqlDe("20261126231100_paquete_peru_regimenes.sql").matchAll(/\('([A-Z]{2})', '([a-z_]+)', \d+, '[0-9-]+'\)/g)].map((m) => `${(m[1] ?? "").toLowerCase()}.${m[2] ?? ""}`);

/** Las familias de claves que se eligen por un dato (el código del rol, del rubro o del régimen). */
// Los textos de la comunidad los usan las páginas que arma el servicio: los revisa
// aplicaciones/servicio/comunidad/pruebas/textos.test.ts. Los del repartidor, los
// avisos fijos que arma su despliegue: los revisa
// herramientas/repartidor/pruebas/despliegue.test.ts.
const FAMILIAS = ["rol.", "rubro.", "regimen.", "comunidad.", "repartidor."];
const CLAVE = /^(?:marca|comun|entrar|segundo|negocios|inicio|pronto|abrir|app|rol|privacidad)\.[a-z0-9.-]+$/;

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

  it("cada rol de la base tiene su nombre en el catálogo", () => {
    assert.ok(roles.length >= 5);
    assert.deepEqual(roles.filter((r) => !(`rol.${r}` in catalogo)), []);
  });

  it("cada rubro y cada régimen de la base tiene su nombre en el catálogo", () => {
    assert.equal(rubros.length, 14);
    assert.deepEqual(rubros.filter((r) => !(`rubro.${r}` in catalogo)), []);
    // Los trece que ofrece el Perú, en las dos listas (decisión del fundador del 28-nov-2026).
    for (const conRuc of [true, false]) {
      const lista = ordenDelPeru(conRuc);
      assert.equal(lista.length, 13, String(conRuc));
      assert.deepEqual(lista.filter((r) => !(`rubro.${r}` in catalogo)), [], String(conRuc));
    }
    assert.equal(regimenes.length, 4);
    assert.deepEqual(regimenes.filter((r) => !(`regimen.${r}` in catalogo)), []);
  });

  it("no sobra ninguna clave", () => {
    const usadas = new Set([...paginas.flatMap((p) => clavesDelHtml(p.html)), ...programas.flatMap((p) => literalesDelJs(p.js))]);
    assert.deepEqual(Object.keys(catalogo).filter((c) => !usadas.has(c) && !FAMILIAS.some((f) => c.startsWith(f))), []);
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
    assert.ok(programas.length > 5);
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
    const halladas = paginas.flatMap(({ archivo, html }) => tarjetas(html).map((t) => ({ archivo, t })));
    assert.ok(halladas.length > 0, "la revisión encuentra las tarjetas de las páginas");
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

describe("abrir un negocio", () => {
  const abrir = paginas.find((p) => p.archivo === path.join("entrar", "abrir.html"))?.html ?? "";

  it("una pregunta por pantalla, con el avance dicho en texto y no solo con la barra", () => {
    assert.deepEqual([...abrir.matchAll(/data-paso="([a-z]+)"/g)].map((m) => m[1]), ["ruc", "regimen", "rubro", "local"]);
    // Solo la primera se ve al llegar; las demás las muestra el programa.
    assert.equal((abrir.match(/<section class="paso"[^>]*\bhidden\b/g) ?? []).length, 3);
    assert.match(abrir, /id="avance-texto"/);
    assert.match(abrir, /role="progressbar"[^>]*aria-labelledby="avance-texto"/);
    assert.match(catalogo["abrir.avance"] ?? "", /\{paso\}.*\{total\}/);
  });

  it("lo que se escribe no lleva name: si el formulario se enviara solo, el RUC no iría en la dirección", () => {
    for (const id of ["ruc", "detalle", "local", "distrito"]) {
      const campo = new RegExp(`<input id="${id}"[^>]*>`).exec(abrir)?.[0] ?? "";
      assert.ok(campo !== "", id);
      assert.doesNotMatch(campo, /\bname=/, id);
    }
  });

  // «¿A qué se dedica?» se muestra solo con un rubro que lo permite: lo dice el
  // dato pideDetalle de cada rubro, nunca su código (decisión del 28-nov-2026).
  it("el campo de «¿A qué se dedica?» nace escondido, con su ayuda, y con el largo que acepta la base", () => {
    assert.match(abrir, /<div class="campo" id="campo-detalle" hidden>\s*<label for="detalle" data-texto="abrir.rubro.detalle">/);
    const campo = /<input id="detalle"[^>]*>/.exec(abrir)?.[0] ?? "";
    assert.match(campo, /aria-describedby="nota-detalle"/);
    assert.equal(Number(/minlength="(\d+)"/.exec(campo)?.[1]), LIMITES_DE_CONFIGURACION.largoMinimoDelDetalleDelRubro);
    assert.equal(Number(/maxlength="(\d+)"/.exec(campo)?.[1]), LIMITES_DE_CONFIGURACION.largoMaximoDelDetalleDelRubro);
    assert.match(catalogo["abrir.rubro.detalle-nota"] ?? "", /^Por ejemplo/);
    assert.match(catalogo["abrir.error.detalle-corto"] ?? "", /\{minimo\}/);
  });

  it("el programa no nombra ningún rubro: la lista y el campo salen de los datos", () => {
    // La página y sus decisiones sobre los rubros (entrar/rubros.js, que prueba pruebas/rubros.test.ts).
    const deLaPagina = (nombre: string): string => programas.find((p) => p.archivo === path.join("entrar", nombre))?.js ?? "";
    const [pagina, decisiones] = [deLaPagina("abrir.js"), deLaPagina("rubros.js")];
    assert.match(pagina, /from "\.\/rubros\.js"/);
    for (const js of [pagina, decisiones]) assert.deepEqual(rubros.filter((r) => js.includes(`"${r}"`) || js.includes(`'${r}'`)), []);
    assert.match(decisiones, /pideDetalle/);
    assert.match(pagina, /rubrosSinIdentificador/);
    assert.match(decisiones, /rubrosSinIdentificador/);
  });

  it("cada grupo de respuestas se nombra con su pregunta", () => {
    for (const m of abrir.matchAll(/role="radiogroup" aria-labelledby="([a-z-]+)"/g)) assert.match(abrir, new RegExp(`<h1 id="${m[1] ?? ""}"`));
  });

  // El nombre que se escribe en el último paso es el del negocio, el de su
  // empresa y el de su primer local (identidad.abrir_negocio). La pantalla lo
  // pide como el del negocio, dice que su primer local se llamará igual y
  // aclara que no es la razón social de su RUC (decisión del fundador, 28-nov-2026).
  it("el último paso pide el nombre del negocio y dice que su primer local se llamará igual", () => {
    assert.match(abrir, /<label for="local" data-texto="abrir.local.nombre">/);
    assert.match(catalogo["abrir.local.titulo"] ?? "", /negocio/);
    assert.match(catalogo["abrir.local.nombre"] ?? "", /negocio/);
    assert.match(catalogo["abrir.local.bajada"] ?? "", /primer local .*mismo nombre/);
    assert.match(catalogo["abrir.local.nombre-nota"] ?? "", /RUC/);
    assert.match(catalogo["abrir.local.distrito"] ?? "", /local/);
    assert.match(catalogo["abrir.error.local"] ?? "", /negocio/);
  });

  it("«Abra su negocio» lleva a pedir el correo de Google, y la lista vacía, a las preguntas", () => {
    const entrar = paginas.find((p) => p.archivo === path.join("entrar", "index.html"))?.html ?? "";
    const negocios = paginas.find((p) => p.archivo === path.join("entrar", "negocios.html"))?.html ?? "";
    assert.match(entrar, /href="\/entrar\/abrir-con-google" data-texto="entrar.abrir"/);
    assert.match(negocios, /href="\/entrar\/abrir" data-texto="negocios.vacio.boton"/);
  });
});

describe("abrir con Google", () => {
  const html = paginas.find((p) => p.archivo === path.join("entrar", "abrir-con-google.html"))?.html ?? "";
  const js = programas.find((p) => p.archivo === path.join("entrar", "abrir-con-google.js"))?.js ?? "";

  it("pide el correo y explica por qué, antes de ir a Google", () => {
    assert.match(html, /<input id="correo" type="email"[^>]*autocomplete="email"/);
    assert.doesNotMatch(/<input id="correo"[^>]*>/.exec(html)?.[0] ?? "", /\bname=/);
    assert.match(html, /data-texto="abrir.google.por-que.texto"/);
  });

  it("primero anota el permiso y solo después va a Google", () => {
    const permiso = js.indexOf('pedir("/api/abrir/permiso"');
    const ida = js.indexOf("irA(IR_A_GOOGLE, ");
    assert.ok(permiso > 0 && ida > permiso);
    assert.match(js, /const IR_A_GOOGLE = "\/api\/abrir\/cuenta";/);
  });

  it("si al volver no se creó la cuenta, avisa que el correo puede no coincidir", () => {
    assert.match(js, /correo: "abrir.google.error.no-coincide"/);
    assert.match(catalogo["abrir.google.error.no-coincide"] ?? "", /otro correo/);
  });

  it("solo el aviso del correo marca el campo: cancelar u otro error no dicen que el correo está mal", () => {
    assert.match(js, /avisar\(AVISOS_DE_LA_DIRECCION\.correo, \{\}, correo\)/);
    assert.match(js, /avisar\(AVISOS_DE_LA_DIRECCION\[motivo\]\)/);
    for (const clave of ["abrir.google.error.cancelado", "abrir.google.error.otro"]) assert.ok((catalogo[clave] ?? "") !== "", clave);
  });
});

describe("la app de códigos", () => {
  const html = paginas.find((p) => p.archivo === path.join("entrar", "app-de-codigos.html"))?.html ?? "";
  const js = programas.find((p) => p.archivo === path.join("entrar", "app-de-codigos.js"))?.js ?? "";

  it("muestra el QR con su nombre, el enlace, la clave para copiar y pide el primer código", () => {
    assert.match(html, /<svg class="qr" id="qr" role="img" data-texto-aria="app.qr">/);
    assert.match(html, /id="abrir-en-la-app"/);
    assert.match(html, /id="clave"/);
    assert.match(html, /autocomplete="one-time-code"/);
    assert.match(js, /pedir\("\/api\/entrar\/segundo-paso\/inscribir"/);
    assert.match(js, /pedir\("\/api\/entrar\/segundo-paso\/confirmar", \{ factor: inscripcion.factor, codigo: limpio \}\)/);
  });

  it("no nombra ninguna app: cualquiera que dé códigos sirve", () => {
    const textos = Object.entries(catalogo).filter(([c]) => c.startsWith("app.")).map(([, v]) => v).join(" ");
    assert.doesNotMatch(textos, /Google Authenticator|Microsoft|Authy|1Password|Play Store|App Store/i);
  });

  it("el secreto no se guarda en el navegador", () => {
    assert.doesNotMatch(js, /localStorage|sessionStorage|indexedDB|document\.cookie/);
  });

  it("el segundo paso lleva a inscribirla, y ella vuelve al mismo negocio", () => {
    const segundo = paginas.find((p) => p.archivo === path.join("entrar", "segundo-paso.html"))?.html ?? "";
    const segundoJs = programas.find((p) => p.archivo === path.join("entrar", "segundo-paso.js"))?.js ?? "";
    assert.match(segundo, /href="\/entrar\/app-de-codigos" data-texto="segundo.sin-app"/);
    assert.match(segundoJs, /error === "sin_segundo_paso"[\s\S]{0,200}irA\(PAGINAS.appDeCodigos, conNegocio\)/);
  });

  it("los códigos de respaldo, que todavía no existen, se anuncian sin prometer una fecha", () => {
    assert.match(catalogo["app.listo.respaldo"] ?? "", /^Pronto/);
  });
});

describe("el inicio: «Proteja su negocio»", () => {
  const html = paginas.find((p) => p.archivo === path.join("inicio", "index.html"))?.html ?? "";
  const js = programas.find((p) => p.archivo === path.join("inicio", "inicio.js"))?.js ?? "";

  it("nace escondido, con su título, «Protegerlo ahora» hacia la app y «Más tarde»", () => {
    assert.match(html, /<section class="tarjeta" id="proteja" aria-labelledby="proteja-titulo" hidden>/);
    assert.match(html, /<h2 id="proteja-titulo" data-texto="inicio.proteja.titulo">/);
    assert.match(html, /<a class="boton boton-principal boton-ancho" id="proteger" href="\/entrar\/app-de-codigos" data-texto="inicio.proteja.boton">/);
    assert.match(html, /<button class="boton boton-secundario boton-ancho" id="mas-tarde" type="button" data-texto="inicio.proteja.mas-tarde">/);
    assert.equal(catalogo["inicio.proteja.mas-tarde"], "Más tarde");
    assert.equal(catalogo["inicio.proteja.boton"], "Protegerlo ahora");
  });

  // Cambia en la revisión del 28-nov-2026: antes la página mostraba el aviso y
  // conectaba «Más tarde» por su cuenta, y ninguna prueba lo veía (quitar esas
  // líneas no hacía fallar nada). Ahora lo hace inicio/proteja.js, que
  // proteja.test.ts prueba con una página de mentira; aquí se mira que la página
  // le pase sus piezas de verdad y no lo haga por su cuenta.
  it("«Protegerlo ahora» vuelve al mismo negocio, y mostrar el aviso y «Más tarde» los conecta inicio/proteja.js con lo que manda el servicio", () => {
    assert.match(js, /destino: `\$\{PAGINAS\.appDeCodigos\}\?\$\{new URLSearchParams\(\{ negocio \}\)\.toString\(\)\}`/);
    assert.match(js, /import \{ conectarProteja, masTardeEnLaMemoria, proteccionDe \} from "\.\/proteja\.js"/);
    assert.match(js, /conectarProteja\(proteccionDe\(datos\.proteccion\), \{/);
    for (const [pieza, id] of [["aviso", "proteja"], ["proteger", "proteger"], ["masTarde", "mas-tarde"]] as const) {
      assert.match(js, new RegExp(`${pieza}: /\\*\\* @type \\{HTML\\w*Element\\} \\*/ \\(document\\.getElementById\\("${id}"\\)\\),`), pieza);
      assert.match(html, new RegExp(` id="${id}"`), id);
    }
    assert.match(js, /\.\.\.masTardeEnLaMemoria\(\(\) => window\.localStorage\),\s*ahora: Date\.now,/);
    assert.match(js, /despues: \(\) => \{\s*titulo\.focus\(\);\s*\}/);
    assert.doesNotMatch(js, /tocaRecordar|proteja\.hidden|addEventListener\("click"[^)]*\) => \{\s*[^}]*Mas[Tt]arde/);
  });

  // Cambia en la segunda revisión del 28-nov-2026: la página leía y escribía la
  // memoria por su cuenta, y solo se miraba el texto. Ahora lo hace
  // inicio/proteja.js (masTardeEnLaMemoria), que proteja.test.ts prueba de ida y
  // vuelta, por membresía y sin memoria. La página solo le dice qué memoria usar,
  // con una función: en el navegador hasta pedirla puede fallar.
  it("la hora de «Más tarde» la guarda inicio/proteja.js en la memoria del navegador: la página solo le dice cuál", () => {
    assert.equal([...js.matchAll(/localStorage/g)].length, 1);
    assert.doesNotMatch(js, /getItem|setItem|DONDE_SE_GUARDA/);
  });
});

describe("el código QR (comun/qr.js)", async () => {
  type Qr = { matrizQr: (texto: string) => boolean[][]; correccionDe: (datos: readonly number[], divisor: readonly number[]) => number[]; divisor: (grado: number) => number[] };
  const qr = (await import(pathToFileURL(path.join(OFICINA, "comun", "qr.js")).href)) as Qr;

  it("la corrección de errores da la del ejemplo de la norma («HELLO WORLD», versión 1, nivel M)", () => {
    const datos = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
    assert.deepEqual(qr.correccionDe(datos, qr.divisor(10)), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
  });

  it("elige la versión más chica, con sus tres ojos, sus líneas de tiempo y el formato de nivel M", () => {
    const enlace = `otpauth://totp/Coddvisor:duena@ejemplo.test?secret=${"A".repeat(32)}&issuer=Coddvisor`;
    for (const [texto, lado] of [["hola", 21], [enlace, 41]] as const) {
      const m = qr.matrizQr(texto);
      assert.equal(m.length, lado, texto);
      const en = (x: number, y: number): boolean => m[y]?.[x] === true;
      // Cada ojo: un cuadro de 7 con borde oscuro, anillo claro y centro de 3 oscuro.
      for (const [ox, oy] of [[0, 0], [lado - 7, 0], [0, lado - 7]] as const) {
        for (let d = 0; d < 7; d++) assert.ok(en(ox + d, oy) && en(ox, oy + d) && en(ox + 6, oy + d) && en(ox + d, oy + 6));
        assert.ok(!en(ox + 1, oy + 1) && en(ox + 2, oy + 2) && en(ox + 4, oy + 4));
      }
      for (let i = 8; i < lado - 8; i++) assert.equal(en(i, 6), i % 2 === 0);
      // El formato, leído de la columna 8 y la fila 8: nivel M (00) y su código BCH bien hecho.
      const bits = [0, 1, 2, 3, 4, 5, 7, 8].map((y) => en(8, y)).concat([7, 5, 4, 3, 2, 1, 0].map((x) => en(x, 8)));
      const formato = bits.reduce((n, b, i) => n | (Number(b) << i), 0) ^ 0x5412;
      assert.equal(formato >>> 13, 0, "nivel M");
      let resto = formato >>> 10;
      for (let i = 0; i < 10; i++) resto = (resto << 1) ^ ((resto >>> 9) * 0x537);
      assert.equal(((formato >>> 10) << 10) | resto, formato);
    }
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
  // Lo único de otro sitio: el script de Turnstile, la prueba de que es una
  // persona, que Cloudflare pide cargar de su dirección tal cual, sin copiarlo.
  const TURNSTILE = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  it("ninguna página carga nada de otro sitio: el script de Turnstile lo agrega comun/captcha.js", () => {
    for (const { archivo, html } of paginas) {
      const ajenos = [...html.matchAll(/(?:src|href)="((?:https?:)?\/\/[^"]*)"/g)].map((m) => m[1]);
      assert.deepEqual(ajenos, [], archivo);
    }
  });
  // Que la acción sea la que exige el servicio lo prueba aplicaciones/servicio/pruebas/turnstile.test.ts.
  it("las páginas que piden la prueba de Turnstile le dan su lugar dentro del formulario", () => {
    for (const nombre of ["index.html", "abrir-con-google.html"]) {
      const html = paginas.find((p) => p.archivo === path.join("entrar", nombre))?.html ?? "";
      assert.match(html, /<form id="formulario"[\s\S]*<div class="captcha" id="captcha" data-accion="[a-z_]+"><\/div>[\s\S]*<\/form>/, nombre);
    }
  });
  it("el script de Turnstile lo agrega comun/captcha.js, con sus avisos puestos antes de que empiece a cargar y una espera máxima", () => {
    const js = programas.find((p) => p.archivo === path.join("comun", "captcha.js"))?.js ?? "";
    assert.ok(js.includes(`const SCRIPT_DE_TURNSTILE = "${TURNSTILE}";`));
    const avisos = [js.indexOf('script.addEventListener("load"'), js.indexOf('script.addEventListener("error"')];
    const direccion = js.indexOf("script.src = SCRIPT_DE_TURNSTILE");
    assert.ok(avisos.every((i) => i > 0 && i < direccion), "los avisos van antes de la dirección");
    assert.match(js, /window\.setTimeout\(\(\) => fallo\(/);
    for (const nombre of ["entrar.js", "abrir-con-google.js"]) {
      const js = programas.find((p) => p.archivo === path.join("entrar", nombre))?.js ?? "";
      assert.match(js, /captcha: prueba \}/, nombre);
      assert.match(js, /renovarCaptcha\(captcha\)/, nombre);
    }
  });
});
