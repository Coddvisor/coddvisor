// Cómo se nombra un plan en su página (RF-TAL-62, R55). Baja con ella: sus textos no son de quien busca trabajo.
import { existe, texto } from "@coddvisor/textos/negocio";
import type { Plan } from "./planes-del-negocio.ts";

/** Su nombre. Uno que la base trae y esta web todavía no conoce no tumba la página: se le dice «Su plan». */
export const nombreDelPlan = (plan: Plan): string =>
  texto(existe(plan.clave) ? plan.clave : "talento.planes.es_el_suyo");

/** Los que se muestran al comparar: los que esta web sabe nombrar y, siempre, el suyo. */
export const losQueSeNombran = (planes: readonly Plan[]): readonly Plan[] =>
  planes.filter((p) => p.esElSuyo || existe(p.clave));
