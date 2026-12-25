// Los enlaces del catálogo, con la navegación del enrutador: cambian de página
// sin volver a cargar la web.
import { BotonEnlace } from "@coddvisor/ui-web";
import { createLink } from "@tanstack/react-router";

export const BotonALaPagina = createLink(BotonEnlace);
