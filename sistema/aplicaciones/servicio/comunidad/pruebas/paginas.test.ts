// Las páginas de la comunidad, armadas con datos de muestra (comunidad-etapa-2.md,
// sección 11): revisan lo mismo que las de la oficina. Todo texto sale del
// catálogo, todo texto de una persona sale escapado, un solo botón ámbar, lo que
// se toca mide 48 px, los colores salen de los papeles de la marca y pasan AA en
// claro y en oscuro, nada lleva sombra en reposo, el movimiento usa sus medidas
// y se queda quieto con «reducir movimiento», los colores de estado van solo
// en un estado, los enlaces van subrayados, ninguna página carga nada de otro sitio ni un programa, y
// toda página lleva el pie del sitio y la invitación a preguntar en las guías.
// Y lo de la apariencia que se puede revisar solo: la letra de la marca es la
// del sitio y se declara, los anchos de la hoja son los de medidas.css, y el
// sello «Sale de una guía verificada» dice lo mismo en la lista y en el hilo.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import type { Autor, Espacio, FuenteLeida, HiloEnLista, HiloLeido, PrimeraRespuesta, Presentacion, RespuestaLeida } from "#modulos/comunidad";
import { cuando, delDia, describir, diaEn, fecha, firmaDe, type Reloj } from "../frases.ts";
import { escapar } from "../html.ts";
import {
  DEL_SITIO, paginaCerrada, paginaDeBuscar, paginaDeEspacios, paginaDeError, paginaDeInicio, paginaDelEspacio, paginaDelHilo, paginaDeNoExiste,
  paginaFuera, type Contexto, type Firmas,
} from "../paginas.ts";
import { IDIOMA, TEXTOS, type ClaveDeTexto, type Textos } from "../textos.ts";
import { ORIGENES_DE_PRUEBA } from "./montaje.ts";

const SISTEMA = fileURLToPath(new URL("../../../../", import.meta.url));
const leer = (...partes: string[]): string => readFileSync(path.join(...partes), "utf8");
const estilos = leer(SISTEMA, "aplicaciones/oficina/comunidad/comunidad.css");
const medidas = leer(SISTEMA, "diseno/medidas.css");
const letras = leer(SISTEMA, "diseno/letras.css");
const colores = leer(SISTEMA, "../marca/colores.css");

// ---------------------------------------------------------------------------
// Datos de muestra, con lo peor que puede escribir una persona
// ---------------------------------------------------------------------------

// Las 10 de la mañana del 28 de noviembre en Lima: las 15:00 en UTC.
const AHORA = Date.UTC(2026, 10, 28, 15, 0, 0);
const HORA = 3_600_000;
/** La zona horaria del país de la comunidad de prueba (nucleo.pais.zona_horaria del Perú). */
const ZONA = "America/Lima";
const PELIGROSO = `<script>alert("hola")</script> & 'comillas' <b>negrita</b>`;
const id = (n: number): string => `0190f0f0-0000-7000-8000-${String(n).padStart(12, "0")}`;

const rosa: Presentacion = { enLaComunidad: true, nombre: "Rosa", rol: "duena", rubro: "bodega", rubroAmplio: null, region: "arequipa", tamano: "2-5" };
const luz: Presentacion = { enLaComunidad: true, nombre: `Luz ${PELIGROSO}`, rol: "dueno", rubro: null, rubroAmplio: "comercio", region: null, tamano: null };
const sePeFue: Presentacion = { enLaComunidad: false, nombre: null, rol: null, rubro: null, rubroAmplio: null, region: null, tamano: null };
const perfil = (n: number): Autor => ({ autoria: "perfil", perfil: id(n), firmaDeGuia: null });

const espacio = (codigo: string, tipo: Espacio["tipo"], vivo = true): Espacio =>
  ({ codigo, tipo, rubro: tipo === "rubro" ? codigo : null, region: tipo === "region" ? codigo : null, vivo });
const espacios: readonly Espacio[] = [
  espacio("planilla", "tema"), espacio("caja", "tema"), espacio("marketing", "tema"), espacio("bodega", "rubro"), espacio("ropa", "rubro"),
  espacio("botica", "rubro"), espacio("arequipa", "region"), espacio("oportunidades", "oportunidades"), espacio("viejo", "tema", false),
];
const firmas: Firmas = {
  presentaciones: new Map([[id(101), rosa], [id(102), luz], [id(103), sePeFue]]),
  casos: new Map([[id(4), { rubro: null, rubroAmplio: "comercio", region: "lima", tamano: null }]]),
  espacios: new Map(espacios.map((e) => [e.codigo, e])),
  espaciosDeCadaPerfil: new Map(),
};
const CAJA = { codigo: "caja", tipo: "tema" } as const;
const BODEGA = { codigo: "bodega", tipo: "rubro" } as const;

function hilo(n: number, cambios: Partial<HiloEnLista> = {}): HiloEnLista {
  return {
    raiz: id(n), tipo: "pregunta", espacio: CAJA, segundoEspacio: BODEGA, texto: `¿Pregunta ${String(n)}? ${PELIGROSO}`,
    autor: perfil(101), origen: "comunidad", respuestas: 2, personas: 14, publicadoMs: AHORA - 3 * HORA,
    tieneElegida: false, elegidaEsDelEquipo: false, primeraRespuesta: null, siguiente: { clave: "123", raiz: id(n) }, ...cambios,
  };
}

const SIN_ORIGEN = { guia: null, verificadaEl: null, fuentes: [] } as const;
/** Una guía de donde sale una respuesta de ejemplo, verificada y al día. */
const horasExtra: FuenteLeida = { titulo: "Horas extra", ruta: "/blog/horas-extra/", verificadaEl: "2026-11-21", hayVersionNueva: false, archivada: false };
/** La respuesta de ejemplo del equipo, de una guía verificada: lleva el sello. */
const delEquipo: PrimeraRespuesta = {
  texto: `Cada hora extra vale su hora normal más un recargo. ${PELIGROSO}`, autoria: "equipo",
  procedencia: { origen: "contenido_inicial", guia: null, verificadaEl: null, fuentes: [horasExtra] },
};
/** La misma, cuando la guía se verificó después: queda para revisar y no lleva el sello. */
const paraRevisar: PrimeraRespuesta = { ...delEquipo, procedencia: { ...delEquipo.procedencia, fuentes: [{ ...horasExtra, hayVersionNueva: true }] } };
/** Lo que respondió una persona: nunca lleva el sello. */
const deUnaPersona: PrimeraRespuesta = { texto: "Yo anoto cada Yape en el cuaderno.", autoria: "perfil", procedencia: { origen: "comunidad", ...SIN_ORIGEN } };

