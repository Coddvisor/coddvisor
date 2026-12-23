// Resend por fetch, sin su librería: es un solo pedido y corre igual en Deno y en
// Node (05, PO-01). Los errores van por su nombre, que es lo que su documentación
// promete (resend.com/docs/api-reference/errors, leída el 23-dic-2026); el estado
// HTTP solo decide lo que no se conoce. El mensaje del proveedor no se guarda ni
// se devuelve: puede repetir la dirección de la persona.
import { ESPERA_MAXIMA_MS, LARGO_MAXIMO_DE_LA_LLAVE } from "./limites.ts";
import { type Correo, type Envio, type NoSalio, noSalio } from "./puerto.ts";

const DIRECCION = "https://api.resend.com/emails";

export interface OpcionesDelCorreo {
  /** La llave de Resend, del entorno. Sin ella, el correo está apagado. */
  readonly llave: string | undefined;
  /** De quién llega: «Coddvisor Talento <codigos@…>». Sin él, está apagado. */
  readonly remitente: string | undefined;
  /** Solo para las pruebas. */
  readonly fetch?: typeof fetch;
}

const POR_SU_NOMBRE: Readonly<Record<string, readonly [NoSalio["motivo"], boolean]>> = {
  daily_quota_exceeded: ["sin_cupo", true],
  monthly_quota_exceeded: ["sin_cupo", true],
  rate_limit_exceeded: ["muy_seguido", true],
  // El primer pedido con esta llave todavía está en camino.
  concurrent_idempotent_requests: ["sin_respuesta", true],
  // La misma llave con otro contenido es un error de quien programa.
  invalid_idempotent_request: ["fallo", false],
};

function porSuEstado(estado: number): readonly [NoSalio["motivo"], boolean] {
  if (estado === 401 || estado === 403) return ["sin_permiso", true];
  if (estado === 400 || estado === 422) return ["rechazado", false];
  if (estado === 429) return ["muy_seguido", true];
  return ["fallo", true];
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

const apagado: Correo = {
  encendido: false,
  enviar: () => Promise.resolve(noSalio("apagado", true)),
};

/** El correo con lo que diga el entorno. Si falta algo, está apagado y nada se cae. */
export function crearCorreo(opciones: OpcionesDelCorreo): Correo {
  const llave = opciones.llave?.trim() ?? "";
  const remitente = opciones.remitente?.trim() ?? "";
  if (llave === "" || remitente === "") return apagado;
  const pedir = opciones.fetch ?? fetch;
  return {
    encendido: true,
    async enviar(correo): Promise<Envio> {
      if (correo.llave === "" || correo.llave.length > LARGO_MAXIMO_DE_LA_LLAVE)
        return noSalio("rechazado", false);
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
        return noSalio("sin_respuesta", true);
      } finally {
        clearTimeout(reloj);
      }
      if (estado >= 200 && estado < 300)
        return typeof cuerpo.id === "string" && cuerpo.id !== ""
          ? { salio: true, id: cuerpo.id }
          : noSalio("fallo", true);
      const codigo = nombreDe(cuerpo);
      const conocido =
        codigo !== null && Object.hasOwn(POR_SU_NOMBRE, codigo) ? POR_SU_NOMBRE[codigo] : undefined;
      const [motivo, sePuedeRepetir] = conocido ?? porSuEstado(estado);
      return noSalio(motivo, sePuedeRepetir, codigo);
    },
  };
}
