// Las piezas de las cifras (RF-TAL-24): un gráfico de barras y una lista con
// barras. Solo dibujan: los textos, las cifras ya escritas y lo que dice cada
// barra los trae la pantalla, del catálogo de textos.
import { graficoDeBarras, listaConBarras } from "@coddvisor/ui-recetas";

/** Una barra del gráfico. */
export interface BarraDelGrafico {
  /** Lo que distingue a la barra: no se repite en el gráfico. */
  readonly id: string;
  /** El rótulo corto de la barra (la hora o el día). */
  readonly etiqueta: string;
  readonly valor: number;
  /** Lo que lee quien no ve el gráfico: el rótulo y la cifra, en palabras. */
  readonly texto: string;
}

// El dibujo se mide en su propia caja y se estira al ancho que tenga.
const ANCHO = 560;
const ALTO = 160;
/** El aire entre una barra y la siguiente, y el alto mínimo de un cero. */
const AIRE = 6;
const MINIMO = 2;

export function GraficoDeBarras({
  nombre,
  barras,
  destacada,
}: {
  /** El nombre del gráfico, el mismo que lo titula en la pantalla. */
  readonly nombre: string;
  readonly barras: readonly BarraDelGrafico[];
  /** El id de la barra que se destaca (la de hoy). */
  readonly destacada?: string;
}) {
  const s = graficoDeBarras();
  const max = Math.max(0, ...barras.map((b) => b.valor));
  const ancho = barras.length > 0 ? ANCHO / barras.length : ANCHO;
  return (
    <figure className={s.raiz()}>
      <svg className={s.dibujo()} viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img" aria-label={nombre}>
        {barras.map((b, i) => {
          const alto = Math.max(MINIMO, max > 0 ? Math.round((b.valor / max) * ALTO) : 0);
          return (
            <rect
              key={b.id}
              className={s.barra()}
              x={(i * ancho + AIRE / 2).toFixed(1)}
              y={ALTO - alto}
              width={Math.max(0, ancho - AIRE).toFixed(1)}
              height={alto}
              rx={AIRE / 2}
              data-destacada={b.id === destacada ? "true" : undefined}
            />
          );
        })}
      </svg>
      <ul className={s.texto()}>
        {barras.map((b) => (
          <li key={b.id}>{b.texto}</li>
        ))}
      </ul>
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
