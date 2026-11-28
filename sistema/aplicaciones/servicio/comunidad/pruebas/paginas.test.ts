// Las páginas de la comunidad, armadas con datos de muestra (comunidad-etapa-2.md,
// sección 11): revisan lo mismo que las de la oficina. Todo texto sale del
// catálogo, todo texto de una persona sale escapado, un solo botón ámbar, lo que
// se toca mide 48 px, los colores salen de los papeles de la marca y pasan AA en
// claro y en oscuro, y ninguna página carga nada de otro sitio ni un programa.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import type { Autor, Espacio, HiloEnLista, HiloLeido, Presentacion } from "#modulos/comunidad";
import { describir, firmaDe } from "../frases.ts";
import { escapar } from "../html.ts";
import {
  paginaCerrada, paginaDeBuscar, paginaDeEspacios, paginaDeError, paginaDeInicio, paginaDelEspacio, paginaDelHilo, paginaDeNoExiste, paginaFuera,
  type Contexto, type Firmas,
} from "../paginas.ts";
import { TEXTOS, type ClaveDeTexto, type Textos } from "../textos.ts";

const SISTEMA = fileURLToPath(new URL("../../../../", import.meta.url));
const leer = (...partes: string[]): string => readFileSync(path.join(...partes), "utf8");
const estilos = leer(SISTEMA, "aplicaciones/oficina/comunidad/comunidad.css");
const medidas = leer(SISTEMA, "diseno/medidas.css");
const colores = leer(SISTEMA, "../marca/colores.css");

// ---------------------------------------------------------------------------
// Datos de muestra, con lo peor que puede escribir una persona
// ---------------------------------------------------------------------------

const AHORA = Date.UTC(2026, 10, 28, 15, 0, 0);
const HORA = 3_600_000;
const PELIGROSO = `<script>alert("hola")</script> & 'comillas' <b>negrita</b>`;
const id = (n: number): string => `0190f0f0-0000-7000-8000-${String(n).padStart(12, "0")}`;

const rosa: Presentacion = { enLaComunidad: true, nombre: "Rosa", rol: "duena", rubro: "bodega", rubroAmplio: null, region: "arequipa", tamano: "2-5" };
const luz: Presentacion = { enLaComunidad: true, nombre: `Luz ${PELIGROSO}`, rol: "dueno", rubro: null, rubroAmplio: "comercio", region: null, tamano: null };
const sePeFue: Presentacion = { enLaComunidad: false, nombre: null, rol: null, rubro: null, rubroAmplio: null, region: null, tamano: null };
const perfil = (n: number): Autor => ({ autoria: "perfil", perfil: id(n), firmaDeGuia: null });
const firmas: Firmas = {
  presentaciones: new Map([[id(101), rosa], [id(102), luz], [id(103), sePeFue]]),
  casos: new Map([[id(4), { rubro: null, rubroAmplio: "comercio", region: "lima", tamano: null }]]),
};

function hilo(n: number, cambios: Partial<HiloEnLista> = {}): HiloEnLista {
  return {
    raiz: id(n), tipo: "pregunta", espacio: "caja", segundoEspacio: "bodega", texto: `¿Pregunta ${String(n)}? ${PELIGROSO}`,
    autor: perfil(101), origen: "comunidad", respuestas: 2, personas: 14, publicadoMs: AHORA - 3 * HORA,
    tieneElegida: false, elegidaEsDelEquipo: false, siguiente: { clave: "123", raiz: id(n) }, ...cambios,
  };
}

const hilos: readonly HiloEnLista[] = [
  hilo(1),
  hilo(2, { autor: { autoria: "equipo", perfil: null, firmaDeGuia: null }, origen: "contenido_inicial", personas: 1, respuestas: 1, segundoEspacio: null }),
  hilo(3, { autor: perfil(103), personas: 0, respuestas: 0, publicadoMs: AHORA - 40 * 24 * HORA }),
  hilo(4, { autor: { autoria: "sin_firma", perfil: null, firmaDeGuia: null }, tieneElegida: true, elegidaEsDelEquipo: true }),
  hilo(5, { autor: { autoria: "guia", perfil: null, firmaDeGuia: { nombre: "Ana", rol: "duena", rubro: "ropa", region: "lima", tamano: "1" } }, origen: "guia" }),
];

