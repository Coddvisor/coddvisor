// Lo que la persona ya cargó con «Ver más» en la lista pública se recuerda mientras abre un aviso y vuelve
// (RF-TAL-07). Queda en la memoria de la página: recargar o cerrar la pestaña lo borra.
import type { ListaPublica } from "@coddvisor/empleo/contratos";

/** Cuánto se recuerda desde la última vez que se vio: después, la lista empieza de nuevo. */
const VIGENCIA_EN_MS = 5 * 60_000;
let recordada: { readonly lista: ListaPublica; readonly hasta: number } | null = null;

export function recordarLista(lista: ListaPublica): ListaPublica {
  recordada = { lista, hasta: Date.now() + VIGENCIA_EN_MS };
  return lista;
}

/**
 * Con qué empieza la lista. Lo recordado se usa solo si sigue a la primera página recién pedida: esa página,
 * con lo publicado desde entonces, y después lo que ya había cargado. Si la primera página ya no coincide
 * (un aviso se cerró o venció), la lista empieza de nuevo: no muestra arriba lo que ya no está.
 */
export function listaConLoCargado(inicial: ListaPublica): ListaPublica {
  if (!recordada || Date.now() >= recordada.hasta || inicial.siguiente === null) return inicial;
  const antes = recordada.lista.avisos;
  const desde = inicial.avisos.findIndex((a) => a.id === antes[0]?.id);
  if (desde < 0) return inicial;
  const comunes = inicial.avisos.slice(desde);
  if (comunes.some((a, i) => antes[i]?.id !== a.id)) return inicial;
  return recordarLista({
    avisos: [...inicial.avisos, ...antes.slice(comunes.length)],
    siguiente: recordada.lista.siguiente,
  });
}