const hilos: readonly HiloEnLista[] = [
  hilo(1, { primeraRespuesta: deUnaPersona }),
  hilo(2, { autor: { autoria: "equipo", perfil: null, firmaDeGuia: null }, origen: "contenido_inicial", personas: 1, respuestas: 1, segundoEspacio: null, primeraRespuesta: delEquipo }),
  hilo(3, { autor: perfil(103), personas: 0, respuestas: 0, publicadoMs: AHORA - 40 * 24 * HORA }),
  // Lo sin firma va solo en un tema (la base no le deja un segundo espacio).
  hilo(4, { autor: { autoria: "sin_firma", perfil: null, firmaDeGuia: null }, segundoEspacio: null, tieneElegida: true, elegidaEsDelEquipo: true, primeraRespuesta: paraRevisar }),
  hilo(5, { autor: { autoria: "guia", perfil: null, firmaDeGuia: { nombre: "Ana", rol: "duena", rubro: "ropa", region: "lima", tamano: "1" } }, origen: "guia" }),
];

const hiloLeido: HiloLeido = {
  publicacion: {
    id: id(5), tipo: "pregunta", espacio: { codigo: "marketing", tipo: "tema" }, segundoEspacio: { codigo: "ropa", tipo: "rubro" },
    texto: `¿Puedo mandar ofertas por WhatsApp?\n${PELIGROSO}`,
    autor: { autoria: "guia", perfil: null, firmaDeGuia: { nombre: "Ana", rol: "duena", rubro: "ropa", region: "lima", tamano: "1" } },
    procedencia: { origen: "guia", guia: { titulo: `Su lista de clientes ${PELIGROSO}`, ruta: "/blog/lista-de-clientes/" }, verificadaEl: "2026-11-25", fuentes: [] },
    tambienEnLaGuia: 4, publicadoMs: AHORA - 8 * 24 * HORA, enCirculacion: true, respuestas: 2, personas: 9, elegida: id(20),
  },
  respuestas: [
    { id: id(20), nivel: 1, padre: id(5), texto: `Solo a quienes se lo pidieron. ${PELIGROSO}`, autor: { autoria: "equipo", perfil: null, firmaDeGuia: null },
      procedencia: { origen: "guia", guia: { titulo: "Su lista de clientes", ruta: "/blog/lista-de-clientes/" }, verificadaEl: "2026-11-25", fuentes: [] },
      personas: 5, publicadoMs: AHORA - 7 * 24 * HORA, enCirculacion: true },
    { id: id(21), nivel: 1, padre: id(5), texto: null, autor: perfil(102), procedencia: { origen: "comunidad", guia: null, verificadaEl: null, fuentes: [] },
      personas: 0, publicadoMs: AHORA - 2 * HORA, enCirculacion: false },
    { id: id(22), nivel: 2, padre: id(21), texto: `Gracias, me sirvió. ${PELIGROSO}`, autor: perfil(102), procedencia: { origen: "comunidad", guia: null, verificadaEl: null, fuentes: [] },
      personas: 1, publicadoMs: AHORA - HORA, enCirculacion: true },
    { id: id(23), nivel: 1, padre: id(5), texto: "Lo que respondió quien preguntó, sin firma.", autor: { autoria: "quien_pregunto", perfil: null, firmaDeGuia: null },
      procedencia: { origen: "comunidad", guia: null, verificadaEl: null, fuentes: [] }, personas: 0, publicadoMs: AHORA - 30 * 60_000, enCirculacion: true },
  ],
  hayMas: true,
};

/** Un hilo cuya publicación quien la escribió retiró: siguen las respuestas de los demás. */
const hiloRetirado: HiloLeido = { ...hiloLeido, publicacion: { ...hiloLeido.publicacion, autor: perfil(101), texto: null, enCirculacion: false } };

/**
 * Un hilo de una guía que el equipo quitó (el sitio la archivó, o su corrección
 * espera): la pregunta y la respuesta del equipo fuera, y siguen las de los demás.
 */
const hiloQuitado: HiloLeido = {
  ...hiloLeido,
  publicacion: { ...hiloLeido.publicacion, texto: null, enCirculacion: false, elegida: null },
  respuestas: [
    ...hiloLeido.respuestas.filter((r) => r.id === id(20)).map((r): RespuestaLeida => ({ ...r, texto: null, enCirculacion: false })),
    { id: id(24), nivel: 2, padre: id(20), texto: "A mí el contador me dijo lo mismo.", autor: perfil(101), procedencia: { origen: "comunidad", guia: null, verificadaEl: null, fuentes: [] },
      personas: 0, publicadoMs: AHORA - HORA, enCirculacion: true },
  ],
};
const deUnaGuia: Autor = hiloLeido.publicacion.autor;

const contexto = (textos: Textos): Contexto => ({ textos, idioma: IDIOMA, ahoraMs: AHORA, zona: ZONA, ...ORIGENES_DE_PRUEBA });

