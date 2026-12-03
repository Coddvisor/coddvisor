// Pantalla de caja en React 19. La misma fuente se arma tres veces: React sin
// compilador, React con React Compiler 1.0 y Preact 11 por preact/compat.
import { useState, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { ALTO, VARIANTES, agregar, filtrar, producto, soles, total, tramo } from "../comun/caja.js";

function Lista({ variantes, alElegir }) {
  const [scroll, setScroll] = useState(0);
  const { desde, hasta } = tramo(variantes.length, scroll);
  const filas = [];
  for (let i = desde; i < hasta; i++) {
    const v = variantes[i];
    filas.push(
      <div key={v.id} className="fila" style={{ top: i * ALTO }} onClick={() => alElegir(v.producto_id)}>
        <span>{v.nombre}</span>
        <span>{soles(v.precio_centimos)} ({v.stock})</span>
      </div>,
    );
  }
  return (
    <div className="lista" onScroll={(e) => setScroll(e.currentTarget.scrollTop)}>
      <div style={{ height: variantes.length * ALTO }}>{filas}</div>
    </div>
  );
}

function Grilla({ id, alAgregar }) {
  const p = producto(id);
  return (
    <table className="grilla">
      <thead>
        <tr><th>{p.nombre}</th>{p.colores.map((c) => <th key={c}>{c}</th>)}</tr>
      </thead>
      <tbody>
        {p.tallas.map((t) => (
          <tr key={t}>
            <th>{t}</th>
            {p.colores.map((c) => {
              const v = p.celdas.get(`${t}|${c}`);
              return <td key={c}><button data-celda={`${t}|${c}`} disabled={!v} onClick={() => alAgregar(v)}>{v ? v.stock : "-"}</button></td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Carrito({ carrito }) {
  return (
    <aside>
      {carrito.map((l) => (
        <div key={l.v.id} className="linea"><span>{l.cantidad} x {l.v.nombre}</span><span>{soles(l.v.precio_centimos * l.cantidad)}</span></div>
      ))}
      <strong className="total">Total {soles(total(carrito))}</strong>
    </aside>
  );
}

function Caja() {
  const [texto, setTexto] = useState("");
  const [elegido, setElegido] = useState(null);
  const [carrito, setCarrito] = useState([]);
  const variantes = useMemo(() => filtrar(texto), [texto]);
  return (
    <div className="caja">
      <main>
        <input placeholder="Buscar" value={texto} onInput={(e) => setTexto(e.currentTarget.value)} onChange={() => {}} />
        <Lista variantes={variantes} alElegir={setElegido} />
        {elegido !== null && <Grilla id={elegido} alAgregar={(v) => setCarrito((c) => agregar(c, v))} />}
      </main>
      <Carrito carrito={carrito} />
    </div>
  );
}

createRoot(document.getElementById("app")).render(<Caja />);
window.__total = VARIANTES.length;
