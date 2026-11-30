<script>
  // Pantalla de caja en Svelte 5 (runes).
  import { ALTO, agregar, filtrar, producto, soles, total, tramo } from "../comun/caja.js";
  let texto = $state("");
  let scroll = $state(0);
  let elegido = $state(null);
  let carrito = $state.raw([]);
  const variantes = $derived(filtrar(texto));
  const visibles = $derived.by(() => {
    const { desde, hasta } = tramo(variantes.length, scroll);
    const out = [];
    for (let i = desde; i < hasta; i++) out.push({ i, v: variantes[i] });
    return out;
  });
  const p = $derived(elegido === null ? null : producto(elegido));
</script>

<div class="caja">
  <main>
    <input placeholder="Buscar" bind:value={texto} />
    <div class="lista" onscroll={(e) => (scroll = e.currentTarget.scrollTop)}>
      <div style="height: {variantes.length * ALTO}px">
        {#each visibles as f (f.v.id)}
          <div class="fila" style="top: {f.i * ALTO}px" onclick={() => (elegido = f.v.producto_id)}>
            <span>{f.v.nombre}</span>
            <span>{soles(f.v.precio_centimos)} ({f.v.stock})</span>
          </div>
        {/each}
      </div>
    </div>
    {#if p}
      <table class="grilla">
        <thead><tr><th>{p.nombre}</th>{#each p.colores as c (c)}<th>{c}</th>{/each}</tr></thead>
        <tbody>
          {#each p.tallas as t (t)}
            <tr>
              <th>{t}</th>
              {#each p.colores as c (c)}
                {@const v = p.celdas.get(`${t}|${c}`)}
                <td><button data-celda="{t}|{c}" disabled={!v} onclick={() => (carrito = agregar(carrito, v))}>{v ? v.stock : "-"}</button></td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </main>
  <aside>
    {#each carrito as l (l.v.id)}
      <div class="linea"><span>{l.cantidad} x {l.v.nombre}</span><span>{soles(l.v.precio_centimos * l.cantidad)}</span></div>
    {/each}
    <strong class="total">Total {soles(total(carrito))}</strong>
  </aside>
</div>
