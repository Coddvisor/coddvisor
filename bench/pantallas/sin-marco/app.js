// Pantalla de caja sin marco: DOM a mano, con el mismo comportamiento.
import { ALTO, agregar, filtrar, producto, soles, total, tramo } from "../comun/caja.js";

const h = (tag, props = {}, ...hijos) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "style") Object.assign(el.style, v);
    else if (k === "dataset") Object.assign(el.dataset, v);
    else el[k] = v;
  }
  for (const x of hijos) el.append(x);
  return el;
};

let texto = "";
let variantes = filtrar("");
let carrito = [];
const filasVivas = new Map(); // id -> elemento

const entrada = h("input", { placeholder: "Buscar", oninput: (e) => { texto = e.target.value; variantes = filtrar(texto); interior.style.height = `${variantes.length * ALTO}px`; lista.scrollTop = 0; pintarLista(); } });
const interior = h("div", { style: { height: `${variantes.length * ALTO}px` } });
const lista = h("div", { className: "lista", onscroll: () => pintarLista() }, interior);
const zonaGrilla = h("div");
const zonaCarrito = h("aside");
document.getElementById("app").append(h("div", { className: "caja" }, h("main", {}, entrada, lista, zonaGrilla), zonaCarrito));

function pintarLista() {
  const { desde, hasta } = tramo(variantes.length, lista.scrollTop);
  const quedan = new Set();
  for (let i = desde; i < hasta; i++) {
    const v = variantes[i];
    quedan.add(v.id);
    let fila = filasVivas.get(v.id);
    if (!fila) {
      fila = h("div", { className: "fila", onclick: () => pintarGrilla(v.producto_id) }, h("span", {}, v.nombre), h("span", {}, `${soles(v.precio_centimos)} (${v.stock})`));
      filasVivas.set(v.id, fila);
      interior.append(fila);
    }
    fila.style.top = `${i * ALTO}px`;
  }
  for (const [id, fila] of filasVivas) if (!quedan.has(id)) { fila.remove(); filasVivas.delete(id); }
}

function pintarGrilla(id) {
  const p = producto(id);
  const cab = h("tr", {}, h("th", {}, p.nombre), ...p.colores.map((c) => h("th", {}, c)));
  const filas = p.tallas.map((t) => h("tr", {}, h("th", {}, t), ...p.colores.map((c) => {
    const v = p.celdas.get(`${t}|${c}`);
    return h("td", {}, h("button", { disabled: !v, dataset: { celda: `${t}|${c}` }, onclick: () => { carrito = agregar(carrito, v); pintarCarrito(); } }, v ? String(v.stock) : "-"));
  })));
  zonaGrilla.replaceChildren(h("table", { className: "grilla" }, h("thead", {}, cab), h("tbody", {}, ...filas)));
}

function pintarCarrito() {
  zonaCarrito.replaceChildren(
    ...carrito.map((l) => h("div", { className: "linea" }, h("span", {}, `${l.cantidad} x ${l.v.nombre}`), h("span", {}, soles(l.v.precio_centimos * l.cantidad)))),
    h("strong", { className: "total" }, `Total ${soles(total(carrito))}`),
  );
}

pintarLista();
pintarCarrito();
