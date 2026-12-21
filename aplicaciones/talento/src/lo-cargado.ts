// Lo que la persona ya cargó con «Ver más» en la lista pública se recuerda mientras abre un aviso y vuelve
// (RF-TAL-07). Queda en la memoria de la página: recargar o cerrar la pestaña lo borra.
import type { ListaPublica } from "@coddvisor/empleo/contratos";

/** Cuánto vale lo cargado desde el último «Ver más». Volver a mirarlo no lo alarga: después, de nuevo. */
const VIGENCIA_EN_MS = 5 * 60_000;
let recordada: {
  readonly lista: ListaPublica;
  readonly hasta: number;
  /** Los que la ficha dijo que ya no están. */
  readonly quitados: ReadonlySet<string>;
} | null = null;

export function recordarLista(lista: ListaPublica): ListaPublica {
  recordada = { lista, hasta: Date.now() + VIGENCIA_EN_MS, quitados: new Set() };
  return lista;
}

/**
 * La ficha de este aviso, por su identificador o su dirección, dijo que no está: deja de listarse. No se saca
 * de lo recordado porque, al volver, el enrutador muestra la primera página que ya tenía, y se comparan.
 */
export function olvidarAviso(referencia: string): void {
  const a = recordada?.lista.avisos.find((x) => x.id === referencia || x.direccion === referencia);
  if (recordada && a) recordada = { ...recordada, quitados: new Set(recordada.quitados).add(a.id) };
}

/**
 * Con qué empieza la lista. Lo recordado se usa solo si sigue a la primera página recién pedida: esa página,
 * con lo publicado desde entonces, y después lo que ya había cargado. Si la primera página ya no coincide
 * (un aviso se cerró o venció), la lista empieza de nuevo: no muestra arriba lo que ya no está.
 */
export function listaConLoCargado(inicial: ListaPublica): ListaPublica {
  if (!recordada || Date.now() >= recordada.hasta || inicial.siguiente === null) return inicial;
  const { lista, quitados } = recordada;
  const antes = lista.avisos;
  const desde = inicial.avisos.findIndex((a) => a.id === antes[0]?.id);
  if (desde < 0) return inicial;
  const comunes = inicial.avisos.slice(desde);
  if (comunes.some((a, i) => antes[i]?.id !== a.id)) return inicial;
  // El que se volvió a publicar ya viene arriba: no se repite donde estaba.
  const arriba = new Set(inicial.avisos.map((a) => a.id));
  const todos = [
    ...inicial.avisos,
    ...antes.slice(comunes.length).filter((a) => !arriba.has(a.id)),
  ];
  recordada = { ...recordada, lista: { avisos: todos, siguiente: lista.siguiente } };
  return { avisos: todos.filter((a) => !quitados.has(a.id)), siguiente: lista.siguiente };
}
