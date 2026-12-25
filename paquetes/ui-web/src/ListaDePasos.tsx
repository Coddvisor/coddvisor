// Los pasos para hacer algo (R36): numerados, cada uno con su nombre y una frase. No se tocan: dicen lo que
// viene, no en cuál va la persona (para eso, BarraDePasos).
import { listaDePasos } from "@coddvisor/ui-recetas";

export interface PropsDeLaListaDePasos {
  readonly pasos: readonly { readonly nombre: string; readonly texto: string }[];
}

export function ListaDePasos({ pasos }: PropsDeLaListaDePasos) {
  const s = listaDePasos();
  return (
    <ol className={s.raiz()}>
      {pasos.map((p, i) => (
        <li key={p.nombre} className={s.paso()}>
          <span aria-hidden="true" className={s.numero()}>
            {i + 1}
          </span>
          <div className={s.cuerpo()}>
            <p className={s.nombre()}>{p.nombre}</p>
            <p className={s.texto()}>{p.texto}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
