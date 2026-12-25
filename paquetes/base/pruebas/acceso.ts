// Lo que comparten las pruebas del acceso entre sistemas: un pedido de acceso
// de ensayo, con quien lo pide y a quién se lo pide, creado como quien migra.
import type { PGlite } from "@electric-sql/pglite";
import { cuentaDePrueba } from "./apoyo.ts";
import { conAppQueVale } from "./talento.ts";

export interface PedidoDePrueba {
  readonly id: string;
  /** La persona a quien se le pide el acceso. */
  readonly cuenta: string;
  /** Quien envió el pedido. */
  readonly pidio: string;
}

/**
 * Un pedido del sistema al destino dado (por defecto, Talento), con las cuentas
 * de ensayo que hagan falta. Nace pendiente del destino, como todo pedido, y
 * recorre el camino de la base hasta la situación pedida.
 */
export async function pedidoDePrueba(
  db: PGlite,
  opciones: {
    cuenta?: string;
    pidio?: string;
    destino?: string;
    origen?: string;
    situacion?: string;
    /** El rol que da el destino al decidir; por defecto, revisor. */
    rol?: string;
  } = {},
): Promise<PedidoDePrueba> {
  const cuenta = opciones.cuenta ?? (await cuentaDePrueba(db));
  const pidio = opciones.pidio ?? (await cuentaDePrueba(db));
  // Quien pide, que aquí también decide, tiene una app de códigos que vale (RF-NEG-15).
  await conAppQueVale(db, pidio);
  const destino = opciones.destino ?? "talento";
  const rol = opciones.rol ?? "revisor";
  const situacion = opciones.situacion ?? "pendiente_destino";
  const id = (await db.query<{ id: string }>("select gen_random_uuid() as id")).rows[0]
    ?.id as string;
  await db.query(
    `insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pedido_por, vence_en)
     values ($1, $2, $3, $4, $5, now() + interval '7 days')`,
    [id, cuenta, opciones.origen ?? "sistema", destino, pidio],
  );
  const cambiar = (set: string, params: unknown[] = []) =>
    db.query(`update control.pedido_de_acceso set ${set} where id = $1`, [id, ...params]);
  const decidio = "decidio_por = $2, decidio_en = now()";
  switch (situacion) {
    case "pendiente_destino":
      break;
    case "vencido":
    case "cerrado":
      await cambiar(`situacion = '${situacion}'`);
      break;
    case "rechazado_destino":
      await cambiar(`situacion = 'rechazado_destino', ${decidio}, rechazado_en = now()`, [pidio]);
      break;
    case "pendiente_persona":
    case "rechazado_persona":
    case "aceptado":
      await cambiar(`situacion = 'pendiente_persona', rol_dado = $3, ${decidio}`, [pidio, rol]);
      if (situacion === "rechazado_persona") {
        await cambiar(
          "situacion = 'rechazado_persona', persona_respondio_en = now(), rechazado_en = now()",
        );
      }
      if (situacion === "aceptado") {
        const acceso = (await db.query<{ id: string }>("select gen_random_uuid() as id")).rows[0]
          ?.id as string;
        await db.query(
          `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, pedido_id)
           values ($1, $2, $3, now() - interval '1 hour', $4, 'pedido', $5)`,
          [acceso, cuenta, rol, destino, id],
        );
        await cambiar("situacion = 'aceptado', persona_respondio_en = now(), acceso_id = $2", [
          acceso,
        ]);
      }
      break;
    default:
      throw new Error(`situación de ensayo desconocida: ${situacion}`);
  }
  return { id, cuenta, pidio };
}

/** Un pedido que espera a la persona, con el rol dado: listo para darle su acceso. */
export const pedidoPendienteDeLaPersona = (
  db: PGlite,
  opciones: { cuenta?: string; rol?: string } = {},
) => pedidoDePrueba(db, { ...opciones, situacion: "pendiente_persona" });
