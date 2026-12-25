import { assert, describe, it } from "vitest";
import { todas as todasLasDePruebas } from "../pruebas.ts";
import { existe, texto } from "../publico.ts";

describe("el catálogo de textos", () => {
  it("devuelve la frase de una clave y pone sus datos", () => {
    assert.strictEqual(texto("identidad.roles.dueno"), "Dueño");
    assert.isTrue(existe("identidad.errores.sin_sesion"));
  });

  it("una clave que no existe es un error, nunca se muestra la clave", () => {
    assert.isFalse(existe("identidad.no.existe"));
    assert.throws(() => texto("identidad.no.existe"), /no está en el catálogo/);
  });

  it("cada clave empieza por el espacio de nombres de su archivo", () => {
    // Con todos los espacios: la entrada de pruebas también trae el de la app.
    for (const clave of Object.keys(todasLasDePruebas())) {
      // Una parte puede llevar números después de la primera letra («v1»): la versión
      // del consentimiento que siembra la base (20261209100000_empleo_postulaciones.sql).
      assert.match(
        clave,
        /^(configuracion|identidad|talento|tesoreria|formato|movil|entrada)\.[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$/,
        clave,
      );
    }
  });
});