const hiloLeido: HiloLeido = {
  publicacion: {
    id: id(5), tipo: "pregunta", espacio: "marketing", segundoEspacio: "ropa", texto: `¿Puedo mandar ofertas por WhatsApp?\n${PELIGROSO}`,
    autor: { autoria: "guia", perfil: null, firmaDeGuia: { nombre: "Ana", rol: "duena", rubro: "ropa", region: "lima", tamano: "1" } },
    procedencia: { origen: "guia", guia: { titulo: `Su lista de clientes ${PELIGROSO}`, ruta: "/blog/lista-de-clientes/" }, verificadaEl: "2026-11-25" },
    tambienEnLaGuia: 4, publicadoMs: AHORA - 8 * 24 * HORA, enCirculacion: true, respuestas: 2, personas: 9, elegida: id(20),
  },
  respuestas: [
    { id: id(20), nivel: 1, padre: id(5), texto: `Solo a quienes se lo pidieron. ${PELIGROSO}`, autor: { autoria: "equipo", perfil: null, firmaDeGuia: null },
      procedencia: { origen: "guia", guia: { titulo: "Su lista de clientes", ruta: "/blog/lista-de-clientes/" }, verificadaEl: "2026-11-25" },
      personas: 5, publicadoMs: AHORA - 7 * 24 * HORA, enCirculacion: true },
    { id: id(21), nivel: 1, padre: id(5), texto: null, autor: perfil(102), procedencia: { origen: "comunidad", guia: null, verificadaEl: null },
      personas: 0, publicadoMs: AHORA - 2 * HORA, enCirculacion: false },
    { id: id(22), nivel: 2, padre: id(21), texto: `Gracias, me sirvió. ${PELIGROSO}`, autor: perfil(102), procedencia: { origen: "comunidad", guia: null, verificadaEl: null },
      personas: 1, publicadoMs: AHORA - HORA, enCirculacion: true },
    { id: id(23), nivel: 1, padre: id(5), texto: "Lo que respondió quien preguntó, sin firma.", autor: { autoria: "quien_pregunto", perfil: null, firmaDeGuia: null },
      procedencia: { origen: "comunidad", guia: null, verificadaEl: null }, personas: 0, publicadoMs: AHORA - 30 * 60_000, enCirculacion: true },
  ],
  hayMas: true,
};

const espacios: readonly Espacio[] = [
  { codigo: "planilla", tipo: "tema" }, { codigo: "caja", tipo: "tema" }, { codigo: "bodega", tipo: "rubro" }, { codigo: "arequipa", tipo: "region" },
  { codigo: "oportunidades", tipo: "oportunidades" },
];

/** Las páginas, armadas con un catálogo dado. */
function paginas(textos: Textos): ReadonlyArray<{ readonly nombre: string; readonly html: string }> {
  const c: Contexto = { textos, ahoraMs: AHORA };
  const lista = { vista: "sirvio" as const, hilos, siguiente: { clave: "123", raiz: id(5) }, firmas };
  return [
    { nombre: "inicio", html: paginaDeInicio(c, lista).seguro },
    { nombre: "inicio, sin responder y vacío", html: paginaDeInicio(c, { vista: "sin_responder", hilos: [], siguiente: null, firmas }).seguro },
    { nombre: "espacios", html: paginaDeEspacios(c, espacios).seguro },
    { nombre: "un espacio", html: paginaDelEspacio(c, { codigo: "caja", tipo: "tema" }, textos["comunidad.espacio.caja"], { ...lista, vista: "nuevo" }).seguro },
    { nombre: "un hilo", html: paginaDelHilo(c, hiloLeido, firmas).seguro },
    { nombre: "un hilo sin respuestas", html: paginaDelHilo(c, { ...hiloLeido, respuestas: [], hayMas: false }, firmas).seguro },
    { nombre: "buscar, vacío", html: paginaDeBuscar(c, { estado: "vacia" }).seguro },
    { nombre: "buscar, largo", html: paginaDeBuscar(c, { estado: "larga", texto: PELIGROSO, tope: 100 }).seguro },
    { nombre: "buscar, hecho", html: paginaDeBuscar(c, { estado: "hecha", texto: PELIGROSO, hilos, firmas }).seguro },
    { nombre: "buscar, sin nada", html: paginaDeBuscar(c, { estado: "hecha", texto: "nada", hilos: [], firmas }).seguro },
    { nombre: "no existe", html: paginaDeNoExiste(c).seguro },
    { nombre: "ya no está", html: paginaFuera(c).seguro },
    { nombre: "cerrada", html: paginaCerrada(c).seguro },
    { nombre: "error", html: paginaDeError(c).seguro },
  ];
}

const reales = paginas(TEXTOS);

