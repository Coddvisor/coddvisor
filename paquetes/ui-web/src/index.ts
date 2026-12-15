// El catálogo de componentes de la web. Una pantalla solo llama lo que está
// aquí: nunca dibuja un control ni escribe un color, un tamaño o un texto.
export { AvisoDeError } from "./AvisoDeError.tsx";
export { AvisoFijo } from "./AvisoFijo.tsx";
export { AvisoFlotante, type PropsDeAvisoFlotante } from "./AvisoFlotante.tsx";
export { Boton, BotonEnlace, Enlace, type PropsDelBoton } from "./Boton.tsx";
export { BotonDeGoogle, type PropsDelBotonDeGoogle } from "./BotonDeGoogle.tsx";
export {
  AreaDeTexto,
  CampoConSugerencias,
  CampoDeFecha,
  CampoDeMonto,
  CampoDeTexto,
  Casilla,
  Eleccion,
  GrupoDeCasillas,
  type Opcion,
  Selector,
} from "./Campos.tsx";
export { Cifra, Cifras, Mosaico } from "./Cifras.tsx";
export { type Dato, Formulario, ListaDeDatos, Pila, Tarjeta } from "./Composicion.tsx";
export { Confirmacion, type PropsDeConfirmacion } from "./Confirmacion.tsx";
export {
  Conversacion,
  type EscribirEnLaConversacion,
  type MensajeDeLaConversacion,
  type PropsDeConversacion,
} from "./Conversacion.tsx";
export { CopiarEnlace, type PropsDeCopiarEnlace } from "./CopiarEnlace.tsx";
export {
  type CategoriaParaElegir,
  CuadrosDeCategorias,
  type PropsDeCuadrosDeCategorias,
} from "./CuadrosDeCategorias.tsx";
export {
  type AnimoDelGato,
  EscenaDeEntrada,
  type PropsDeLaEscenaDeEntrada,
} from "./EscenaDeEntrada.tsx";
export { LineaDeTiempo, type PasoDelTiempo, Pastilla } from "./Estados.tsx";
export {
  type BarraDelGrafico,
  type FilaConBarra,
  GraficoDeBarras,
  ListaConBarras,
} from "./Graficos.tsx";
export {
  IconoBolsa,
  IconoBombilla,
  IconoBus,
  IconoCamisa,
  IconoCasa,
  IconoCerrar,
  IconoEntrar,
  IconoJoya,
  IconoMas,
  IconoPaquete,
  IconoPersonas,
  IconoPies,
  IconoPuntos,
  IconoRecibo,
  IconoWifi,
} from "./Iconos.tsx";
export { type FilaDeLista, ListaDeFilas } from "./ListaDeFilas.tsx";
export {
  ListaParaElegir,
  type OpcionParaElegir,
  type PropsDeListaParaElegir,
} from "./ListaParaElegir.tsx";
export { type EnlaceDelPie, Marco, type PropsDelMarco } from "./Marco.tsx";
export {
  MarcoDeEntrada,
  type PropsDelMarcoDeEntrada,
  type TextosDelMarcoDeEntrada,
} from "./MarcoDeEntrada.tsx";
export {
  type AccionDePago,
  Consejero,
  PagoPendiente,
  PagosPendientes,
  PantallaVacia,
  type PropsDePagoPendiente,
} from "./PagosYConsejero.tsx";
export { PanelLateral, type PropsDelPanelLateral } from "./PanelLateral.tsx";
export { type OpcionDePildora, Pildoras, type PropsDePildorasDelCatalogo } from "./Pildoras.tsx";
export { type ColumnaDeTabla, type PaginasDeTabla, type PropsDeTabla, Tabla } from "./Tabla.tsx";
export { Parrafo, Titulo } from "./Texto.tsx";
