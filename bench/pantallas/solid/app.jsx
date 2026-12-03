// Pantalla de caja en Solid 1.9 (Solid 2.0 salió el 17-nov-2026, pero su compilador
// babel-preset-solid sigue en 1.9.19 para Solid 1; el de 2.0 está en candidata).
import { render } from "solid-js/web";
import { createSignal, createMemo, For, Show } from "solid-js";
import { ALTO, agregar, filtrar, producto, soles, total, tramo } from "../comun/caja.js";

function Caja() {
  const [texto, setTexto] = createSignal("");
  const [scroll, setScroll] = createSignal(0);
  const [elegido, setElegido] = createSignal(null);
  const [carrito, setCarrito] = createSignal([]);
  const variantes = createMemo(() => filtrar(texto()));
  const visibles = createMemo(() => {
    const lista = variantes();
    const { desde, hasta } = tramo(lista.length, scroll());
    const out = [];
    for (let i = desde; i < hasta; i++) out.push({ i, v: lista[i] });
    return out;
  });
  const p = createMemo(() => (elegido() === null ? null : producto(elegido())));
  return (
    <div class="caja">
      <main>
        <input placeholder="Buscar" value={texto()} onInput={(e) => setTexto(e.currentTarget.value)} />
        <div class="lista" onScroll={(e) => setScroll(e.currentTarget.scrollTop)}>
          <div style={{ height: `${variantes().length * ALTO}px` }}>
            <For each={visibles()}>
              {(f) => (
                <div class="fila" style={{ top: `${f.i * ALTO}px` }} onClick={() => setElegido(f.v.producto_id)}>
                  <span>{f.v.nombre}</span>
                  <span>{soles(f.v.precio_centimos)} ({f.v.stock})</span>
                </div>
              )}
            </For>
          </div>
        </div>
        <Show when={p()}>
          {(pp) => (
            <table class="grilla">
              <thead><tr><th>{pp().nombre}</th><For each={pp().colores}>{(c) => <th>{c}</th>}</For></tr></thead>
              <tbody>
                <For each={pp().tallas}>
                  {(t) => (
                    <tr>
                      <th>{t}</th>
                      <For each={pp().colores}>
                        {(c) => {
                          const v = pp().celdas.get(`${t}|${c}`);
                          return <td><button data-celda={`${t}|${c}`} disabled={!v} onClick={() => setCarrito((k) => agregar(k, v))}>{v ? v.stock : "-"}</button></td>;
                        }}
                      </For>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          )}
        </Show>
      </main>
      <aside>
        <For each={carrito()}>
          {(l) => <div class="linea"><span>{l.cantidad} x {l.v.nombre}</span><span>{soles(l.v.precio_centimos * l.cantidad)}</span></div>}
        </For>
        <strong class="total">Total {soles(total(carrito()))}</strong>
      </aside>
    </div>
  );
}

render(() => <Caja />, document.getElementById("app"));