// ---------------------------------------------------------------------------
// Todo texto del catálogo
// ---------------------------------------------------------------------------

/** Un catálogo donde cada texto es su clave, con las marcas de lo que lleva: ⟦clave|{n}⟧. */
const marcado: Textos = Object.fromEntries(
  Object.entries(TEXTOS).map(([clave, valor]) => {
    const marcas = [...valor.matchAll(/\{[a-z]+\}/g)].map((m) => m[0]).join("");
    return [clave, `⟦${clave}${marcas === "" ? "" : `|${marcas}`}⟧`];
  }),
) as Textos;

const ENTIDADES: Readonly<Record<string, string>> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
const desescapar = (texto: string): string => texto.replace(/&(amp|lt|gt|quot|#39);/g, (e) => ENTIDADES[e] ?? e);

/** Lo que dicen los datos de muestra, que sí pueden aparecer tal cual. */
const DATOS = [
  ...hilos.map((h) => h.texto), hiloLeido.publicacion.texto ?? "", ...hiloLeido.respuestas.map((r) => r.texto ?? ""),
  "Rosa", luz.nombre ?? "", "Ana", `Su lista de clientes ${PELIGROSO}`, "Su lista de clientes", PELIGROSO, "nada",
].filter((t) => t !== "").sort((a, b) => b.length - a.length);

/** Lo que queda de un texto después de sacar todas las claves del catálogo y todos los datos. */
function sinCatalogoNiDatos(texto: string): string {
  let resto = desescapar(texto);
  for (let i = 0; i < 10 && resto.includes("⟦"); i += 1) resto = resto.replace(/⟦[^⟦⟧]*⟧/g, " ");
  for (const dato of DATOS) resto = resto.split(dato).join(" ");
  return resto;
}

// Lo que dicen los atributos técnicos, que no son texto para leer.
const TECNICOS = new Set(["utf-8", "width=device-width, initial-scale=1", "light dark", "noindex", "(prefers-color-scheme: dark)", "", "off", "image/svg+xml", "stylesheet", "icon", "search", "get"]);

describe("el catálogo de textos (EX-19)", () => {
  const marcadas = paginas(marcado);

  it("ninguna página escribe un texto a mano: solo claves del catálogo y lo que escribió una persona", () => {
    for (const { nombre, html } of marcadas) {
      const visible = html.replace(/<!doctype html>/i, "").replace(/<svg\b[\s\S]*?<\/svg>/g, "").replace(/<[^>]*>/g, " ");
      // Lo que queda de un recorte de un dato (el título de un hilo) también es un dato: sale de la base.
      const resto = sinCatalogoNiDatos(visible).replace(/[¿?]Pregunta \d[^⟦]*/g, " ").trim();
      assert.equal(resto, "", `${nombre} escribe a mano: «${resto.slice(0, 80)}»`);
    }
  });

  it("los atributos que se leen (aria-label, placeholder, alt, la descripción) también salen del catálogo", () => {
    for (const { nombre, html } of marcadas) {
      for (const m of html.matchAll(/\s(aria-label|placeholder|alt|content|value|title)="([^"]*)"/g)) {
        const valor = m[2] ?? "";
        if (TECNICOS.has(valor) || /^\d+$/.test(valor)) continue;
        // La descripción para Google de un hilo es el comienzo de su texto: un dato.
        const resto = sinCatalogoNiDatos(valor).replace(/[¿?]Puedo mandar ofertas[^⟦]*/g, " ").trim();
        assert.equal(resto, "", `${nombre}: ${m[1] ?? ""}="${valor}"`);
      }
    }
  });

  it("toda clave que usan las páginas existe, y cada familia tiene sus textos", () => {
    for (const { nombre, html } of reales) assert.ok(!html.includes("⟦"), nombre);
    const c: Contexto = { textos: TEXTOS, ahoraMs: AHORA };
    assert.equal(describir(c.textos, rosa), "Dueña de una bodega en Arequipa, 2 a 5 personas");
    assert.equal(describir(c.textos, luz), "Dueño de un comercio");
    assert.equal(describir(c.textos, { rol: null, rubro: null, rubroAmplio: "comercio", region: "lima", tamano: null }), "Un comercio en Lima");
    assert.equal(describir(c.textos, { rol: "cuentas", rubro: null, rubroAmplio: null, region: "cusco", tamano: null }), "Lleva las cuentas en Cusco");
    assert.equal(describir(c.textos, { rol: null, rubro: null, rubroAmplio: null, region: null, tamano: "2-5" }), null);
    assert.deepEqual(firmaDe(c.textos, perfil(103), sePeFue, undefined), { nombre: "Alguien que dejó la comunidad", detalle: null });
  });
});

describe("lo que escribe una persona sale escapado", () => {
  it("ningún texto de una persona se vuelve una etiqueta", () => {
    for (const { nombre, html } of reales) {
      assert.doesNotMatch(html, /<script/i, nombre);
      assert.doesNotMatch(html, /<b>negrita<\/b>/, nombre);
    }
    const hiloHtml = reales.find((p) => p.nombre === "un hilo")?.html ?? "";
    assert.ok(hiloHtml.includes(escapar(PELIGROSO)));
  });

  it("ninguna página carga un programa, ni nada de otro sitio", () => {
    for (const { nombre, html } of reales) {
      assert.doesNotMatch(html, /<script\b|\son[a-z]+=/i, nombre);
      for (const m of html.matchAll(/\s(?:src|href|srcset|action)="([^"]*)"/g)) assert.match(m[1] ?? "", /^\/(?!\/)/, `${nombre}: ${m[1] ?? ""}`);
    }
  });
});

describe("cómo se ve y cómo se toca", () => {
  it("un solo botón ámbar por pantalla (EX-10)", () => {
    for (const { nombre, html } of reales) assert.ok((html.match(/boton-principal/g) ?? []).length <= 1, nombre);
  });

  it("todo lo que se toca mide 48 px (EX-18), salvo un enlace dentro de una frase", () => {
    const px = (nombre: string): number => Number(new RegExp(`--${nombre}:\\s*(\\d+)px`).exec(medidas)?.[1]);
    assert.ok(px("toque") >= 48);
    const CLASES = ["hilo", "boton", "accion", "pestana", "indice-enlace", "miga-enlace", "barra-enlace", "logo"];
    for (const clase of CLASES) {
      const regla = new RegExp(`(^|\\n)\\.${clase} \\{[^}]*min-height: var\\(--toque\\)`);
      assert.match(estilos, regla, clase);
    }
    assert.match(estilos, /input\[type="search"\] \{[^}]*min-height: var\(--toque\)/);
    for (const { nombre, html } of reales) {
      for (const m of html.matchAll(/<(a|button)\b([^>]*)>/g)) {
        const clases = /class="([^"]*)"/.exec(m[2] ?? "")?.[1]?.split(/\s+/) ?? [];
        assert.ok(clases.some((c) => CLASES.includes(c) || c === "enlace-en-el-texto"), `${nombre}: <${m[1] ?? ""}${m[2] ?? ""}>`);
      }
    }
  });

  it("los colores salen solo de los papeles de marca/colores.css (EX-17)", () => {
    for (const [, propiedad, valor] of estilos.matchAll(/(?:^|[;{\s])((?:background|color|border(?:-[a-z]+)?|outline)):\s*([^;}]+)/g)) {
      if (propiedad === undefined || valor === undefined) continue;
      const sinMedidas = valor
        .replace(/linear-gradient\(90deg,/g, "")
        .replace(/var\(--[a-z0-9-]+\)/g, "")
        .replace(/\b\d+(\.\d+)?%/g, "")
        .replace(/\b(solid|none|transparent|inherit|currentColor|0)\b/g, "")
        .replace(/[,()\s]/g, "");
      assert.equal(sinMedidas, "", `${propiedad}: ${valor}`);
    }
  });

  // ---------- Contraste, como en la oficina ----------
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

  // Cada pareja de papeles que se pinta junta en las páginas de la comunidad (WCAG 2.2 AA: 4.5 para el texto).
  const PAREJAS: ReadonlyArray<readonly [string, string, number]> = [
    ["tinta", "fondo", 4.5], ["tinta", "tarjeta", 4.5], ["tinta", "hielo", 4.5], ["texto-2", "fondo", 4.5], ["texto-2", "tarjeta", 4.5],
    ["texto-2", "superficie", 4.5], ["texto-3", "tarjeta", 4.5], ["texto-3", "fondo", 4.5], ["enlace", "fondo", 4.5], ["enlace", "tarjeta", 4.5],
    ["enlace", "superficie", 4.5], ["boton-texto", "boton", 4.5], ["boton-2-texto", "boton-2", 4.5], ["correcto", "correcto-fondo", 4.5],
    ["aviso", "aviso-fondo", 4.5], ["fondo", "tinta", 4.5],
  ];
  // Lo que no lleva texto encima: la franja de la marca, los bordes y el anillo del foco.
  const SIN_TEXTO = new Set(["borde", "borde-fuerte", "resalte", "cobalto", "azul-real", "celeste", "celeste-claro", "ambar-claro", "ambar", "ambar-tostado"]);

  it("cada pareja de texto y fondo pasa AA, en claro y en oscuro (EX-18)", () => {
    for (const [nombre, tema] of [["claro", claro], ["oscuro", oscuro]] as const) {
      for (const [texto, fondo, minimo] of PAREJAS) {
        const c = contraste(valor(tema, texto), valor(tema, fondo));
        assert.ok(c >= minimo, `${nombre}: --${texto} sobre --${fondo} da ${c.toFixed(2)}, pide ${String(minimo)}`);
      }
    }
  });

  it("todo papel de color que usa la comunidad está medido en una pareja o no lleva texto", () => {
    const medidos = new Set(PAREJAS.flatMap(([a, b]) => [a, b]));
    const usados = new Set([...estilos.matchAll(/var\(--([a-z0-9-]+)\)/g)].map((m) => m[1] ?? "").filter((p) => claro.has(p)));
    assert.deepEqual([...usados].filter((p) => !medidos.has(p) && !SIN_TEXTO.has(p)), []);
  });
});

