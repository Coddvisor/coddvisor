// Lo que comparten las pruebas del acceso entre sistemas: un pedido de acceso
// de ensayo, con quien lo pide y a quién se lo pide, creado como quien migra.
import type { PGlite } from "@electric-sql/pglite";
import { cuentaDePrueba } from "./apoyo.ts";

export interface PedidoDePrueba {
  readonly id: string;
  /** La persona a quien se le pide el acceso. */
  readonly cuenta: string;
  /** Quien envió el pedido. */
  readonly pidio: string;
}

/** Un pedido abierto del sistema al destino dado (por defecto, Talento), con las cuentas de ensayo que hagan falta. */
export async function pedidoDePrueba(
  db: PGlite,
  opciones: {
    cuenta?: string;
    pidio?: string;
    destino?: string;
    origen?: string;
    situacion?: string;
  } = {},
): Promise<PedidoDePrueba> {
  const cuenta = opciones.cuenta ?? (await cuentaDePrueba(db));
  const pidio = opciones.pidio ?? (await cuentaDePrueba(db));
  const id = (await db.query<{ id: string }>("select gen_random_uuid() as id")).rows[0]
    ?.id as string;
  await db.query(
    `insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pidio_cuenta, situacion, vence_en)
     values ($1, $2, $3, $4, $5, $6, now() + interval '7 days')`,
    [
      id,
      cuenta,
      opciones.origen ?? "sistema",
      opciones.destino ?? "talento",
      pidio,
      opciones.situacion ?? "pendiente_destino",
    ],
  );
  return { id, cuenta, pidio };
}
