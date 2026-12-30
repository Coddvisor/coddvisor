// Resend por fetch, sin su librería: es un solo pedido y corre igual en Deno y en
// Node (05, PO-01). Los errores van por su nombre, que es lo que su documentación
// promete (resend.com/docs/api-reference/errors, leída el 23-dic-2026); el estado
// HTTP solo decide lo que no se conoce. El mensaje del proveedor no se guarda ni
// se devuelve: puede repetir la dirección de la persona.
import { cabeEnUnEncabezado, ESPERA_MAXIMA_MS, llaveValida } from "./limites.ts";
import { type Correo, type Envio, type MotivoDeNoSalir, noSalio } from "./puerto.ts";

const DIRECCION = "https://api.resend.com/emails";

export interface OpcionesDelCorreo {
  /** La llave de Resend, del entorno. Sin ella, el correo está apagado. */
  readonly llave: string | undefined;
  /** De quién llega: «Coddvisor Talento <codigos@…>». Sin él, está apagado. */
  readonly remitente: string | undefined;
  /** Solo para las pruebas. */
  readonly fetch?: typeof fetch;
}

const POR_SU_NOMBRE: Readonly<Record<string, MotivoDeNoSalir>> = {
  daily_quota_exceeded: "sin_cupo",
  monthly_quota_exceeded: "sin_cupo",
  rate_limit_exceeded: "muy_seguido",
  // El primer pedido con esta llave todavía está en camino.
  concurrent_idempotent_requests: "sin_respuesta",
  invalid_idempotent_request: "llave_usada",
  // Está mal la dirección de donde sale, no la de quien recibe: sale al corregirla.
  invalid_from_address: "sin_permiso",
};

function porSuEstado(estado: number): MotivoDeNoSalir {
  if (estado === 401 || estado === 403) return "sin_permiso";
  if (estado === 400 || estado === 422) return "rechazado";
  if (estado === 429) return "muy_seguido";
  // Se cayó de su lado, o respondió algo que no es de Resend: puede haber salido.
  return estado >= 500 ? "sin_respuesta" : "fallo";
}

/** Con una llave mal pegada, Resend responde lo mismo que con un correo mal armado
 * (400 y `validation_error`): solo su mensaje los distingue. */
const MENSAJE_DE_LLAVE_MALA = "API key is invalid";

function motivoDe(
  estado: number,
  codigo: string | null,
  cuerpo: Readonly<Record<string, unknown>>,
): MotivoDeNoSalir {
  if (cuerpo.message === MENSAJE_DE_LLAVE_MALA) return "sin_permiso";
  const conocido =
    codigo !== null && Object.hasOwn(POR_SU_NOMBRE, codigo) ? POR_SU_NOMBRE[codigo] : undefined;
  return conocido ?? porSuEstado(estado);
}

/** Lo que dice el cuerpo, si es un objeto JSON. Lanza si la respuesta se corta a la mitad. */
async function leer(respuesta: Response): Promise<Readonly<Record<string, unknown>>> {
  const texto = await respuesta.text();
  try {
    const cuerpo: unknown = JSON.parse(texto);
    return typeof cuerpo === "object" && cuerpo !== null ? (cuerpo as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** El nombre del error, solo si parece un nombre: nada que traiga una dirección. */
const nombreDe = (cuerpo: Readonly<Record<string, unknown>>): string | null =>
  typeof cuerpo.name === "string" && /^[a-z_]{1,60}$/.test(cuerpo.name) ? cuerpo.name : null;

/** Un correo que no puede mandar nada, y dice por qué sin salir a internet. */
const quieto = (motivo: MotivoDeNoSalir): Correo => ({
  encendido: false,
  enviar: () => Promise.resolve(noSalio(motivo)),
});

/** El correo con lo que diga el entorno. Si falta algo, está apagado y nada se cae. */
export function crearCorreo(opciones: OpcionesDelCorreo): Correo {
  const llave = opciones.llave?.trim() ?? "";
  const remitente = opciones.remitente?.trim() ?? "";
  if (llave === "" || remitente === "") return quieto("apagado");
  if (!cabeEnUnEncabezado(llave)) return quieto("sin_permiso");
  const pedir = opciones.fetch ?? fetch;
  return {
    encendido: true,
    async enviar(correo): Promise<Envio> {
      if (!llaveValida(correo.llave)) return noSalio("rechazado");
      // La espera cubre también leer la respuesta, no solo que empiece.
      const espera = new AbortController();
      const reloj = setTimeout(() => espera.abort(), ESPERA_MAXIMA_MS);
      let estado: number;
      let cuerpo: Readonly<Record<string, unknown>>;
      try {
        const respuesta = await pedir(DIRECCION, {
          method: "POST",
          headers: {
            authorization: `Bearer ${llave}`,
            "content-type": "application/json",
            "idempotency-key": correo.llave,
          },
          body: JSON.stringify({
            from: remitente,
            to: [correo.para],
            subject: correo.asunto,
            html: correo.html,
            text: correo.texto,
          }),
          // La llave no sigue a la persona a otra dirección.
          redirect: "error",
          signal: espera.signal,
        });
        estado = respuesta.status;
        cuerpo = await leer(respuesta);
      } catch {
        // No se sabe si salió: con la misma llave se puede repetir sin mandar dos.
        return noSalio("sin_respuesta");
      } finally {
        clearTimeout(reloj);
      }
      if (estado >= 200 && estado < 300)
        return typeof cuerpo.id === "string" && cuerpo.id !== ""
          ? { salio: true, id: cuerpo.id }
          : noSalio("sin_respuesta");
      const codigo = nombreDe(cuerpo);
      return noSalio(motivoDe(estado, codigo, cuerpo), codigo);
    },
  };
}
