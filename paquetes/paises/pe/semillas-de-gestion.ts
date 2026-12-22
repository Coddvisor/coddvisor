// Lo que el Perú pone en la base del ERP, coddvisor-gestion (plan «Cada
// migración dice para qué base es», D4): lo común a las dos bases, los medios
// de cobro de fábrica y, después, lo que sume el ERP. Lo nuevo del ERP va
// aquí y no en semillas.ts, que siembra también la base pública con la
// corrida de Talento. Hoy solo lo usan las pruebas; en el paso 11 lo llamará
// el migrador del ERP, dentro de una sola transacción, como hace migrar() con
// la base pública: el país entero o nada.

import { type EjecutarConParametros, sembrarComunPeru, sembrarMediosPeru } from "./semillas.ts";

/** Siembra el Perú en la base del ERP: lo común, los medios de cobro y lo del ERP. Repetirla no cambia nada. */
export async function sembrarGestionPeru(ejecutar: EjecutarConParametros): Promise<void> {
  await sembrarComunPeru(ejecutar);
  await sembrarMediosPeru(ejecutar);
  // Lo que sume el ERP va aquí, al final: así puede contar con la moneda, los
  // parámetros y los medios, ya sembrados.
}
