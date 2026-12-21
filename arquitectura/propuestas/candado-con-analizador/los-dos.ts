// PROTOTIPO: los dos lectores a la vez. Hay falta si cualquiera de los dos la da.
import { revisarCandado as deHoy, type Revision } from "../../../paquetes/base/candado.ts";
import { revisarCandado as delAnalizador } from "./candado.ts";

export * from "../../../paquetes/base/candado.ts";

export const revisarCandado = (r: Revision): string[] => [
  ...new Set([...deHoy(r), ...delAnalizador(r)]),
];
