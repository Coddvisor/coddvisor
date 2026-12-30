// La función trabajos dentro del motor de Supabase (R9, T15; plan de R9,
// decisión 4). La despierta el reloj de la base (pg_net, T17) con su propio
// secreto. Es una capa delgada, como servir.ts: lee el entorno, pone la
// puerta y corre una corrida del trabajador. La lógica vive en trabajos.ts.
import { resumenDelFallo } from "@coddvisor/identidad/servidor";
import { correosDelEquipo } from "../correo-de-la-invitacion.ts";
import { conPuerta, siNoEstaCerrado } from "../puerta.ts";
import {
  ENCABEZADO_DE_TRABAJOS,
  iniciarTrabajador,
  LOTES_DEL_TRABAJADOR,
  leerEntornoDeTrabajosEnElMotor,
  type OpcionesDelTrabajador,
} from "../trabajos.ts";
import { type AvisosDelMotor, type MotorQueSeUsa, noCaerPorUnFallo } from "./servir.ts";

/** Lo que el arranque de las pruebas puede agregar. El de verdad no pasa nada. */
export type DeLasPruebasDeTrabajos = Partial<Pick<OpcionesDelTrabajador, "consultas">>;

/**
 * Arma el trabajador con el entorno del motor y devuelve con qué atender cada
 * pedido: primero la puerta con el secreto de los trabajos, después la que se
 * cierra al restaurar una copia (puerta.ts), después una corrida. Sin una
 * llave, o con una mal puesta, no arranca y dice cuál. `leerAhora` lee un valor
 * del motor cuando se le pide: `env` es el entorno de cuando arrancó.
 */
export async function atenderTrabajosEnElMotor(
  env: Readonly<Record<string, string | undefined>>,
  deLasPruebas: DeLasPruebasDeTrabajos = {},
  leerAhora: (nombre: string) => string | undefined = (nombre) => env[nombre],
): Promise<(pedido: Request) => Promise<Response>> {
  const entorno = leerEntornoDeTrabajosEnElMotor(env);
  const trabajador = await iniciarTrabajador({
    url: entorno.BASE_DE_DATOS_URL_TRABAJOS,
    ...(deLasPruebas.consultas ? { consultas: deLasPruebas.consultas } : {}),
    lotes: {
      ...LOTES_DEL_TRABAJADOR,
      negociosPorRevisar: entorno.TRABAJOS_NEGOCIOS_POR_REVISAR,
      anonimizarPorVuelta: entorno.TRABAJOS_ANONIMIZAR_POR_VUELTA,
    },
    correos: correosDelEquipo(entorno),
    // Solo el resumen: el mensaje de un error puede traer la consulta con sus datos.
    alFallar: (e) => console.error(`un trabajo falló: ${resumenDelFallo(e)}`),
  });
  return conPuerta(
    entorno.TRABAJOS_SECRETO,
    // El reloj despierta con POST; con el secreto, cualquier pedido corre una corrida.
    // Cerrado no se pierde ningún trabajo: siguen en la cola, y el reloj vuelve a llamar.
    siNoEstaCerrado(leerAhora, async () => Response.json(await trabajador.correr())),
    ENCABEZADO_DE_TRABAJOS,
  );
}

/** El arranque entero, el mismo para el de verdad (trabajos.ts) y el de las pruebas del motor. */
export async function arrancarTrabajosEnElMotor(
  motor: MotorQueSeUsa,
  avisos: AvisosDelMotor,
  deLasPruebas: DeLasPruebasDeTrabajos = {},
): Promise<void> {
  const atender = await atenderTrabajosEnElMotor(motor.env.toObject(), deLasPruebas, (nombre) =>
    motor.env.get(nombre),
  );
  noCaerPorUnFallo(avisos, (error) => {
    console.error(`fallo sin atender: ${resumenDelFallo(error)}`);
  });
  motor.serve(atender);
}
