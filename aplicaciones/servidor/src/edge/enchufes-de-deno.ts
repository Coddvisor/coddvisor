// Cómo habla postgres.js con la base dentro del motor de Supabase (R9).
//
// El node:net del motor (edge-runtime v1.74.3) entrega mal una lectura que
// llena su búfer de 64 KB: llega con los bytes de la lectura siguiente. Una
// respuesta de la base de más de 64 KB (la lista de avisos de un negocio con
// muchos borradores) termina en un 500 o en un pedido colgado con su
// transacción abierta. La conexión de red propia del motor, la de Deno, no
// tiene ese problema.
//
// postgres.js ya trae cómo hablar por una conexión que no es node:net: la que
// usa en Cloudflare Workers (su src/cf.js), que pide las conexiones a
// `cloudflare:sockets`. El paquete del motor usa esa entrada de postgres.js, y
// este archivo responde por `cloudflare:sockets` con las conexiones de Deno
// (vite.edge.config.ts). Solo implementa lo que usa src/cf.js: abrir, leer,
// escribir, cerrar y pasar a TLS.

/** Lo poco de la conexión de Deno que se usa. Así el tipo se revisa sin los tipos de Deno. */
interface ConexionDeDeno {
  read(destino: Uint8Array): Promise<number | null>;
  write(datos: Uint8Array): Promise<number>;
  closeWrite(): Promise<void>;
  close(): void;
}

declare const Deno: {
  connect(opciones: { hostname: string; port: number }): Promise<ConexionDeDeno>;
  startTls(conexion: ConexionDeDeno, opciones: { hostname: string }): Promise<ConexionDeDeno>;
};

/** Lo más que se lee de una vez. Cada lectura va a un búfer nuevo: ninguna pisa a otra. */
const LECTURA_EN_BYTES = 64 * 1024;

/** Una conexión con la forma de las de `cloudflare:sockets`. */
export class Enchufe {
  readonly opened: Promise<void>;
  readonly readable: ReadableStream<Uint8Array>;
  readonly writable: WritableStream<Uint8Array>;
  readonly #hostname: string;
  #conexion: ConexionDeDeno | undefined;

  constructor(abrir: Promise<ConexionDeDeno>, hostname: string) {
    this.#hostname = hostname;
    this.opened = abrir.then((conexion) => {
      this.#conexion = conexion;
    });
    // Sin lecturas por adelantado (highWaterMark 0): se lee solo cuando
    // postgres.js pide, así pasar a TLS no encuentra una lectura a medias.
    this.readable = new ReadableStream<Uint8Array>(
      {
        pull: async (control) => {
          const destino = new Uint8Array(LECTURA_EN_BYTES);
          const leidos = await (await this.#abierta()).read(destino);
          if (leidos === null) control.close();
          else control.enqueue(leidos === destino.length ? destino : destino.slice(0, leidos));
        },
      },
      { highWaterMark: 0 },
    );
    this.writable = new WritableStream<Uint8Array>({
      write: async (datos) => {
        const conexion = await this.#abierta();
        for (let escritos = 0; escritos < datos.length; )
          escritos += await conexion.write(datos.subarray(escritos));
      },
      close: async () => {
        await (await this.#abierta()).closeWrite().catch(() => {});
      },
    });
  }

  async #abierta(): Promise<ConexionDeDeno> {
    await this.opened;
    if (this.#conexion === undefined) throw new Error("enchufes-de-deno: la conexión no abrió");
    return this.#conexion;
  }

  async close(): Promise<void> {
    try {
      this.#conexion?.close();
    } catch {
      // Ya estaba cerrada.
    }
  }

  /** La misma conexión, cifrada desde aquí (el pedido de TLS de PostgreSQL ya pasó). */
  startTls(): Enchufe {
    return new Enchufe(
      this.#abierta().then((conexion) => Deno.startTls(conexion, { hostname: this.#hostname })),
      this.#hostname,
    );
  }
}

/** `connect` de `cloudflare:sockets`, con las conexiones de Deno. */
export function connect(destino: { hostname: string; port: number }): Enchufe {
  return new Enchufe(Deno.connect(destino), destino.hostname);
}
