// Las piezas de las cifras (RF-TAL-24): un gráfico de barras y una lista con
// barras. Solo dibujan: los textos, las cifras ya escritas y lo que dice cada
// barra los trae la pantalla, del catálogo de textos. El gráfico no escribe sus
// cifras: muestra la de la barra elegida (EX-21).
import { graficoDeBarras, listaConBarras } from "@coddvisor/ui-recetas";
import { type KeyboardEvent, type MouseEvent, useState } from "react";

/** Una barra del gráfico. */
export interface BarraDelGrafico {
  /** Lo que distingue a la barra: no se repite en el gráfico. */
  readonly id: string;
  readonly valor: number;
  /**
   * Su cifra en palabras, con su hora o su día: «Martes: 30 visitas». Es lo que
   * se ve al elegirla y lo que oye el lector de pantalla. Si es la destacada,
   * lo dice («Domingo, hoy: 25 visitas»).
   */
  readonly texto: string;
}

/** Lo más alta que llega una barra: el resto es aire arriba. */
const TOPE = 88;

export function GraficoDeBarras({
  nombre,
  barras,
  destacada,
}: {
  /** El nombre del gráfico, el mismo que lo titula en la pantalla. */
  readonly nombre: string;
  readonly barras: readonly BarraDelGrafico[];
  /** El id de la barra que se destaca (la de hoy). De entrada, es la elegida. */
  readonly destacada?: string;
}) {
  const s = graficoDeBarras();
  const inicial = barras.findIndex((b) => b.id === destacada);
  const [elegida, elegir] = useState(inicial >= 0 ? inicial : barras.length - 1);
  const i = Math.min(Math.max(elegida, 0), barras.length - 1);
  const actual = barras[i];
  const max = Math.max(0, ...barras.map((b) => b.valor));

  function alTeclado(e: KeyboardEvent<HTMLDivElement>) {
    const siguiente = {
      ArrowLeft: i - 1,
      ArrowDown: i - 1,
      ArrowRight: i + 1,
      ArrowUp: i + 1,
      Home: 0,
      End: barras.length - 1,
    }[e.key];
    if (siguiente === undefined) return;
    e.preventDefault();
    elegir(Math.min(Math.max(siguiente, 0), barras.length - 1));
  }

  // Tocar elige la barra tocada; entre dos barras, la más cercana.
  function alTocar(e: MouseEvent<HTMLDivElement>) {
    const tocada = (e.target as HTMLElement).closest<HTMLElement>("[data-indice]");
    if (tocada) return elegir(Number(tocada.dataset.indice));
    const caja = e.currentTarget.getBoundingClientRect();
    if (caja.width > 0) {
      elegir(Math.floor(((e.clientX - caja.left) / caja.width) * barras.length));
    }
  }

  return (
    <figure className={s.raiz()}>
      <p className={s.cifra()}>{actual?.texto}</p>
      <div
        role="slider"
        tabIndex={0}
        aria-label={nombre}
        aria-valuemin={barras.length > 0 ? 1 : 0}
        aria-valuemax={barras.length}
        aria-valuenow={barras.length > 0 ? i + 1 : 0}
        aria-valuetext={actual?.texto}
        className={s.dibujo()}
        onKeyDown={alTeclado}
        onClick={alTocar}
      >
        {barras.map((b, n) => (
          <div key={b.id} className={s.columna()} data-indice={n}>
            <div
              data-barra=""
              data-destacada={b.id === destacada ? "true" : undefined}
              data-elegida={n === i ? "true" : undefined}
              className={s.barra()}
              style={{ height: `${max > 0 ? Math.round((b.valor / max) * TOPE) : 0}%` }}
            />
            <div className={s.marca()} data-marca={b.id === destacada ? "true" : undefined} />
          </div>
        ))}
      </div>
    </figure>
  );
}

/** Una fila de la lista con barras. */
export interface FilaConBarra {
  /** Lo que distingue a la fila: no se repite en la lista. */
  readonly id: string;
  readonly texto: string;
  readonly valor: number;
  /** La cifra como se lee (con su unidad, si la tiene). */
  readonly valorTexto: string;
}

export function ListaConBarras({
  nombre,
  filas,
}: {
  /** Cómo se anuncia la lista: el mismo texto que la nombra en la pantalla. */
  readonly nombre: string;
  readonly filas: readonly FilaConBarra[];
}) {
  const s = listaConBarras();
  const max = Math.max(0, ...filas.map((f) => f.valor));
  return (
    <ul aria-label={nombre} className={s.raiz()}>
      {filas.map((f) => (
        <li key={f.id} className={s.fila()}>
          <span
            aria-hidden="true"
            className={s.barra()}
            style={{ width: `${max > 0 ? Math.round((f.valor / max) * 100) : 0}%` }}
          />
          <span className={s.texto()}>{f.texto}</span>
          <span className={s.cifra()}>{f.valorTexto}</span>
        </li>
      ))}
    </ul>
  );
}
