// Lo que comparten todas las versiones de la pantalla de caja: los datos, el filtro,
// el formato del dinero y las medidas de la lista. Cada marco solo cambia CÓMO se pinta.
import { generar, quitarTildes } from "../../sqlite/datos.mjs";

export const VARIANTES = generar();
export const ALTO = 48; // alto de una fila, en px
export const ALTO_LISTA = 576; // 12 filas visibles
export const EXTRA = 6; // filas de más arriba y abajo

const PRODUCTOS = new Map();
for (const v of VARIANTES) {
  let p = PRODUCTOS.get(v.producto_id);
  if (!p) {
    p = { id: v.producto_id, nombre: v.nombre.split(" ").slice(0, -2).join(" "), tallas: [], colores: [], celdas: new Map() };
    PRODUCTOS.set(v.producto_id, p);
  }
  if (!p.tallas.includes(v.talla)) p.tallas.push(v.talla);
  if (!p.colores.includes(v.color)) p.colores.push(v.color);
  p.celdas.set(`${v.talla}|${v.color}`, v);
}
export const producto = (id) => PRODUCTOS.get(id);

export function filtrar(texto) {
  const palabras = quitarTildes(texto).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return VARIANTES;
  return VARIANTES.filter((v) => palabras.every((p) => v.nombre_min.includes(p)));
}

const fmt = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
export const soles = (centimos) => fmt.format(centimos / 100);

/** Tramo visible de la lista para un desplazamiento dado. */
export function tramo(total, scroll) {
  const desde = Math.max(0, Math.floor(scroll / ALTO) - EXTRA);
  const hasta = Math.min(total, Math.ceil((scroll + ALTO_LISTA) / ALTO) + EXTRA);
  return { desde, hasta };
}

/** Agrega una prenda al carrito (inmutable: devuelve un carrito nuevo). */
export function agregar(carrito, v) {
  const i = carrito.findIndex((l) => l.v.id === v.id);
  if (i < 0) return [...carrito, { v, cantidad: 1 }];
  return carrito.map((l, k) => (k === i ? { v: l.v, cantidad: l.cantidad + 1 } : l));
}
export const total = (carrito) => carrito.reduce((s, l) => s + l.v.precio_centimos * l.cantidad, 0);
