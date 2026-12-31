// Lo que dice un fallo en las pantallas del equipo de Coddvisor (RF-TAL-52): los errores de sus rutas bajan con ellas, no
// con la primera página de quien busca trabajo (RF-TAL-27).
import { formatoDe } from "@coddvisor/textos";
import { conFecha, texto } from "@coddvisor/textos/equipo";
import { textoDelFallo as deTodaLaWeb, type Fallo } from "../fallo.ts";
import { paisDelCatalogo, zonaDelDia } from "../pais.ts";

/** El tope de invitaciones de un día: el detalle trae desde cuándo se puede otra vez (EX-19). */
const TOPE = "identidad.errores.tope_de_invitaciones_al_equipo";
const DESDE_CUANDO = {
  hoy: "identidad.errores.tope_de_invitaciones_al_equipo_hoy",
  otro: "identidad.errores.tope_de_invitaciones_al_equipo_hasta",
};

export function textoDelFallo(f: Fallo): string {
  const desde = f.detalle?.[0];
  return f.clave === TOPE && desde
    ? conFecha(DESDE_CUANDO, desde, zonaDelDia(), formatoDe(paisDelCatalogo()), new Date())
    : deTodaLaWeb(f, texto);
}
