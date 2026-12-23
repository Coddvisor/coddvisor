// Dos columnas: lo principal y su lado, como Mi perfil con «Así le ven los negocios»; y el aviso fijo en
// sus tres tonos, cada uno con su ícono.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AvisoFijo } from "./AvisoFijo.tsx";
import { Boton } from "./Boton.tsx";
import { CampoDeTexto } from "./Campos.tsx";
import { ListaDeDatos, Pila, Tarjeta } from "./Composicion.tsx";
import { DosColumnas, EnElTelefono } from "./DosColumnas.tsx";
import { Parrafo } from "./Texto.tsx";

const meta: Meta<typeof DosColumnas> = {
  title: "Marco/Dos columnas",
  component: DosColumnas,
};
export default meta;
type Historia = StoryObj<typeof DosColumnas>;

export const ComoMiPerfil: Historia = {
  args: {
    nombreDelLado: "Así le ven los negocios",
    children: (
      <>
        <Tarjeta titulo="Sus datos">
          <ListaDeDatos
            datos={[
              { etiqueta: "Nombre", valor: "Carmen Quispe Huamán" },
              { etiqueta: "Distrito", valor: "San Juan de Lurigancho" },
            ]}
          />
        </Tarjeta>
        <Tarjeta titulo="Lo que sabe hacer">
          <Parrafo>Cocina, caja y atención en mesas.</Parrafo>
        </Tarjeta>
      </>
    ),
    lado: (
      <>
        <Tarjeta titulo="Así le ven los negocios">
          <Parrafo>Carmen Quispe Huamán, San Juan de Lurigancho.</Parrafo>
        </Tarjeta>
        <AvisoFijo tono="aviso">Para postular, complete su celular.</AvisoFijo>
      </>
    ),
  },
};

export const ConAlgoArriba: Historia = {
  args: {
    nombreDelLado: "Su entrevista y el aviso",
    arriba: (
      <Tarjeta titulo="Dónde va su postulación">
        <Parrafo>Enviada, le interesa, entrevista y respuesta.</Parrafo>
      </Tarjeta>
    ),
    children: (
      <Tarjeta titulo="Conversación con el negocio">
        <Parrafo>Hola, la esperamos el día de la entrevista.</Parrafo>
      </Tarjeta>
    ),
    lado: (
      <Tarjeta titulo="Su entrevista">
        <Parrafo>Viernes 19 de diciembre, 10:30, en el local.</Parrafo>
      </Tarjeta>
    ),
  },
};

/** Con campos: en el teléfono, cada bloque se separa del siguiente como un campo de otro. */
export const UnFormularioConSuMuestra: Historia = {
  args: {
    espacio: "grande",
    nombreDelLado: "Así se verá",
    arriba: <CampoDeTexto etiqueta="Distrito" name="distrito" ayuda="Por ejemplo, Comas." />,
    lado: (
      <>
        <Parrafo tono="rotulo">Así se verá</Parrafo>
        <Tarjeta>
          <Parrafo tono="destacado">Bodega de muestra</Parrafo>
        </Tarjeta>
      </>
    ),
    children: (
      <Boton intent="principal" type="submit">
        Registrar
      </Boton>
    ),
  },
};

export const LosTonosDelAvisoFijo: StoryObj<typeof AvisoFijo> = {
  render: () => (
    <Pila>
      <AvisoFijo tono="cuidado">Nunca pague para postular ni para empezar.</AvisoFijo>
      <AvisoFijo tono="aviso">Para postular, complete su celular.</AvisoFijo>
      <AvisoFijo tono="correcto">Su perfil está completo.</AvisoFijo>
    </Pila>
  ),
};

/** El lado solo en la computadora: en el teléfono, lo mismo va dentro de lo principal. */
export const ElLadoDentroEnElTelefono: Historia = {
  args: {
    nombreDelLado: "Así se verá",
    ladoSoloEnComputadora: true,
    lado: <Tarjeta titulo="Así se verá">Al lado</Tarjeta>,
    children: (
      <>
        <EnElTelefono>
          <Tarjeta titulo="Así se verá">Dentro</Tarjeta>
        </EnElTelefono>
        <Tarjeta titulo="Lo escrito">
          <Parrafo>Ayudante de panadería.</Parrafo>
        </Tarjeta>
      </>
    ),
  },
};
