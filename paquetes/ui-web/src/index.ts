// El catálogo de componentes de la web. Una pantalla solo llama lo que está
// aquí: nunca dibuja un control ni escribe un color, un tamaño o un texto.

export type { EstadoDelPaso } from "@coddvisor/ui-recetas";
export { type Acceso, Accesos, type PropsDeAccesos } from "./Accesos.tsx";
export { Anuncio } from "./Anuncio.tsx";
export { AvisoDeError } from "./AvisoDeError.tsx";
export { AvisoFijo } from "./AvisoFijo.tsx";
export {
  BandaDeCifras,
  type CifraDeLaBanda,
  type PropsDeBandaDeCifras,
} from "./BandaDeCifras.tsx";
export { BarraDeAccion, type PropsDeLaBarraDeAccion } from "./BarraDeAccion.tsx";
export { BarraDeAvance } from "./BarraDeAvance.tsx";
export { BarraDePasos, Paso } from "./BarraDePasos.tsx";
export { Boton, BotonEnlace, Enlace, EnlaceEnFrase, type PropsDelBoton } from "./Boton.tsx";
export { BotonDeGoogle, type PropsDelBotonDeGoogle } from "./BotonDeGoogle.tsx";
export { CampoConSugerencias, type Sugerencia } from "./CampoConSugerencias.tsx";
export { CampoDeCodigo, type PropsDelCampoDeCodigo } from "./CampoDeCodigo.tsx";
export {
  AreaDeTexto,
  CampoDeTexto,
  Casilla,
  Eleccion,
  GrupoDeCasillas,
  letrasDe,
  type Opcion,
  Selector,
} from "./Campos.tsx";
export {
  Apartado,
  ConIcono,
  type Dato,
  DeDosEnDos,
  FilaDeBotones,
  Formulario,
  ListaDeDatos,
  Pila,
  Tarjeta,
} from "./Composicion.tsx";
export { Confirmacion, type PropsDeConfirmacion } from "./Confirmacion.tsx";
export {
  Conversacion,
  type EscribirEnLaConversacion,
  type MensajeDeLaConversacion,
  type PropsDeConversacion,
} from "./Conversacion.tsx";
export {
  CopiarEnlace,
  copiarAlPortapapeles,
  type PropsDeCopiarEnlace,
} from "./CopiarEnlace.tsx";
export { Dialogo, type PropsDelDialogo } from "./Dialogo.tsx";
export { DosColumnas, EnElTelefono, type PropsDeDosColumnas } from "./DosColumnas.tsx";
export { Encabezado, type PropsDelEncabezado } from "./Encabezado.tsx";
export {
  type AnimoDelGato,
  EscenaDeEntrada,
  type PropsDeLaEscenaDeEntrada,
} from "./EscenaDeEntrada.tsx";
export { LineaDeTiempo, type PasoDelTiempo, Pastilla } from "./Estados.tsx";
export { type Etiqueta, Etiquetas, type PropsDeLasEtiquetas } from "./Etiquetas.tsx";
export {
  type FilaDeCampos,
  FilasDeCampos,
  type PropsDeFilasDeCampos,
} from "./FilasDeCampos.tsx";
export {
  type BarraDelGrafico,
  type FilaConBarra,
  GraficoDeBarras,
  ListaConBarras,
} from "./Graficos.tsx";
export {
  IconoAjustes,
  IconoAlerta,
  IconoBajar,
  IconoBandeja,
  IconoBasura,
  IconoBillete,
  IconoBuscar,
  IconoCampana,
  IconoCandado,
  IconoCasa,
  IconoCopiar,
  IconoCorazon,
  IconoCorrecto,
  IconoCorregir,
  IconoEntrar,
  IconoEnviar,
  IconoEscudo,
  IconoEstrella,
  IconoLibro,
  IconoLista,
  IconoMaletin,
  IconoMas,
  IconoMensaje,
  IconoOpciones,
  IconoPin,
  IconoQuitar,
  IconoReloj,
  IconoSalir,
  IconoTienda,
  IconoUsuario,
  IconoUsuarios,
  IconoVer,
  IconoVolver,
} from "./Iconos.tsx";
export { ConIniciales, Iniciales, type PropsDeLasIniciales, tonoDe } from "./Iniciales.tsx";
export { Lema } from "./Lema.tsx";
export { LineaDeDatos, type PropsDeLaLineaDeDatos } from "./LineaDeDatos.tsx";
export {
  ListaDeCifras,
  type OpcionConCifra,
  type PropsDeLaListaDeCifras,
} from "./ListaDeCifras.tsx";
export {
  type FilaDeAcceso,
  type FilaDeLista,
  type FilaDeNoticia,
  ListaDeFilas,
  type PropsDeListaDeFilas,
} from "./ListaDeFilas.tsx";
export { ListaDePasos, type PropsDeLaListaDePasos } from "./ListaDePasos.tsx";
export { ListaDePuntos, type PropsDeLaListaDePuntos } from "./ListaDePuntos.tsx";
export {
  ListaDeTareas,
  type PropsDeListaDeTareas,
  type TareaPorHacer,
} from "./ListaDeTareas.tsx";
export {
  ListaParaElegir,
  type OpcionParaElegir,
  type PropsDeListaParaElegir,
} from "./ListaParaElegir.tsx";
export {
  type ElementoDeLaLista,
  hayLadoALado,
  ListaYDetalle,
  type PropsDeListaYDetalle,
  useLadoALado,
} from "./ListaYDetalle.tsx";
export {
  type AccionDelMarco,
  type CampanaDelMarco,
  type CuentaDelMarco,
  type EnlaceDelPie,
  type EnlaceDelPieDelMarco,
  Marco,
  type PestanaDelMarco,
  type PropsDelMarco,
} from "./Marco.tsx";
export {
  MarcoDeEntrada,
  type PropsDelMarcoDeEntrada,
  type TextosDelMarcoDeEntrada,
} from "./MarcoDeEntrada.tsx";
export {
  type MensajeDeLaPantalla,
  MensajePasajero,
  type PropsDelMensajePasajero,
  ProveedorDeMensajes,
  useMensajePasajero,
} from "./MensajePasajero.tsx";
export { type ElementoDelMenu, Menu, type PropsDelMenu } from "./Menu.tsx";
export { esClicSimple } from "./navegacion.tsx";
export { Pagina, type PropsDeLaPagina } from "./Pagina.tsx";
export { PanelLateral, type PropsDelPanelLateral } from "./PanelLateral.tsx";
export { type PestanaDeLaLista, Pestanas, type PropsDePestanas } from "./Pestanas.tsx";
export { PildorasDeEnlaces, type PropsDeLasPildorasDeEnlaces } from "./PildorasDeEnlaces.tsx";
export { type PropsDeLaRejilla, Rejilla } from "./Rejilla.tsx";
export { Separador } from "./Separador.tsx";
export {
  CeldaConDetalle,
  type ColumnaDeTabla,
  type FilaDeTabla,
  type PropsDeLaTabla,
  Tabla,
} from "./Tabla.tsx";
export { type ColumnaDelTablero, type PropsDelTablero, Tablero } from "./Tablero.tsx";
export { type PropsDeLaTarjetaDeCifra, TarjetaDeCifra } from "./TarjetaDeCifra.tsx";
export {
  Cifra,
  Parrafo,
  type ParteDeLaCifra,
  type PropsDeLaCifra,
  Resaltado,
  Titulo,
} from "./Texto.tsx";
export { TextoLegal } from "./TextoLegal.tsx";
export { type PropsDelVacio, Vacio } from "./Vacio.tsx";
