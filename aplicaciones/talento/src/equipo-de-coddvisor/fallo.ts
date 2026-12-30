// Lo que dice un fallo en las pantallas del equipo de Coddvisor (RF-TAL-52): los errores de sus rutas bajan con ellas, no
// con la primera página de quien busca trabajo (RF-TAL-27).
import { texto } from "@coddvisor/textos/equipo";
import { textoDelFallo as deTodaLaWeb, type Fallo } from "../fallo.ts";

export const textoDelFallo = (f: Fallo): string => deTodaLaWeb(f, texto);
