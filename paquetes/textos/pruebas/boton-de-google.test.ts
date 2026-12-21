// EX-18: lo que dice el botón para entrar con Google. Sus reglas de marca permiten tres frases:
// «Iniciar sesión con Google», «Registrarse con Google» y «Continuar con Google». Se decidió la
// última, la misma en Talento y en el sistema, porque le sirve igual a quien entra por primera vez
// (14-dic-2026; plan de «Entrar con Google», decisión 8). Esta prueba lee cada BotonDeGoogle del
// código de las webs, los módulos y los paquetes, toma su texto del catálogo (o tal cual, como en
// las historias) y pide esa frase. Lee todo el repositorio: por eso las pruebas de este paquete no
// tienen memoria en turbo.json, como reglas-del-catalogo.test.ts.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { assert, describe, it } from "vitest";
import { todas } from "../publico.ts";

const RAIZ = join(import.meta.dirname, "..", "..", "..");
const CARPETAS = ["aplicaciones", "modulos", "paquetes"];
const FUERA = new Set(["node_modules", "dist", "pruebas", "pruebas-e2e", "pruebas-navegador"]);
const TEXTO_DEL_BOTON = "Continuar con Google";

function pantallas(dir: string): string[] {
  let salida: string[] = [];
  for (const nombre of readdirSync(dir)) {
    if (FUERA.has(nombre) || nombre.startsWith(".")) continue;
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) salida = salida.concat(pantallas(ruta));
    else if (nombre.endsWith(".tsx") && !/\.test\.tsx$/.test(nombre)) salida.push(ruta);
  }
  return salida;
}

/** Lo que va entre la etiqueta de apertura y la de cierre de cada BotonDeGoogle de un archivo. */
function dentroDelBoton(fuente: string): string[] {
  const salida: string[] = [];
  const etiqueta = /<BotonDeGoogle(?=[\s>/])/g;
  for (let abre = etiqueta.exec(fuente); abre; abre = etiqueta.exec(fuente)) {
    // La etiqueta de apertura termina en el primer «>» fuera de llaves que no sea una flecha.
    let i = abre.index + abre[0].length;
    for (let llaves = 0; i < fuente.length; i++) {
      if (fuente[i] === "{") llaves++;
      else if (fuente[i] === "}") llaves--;
      else if (fuente[i] === ">" && llaves === 0 && fuente[i - 1] !== "=") break;
    }
    if (fuente[i - 1] === "/") continue;
    const cierre = fuente.indexOf("</BotonDeGoogle>", i);
    if (cierre === -1)
      throw new Error(`un BotonDeGoogle sin cierre: ${fuente.slice(abre.index, i + 1)}`);
    salida.push(fuente.slice(i + 1, cierre).trim());
    etiqueta.lastIndex = cierre;
  }
  return salida;
}

/** La frase que muestra lo de dentro del botón: la de su clave del catálogo, o el texto tal cual. */
function frase(dentro: string, textos: Record<string, string>): string {
  const clave = /^\{texto\(\s*"([^"]+)"\s*\)\}$/.exec(dentro)?.[1];
  if (clave !== undefined) return textos[clave] ?? `la clave ${clave}, que no está en el catálogo`;
  return dentro;
}

describe("EX-18: lo que dice el botón de Google", () => {
  it(`todo BotonDeGoogle dice «${TEXTO_DEL_BOTON}», una de las frases de las reglas de marca de Google`, () => {
    const textos = todas();
    const dicen = CARPETAS.flatMap((c) => pantallas(join(RAIZ, c))).flatMap((f) =>
      dentroDelBoton(readFileSync(f, "utf8")).map(
        (d) => `${relative(RAIZ, f)}: ${frase(d, textos)}`,
      ),
    );
    assert.isNotEmpty(dicen, "ningún BotonDeGoogle: la búsqueda no encontró las pantallas");
    assert.deepEqual(
      dicen.filter((d) => !d.endsWith(`: ${TEXTO_DEL_BOTON}`)),
      [],
    );
  });

  // Arreglo del 18-dic-2026: el texto decía «la misma de su Gmail o de su celular», y la gente
  // escribía su número en la pantalla de Google, que no encontraba la cuenta. Se entra con el correo.
  it("RF-TAL-01: el texto de la entrada pide el correo y no invita a usar el número de celular", () => {
    const dice = todas()["talento.entrar.texto"] ?? "";
    assert.match(dice, /correo/);
    assert.notMatch(dice, /celular|n[uú]mero|tel[eé]fono/i);
  });

  it("control: lee el texto aunque el botón lleve una función de varias líneas o se cierre solo", () => {
    const fuente = `
      <BotonDeGoogle
        alTocar={async () => {
          setClave(await entrarConGoogle("/invitacion"));
        }}
      >
        {texto("talento.entrar.boton")}
      </BotonDeGoogle>
      <BotonDeGoogle alTocar={() => new Promise(() => {})}>Continuar con Google</BotonDeGoogle>
      <BotonDeGoogle {...args} />`;
    assert.deepEqual(dentroDelBoton(fuente), [
      '{texto("talento.entrar.boton")}',
      "Continuar con Google",
    ]);
    assert.strictEqual(
      frase('{texto("x.y.z")}', { "x.y.z": "Entrar con Google" }),
      "Entrar con Google",
    );
  });
});
