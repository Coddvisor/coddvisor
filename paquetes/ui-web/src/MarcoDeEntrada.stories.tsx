// El marco de la entrada: de noche (la primera vez en un equipo) y de día, con el botón de Google, el
// texto de la pantalla y el pie de la tarjeta. Los textos son de muestra: las pantallas usan el
// catálogo. El modo y la pausa se recuerdan en el equipo: estas historias los fijan antes de abrir.
import type { Meta, StoryObj } from "@storybook/react-vite";
import logoDia from "../../../marca/logo/coddvisor-palabra.svg";
import logoNoche from "../../../marca/logo/coddvisor-palabra-fondo-oscuro.svg";
import { Boton } from "./Boton.tsx";
import { BotonDeGoogle } from "./BotonDeGoogle.tsx";
import { CampoDeTexto } from "./Campos.tsx";
import { EscenaDeEntrada } from "./EscenaDeEntrada.tsx";
import { ListaParaElegir } from "./ListaParaElegir.tsx";
import { MarcoDeEntrada } from "./MarcoDeEntrada.tsx";
import { Parrafo, Titulo } from "./Texto.tsx";
import { TextoLegal } from "./TextoLegal.tsx";

const meta: Meta<typeof MarcoDeEntrada> = {
  title: "Entrada/Marco de entrada",
  component: MarcoDeEntrada,
  parameters: { layout: "fullscreen" },
  args: {
    nombre: "Coddvisor",
    logo: logoDia,
    logoOscuro: logoNoche,
    textos: {
      aDia: "Modo día",
      aNoche: "Modo noche",
      detenerFondo: "Detener el fondo",
      moverFondo: "Mover el fondo",
    },
    lema: "Sepa cuánto gana su negocio, cada día.",
    enlacesDelPie: [{ texto: "Aviso de privacidad", href: "#aviso-de-privacidad" }],
    children: (
      <>
        <Titulo>Entre a su negocio</Titulo>
        <Parrafo tono="suave">Use la cuenta de Google de su negocio.</Parrafo>
        <BotonDeGoogle alTocar={() => new Promise(() => {})}>Continuar con Google</BotonDeGoogle>
        <Parrafo tono="suave">¿Todavía no tiene cuenta?</Parrafo>
        <Boton intent="enlace">Pida su acceso</Boton>
      </>
    ),
  },
};
export default meta;
type Historia = StoryObj<typeof MarcoDeEntrada>;

/** La entrada como la ve la persona: lo que eligió antes en ese equipo, o la noche la primera vez. */
export const ConGoogle: Historia = {};

/** De noche, con el fondo en movimiento. */
export const DeNoche: Historia = {
  beforeEach: () => {
    localStorage.setItem("coddvisor.entrada.modo", "oscuro");
    localStorage.removeItem("coddvisor.entrada.fondo");
  },
};

/** De día, con el fondo en movimiento. */
export const DeDia: Historia = {
  beforeEach: () => {
    localStorage.setItem("coddvisor.entrada.modo", "claro");
    localStorage.removeItem("coddvisor.entrada.fondo");
  },
};

/** Con el fondo detenido: nada se mueve hasta que la persona lo vuelve a mover. */
export const FondoDetenido: Historia = {
  beforeEach: () => {
    localStorage.setItem("coddvisor.entrada.fondo", "quieto");
  },
};

/** Con el gato asomado sobre la tarjeta: la entrada entera. */
export const ConElGato: Historia = { args: { escena: <EscenaDeEntrada /> } };

/** Con el gato chico: en el teléfono, cuando el paso pide escribir. En la computadora no cambia. */
export const ConElGatoChico: Historia = { args: { escena: <EscenaDeEntrada compacta /> } };

/** Quien trabaja en dos negocios o más elige en cuál entra. */
export const EligiendoNegocio: Historia = {
  args: {
    escena: <EscenaDeEntrada />,
    children: (
      <>
        <Titulo>¿En qué negocio entra?</Titulo>
        <ListaParaElegir
          nombre="Sus negocios"
          opciones={[
            { id: "a", titulo: "Tienda Mery", detalle: "Dueño", nota: "El último que usó" },
            { id: "b", titulo: "Bodega La Esquina", detalle: "Contador" },
          ]}
          alElegir={() => new Promise(() => {})}
        />
      </>
    ),
  },
};

/** Con un campo de contraseña: el gato cierra los ojos mientras se escribe. */
export const ConContrasena: Historia = {
  args: {
    escena: <EscenaDeEntrada />,
    children: (
      <>
        <Titulo>Entre a su negocio</Titulo>
        <BotonDeGoogle alTocar={() => new Promise(() => {})}>Continuar con Google</BotonDeGoogle>
        <CampoDeTexto etiqueta="Contraseña" type="password" autoComplete="current-password" />
      </>
    ),
  },
};

/** Una página que se arma al compilar, sin programa (las legales): sin botones y con el fondo quieto. */
export const SinControles: Historia = {
  render: () => (
    <MarcoDeEntrada nombre="Coddvisor" logo={logoDia} logoOscuro={logoNoche} textos={null}>
      <Titulo>Aviso de privacidad</Titulo>
      <TextoLegal html="<h2>Qué guardamos</h2><ul><li>Su correo.</li><li>Su nombre.</li></ul>" />
    </MarcoDeEntrada>
  ),
};