describe("lo que se dice", () => {
  const c: Contexto = { textos: TEXTOS, ahoraMs: AHORA };
  const decirClave = (clave: ClaveDeTexto): string => TEXTOS[clave];

  it("las firmas: sin firma con su caso, el equipo, quien preguntó y quien dejó la comunidad", () => {
    const inicio = reales.find((p) => p.nombre === "inicio")?.html ?? "";
    assert.ok(inicio.includes("Alguien de la comunidad"));
    assert.ok(inicio.includes("Un comercio en Lima"));
    assert.ok(inicio.includes(decirClave("comunidad.firma.equipo")));
    assert.ok(inicio.includes(decirClave("comunidad.firma.dejo")));
    assert.ok(inicio.includes("Dueña de una tienda de ropa o calzado en Lima, 1 persona"));
    assert.ok(inicio.includes("A 14 dueños les sirvió") && inicio.includes("A 1 dueño le sirvió"));
    assert.ok(inicio.includes("Hace 3 horas") && inicio.includes("Hace 1 mes"));
    assert.ok(inicio.includes("Caja, cobros y reclamos, y bodega"));
    assert.ok(inicio.includes(decirClave("comunidad.hilo.respondida-por-el-equipo")));
    assert.ok(inicio.includes(decirClave("comunidad.hilo.ejemplo")));
  });

  it("un hilo: la elegida arriba, lo retirado sin su texto pero con su respuesta, y de dónde vino lo de la guía", () => {
    const h = reales.find((p) => p.nombre === "un hilo")?.html ?? "";
    const elegida = h.indexOf(decirClave("comunidad.hilo.elegida"));
    const retirada = h.indexOf(decirClave("comunidad.hilo.retirada"));
    assert.ok(elegida > 0 && retirada > elegida);
    assert.ok(h.includes(escapar("Gracias, me sirvió.")));
    assert.ok(h.includes("Verificada contra la norma el 25 de noviembre de 2026."));
    assert.ok(h.includes(decirClave("comunidad.firma.quien-pregunto")));
    assert.ok(h.includes("A mí también me pasa: 4, desde la guía"));
    assert.ok(h.includes(decirClave("comunidad.hilo.hay-mas")));
    assert.ok(h.includes('href="/espacio/marketing"') && h.includes('href="/espacio/ropa"'));
    void c;
  });

  it("las páginas que no se guardan en Google lo dicen", () => {
    for (const nombre of ["no existe", "ya no está", "cerrada", "error", "buscar, hecho"]) {
      assert.match(reales.find((p) => p.nombre === nombre)?.html ?? "", /<meta name="robots" content="noindex">/, nombre);
    }
    for (const nombre of ["inicio", "un hilo", "espacios", "un espacio"]) {
      assert.doesNotMatch(reales.find((p) => p.nombre === nombre)?.html ?? "", /noindex/, nombre);
    }
  });

  it("los espacios: temas y rubros; ni regiones ni oportunidades, que todavía no reciben publicaciones", () => {
    const h = reales.find((p) => p.nombre === "espacios")?.html ?? "";
    assert.ok(h.includes('href="/espacio/caja"') && h.includes('href="/espacio/bodega"'));
    assert.ok(!h.includes('href="/espacio/arequipa"') && !h.includes('href="/espacio/oportunidades"'));
  });
});
