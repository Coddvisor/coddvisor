// La plantilla de los correos de Coddvisor: una tarjeta con la banda y la franja de
// la marca, como la invitación del equipo. Va en tablas y con los estilos escritos
// en cada etiqueta, porque los programas de correo no leen hojas de estilo.
//
// Los textos llegan armados, del catálogo de quien la usa: aquí no hay ninguno. Los
// colores salen de paquetes/tokens. Las medidas van en píxeles y no en tokens,
// porque un correo no lee variables ni rem. La letra es la del aparato: la de la
// marca no llega a un correo.
//
// La versión en texto dice lo mismo, en el mismo orden.
import { coloresDelCorreo as color } from "@coddvisor/tokens";

/** Una parte del cuerpo, en el orden en que se lee. */
export type ParteDeLaCarta =
  | { readonly parrafo: string }
  /** Un código para escribir en otra parte. Se copia seguido, aunque se vea en dos grupos. */
  | { readonly codigo: string }
  /** Un botón, con su dirección completa en https. */
  | { readonly boton: string; readonly direccion: string };

export interface Carta {
  /** El idioma y el país de los textos: «es-PE». */
  readonly idioma: string;
  readonly asunto: string;
  /** Lo que el celular muestra debajo del asunto, también bloqueado: nada de nadie. */
  readonly adelanto: string;
  readonly marca: {
    /** La dirección https del logo, para fondo oscuro. La misma para todos: no cuenta quién abre. */
    readonly logo: string;
    /** Lo que se lee si el correo no carga imágenes. */
    readonly nombre: string;
    readonly producto?: string | undefined;
  };
  readonly rotulo: string;
  readonly titulo: string;
  readonly cuerpo: readonly ParteDeLaCarta[];
  /** Lo que va en letra chica bajo la línea: qué hacer si no lo pidió. */
  readonly notas?: readonly { readonly destacado?: string | undefined; readonly texto: string }[];
  /** Debajo de la tarjeta, una línea por texto. */
  readonly pie: readonly string[];
}

export interface CartaArmada {
  readonly asunto: string;
  readonly html: string;
  readonly texto: string;
}

const LETRA = "Arial,Helvetica,sans-serif";
const LETRA_FIJA = "Menlo,Consolas,'Courier New',monospace";
const ANCHO = 480;
const TABLA = `role="presentation" cellpadding="0" cellspacing="0" border="0"`;

