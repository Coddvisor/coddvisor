// Lo que comparten las pruebas de entrar con el correo y un código (RF-TAL-55): el
// servidor con el correo falso, y un navegador que pide, lee su buzón y escribe.
import { type CorreoFalso, correoFalso } from "@coddvisor/correo/pruebas";
import type { EntradaConCorreo } from "@coddvisor/identidad/contratos";
import type { PGlite } from "@electric-sql/pglite";
import { Navegador, type Servidor, servidorEnPGlite } from "./apoyo.ts";

export const COOKIE_DEL_CODIGO = "__Host-coddvisor-talento.codigo";

export interface ConCorreo extends Servidor {
  readonly pg: PGlite;
  readonly correo: CorreoFalso;
  /** Una consulta como la dueña de la base. */
  una<T>(sql: string, params?: unknown[]): Promise<T>;
  /** El último código que le llegó a ese correo. */
  codigoDe(para: string): string;
}

export async function servidorConCorreo(): Promise<ConCorreo> {
  const correo = correoFalso();
  const s = await servidorEnPGlite({ correo });
  return {
    ...s,
    correo,
    async una<T>(sql: string, params: unknown[] = []) {
      await s.pg.exec("reset role");
      try {
        return (await s.pg.query<T>(sql, params)).rows[0] as T;
      } finally {
        await s.pg.exec("set role coddvisor_autenticacion");
      }
    },
    codigoDe(para) {
      const suyo = correo.enviados.findLast((c) => c.para === para);
      return /^\d{6}$/m.exec(suyo?.texto ?? "")?.[0] ?? "";
    },
  };
}

export const correoNuevo = () => `rosa-${crypto.randomUUID().slice(0, 12)}@example.com`;
/** Una dirección de internet distinta cada vez, de las reservadas para ejemplos. */
const conexionNueva = () =>
  `2001:db8:${crypto.randomUUID().slice(0, 4)}:${crypto.randomUUID().slice(0, 4)}::1`;

/** Un navegador que entra con su correo. Cada uno, desde su propia conexión. */
export class Persona extends Navegador {
  readonly conexion: string;
  constructor(app: ConstructorParameters<typeof Navegador>[0], conexion = conexionNueva()) {
    super(app);
    this.conexion = conexion;
  }
  private mandar(ruta: string, cuerpo: unknown) {
    return this.pedir(ruta, {
      method: "POST",
      body: JSON.stringify(cuerpo),
      headers: { "cf-connecting-ip": this.conexion },
    });
  }
  pedirCodigo(correo: string, opId: string = crypto.randomUUID()) {
    return this.mandar("/api/auth/codigo/pedir", { opId, correo });
  }
  comprobar(codigo: string, opId: string = crypto.randomUUID()) {
    return this.mandar("/api/auth/codigo/comprobar", { opId, codigo });
  }
  decirNombre(nombre: string, opId: string = crypto.randomUUID()) {
    return this.mandar("/api/auth/codigo/nombre", { opId, nombre });
  }
  async entrada(): Promise<EntradaConCorreo> {
    return (await (await this.pedir("/api/entrada")).json()) as EntradaConCorreo;
  }
}

/** Lo que dice un problem+json: su estado, su clave y su detalle. */
export async function dice(r: Response) {
  const { clave, detalle } = (await r.json()) as { clave: string; detalle?: string[] };
  return { estado: r.status, clave, ...(detalle ? { detalle } : {}) };
}
