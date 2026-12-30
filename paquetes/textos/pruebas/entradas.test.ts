// Las entradas de @coddvisor/textos («La app arranca», decisión 12): la web
// (con Talento), la app (sin Talento), la web del sistema (sin Talento) y las
// pruebas (con Chile). Cada una junta
// los espacios del catálogo que le tocan y el formato de los países que le tocan.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dineroDesdeTexto, monedaDesdeCatalogo } from "@coddvisor/nucleo";
import { assert, describe, it } from "vitest";
import * as correo from "../correo.ts";
import * as cv from "../cv.ts";
import * as equipo from "../equipo.ts";
import * as movil from "../movil.ts";
import * as pruebas from "../pruebas.ts";
import * as publicar from "../publicar.ts";
import * as web from "../publico.ts";
import * as sistema from "../web.ts";

const aqui = import.meta.dirname;
const paquete = JSON.parse(readFileSync(join(aqui, "..", "package.json"), "utf8")) as {
  exports: Record<string, string>;
};

describe("EX-19: las tres entradas de textos", () => {
  it("EX-19: la entrada de la app no tiene textos de Talento, y la raya existe", () => {
    const claves = Object.keys(movil.todas());
    assert.isEmpty(claves.filter((c) => c.startsWith("talento.")));
    assert.isEmpty(claves.filter((c) => c.startsWith("tesoreria.")));
    assert.isNotEmpty(claves.filter((c) => c.startsWith("identidad.")));
    assert.strictEqual(movil.texto("formato.dato.falta"), "—");
    assert.isFalse(movil.existe("talento.fecha.hoy"));
    assert.throws(() => movil.texto("talento.fecha.hoy"), /no está en el catálogo/);
  });

  it("EX-19: la entrada de la web tiene Talento, y la misma raya", () => {
    assert.isTrue(web.existe("talento.fecha.hoy"));
    assert.strictEqual(web.texto("formato.dato.falta"), "—");
    assert.strictEqual(pruebas.texto("formato.dato.falta"), "—");
  });

  it("RF-TAL-27: los textos de los correos no bajan con la web", () => {
    assert.isString(correo.texto("talento.correo_del_codigo.asunto"));
    assert.isEmpty(Object.keys(web.todas()).filter((c) => c.includes("correo_del_codigo")));
  });

  it("EX-19: el importe de cada entrada usa su raya del catálogo cuando el dato falta", () => {
    const soles = monedaDesdeCatalogo("PEN", 2);
    if (!soles.ok) assert.fail(soles.error);
    for (const entrada of [web, movil, pruebas]) {
      assert.strictEqual(entrada.importe(null, soles.value, entrada.formatoDe("PE")), "—");
      assert.strictEqual(entrada.numero(undefined, entrada.formatoDe("PE")), "—");
    }
  });

  it("FR-01: el Perú está en la web y en la app, y Chile solo en las pruebas", () => {
    for (const entrada of [web, movil]) {
      assert.strictEqual(entrada.formatoDe("PE").separadorDeMiles, ",");
      assert.strictEqual(entrada.formatoDe("pe").redondeo, "mitad-lejos-del-cero");
      assert.throws(() => entrada.formatoDe("CL"), /formato del país «CL»/);
    }
    assert.strictEqual(pruebas.formatoDe("PE").separadorDeMiles, ",");
    assert.strictEqual(pruebas.formatoDe("CL").separadorDeMiles, ".");
  });

  it("EX-19: el importe de una entrada sale igual que el del formateador, con el país que se le dé", () => {
    const pesos = monedaDesdeCatalogo("CLP", 0);
    const monto = dineroDesdeTexto("CLP", "1234567.0000");
    if (!pesos.ok || !monto.ok) assert.fail("datos de la prueba");
    assert.strictEqual(
      pruebas.importe(monto.value, pesos.value, pruebas.formatoDe("CL")),
      "$1.234.567",
    );
  });

  it("FR-01: el paquete abre once puertas: la web, los correos, el CV, el equipo de Coddvisor, publicar un aviso, Mi negocio, Mi perfil, la app, la web del sistema, las pruebas y los documentos legales", () => {
    assert.deepStrictEqual(paquete.exports, {
      ".": "./publico.ts",
      // Los escribe el servidor: la web no los baja (RF-TAL-55).
      "./correo": "./correo.ts",
      "./cv": "./cv.ts",
      "./equipo": "./equipo.ts",
      "./movil": "./movil.ts",
      "./negocio": "./negocio.ts",
      "./perfil": "./perfil.ts",
      "./pruebas": "./pruebas.ts",
      "./publicar": "./publicar.ts",
      "./web": "./web.ts",
      // Solo para armar las páginas legales al compilar (RF-TAL-34): lee archivos.
      "./documentos": "./documentos.ts",
    });
  });

  it("EX-20: la web del sistema trae su entrada y no baja los textos de Talento, ni Talento los suyos", () => {
    const claves = Object.keys(sistema.todas());
    assert.isEmpty(claves.filter((c) => /^(talento|movil|tesoreria|configuracion)\./.test(c)));
    assert.isTrue(sistema.existe("entrada.entrar.titulo"));
    assert.isTrue(sistema.existe("identidad.entrar.errores.sin_acceso"));
    assert.isFalse(web.existe("entrada.entrar.titulo"));
    const fuente = readFileSync(join(aqui, "..", "web.ts"), "utf8");
    assert.notMatch(fuente, /talento\.json|from "\.\/(publico|textos)\.ts"/);
  });

  it("RF-TAL-27: los textos del editor de avisos no viajan con la web; su entrada los trae, y también los de la web", () => {
    assert.isFalse(web.existe("talento.editor.sueldo"));
    assert.strictEqual(
      publicar.texto("talento.editor.sueldo"),
      pruebas.texto("talento.editor.sueldo"),
    );
    assert.strictEqual(publicar.texto("talento.oficios.caja"), web.texto("talento.oficios.caja"));
    assert.throws(() => publicar.texto("talento.editor.no_existe"));
  });

  it("RF-TAL-27, RF-TAL-52: los textos del equipo de Coddvisor no viajan con la web; su entrada los trae, con los de «Su equipo» y los de la web", () => {
    const soloSuyo = "talento.equipo_de_coddvisor.apagado";
    assert.isFalse(web.existe(soloSuyo));
    for (const clave of [
      soloSuyo,
      "talento.integrantes.invitar",
      "talento.equipo_de_coddvisor.titulo",
    ]) {
      assert.isTrue(equipo.existe(clave), clave);
      assert.strictEqual(equipo.texto(clave), pruebas.texto(clave));
    }
    // El nombre de su fila del menú sí: el menú lo pone.
    assert.isTrue(web.existe("talento.equipo_de_coddvisor.titulo"));
    assert.throws(() => equipo.texto("talento.equipo_de_coddvisor.no_existe"));
  });

  it("RF-TAL-27: la entrada del CV trae solo sus palabras: nada del catálogo de Talento, y la web no trae las del CV", () => {
    const delCv = Object.keys(cv.todas());
    assert.isNotEmpty(delCv.filter((c) => c.startsWith("talento.cv.")));
    assert.isEmpty(delCv.filter((c) => c.startsWith("talento.") && !c.startsWith("talento.cv.")));
    assert.isEmpty(
      delCv.filter((c) => c.startsWith("tesoreria.") || c.startsWith("configuracion.")),
    );
    assert.strictEqual(cv.texto("formato.dato.falta"), "—");
    assert.isEmpty(Object.keys(web.todas()).filter((c) => c.startsWith("talento.cv.")));
    assert.isTrue(pruebas.existe("talento.cv.pdf.celular"));
  });

  it("RF-TAL-19: el marco del CV dice lo mismo que el de Talento: el nombre, la línea de servicio privado y el libro", () => {
    const delMarco = Object.entries(cv.todas()).filter(([c]) => c.startsWith("talento.cv.marco."));
    assert.isAtLeast(delMarco.length, 6);
    for (const [clave, frase] of delMarco)
      assert.strictEqual(frase, web.texto(clave.replace("talento.cv.", "talento.")), clave);
  });

  it("EX-19: la entrada del CV no importa la de la web", () => {
    const fuente = readFileSync(join(aqui, "..", "cv.ts"), "utf8");
    assert.notMatch(fuente, /publico\.ts|textos\.ts|talento\.json/);
  });

  it("EX-19: la entrada de la app no importa nada de Talento, ni la de la web", () => {
    const fuente = readFileSync(join(aqui, "..", "movil.ts"), "utf8");
    assert.notMatch(fuente, /talento|tesoreria|publico\.ts|textos\.ts/);
  });
});
