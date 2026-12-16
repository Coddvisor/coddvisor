// RNF-PRO-05 (R9, T35): la entrada del migrador de Talento. Lee su entorno, se
// niega ante lo que no es la base de Talento y nunca repite la conexión en lo
// que dice. Lo que hace con una base de verdad lo prueba
// carreras/migrar-talento.test.ts, en la imagen de Supabase.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";
import { leerEntorno } from "../src/migrar-talento.ts";

const REF = "abcdefghijklmnopqrst";
const CLAVE = "LaClaveSecretaDeEstaPrueba";
const DEL_REPARTIDOR = `postgresql://postgres.${REF}:${CLAVE}@aws-0-sa-east-1.pooler.supabase.com:5432/postgres`;
const DE_OTRO = `postgresql://postgres.otroproyectoxxxxxxxxx:${CLAVE}@aws-0-sa-east-1.pooler.supabase.com:5432/postgres`;
const LOCAL = `postgresql://postgres:${CLAVE}@localhost:5432/postgres?sslmode=disable`;

function falla(entorno: Record<string, string>, argumentos: string[] = []): string {
  try {
    leerEntorno(entorno, argumentos);
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error("debió fallar y no falló");
}

describe("RNF-PRO-05: la entrada del migrador de Talento", () => {
  it("RNF-PRO-05: con la conexión y el proyecto de Talento, migra", () => {
    const c = leerEntorno(
      { TALENTO_MIGRAR_CONEXION: DEL_REPARTIDOR, TALENTO_SUPABASE_PROYECTO: REF },
      [],
    );
    assert.deepStrictEqual(
      { ...c, conexion: "…" },
      { conexion: "…", ensayo: false, soloMirar: false },
    );
    assert.strictEqual(c.conexion, DEL_REPARTIDOR);
  });

  it("RNF-PRO-05: --solo-mirar y --ensayo se reconocen; otra opción detiene todo", () => {
    const c = leerEntorno({ TALENTO_MIGRAR_CONEXION: LOCAL }, ["--ensayo", "--solo-mirar"]);
    assert.isTrue(c.ensayo);
    assert.isTrue(c.soloMirar);
    assert.match(
      falla({ TALENTO_MIGRAR_CONEXION: DEL_REPARTIDOR, TALENTO_SUPABASE_PROYECTO: REF }, [
        "--aplicar",
      ]),
      /No conozco --aplicar.*No se tocó la base/,
    );
  });

  it("RNF-PRO-05: sin conexión, dice cuál variable falta y nada más", () => {
    assert.match(falla({}), /Falta TALENTO_MIGRAR_CONEXION/);
  });

  it("RNF-PRO-05: sin el proyecto de Talento o con otro, se niega: no migra la base equivocada", () => {
    assert.match(falla({ TALENTO_MIGRAR_CONEXION: DEL_REPARTIDOR }), /TALENTO_SUPABASE_PROYECTO/);
    assert.match(
      falla({ TALENTO_MIGRAR_CONEXION: DE_OTRO, TALENTO_SUPABASE_PROYECTO: REF }),
      /no es la del proyecto de Talento/,
    );
  });

  // Quien migra y prepara guarda un candado de la sesión. Por el modo transacción
  // cada sentencia puede caer en otra sesión: el candado quedaría tomado.
  it("RNF-PRO-05: con el puerto del modo transacción (6543), se niega y pide el modo sesión", () => {
    const porTransaccion = DEL_REPARTIDOR.replace(":5432/", ":6543/");
    assert.match(
      falla({ TALENTO_MIGRAR_CONEXION: porTransaccion, TALENTO_SUPABASE_PROYECTO: REF }),
      /modo transacción.*Session pooler.*No se tocó la base/,
    );
  });

  it("RNF-PRO-05: el ensayo solo vale en esta computadora: con una base de afuera, se niega", () => {
    assert.match(
      falla({ TALENTO_MIGRAR_CONEXION: DEL_REPARTIDOR, TALENTO_SUPABASE_PROYECTO: REF }, [
        "--ensayo",
      ]),
      /ensayo.*esta computadora/i,
    );
  });

  it("RNF-PRO-05: una base de esta computadora sin --ensayo, se niega: sin proyecto no hay marca", () => {
    assert.match(
      falla({ TALENTO_MIGRAR_CONEXION: LOCAL, TALENTO_SUPABASE_PROYECTO: REF }),
      /proyecto de Talento/,
    );
  });

  it("RNF-PRO-05: ningún mensaje repite la conexión ni su clave", () => {
    const mensajes = [
      falla({ TALENTO_MIGRAR_CONEXION: DE_OTRO, TALENTO_SUPABASE_PROYECTO: REF }),
      falla({ TALENTO_MIGRAR_CONEXION: DEL_REPARTIDOR }),
      falla({ TALENTO_MIGRAR_CONEXION: DEL_REPARTIDOR, TALENTO_SUPABASE_PROYECTO: REF }, [
        "--ensayo",
      ]),
      falla({
        TALENTO_MIGRAR_CONEXION: `esto no es una conexión con clave ${CLAVE}`,
        TALENTO_SUPABASE_PROYECTO: REF,
      }),
    ];
    for (const m of mensajes) assert.notInclude(m, CLAVE);
  });
});

describe("RNF-PRO-05: desde la línea de órdenes", () => {
  it("RNF-PRO-05: se niega con código 1 ante otro proyecto, sin tocar nada ni repetir la conexión", () => {
    const entrada = fileURLToPath(new URL("../src/migrar-talento.ts", import.meta.url));
    const r = spawnSync(process.execPath, [entrada], {
      env: {
        PATH: process.env.PATH ?? "",
        TALENTO_MIGRAR_CONEXION: DE_OTRO,
        TALENTO_SUPABASE_PROYECTO: REF,
      },
      encoding: "utf8",
    });
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /no es la del proyecto de Talento/);
    assert.notInclude(r.stdout + r.stderr, CLAVE);
  });
});