/** Las páginas, armadas con un catálogo dado. */
function paginas(textos: Textos): ReadonlyArray<{ readonly nombre: string; readonly html: string }> {
  const c = contexto(textos);
  const lista = { vista: "sirvio" as const, desde: null, hilos, siguiente: { clave: "123", raiz: id(5) }, firmas };
  return [
    { nombre: "inicio", html: paginaDeInicio(c, lista).seguro },
    { nombre: "inicio, sin responder y vacío", html: paginaDeInicio(c, { vista: "sin_responder", desde: null, hilos: [], siguiente: null, firmas }).seguro },
    { nombre: "espacios", html: paginaDeEspacios(c, espacios).seguro },
    { nombre: "un espacio", html: paginaDelEspacio(c, espacio("caja", "tema"), textos["comunidad.espacio.caja"], { ...lista, vista: "nuevo", desde: { clave: "77", raiz: id(9) } }).seguro },
    { nombre: "oportunidades", html: paginaDelEspacio(c, espacio("oportunidades", "oportunidades"), textos["comunidad.espacio.oportunidades"], lista).seguro },
    { nombre: "inicio, con cursor", html: paginaDeInicio(c, { ...lista, desde: { clave: "77", raiz: id(9) } }).seguro },
    { nombre: "un hilo", html: paginaDelHilo(c, hiloLeido, firmas).seguro },
    { nombre: "un hilo sin respuestas", html: paginaDelHilo(c, { ...hiloLeido, respuestas: [], hayMas: false }, firmas).seguro },
    { nombre: "un hilo retirado", html: paginaDelHilo(c, hiloRetirado, firmas).seguro },
    { nombre: "un hilo quitado por el equipo", html: paginaDelHilo(c, hiloQuitado, firmas).seguro },
    { nombre: "buscar, vacío", html: paginaDeBuscar(c, { estado: "vacia" }).seguro },
    { nombre: "buscar, largo", html: paginaDeBuscar(c, { estado: "larga", texto: PELIGROSO, tope: 100 }).seguro },
    { nombre: "buscar, hecho", html: paginaDeBuscar(c, { estado: "hecha", texto: PELIGROSO, hilos, hayMas: true, firmas }).seguro },
    { nombre: "buscar, sin nada", html: paginaDeBuscar(c, { estado: "hecha", texto: "nada", hilos: [], hayMas: false, firmas }).seguro },
    { nombre: "no existe", html: paginaDeNoExiste(c).seguro },
    { nombre: "ya no está", html: paginaFuera(c, perfil(101)).seguro },
    { nombre: "ya no está, quitada por el equipo", html: paginaFuera(c, deUnaGuia).seguro },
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
  ...hilos.map((h) => h.texto), ...[delEquipo, deUnaPersona].map((r) => r.texto), "Horas extra", hiloLeido.publicacion.texto ?? "", ...[...hiloLeido.respuestas, ...hiloQuitado.respuestas].map((r) => r.texto ?? ""),
  "Rosa", luz.nombre ?? "", "Ana", `Su lista de clientes ${PELIGROSO}`, "Su lista de clientes", PELIGROSO, "nada",
].filter((t) => t !== "").sort((a, b) => b.length - a.length);

/** Lo que queda de un texto después de sacar todas las claves del catálogo y todos los datos. */
function sinCatalogoNiDatos(texto: string): string {
  let resto = desescapar(texto);
  for (let i = 0; i < 10 && resto.includes("⟦"); i += 1) resto = resto.replace(/⟦[^⟦⟧]*⟧/g, " ");
  for (const dato of DATOS) resto = resto.split(dato).join(" ");
  // Una fecha la escribe el formateador del idioma, no el catálogo (EX-19): «19/10/2026».
  return resto.replace(FECHA_ESCRITA, " ");
}
const FECHA_ESCRITA = /\b[0-9]{2}\/[0-9]{2}\/[0-9]{4}\b/g;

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
    const c = contexto(TEXTOS);
    assert.equal(describir(c.textos, rosa), "Dueña de una bodega en Arequipa, 2 a 5 personas");
    assert.equal(describir(c.textos, luz), "Dueño de un comercio");
    assert.equal(describir(c.textos, { rol: null, rubro: null, rubroAmplio: "comercio", region: "lima", tamano: null }), "Un comercio en Lima");
    // Sin nada del negocio, el rol dice que es de un negocio: nunca «Trabaja en» suelto.
    assert.equal(describir(c.textos, { rol: "cuentas", rubro: null, rubroAmplio: null, region: "cusco", tamano: null }), "Lleva las cuentas de un negocio en Cusco");
    assert.equal(describir(c.textos, { rol: "trabaja", rubro: null, rubroAmplio: null, region: null, tamano: null }), "Trabaja en un negocio");
    assert.equal(describir(c.textos, { rol: null, rubro: null, rubroAmplio: null, region: null, tamano: "2-5" }), null);
    assert.deepEqual(firmaDe(c.textos, perfil(103), sePeFue, undefined), { nombre: "Alguien que dejó la comunidad", detalle: null });
  });
});