const ENTIDADES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const h = (texto: string) => texto.replace(/[&<>"']/g, (c) => ENTIDADES[c] ?? c);

/** Una dirección que se puede poner en un correo: completa y en https. Sale como la leyó la
 * revisión, no como llegó: así no cuela un salto de línea ni otra dirección. */
function segura(direccion: string): string {
  const leida = URL.canParse(direccion) ? new URL(direccion) : null;
  // La de esta misma máquina también vale, para probar y programar: no sale de ella.
  const deEstaMaquina = leida?.protocol === "http:" && leida.hostname === "localhost";
  if (leida?.protocol !== "https:" && !deEstaMaquina)
    throw new Error("correo: una dirección tiene que ser completa y en https");
  return leida.href;
}

const parrafo = (texto: string, estilo: string) =>
  `<p style="margin:0 0 20px;${estilo}">${texto}</p>`;

function parteEnHtml(parte: ParteDeLaCarta): string {
  if ("parrafo" in parte)
    return parrafo(
      h(parte.parrafo),
      `font:17px/1.55 ${LETRA};color:${color["subtle-foreground"]};`,
    );
  if ("codigo" in parte) {
    // En dos grupos para leerlo, con un espacio dibujado: al copiarlo sale seguido.
    const mitad = Math.ceil(parte.codigo.length / 2);
    const [uno, dos] = [parte.codigo.slice(0, mitad), parte.codigo.slice(mitad)];
    return (
      `<table ${TABLA} width="100%" style="margin:0 0 20px;"><tr><td align="center" style="padding:24px 8px;` +
      `background:${color.secondary};border-radius:14px;font:bold 38px/1.1 ${LETRA_FIJA};letter-spacing:4px;` +
      `color:${color.foreground};white-space:nowrap;"><span>${h(uno)}</span>` +
      `<span style="padding-left:14px;">${h(dos)}</span></td></tr></table>`
    );
  }
  return (
    `<table ${TABLA} style="margin:4px 0 24px;"><tr><td style="background:${color.primary};border-radius:12px;">` +
    `<a href="${h(segura(parte.direccion))}" style="display:inline-block;padding:16px 28px;font:bold 17px/1.2 ${LETRA};` +
    `color:${color["primary-foreground"]};text-decoration:none;">${h(parte.boton)}</a></td></tr></table>`
  );
}

function franja(): string {
  const tonos = [1, 2, 3, 4, 5, 6, 7] as const;
  return tonos
    .map(
      (n) => `<td height="6" width="14%" style="background:${color[`brand-stripe-${n}`]};"></td>`,
    )
    .join("");
}

/**
 * Lo que sigue al adelanto, sin dibujarse: un programa que muestra un adelanto largo lo llenaría con el
 * cuerpo, y un código se leería con el celular bloqueado.
 */
const RELLENO_DEL_ADELANTO = "\u034f\u200c\u00a0".repeat(120);

function enHtml(carta: Carta): string {
  const { marca } = carta;
  const producto = marca.producto
    ? `<td style="padding-left:12px;"><div style="width:1px;height:22px;background:${color["muted-foreground"]};font-size:0;line-height:0;">&nbsp;</div></td>` +
      `<td style="padding-left:12px;font:18px/23px ${LETRA};color:${color.card};white-space:nowrap;">${h(marca.producto)}</td>`
    : "";
  const notas = (carta.notas ?? [])
    .map(({ destacado, texto }) =>
      parrafo(
        `${destacado ? `<b style="color:${color["subtle-foreground"]};">${h(destacado)}</b> ` : ""}${h(texto)}`,
        `font:15px/1.55 ${LETRA};color:${color["muted-foreground"]};`,
      ),
    )
    .join("");
  const linea = notas
    ? `<div style="height:1px;margin:28px 0 20px;background:${color.border};font-size:0;line-height:0;">&nbsp;</div>`
    : "";
  return [
    "<!doctype html>",
    `<html lang="${h(carta.idioma)}">`,
    `<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${h(carta.asunto)}</title></head>`,
    `<body style="margin:0;padding:0;background:${color.muted};">`,
    `<div style="display:none;max-height:0;overflow:hidden;">${h(carta.adelanto)}${RELLENO_DEL_ADELANTO}</div>`,
    `<table ${TABLA} width="100%" style="background:${color.muted};"><tr><td align="center" style="padding:28px 14px;">`,
    `<table ${TABLA} width="100%" style="max-width:${ANCHO}px;background:${color.card};border:1px solid ${color.border};border-radius:20px;border-collapse:separate;overflow:hidden;">`,
    `<tr><td style="padding:28px 24px 26px;background:${color["brand-stripe-1"]};border-radius:19px 19px 0 0;"><table ${TABLA}><tr>`,
    `<td><img src="${h(segura(marca.logo))}" width="150" height="23" alt="${h(marca.nombre)}" style="display:block;border:0;font:bold 20px ${LETRA};color:${color.card};"></td>${producto}`,
    "</tr></table></td></tr>",
    `<tr><td style="font-size:0;line-height:0;"><table ${TABLA} width="100%"><tr>${franja()}</tr></table></td></tr>`,
    `<tr><td align="left" style="padding:32px 24px 12px;">`,
    `<p style="margin:0 0 10px;font:bold 13px/1.4 ${LETRA_FIJA};letter-spacing:1px;text-transform:uppercase;color:${color.emphasis};">${h(carta.rotulo)}</p>`,
    `<h1 style="margin:0 0 16px;font:bold 27px/1.2 ${LETRA};color:${color.foreground};">${h(carta.titulo)}</h1>`,
    carta.cuerpo.map(parteEnHtml).join("\n"),
    linea + notas,
    "</td></tr></table>",
    `<table ${TABLA} width="100%" style="max-width:${ANCHO}px;"><tr><td align="center" style="padding:22px 16px 0;font:14px/1.6 ${LETRA};color:${color["muted-foreground"]};">${carta.pie.map(h).join("<br>")}</td></tr></table>`,
    "</td></tr></table></body></html>",
  ].join("\n");
}

function parteEnTexto(parte: ParteDeLaCarta): string {
  if ("parrafo" in parte) return parte.parrafo;
  if ("codigo" in parte) return parte.codigo;
  return `${parte.boton}: ${segura(parte.direccion)}`;
}

function enTexto(carta: Carta): string {
  const { nombre, producto } = carta.marca;
  return [
    producto ? `${nombre} ${producto}` : nombre,
    carta.rotulo,
    carta.titulo,
    ...carta.cuerpo.map(parteEnTexto),
    ...(carta.notas ?? []).map((n) => (n.destacado ? `${n.destacado} ${n.texto}` : n.texto)),
    carta.pie.join("\n"),
  ].join("\n\n");
}

/** La carta en HTML y en texto. Lanza si una dirección no es https: es un error de quien programa. */
export const armarCarta = (carta: Carta): CartaArmada => ({
  // Un asunto es una sola línea.
  asunto: carta.asunto.replace(/\s+/g, " ").trim(),
  html: enHtml(carta),
  texto: enTexto(carta),
});
