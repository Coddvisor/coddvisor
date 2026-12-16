// La conexión de los guiones que corren en GitHub Actions contra la base: la
// carga del padrón y la vigía (R9, T28 y T31).
//
// Contrato:
// - Fuera de esta computadora, la conexión va cifrada y se revisa el
//   certificado: la clave no se entrega a quien no prueba ser la base. Si la
//   base firma con una autoridad propia, como la de Supabase, su certificado
//   (que es público) va en BASE_DE_DATOS_CA; sin él, no conecta.
// - El registro de una corrida es público: una dirección mal escrita no se
//   repite en ningún mensaje, porque lleva la clave.
import postgres from "postgres";

export class DireccionMalEscrita extends Error {
  override readonly name = "DireccionMalEscrita";
  constructor() {
    super("La dirección de la base está mal escrita. No se repite aquí porque lleva la clave.");
  }
}

const ESTA_COMPUTADORA = ["localhost", "127.0.0.1", "[::1]"];

export function baseDirecta(url: string, certificado = process.env.BASE_DE_DATOS_CA) {
  try {
    const local = ESTA_COMPUTADORA.includes(new URL(url).hostname);
    return postgres(url, {
      prepare: false,
      max: 1,
      ssl: local
        ? false
        : { rejectUnauthorized: true, ...(certificado ? { ca: certificado } : {}) },
      onnotice: () => {},
    });
  } catch {
    // El error original trae la dirección entera.
    throw new DireccionMalEscrita();
  }
}