describe("las fechas (EX-19)", () => {
  const reloj = (ahoraMs: number): Reloj => ({ idioma: IDIOMA, zona: ZONA, ahoraMs });
  /** Un instante en la hora de Lima (UTC-5, sin horario de verano). */
  const enLima = (mes: number, dia: number, hora: number, minuto = 0): number => Date.UTC(2026, mes - 1, dia, hora + 5, minuto);
  const VERIFICADA = { hoy: "comunidad.hilo.verificada-hoy", ayer: "comunidad.hilo.verificada-ayer", otro: "comunidad.hilo.verificada-el" } as const;

  it("EX-19: junto a lo publicado, «Hoy», «Ayer» o el día con su mes y su año en cuatro cifras", () => {
    const r = reloj(enLima(11, 28, 10));
    assert.equal(cuando(TEXTOS, r, enLima(11, 28, 7)), "Hoy");
    assert.equal(cuando(TEXTOS, r, enLima(11, 28, 0, 1)), "Hoy");
    assert.equal(cuando(TEXTOS, r, enLima(11, 27, 9)), "Ayer");
    assert.equal(cuando(TEXTOS, r, enLima(11, 26, 23, 59)), "26/11/2026");
    assert.equal(cuando(TEXTOS, r, enLima(10, 19, 10)), "19/10/2026");
    assert.equal(cuando(TEXTOS, r, Date.UTC(2025, 11, 31, 12)), "31/12/2025");
  });

  it("EX-19: hoy y ayer se cuentan con el día del país, en su zona horaria, nunca con el de UTC", () => {
    // Las 23:30 del 27 en Lima ya son el 28 en UTC: para Lima fue ayer.
    assert.equal(cuando(TEXTOS, reloj(enLima(11, 28, 10)), enLima(11, 27, 23, 30)), "Ayer");
    // Las 23:30 del 27 en Lima, mirado a las 23:50: sigue siendo hoy, aunque en UTC ya sea el 28.
    assert.equal(cuando(TEXTOS, reloj(enLima(11, 27, 23, 50)), enLima(11, 27, 9)), "Hoy");
    // Diez minutos después de la medianoche de Lima, lo de las 23:50 fue ayer.
    assert.equal(cuando(TEXTOS, reloj(enLima(11, 28, 0, 10)), enLima(11, 27, 23, 50)), "Ayer");
    assert.equal(diaEn(IDIOMA, ZONA, enLima(11, 27, 23, 30)), "2026-11-27");
    assert.equal(diaEn(IDIOMA, "UTC", enLima(11, 27, 23, 30)), "2026-11-28");
    // El primero del mes y del año: ayer es el último día del anterior.
    assert.equal(cuando(TEXTOS, reloj(enLima(1, 1, 8)), Date.UTC(2025, 11, 31, 20)), "Ayer");
  });

  it("EX-19: un día AAAA-MM-DD se escribe con el formateador del idioma, sin correrse, y uno sin forma no se muestra", () => {
    assert.equal(fecha(IDIOMA, "2026-11-25"), "25/11/2026");
    assert.equal(fecha(IDIOMA, "2026-01-01"), "01/01/2026");
    assert.equal(fecha(IDIOMA, "2026-12-31"), "31/12/2026");
    for (const malo of ["25/11/2026", "2026-11-25T10:00:00Z", "2026-02-30", "2026-13-01", ""]) assert.equal(fecha(IDIOMA, malo), null, malo);
  });

  it("EX-19: una frase con fecha tiene una clave para hoy, otra para ayer y otra para los demás días, nunca un pedazo pegado", () => {
    const r = reloj(enLima(11, 28, 0, 30));
    assert.deepEqual(delDia(r, "2026-11-28", VERIFICADA), { clave: VERIFICADA.hoy, fecha: "28/11/2026" });
    assert.deepEqual(delDia(r, "2026-11-27", VERIFICADA), { clave: VERIFICADA.ayer, fecha: "27/11/2026" });
    assert.deepEqual(delDia(r, "2026-11-21", VERIFICADA), { clave: VERIFICADA.otro, fecha: "21/11/2026" });
    assert.equal(delDia(r, "no es un día", VERIFICADA), null);
    assert.equal(TEXTOS[VERIFICADA.hoy], "Verificada hoy");
    assert.equal(TEXTOS[VERIFICADA.ayer], "Verificada ayer");
  });

  it("EX-19: en la lista y en el hilo, lo verificado hoy o ayer lo dice con su clave", () => {
    const c = { ...contexto(TEXTOS), ahoraMs: enLima(11, 21, 18) };
    const conVerificada = (verificadaEl: string): string => paginaDeInicio(c, {
      vista: "sirvio", desde: null, siguiente: null, firmas,
      hilos: [hilo(2, { primeraRespuesta: { ...delEquipo, procedencia: { ...delEquipo.procedencia, fuentes: [{ ...horasExtra, verificadaEl }] } } })],
    }).seguro;
    assert.ok(conVerificada("2026-11-21").includes("Verificada hoy"));
    assert.ok(conVerificada("2026-11-20").includes("Verificada ayer"));
    assert.ok(conVerificada("2026-11-19").includes("Verificada el 19/11/2026"));
    const deLaGuia = (verificadaEl: string): string => paginaDelHilo(c, {
      ...hiloLeido,
      respuestas: hiloLeido.respuestas.map((r) => (r.procedencia.origen === "guia" ? { ...r, procedencia: { ...r.procedencia, verificadaEl } } : r)),
    }, firmas).seguro;
    assert.ok(deLaGuia("2026-11-21").includes("Verificada contra la norma hoy."));
    assert.ok(deLaGuia("2026-11-20").includes("Verificada contra la norma ayer."));
  });

  it("EX-19: ninguna página escribe un mes con letras, un año en dos cifras ni «Hace»", () => {
    const MES = /\b(de|del) (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b/i;
    for (const { nombre, html } of reales) {
      assert.doesNotMatch(html, MES, nombre);
      assert.doesNotMatch(html, /\bHace (un|[0-9])/, nombre);
      assert.doesNotMatch(html, /\b[0-9]{2}\/[0-9]{2}\/[0-9]{2}\b(?!\d)/, nombre);
    }
    for (const [clave, valor] of Object.entries(TEXTOS)) assert.doesNotMatch(valor, /^Hace\b/, clave);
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

  it("ninguna página carga un programa, ni nada de otro sitio; solo enlaza a la comunidad, al sitio y al correo del equipo", () => {
    const { origen, sitio } = ORIGENES_DE_PRUEBA;
    const propio = /^\/(?!\/)/;
    for (const { nombre, html } of reales) {
      assert.doesNotMatch(html, /<script\b|\son[a-z]+=/i, nombre);
      // Lo que se carga (estilos, íconos, imágenes) y adonde va un formulario: solo de la comunidad.
      for (const m of html.matchAll(/\s(?:src|srcset|action)="([^"]*)"/g)) assert.match(m[1] ?? "", propio, `${nombre}: ${m[1] ?? ""}`);
      for (const m of html.matchAll(/<link rel="(?:stylesheet|icon|preload)" href="([^"]*)"/g)) assert.match(m[1] ?? "", propio, `${nombre}: ${m[1] ?? ""}`);
      for (const m of html.matchAll(/<link rel="canonical" href="([^"]*)"/g)) assert.ok((m[1] ?? "").startsWith(`${origen}/`), `${nombre}: ${m[1] ?? ""}`);
      // Un enlace lleva a la comunidad, al sitio de Coddvisor o al correo del equipo, nunca a otro lado.
      for (const m of html.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)) {
        const destino = m[1] ?? "";
        assert.ok(propio.test(destino) || destino.startsWith(`${sitio}/`) || destino === `mailto:${TEXTOS["comunidad.pie.correo-del-equipo"]}`, `${nombre}: ${destino}`);
      }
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
    const CLASES = ["hilo", "boton", "accion", "pestana", "indice-enlace", "miga-enlace", "barra-enlace", "cabecera-enlace", "al-lado-enlace", "logo", "pie-enlace"];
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

  // ---------- La profundidad, los estados y los enlaces, como en la oficina ----------

  /** Las reglas de la hoja, en su orden: el selector y lo que declara. */
  const reglas = [...estilos.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selector: (m[1] ?? "").trim(),
    declara: new Map([...(m[2] ?? "").matchAll(/([a-z-]+)\s*:\s*([^;]+)/g)].map((d) => [d[1] ?? "", (d[2] ?? "").trim()])),
  }));

  /** Lo que flota sobre la pantalla (un diálogo, un menú) puede llevar sombra. Hoy nada flota en la comunidad. */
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
  // Esta parte es igual en aplicaciones/oficina/pruebas/paginas.test.ts.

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
    // Un componente de estado lleva «aviso», «estado» o «elegida» (la respuesta que le sirvió a quien preguntó) en su clase.
    for (const { selector, declara } of reglas) {
      if (![...declara.values()].some((v) => /var\(--(correcto|aviso|error)(-fondo)?\)/.test(v))) continue;
      assert.match(selector, /\.(aviso|estado|elegida)\b/, selector);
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
    for (const { nombre, html } of reales) {
      for (const m of html.matchAll(/<(a|button)\b([^>]*)>/g)) {
        const clases = /class="([^"]*)"/.exec(m[2] ?? "")?.[1]?.split(/\s+/) ?? [];
        const estilo = estiloDe(m[1] ?? "", clases);
        // Un botón o una tarjeta se reconocen por su forma; un enlace suelto o en una frase, por el subrayado.
        if (estilo.get("color") !== "var(--enlace)" || !sinForma(estilo.get("background")) || !sinForma(estilo.get("border"))) continue;
        assert.match(estilo.get("text-decoration") ?? "none", /underline/, `${nombre}: <${m[1] ?? ""}${m[2] ?? ""}>`);
      }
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
    ["enlace", "superficie", 4.5], ["boton-texto", "boton", 4.5], ["boton-texto", "boton-presionado", 4.5], ["boton-2-texto", "boton-2", 4.5], ["correcto", "correcto-fondo", 4.5],
    ["aviso", "aviso-fondo", 4.5], ["fondo", "tinta", 4.5],
    // Los rótulos y el sello: en azul real sobre claro, en celeste dentro de la cabecera cobalto.
    ["resalte", "tarjeta", 4.5], ["resalte", "fondo", 4.5], ["resalte", "hielo", 4.5], ["resalte", "superficie", 4.5],
  ];
  // Lo que no lleva texto encima: la franja de la marca, los bordes, el fondo del gato y el borde tostado del botón.
  const SIN_TEXTO = new Set(["borde", "borde-fuerte", "cobalto", "azul-real", "celeste", "celeste-claro", "ambar-claro", "ambar", "ambar-tostado"]);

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

  it("todo papel de color que usa la comunidad está medido en una pareja o no lleva texto", () => {
    const medidos = new Set(PAREJAS.flatMap(([a, b]) => [a, b]));
    const usados = new Set([...estilos.matchAll(/var\(--([a-z0-9-]+)\s*[,)]/g)].map((m) => m[1] ?? "").filter((p) => claro.has(p)));
    assert.deepEqual([...usados].filter((p) => !medidos.has(p) && !SIN_TEXTO.has(p)), []);
    // Lo que no lleva texto encima va solo de fondo, de borde o de sombra: nunca de letra.
    const DE_FONDO = /^(background(-color|-image)?|border(-[a-z]+)*|box-shadow)$/;
    const sinMedir = [...SIN_TEXTO].filter((p) => !medidos.has(p));
    assert.ok(sinMedir.length > 0);
    for (const papel of sinMedir) assert.deepEqual(usosFueraDe(hoja, papel, DE_FONDO), [], papel);
    // La revisión ve un color sin texto usado como letra, aunque lleve un color de reserva.
    for (const muestra of [".cabecera { color: var(--celeste); }", ".a { outline: 1px solid var(--ambar-tostado); }", ".a { color: var(--cobalto, #1a2b8c); }"]) {
      const papel = /var\(--([a-z-]+)/.exec(muestra)?.[1] ?? "";
      assert.notDeepEqual(usosFueraDe(muestra, papel, DE_FONDO), [], muestra);
    }
    assert.deepEqual(usosFueraDe(".a { border-left: 2px solid var(--borde); background: var(--cobalto); }", "borde", DE_FONDO), []);
  });
});

describe("lo que se dice", () => {
  const c = contexto(TEXTOS);
  const decirClave = (clave: ClaveDeTexto): string => TEXTOS[clave];

  it("las firmas: sin firma con su caso, el equipo, quien preguntó y quien dejó la comunidad", () => {
    const inicio = reales.find((p) => p.nombre === "inicio")?.html ?? "";
    assert.ok(inicio.includes("Alguien de la comunidad"));
    assert.ok(inicio.includes("Un comercio en Lima"));
    assert.ok(inicio.includes(decirClave("comunidad.firma.equipo")));
    assert.ok(inicio.includes(decirClave("comunidad.firma.dejo")));
    assert.ok(inicio.includes("Dueña de una tienda de ropa o calzado en Lima, 1 persona"));
    assert.ok(inicio.includes("A 14 dueños les sirvió") && inicio.includes("A 1 dueño le sirvió"));
    // Junto a lo publicado, «Hoy», «Ayer» o el día (EX-19): hace 3 horas fue hoy, y hace 40 días, el 19/10/2026.
    assert.ok(inicio.includes('<span class="cuando">Hoy</span>') && inicio.includes('<span class="cuando">19/10/2026</span>'));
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
    assert.ok(h.includes("Verificada contra la norma el 25/11/2026."));
    assert.ok(h.includes(decirClave("comunidad.firma.quien-pregunto")));
    assert.ok(h.includes("A mí también me pasa: 4, desde la guía"));
    assert.ok(h.includes(decirClave("comunidad.hilo.hay-mas")));
    assert.ok(h.includes('href="/espacio/marketing"') && h.includes('href="/espacio/ropa"'));
    // La guía vive en el sitio: su enlace lleva el origen del sitio, no el de la comunidad.
    assert.ok(h.includes(`href="${ORIGENES_DE_PRUEBA.sitio}/blog/lista-de-clientes/"`));
    // Sin número: la tarjeta cuenta solo las de otros, y aquí se ven también las de quien preguntó.
    assert.ok(h.includes(`<h2>${decirClave("comunidad.hilo.respuestas.titulo")}</h2>`));
    void c;
  });

  it("un hilo retirado: queda su lugar, siguen las respuestas de los demás, y Google no lo guarda", () => {
    const h = reales.find((p) => p.nombre === "un hilo retirado")?.html ?? "";
    assert.ok(h.includes(decirClave("comunidad.hilo.publicacion-retirada")));
    assert.ok(h.includes(`<h1>${escapar(decirClave("comunidad.hilo.fuera.titulo"))}</h1>`));
    assert.ok(h.includes(escapar("Solo a quienes se lo pidieron.")));
    assert.ok(!h.includes("¿Puedo mandar ofertas por WhatsApp?"));
    assert.match(h, /<meta name="robots" content="noindex">/);
    assert.ok(h.includes(`<title>${escapar(decirClave("comunidad.hilo.publicacion-retirada.titulo-de-la-pagina"))}</title>`));
    assert.ok(!h.includes(decirClave("comunidad.hilo.publicacion-quitada-por-el-equipo")));
  });

  it("lo que quitó el equipo no dice que lo retiró quien lo escribió, ni por qué salió", () => {
    const h = reales.find((p) => p.nombre === "un hilo quitado por el equipo")?.html ?? "";
    assert.ok(h.includes(decirClave("comunidad.hilo.publicacion-quitada-por-el-equipo")));
    assert.ok(h.includes(decirClave("comunidad.hilo.quitada-por-el-equipo")), "la respuesta del equipo también");
    assert.ok(h.includes(escapar("A mí el contador me dijo lo mismo.")), "siguen las de los demás");
    assert.ok(!h.includes(decirClave("comunidad.hilo.publicacion-retirada")) && !h.includes(decirClave("comunidad.hilo.retirada")));
    assert.ok(!h.includes("¿Puedo mandar ofertas por WhatsApp?") && !h.includes("Solo a quienes se lo pidieron."));
    assert.match(h, /<meta name="robots" content="noindex">/);
    const fuera = reales.find((p) => p.nombre === "ya no está, quitada por el equipo")?.html ?? "";
    assert.ok(fuera.includes(decirClave("comunidad.hilo.fuera.texto-del-equipo")));
    assert.ok(!fuera.includes(decirClave("comunidad.hilo.fuera.texto")));
    const deUnaPersona = reales.find((p) => p.nombre === "ya no está")?.html ?? "";
    assert.ok(deUnaPersona.includes(decirClave("comunidad.hilo.fuera.texto")));
    assert.ok(!deUnaPersona.includes(decirClave("comunidad.hilo.fuera.texto-del-equipo")));
    // Lo de ejemplo también lo escribe el equipo.
    assert.ok(paginaFuera(c, { autoria: "equipo", perfil: null, firmaDeGuia: null }).seguro.includes(decirClave("comunidad.hilo.fuera.texto-del-equipo")));
  });

  it("la búsqueda que encontró más de una página lo dice", () => {
    assert.ok((reales.find((p) => p.nombre === "buscar, hecho")?.html ?? "").includes(decirClave("comunidad.buscar.hay-mas")));
    assert.ok(!(reales.find((p) => p.nombre === "buscar, sin nada")?.html ?? "").includes(decirClave("comunidad.buscar.hay-mas")));
  });

  it("el pie del sitio y la invitación a preguntar en las guías van en toda página", () => {
    const { sitio } = ORIGENES_DE_PRUEBA;
    for (const { nombre, html } of reales) {
      assert.ok(html.includes(`<a class="pie-enlace" href="${sitio}${decirClave("comunidad.pie.libro.camino")}">`), nombre);
      assert.ok(html.includes(`href="${sitio}${decirClave("comunidad.pie.privacidad.camino")}"`), nombre);
      assert.ok(html.includes(`href="mailto:${decirClave("comunidad.pie.correo-del-equipo")}"`), nombre);
      assert.equal(html.split(`href="${sitio}${DEL_SITIO.guias}"`).length - 1, 1, nombre);
      assert.ok(html.includes(`<html lang="${IDIOMA}">`), nombre);
    }
    // Cerrada no dice que se puede leer: solo lleva a las guías, con su único botón ámbar.
    const cerrada = reales.find((p) => p.nombre === "cerrada")?.html ?? "";
    assert.ok(!cerrada.includes(decirClave("comunidad.solo-leer.linea")) && !cerrada.includes(decirClave("comunidad.preguntar")));
    assert.match(cerrada, /class="boton boton-principal boton-ancho" href="[^"]*\/blog\/"/);
    // Las demás lo dicen arriba, y «Preguntar» es su único botón ámbar.
    for (const { nombre, html } of reales.filter((p) => p.nombre !== "cerrada")) {
      assert.ok(html.includes(decirClave("comunidad.solo-leer.linea")), nombre);
      assert.match(html, new RegExp(`class="boton boton-principal boton-preguntar" href="${sitio}${DEL_SITIO.guias}">${decirClave("comunidad.preguntar")}</a>`), nombre);
    }
    // Un país cuyo catálogo no da un camino legal no lleva ese enlace.
    const sinLibro = paginaDeNoExiste({ ...contexto({ ...TEXTOS, "comunidad.pie.libro.camino": "" }) }).seguro;
    assert.ok(!sinLibro.includes(decirClave("comunidad.pie.libro")) && sinLibro.includes(decirClave("comunidad.pie.privacidad")));
  });

  it("quien publica en un espacio de rubro o de región no dice de su negocio más de lo que el espacio permite", () => {
    // Luz se presenta como «Dueño de un comercio»: en el espacio «Botica», eso diría su rubro, que no alcanza el mínimo.
    const enBotica = hilo(6, { autor: perfil(102), segundoEspacio: { codigo: "botica", tipo: "rubro" } });
    const sinDecir = paginaDeInicio(c, { vista: "sirvio", desde: null, hilos: [enBotica], siguiente: null, firmas }).seguro;
    assert.ok(!sinDecir.includes("Dueño de un comercio"));
    assert.ok(sinDecir.includes("Dueño de un negocio"));
    // Rosa ya dice «una bodega en Arequipa»: en «Bodega» o en «Arequipa» no agrega nada, y se muestra entera.
    for (const segundo of [BODEGA, null]) {
      const enSuRubro = hilo(7, { segundoEspacio: segundo, ...(segundo === null ? { espacio: { codigo: "arequipa", tipo: "region" } } : {}) });
      const dice = paginaDeInicio(c, { vista: "sirvio", desde: null, hilos: [enSuRubro], siguiente: null, firmas }).seguro;
      assert.ok(dice.includes("Dueña de una bodega en Arequipa, 2 a 5 personas"), String(segundo?.codigo ?? "arequipa"));
    }
    // Por persona: si Luz tiene algo en «Botica», su descripción se calla también en su otra tarjeta y en lo que responde.
    const porPersona: Firmas = { ...firmas, espaciosDeCadaPerfil: new Map([[id(102), [{ codigo: "botica", tipo: "rubro" as const }]]]) };
    const dosTarjetas = paginaDeInicio(c, { vista: "sirvio", desde: null, hilos: [enBotica, hilo(9, { autor: perfil(102), segundoEspacio: null })], siguiente: null, firmas: porPersona }).seguro;
    assert.ok(!dosTarjetas.includes("Dueño de un comercio") && dosTarjetas.split("Dueño de un negocio").length - 1 === 2);
    const respondeEnOtro = paginaDelHilo(c, { ...hiloLeido, respuestas: [{ ...(hiloLeido.respuestas[0] as RespuestaLeida), id: id(40), autor: perfil(102) }] }, porPersona).seguro;
    assert.ok(!respondeEnOtro.includes("Dueño de un comercio") && respondeEnOtro.includes("Dueño de un negocio"));
    // Lo sin firma, igual: su caso no dice nada que el espacio no diga.
    const sinFirma = hilo(4, { autor: { autoria: "sin_firma", perfil: null, firmaDeGuia: null }, segundoEspacio: BODEGA });
    assert.ok(!paginaDeInicio(c, { vista: "sirvio", desde: null, hilos: [sinFirma], siguiente: null, firmas }).seguro.includes("Un comercio en Lima"));
    // En un hilo, quien publicó firma igual en sus respuestas; quien solo responde, como siempre.
    const suHilo: HiloLeido = {
      ...hiloLeido,
      publicacion: { ...hiloLeido.publicacion, autor: perfil(102), segundoEspacio: { codigo: "botica", tipo: "rubro" } },
      respuestas: [
        { ...(hiloLeido.respuestas[0] as RespuestaLeida), id: id(30), autor: perfil(102) },
        { ...(hiloLeido.respuestas[0] as RespuestaLeida), id: id(31), autor: perfil(101) },
      ],
    };
    const h = paginaDelHilo(c, suHilo, firmas).seguro;
    assert.ok(!h.includes("Dueño de un comercio"));
    assert.ok(h.includes("Dueña de una bodega en Arequipa, 2 a 5 personas"));
  });

  it("lo que vino de una guía sin nombre firma con su negocio, como en el sitio", () => {
    const guia: Autor = { autoria: "guia", perfil: null, firmaDeGuia: { nombre: null, rol: "duena", rubro: "bodega", region: "lima", tamano: null } };
    assert.deepEqual(firmaDe(TEXTOS, guia, undefined, undefined), { nombre: null, detalle: "Dueña de una bodega en Lima" });
    const nadie: Autor = { autoria: "guia", perfil: null, firmaDeGuia: { nombre: null, rol: null, rubro: null, region: null, tamano: null } };
    assert.deepEqual(firmaDe(TEXTOS, nadie, undefined, undefined), { nombre: decirClave("comunidad.firma.sin-firma"), detalle: null });
    const html = paginaDeInicio(c, { vista: "sirvio", desde: null, hilos: [hilo(8, { autor: guia, origen: "guia" })], siguiente: null, firmas }).seguro;
    assert.ok(html.includes('<span class="firma"><span>Dueña de una bodega en Lima</span>'));
  });

  it("las páginas que no se guardan en Google lo dicen; las que sí, dicen su dirección única", () => {
    for (const nombre of ["no existe", "ya no está", "ya no está, quitada por el equipo", "cerrada", "error", "buscar, hecho", "un hilo retirado",
      "un hilo quitado por el equipo", "un espacio", "inicio, con cursor"]) {
      const h = reales.find((p) => p.nombre === nombre)?.html ?? "";
      assert.match(h, /<meta name="robots" content="noindex">/, nombre);
      assert.doesNotMatch(h, /rel="canonical"/, nombre);
    }
    const { origen } = ORIGENES_DE_PRUEBA;
    // Con cursor (un espacio, el inicio con cursor) no la guarda: su dirección cambia con cada publicación.
    const esperado: Readonly<Record<string, string>> = {
      inicio: `${origen}/`,
      "un hilo": `${origen}/hilo/${id(5)}`,
      espacios: `${origen}/espacios`,
      oportunidades: `${origen}/espacio/oportunidades`,
    };
    for (const [nombre, canonico] of Object.entries(esperado)) {
      const h = reales.find((p) => p.nombre === nombre)?.html ?? "";
      assert.doesNotMatch(h, /noindex/, nombre);
      assert.ok(h.includes(`<link rel="canonical" href="${canonico}">`), nombre);
    }
  });

  it("el índice de los espacios: los temas y los rubros vivos; ni las regiones, ni «Oportunidades», ni lo archivado", () => {
    const h = reales.find((p) => p.nombre === "espacios")?.html ?? "";
    assert.ok(h.includes('href="/espacio/caja"') && h.includes('href="/espacio/bodega"'));
    assert.ok(!h.includes('href="/espacio/arequipa"') && !h.includes('href="/espacio/oportunidades"') && !h.includes('href="/espacio/viejo"'));
    // «Oportunidades» tiene su página, y dice de qué trata.
    assert.ok((reales.find((p) => p.nombre === "oportunidades")?.html ?? "").includes(decirClave("comunidad.espacio.oportunidades.bajada")));
  });
});

describe("la apariencia: «cobalto arriba, papel claro abajo»", () => {
  const c = contexto(TEXTOS);
  const decirClave = (clave: ClaveDeTexto): string => TEXTOS[clave];

  it("la letra de la marca: las mismas de marca/fuentes, byte por byte, declaradas y pedidas por cada página", () => {
    const aqui = path.join(SISTEMA, "diseno/fuentes");
    const deLaMarca = path.join(SISTEMA, "../marca/fuentes");
    const archivos = readdirSync(aqui).filter((f) => f.endsWith(".woff2"));
    assert.deepEqual(archivos, readdirSync(deLaMarca).filter((f) => f.endsWith(".woff2")));
    for (const f of archivos) assert.ok(readFileSync(path.join(aqui, f)).equals(readFileSync(path.join(deLaMarca, f))), f);
    // Cada archivo que nombra letras.css existe, y cada letra se muestra mientras llega (font-display: swap).
    const nombradas = [...letras.matchAll(/url\("fuentes\/([^"]+)"\)/g)].map((m) => m[1] ?? "");
    assert.deepEqual([...nombradas].sort(), [...archivos].sort());
    assert.equal(letras.split("font-display: swap;").length - 1, nombradas.length);
    for (const familia of ["Space Grotesk", "Space Mono"]) assert.ok(medidas.includes(`"${familia}"`) && letras.includes(`font-family: "${familia}"`), familia);
    for (const { nombre, html } of reales) {
      assert.ok(html.includes('<link rel="stylesheet" href="/diseno/letras.css">'), nombre);
      assert.ok(html.includes('<link rel="preload" href="/diseno/fuentes/space-grotesk-latin.woff2" as="font" type="font/woff2" crossorigin>'), nombre);
    }
  });

  it("los anchos de la hoja son los de medidas.css: un @media no puede leer una medida", () => {
    const anchos = new Set([...medidas.matchAll(/--ancho-de-(?:telefono-grande|computadora):\s*([0-9.]+rem);/g)].map((m) => m[1] ?? ""));
    assert.equal(anchos.size, 2);
    const usados = [...estilos.matchAll(/@media[^{]*\(min-width:\s*([^)]+)\)/g)].map((m) => (m[1] ?? "").trim());
    assert.ok(usados.length >= 2);
    for (const ancho of usados) assert.ok(anchos.has(ancho), `@media (min-width: ${ancho}) no es una medida de medidas.css`);
  });

  it("la computadora no es un celular estirado: la navegación sube, la barra de abajo se va y aparece el lado (EX-08)", () => {
    const computadora = /--ancho-de-computadora:\s*([0-9.]+rem);/.exec(medidas)?.[1] ?? "";
    const inicio = estilos.indexOf(`@media (min-width: ${computadora}) {`);
    assert.ok(computadora !== "" && inicio >= 0, "falta el diseño para la computadora");
    const bloque = estilos.slice(inicio, estilos.indexOf("\n}", inicio));
    assert.match(bloque, /\.barra \{ display: none; \}/);
    assert.match(bloque, /\.cabecera-nav \{ display: flex;/);
    assert.match(bloque, /\.cuerpo\.con-lado \{ display: grid;/);
    assert.match(bloque, /\.al-lado \{ display: flex;/);
    // Fuera de ese ancho, la columna no se encierra en el ancho de un celular: crece sola hasta el corte.
    assert.doesNotMatch(estilos, /max-width: var\(--ancho-de-la-columna\);\s*margin: 0 auto;\s*min-height/);
    assert.doesNotMatch(estilos.slice(0, estilos.indexOf("@media")), /\.app \{[^}]*max-width/);
    // Y en el celular la navegación va abajo y la de la cabecera no se ve: una sola a la vez.
    assert.match(estilos, /\n\.cabecera-nav \{ display: none; \}/);
    assert.match(estilos, /\n\.barra \{ position: fixed;/);
  });

  it("la cabecera no se desborda con la letra o el zoom del teléfono aumentados: «Preguntar» baja de fila", () => {
    assert.match(estilos, /\n\.cabecera-in \{ display: flex; flex-wrap: wrap;/);
    assert.match(estilos, /\n\.logo \{[^}]*min-width: 0;/);
  });

  it("la cabecera es cobalto por sus papeles, con el logo para fondo oscuro, sin el claro", () => {
    for (const { nombre, html } of reales) {
      assert.ok(html.includes('<header class="cabecera" data-tema="oscuro">'), nombre);
      assert.ok(html.includes('src="/marca/logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg"'), nombre);
      assert.ok(!html.includes("coddvisor-logotipo-horizontal.svg"), nombre);
    }
  });

  it("el sello: en la lista y en el hilo, solo lo que sale de una guía verificada y al día; lo sellado no dice la hora", () => {
    const inicio = reales.find((p) => p.nombre === "inicio")?.html ?? "";
    const tarjetas = inicio.split('<a class="hilo" ').slice(1);
    const deLa = (n: number): string => tarjetas.find((t) => t.includes(`href="/hilo/${id(n)}"`)) ?? "";
    const SELLO = decirClave("comunidad.hilo.sello");
    const EQUIPO = decirClave("comunidad.firma.equipo");
    // La del equipo, de una guía verificada: sello, filete del equipo, el gato con el nombre del equipo, y el día en que se verificó en vez del de la publicación.
    assert.ok(deLa(2).includes(SELLO) && deLa(2).includes('class="hilo-respuesta del-equipo"') && deLa(2).includes(`alt="${EQUIPO}"`));
    assert.ok(deLa(2).includes('<span class="cuando">Verificada el 21/11/2026</span>'));
    // Para revisar (la guía se verificó después) y lo de una persona: sin sello y con el día en que se publicó.
    for (const n of [4, 1]) assert.ok(!deLa(n).includes(SELLO) && deLa(n).includes('<span class="cuando">Hoy</span>') && !deLa(n).includes("Verificada el"), String(n));
    assert.ok(deLa(1).includes('class="hilo-respuesta"') && !deLa(1).includes("del-equipo") && !deLa(1).includes('class="avatar"'));
    // Sin respuesta en circulación, la tarjeta no inventa un adelanto.
    assert.ok(!deLa(3).includes("hilo-respuesta"));
    // Quien usa lector de pantalla oye la pregunta como nombre del enlace, y lo demás como su descripción.
    assert.match(deLa(2), new RegExp(`^href="/hilo/${id(2)}" aria-labelledby="t-${id(2)}" aria-describedby="d-${id(2)}">`));
    assert.ok(deLa(2).includes(`<span class="hilo-texto" id="t-${id(2)}">`) && deLa(2).includes(`<span class="hilo-resto" id="d-${id(2)}">`));
    // En el hilo: la del equipo con su filete; con sus guías de ejemplo verificadas y al día, su sello.
    const conGuias = (fuentes: readonly FuenteLeida[]): string => paginaDelHilo(c, {
      ...hiloLeido,
      respuestas: hiloLeido.respuestas.map((r) => (r.id === id(20) ? { ...r, procedencia: { origen: "contenido_inicial" as const, guia: null, verificadaEl: null, fuentes } } : r)),
    }, firmas).seguro;
    assert.match(conGuias([horasExtra]), /<article class="aporte elegida del-equipo">/);
    assert.ok(conGuias([horasExtra]).includes(SELLO));
    assert.ok(!conGuias([{ ...horasExtra, hayVersionNueva: true }]).includes(SELLO), "para revisar no lleva sello");
    // Lo copiado de una guía del sitio no lleva sello: la base no guarda su verificación.
    assert.ok(!(reales.find((p) => p.nombre === "un hilo")?.html ?? "").includes(SELLO));
  });

  it("en el hilo, la pregunta va primero, como título, y después quién la hizo", () => {
    const h = reales.find((p) => p.nombre === "un hilo")?.html ?? "";
    const titulo = h.indexOf('<h1 class="texto">');
    assert.ok(titulo > 0 && titulo < h.indexOf('class="firma"'));
  });

  it("al lado, en la computadora, los temas vivos; en un espacio, el suyo marcado", () => {
    const enCaja = reales.find((p) => p.nombre === "un espacio")?.html ?? "";
    const lado = enCaja.slice(enCaja.indexOf('<aside class="al-lado">'));
    assert.ok(lado.includes('href="/espacio/caja" aria-current="page"') && lado.includes('href="/espacio/planilla"'));
    // En un hilo, su espacio se marca, pero no es la página actual.
    const enElHilo = reales.find((p) => p.nombre === "un hilo")?.html ?? "";
    assert.ok(enElHilo.includes('href="/espacio/marketing" aria-current="true"') && !enElHilo.includes('aria-current="page"'));
    assert.ok(!lado.includes('href="/espacio/bodega"') && !lado.includes('href="/espacio/viejo"') && !lado.includes('href="/espacio/oportunidades"'));
    for (const nombre of ["no existe", "error", "cerrada", "buscar, vacío", "espacios"]) {
      assert.ok(!(reales.find((p) => p.nombre === nombre)?.html ?? "").includes("al-lado"), nombre);
    }
  });
});
