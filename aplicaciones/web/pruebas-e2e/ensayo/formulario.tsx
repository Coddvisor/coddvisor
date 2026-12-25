// La pantalla de ensayo: un formulario que solo existe aquí. Con él se prueba lo
// que toda pantalla con algo escrito va a necesitar (los borradores y volver donde
// estaba) sin esperar a la primera función que traiga uno. No guarda nada.
import { AreaDeTexto, Boton, CampoDeTexto, Titulo } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { TarjetaDeEntrada } from "../../src/piezas/tarjeta-de-entrada.tsx";
import { raiz } from "../../src/rutas/raiz.tsx";

function Formulario() {
  return (
    <TarjetaDeEntrada>
      <Titulo>Pantalla de ensayo</Titulo>
      <CampoDeTexto etiqueta="Nombre del producto" name="nombre" autoComplete="off" />
      <AreaDeTexto etiqueta="Nota" name="nota" />
      <Boton>Guardar</Boton>
    </TarjetaDeEntrada>
  );
}

export const formulario = createRoute({
  getParentRoute: () => raiz,
  path: "/ensayo/formulario",
  component: Formulario,
});
