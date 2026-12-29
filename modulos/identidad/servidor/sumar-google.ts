// El Google que llega a una cuenta que nació con un código (RF-TAL-01, RF-TAL-55; plan
// de R47, decisión 4). Se suma solo si Google asegura de quién es ese correo hoy: los de
// Gmail y los de una organización. Con cualquier otro, quien tuvo ese buzón hace años y
// lo usó en Google entraría a la cuenta de su dueña de hoy: se le pide el código, y llega
// a la misma cuenta. Uno que se soltó al entrar con un código (decisión 12) ya no es de
// nadie: pasa por aquí igual que uno que llega por primera vez. Unir cuentas en Better Auth sigue apagado.
import { APIError } from "better-auth/api";
import { sql } from "drizzle-orm";
import type { EnUnaTransaccion } from "./entrar-con-codigo.ts";
import { registroSinDatos } from "./registro.ts";

/** Lo que se usa de lo que Google firma al volver. */
interface LoQueDiceGoogle {
  readonly sub?: unknown;
  readonly email?: unknown;
  readonly email_verified?: unknown;
  /** El dominio de la organización: Google lo pone solo si la administra. */
  readonly hd?: unknown;
}

/** Si el correo es de una organización que Google administra. Lo que no se reconoce no se suma. */
const deUnaOrganizacion = (hd: unknown): boolean => typeof hd === "string" && hd !== "";

/**
 * Lo que trae el pase que Google entregó en esta misma vuelta. Llega de Google por una
 * conexión directa, a cambio del código de una sola vez: aquí solo se lee.
 */
function leerPase(pase: string | undefined): LoQueDiceGoogle {
  try {
    const cuerpo = atob((pase?.split(".")[1] ?? "").replaceAll("-", "+").replaceAll("_", "/"));
    const bytes = Uint8Array.from(cuerpo, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as LoQueDiceGoogle;
  } catch {
    return {};
  }
}

/**
 * Corre en la vuelta de Google, antes de que Better Auth busque la cuenta. No hace nada
 * si ese Google ya es de una cuenta, si el correo no tiene ninguna o si la que tiene ya
 * trae su Google: ahí sigue lo de siempre.
 */
export function sumarGoogleAlVolver(enTransaccion: EnUnaTransaccion) {
  return async (pases: { idToken?: string | undefined; scopes?: string[] | undefined }) => {
    const google = leerPase(pases.idToken);
    if (typeof google.sub !== "string" || typeof google.email !== "string") return {};
    // Sin un correo verificado no se mira ninguna cuenta: no prueba de quién es.
    if (google.email_verified !== true) return {};
    const { sub, email } = google;
    const quePasa = await enTransaccion(async (consultar) => {
      const [cuenta] = await consultar<{ id: string; activa: boolean; gmail: boolean }>(
        sql`select c.id, c.situacion = 'activa' as activa,
                   identidad.es_correo_de_gmail(c.correo) as gmail
              from control.cuenta c
             where c.correo = ${email.toLowerCase()} and c.estado <> 'eliminado'
               and not exists (select 1 from control.proveedor_cuenta p
                                where p.proveedor = 'google' and p.id_en_proveedor = ${sub}
                                  and p.estado <> 'eliminado')
               and not exists (select 1 from control.proveedor_cuenta p
                                where p.proveedor = 'google' and p.cuenta_id = c.id
                                  and p.estado <> 'eliminado')`,
      );
      if (!cuenta) return "sigue";
      if (!cuenta.gmail && !deUnaOrganizacion(google.hd)) return "correo_pide_codigo";
      if (!cuenta.activa) return "cuenta_suspendida";
      await consultar(
        sql`select identidad.sumar_google(${cuenta.id}::uuid, ${sub}, ${pases.scopes?.join(",") ?? null})`,
      );
      return "sigue";
    }).catch((e: unknown) => {
      // La base falló, no Google: se vuelve con el error de siempre (identidad.md,
      // «Con la base caída»), y su causa queda anotada sin datos de nadie.
      registroSinDatos("error", "", e);
      return "internal_server_error";
    });
    // Better Auth vuelve a la entrada con ese código en ?error=.
    if (quePasa !== "sigue") throw new APIError("FORBIDDEN", { code: quePasa });
    return {};
  };
}
