// Los enlaces del catálogo, con la navegación del enrutador: cambian de
// página sin volver a cargar la web.
import { BotonEnlace, Enlace } from "@coddvisor/ui-web";
import { createLink } from "@tanstack/react-router";

export const BotonALaPagina = createLink(BotonEnlace);
export const EnlaceALaPagina = createLink(Enlace);
