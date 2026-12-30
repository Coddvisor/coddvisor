// La pastilla en sus cuatro tonos, la línea de tiempo (lista, camino y compacta) y la confirmación abierta.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Confirmacion } from "./Confirmacion.tsx";
import { LineaDeTiempo, Pastilla } from "./Estados.tsx";
import { IconoRayo } from "./Iconos.tsx";

const meta: Meta<typeof Pastilla> = {
  title: "Estados/Pastilla",
  component: Pastilla,
  args: { children: "Esperando respuesta" },
};
export default meta;
type Historia = StoryObj<typeof Pastilla>;

export const Espera: Historia = {};
export const Correcto: Historia = { args: { tono: "correcto", children: "Le interesa" } };
export const Aviso: Historia = { args: { tono: "aviso", children: "Vence pronto" } };
export const Cerrado: Historia = { args: { tono: "cerrado", children: "Retirada" } };
/** Con un ícono más preciso que el de su tono. */
export const ConSuIcono: Historia = {
  args: { tono: "correcto", icono: <IconoRayo />, children: "Responde rápido" },
};
export const EsperaEnTexto: Historia = {
  args: { forma: "texto", children: "Esperando respuesta" },
};
export const CorrectoEnTexto: Historia = {
  args: { forma: "texto", tono: "correcto", children: "Le interesa" },
};
export const AvisoEnTexto: Historia = {
  args: { forma: "texto", tono: "aviso", children: "Vence pronto" },
};
export const CerradoEnTexto: Historia = {
  args: { forma: "texto", tono: "cerrado", children: "Retirada" },
};
export const UnaLineaDeTiempo: StoryObj<typeof LineaDeTiempo> = {
  render: () => (
    <LineaDeTiempo
      nombre="Lo que pasó"
      pasos={[
        { titulo: "Usted postuló", detalle: "07/12/2026" },
        { titulo: "Le interesa al negocio", detalle: "Ayer" },
      ]}
    />
  ),
};
const ESTADOS = { hecho: "listo", actual: "va aquí", pendiente: "por venir" } as const;
const CAMINO = [
  { titulo: "Enviada", detalle: "Ayer", estado: "hecho" },
  { titulo: "Le interesa al negocio", detalle: "Hoy", estado: "actual" },
  {
    titulo: "Entrevista",
    detalle: "Si le invitan, verá aquí el día y la hora.",
    estado: "pendiente",
  },
  { titulo: "Respuesta", detalle: "A más tardar el 24/12/2026.", estado: "pendiente" },
] as const;
/** El camino: cada paso con su estado. Lo hecho lleva su marca; el de ahora, su anillo. */
export const UnCamino: StoryObj<typeof LineaDeTiempo> = {
  render: () => <LineaDeTiempo nombre="Dónde va su postulación" estados={ESTADOS} pasos={CAMINO} />,
};
/** Todo hecho menos el último, y un título que da la vuelta. */
export const UnCaminoCasiTerminado: StoryObj<typeof LineaDeTiempo> = {
  render: () => (
    <LineaDeTiempo
      nombre="Dónde va su postulación"
      estados={ESTADOS}
      pasos={[
        { titulo: "Enviada", estado: "hecho" },
        { titulo: "Le interesa al negocio", estado: "hecho" },
        {
          titulo:
            "Entrevista en el local de la avenida más larga del distrito, con un nombre que no cabe",
          detalle: "Mañana a las 10:00 a. m.",
          estado: "hecho",
        },
        { titulo: "Respuesta", estado: "actual" },
      ]}
    />
  ),
};
/** La compacta: solo los puntos, para la fila de una lista. */
export const UnCaminoCompacto: StoryObj<typeof LineaDeTiempo> = {
  render: () => (
    <LineaDeTiempo compacta nombre="Paso 2 de 4: Le interesa al negocio" pasos={CAMINO} />
  ),
};
export const UnaConfirmacion: StoryObj<typeof Confirmacion> = {
  render: () => (
    <Confirmacion
      abierta
      titulo="¿Retirar su postulación?"
      confirmar="Retirar"
      volver="Volver"
      alConfirmar={() => {}}
      alVolver={() => {}}
    >
      <p>El negocio ya no verá sus datos.</p>
    </Confirmacion>
  ),
};
