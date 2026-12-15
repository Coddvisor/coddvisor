// Revisión adversaria de R9 s4 (fugas). Estas pruebas FALLAN hoy; cada una
// nombra la fuga que demuestra. Sin secretos reales: la «CLI de Supabase» es un
// guion falso que copia lo que recibe.
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { assert, describe, it } from "vitest";
import { guardarConLaCli, prepararClaves } from "../src/preparar-talento.ts";

/** Una «supabase» falsa en el PATH: guarda su entorno y el archivo de secretos que recibió. */
function cliFalsa() {
  const carpeta = mkdtempSync(path.join(tmpdir(), "cli-falsa-"));
  const entorno = path.join(carpeta, "entorno.txt");
  const archivo = path.join(carpeta, "archivo.env");
  const guion = path.join(carpeta, "supabase");
  writeFileSync(
    guion,
    `#!/bin/sh\nenv > "${entorno}"\nwhile [ $# -gt 0 ]; do if [ "$1" = "--env-file" ]; then cp "$2" "${archivo}"; fi; shift; done\nexit 0\n`,
  );
  chmodSync(guion, 0o755);
  return {
    PATH: `${carpeta}:/usr/bin:/bin`,
    entorno: () => readFileSync(entorno, "utf8"),
    archivo: () => readFileSync(archivo, "utf8"),
  };
}

describe("fuga: guardarConLaCli", () => {
  it("la CLI de Supabase solo recibe lo que necesita: ni los correos ni el secreto de los trabajos", async () => {
    const cli = cliFalsa();
    await guardarConLaCli("abcdefghijklmnopqrst", {
      PATH: cli.PATH,
      SUPABASE_ACCESS_TOKEN: "sbp_falso",
      TALENTO_MIGRAR_CONEXION: "postgresql://postgres:x@localhost/postgres",
      TALENTO_CUENTAS_INVITADAS: "ana.secreta@example.com",
      TALENTO_CORREO_COLA: "rosa.secreta@example.com",
      TALENTO_TRABAJOS_SECRETO: "secreto-de-los-trabajos-0123456789abcdef",
    })({ BASE_DE_DATOS_URL: "postgresql://x:y@h:6543/postgres" });
    const visto = cli.entorno();
    assert.notInclude(visto, "TALENTO_MIGRAR_CONEXION"); // este sí lo quita: control positivo
    assert.notInclude(visto, "ana.secreta@example.com", "la CLI recibió la lista de invitadas");
    assert.notInclude(visto, "rosa.secreta@example.com", "la CLI recibió el correo de la cola");
    assert.notInclude(
      visto,
      "secreto-de-los-trabajos",
      "la CLI recibió el secreto de los trabajos",
    );
  });

  it("un secreto con comillas, barra o dólar no se escribe en el archivo: la CLI lo leería distinto y la función y el reloj no coincidirían", async () => {
    const cli = cliFalsa();
    const secreto = 'abc"def$GHI\\jkl#mno-0123456789-0123456789';
    let mensaje = "";
    try {
      await guardarConLaCli("abcdefghijklmnopqrst", { PATH: cli.PATH })({
        TRABAJOS_SECRETO: secreto,
      });
    } catch (e) {
      mensaje = (e as Error).message;
    }
    assert.match(mensaje, /signos que el archivo de la CLI leería distinto/);
    assert.notInclude(mensaje, secreto);
  });
});

describe("sospecha con prueba: prepararClaves no tapa el verificador SCRAM en el error de la base", () => {
  it("si la base repite el verificador en su primera línea, el mensaje no lo trae", async () => {
    let guion = "";
    const ejecutor = {
      async consultar(sql: string): Promise<(string | null)[][]> {
        if (sql.includes("select rolname from pg_catalog.pg_roles"))
          return [["coddvisor_app"], ["coddvisor_autenticacion"], ["coddvisor_trabajos"]];
        if (sql.includes("r.rolcanlogin")) return [];
        return [["0"]];
      },
      async aplicar(g: string): Promise<void> {
        guion = g;
        const v = /SCRAM-SHA-256\$[^']+/.exec(g)?.[0] ?? "";
        throw new Error(`syntax error at or near "${v}"`);
      },
    };
    let mensaje = "";
    try {
      await prepararClaves(ejecutor, {
        modo: "crear",
        conexion: "postgresql://postgres:x@localhost:5432/postgres",
        proyecto: undefined,
        cifrado: "require",
        guardarSecretos: async () => {},
        enmascarar: () => {},
      });
    } catch (e) {
      mensaje = (e as Error).message;
    }
    const verificador = /SCRAM-SHA-256\$[^']+/.exec(guion)?.[0] ?? "";
    assert.isAbove(verificador.length, 20);
    assert.notInclude(mensaje, verificador);
  });
});
