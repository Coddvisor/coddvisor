// EX-17: una pantalla de aplicaciones/ no dibuja un control ni escribe un color, un tamaño o una clase: llama
// los componentes del catálogo (paquetes/ui-web), que salen de los tokens. Esta prueba frena tres cosas en
// el código de cada aplicación: un `className`, un `style` y una hoja de estilos con valores. Lo que hoy lo
// hace va en una lista cerrada que solo puede achicarse: cada entrada dice por qué sigue.
//
// Y una cuarta, del botón discreto (EX-18, R36): lleva su ícono y mide lo de su palabra. El compilador lo exige
// en Boton y BotonEnlace, pero no en el enlace del enrutador (createLink junta las formas del botón). Va aquí y
// no en ui-web porque lee las aplicaciones: la memoria de Turbo no repite estas pruebas.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const APLICACIONES = join(RAIZ, "aplicaciones");

/**
 * Los archivos que hoy escriben una clase, un estilo o una hoja con valores, y por qué. Un archivo se
 * quita cuando deja de hacerlo, y la prueba falla si sigue en la lista sin hacerlo. Una pantalla nueva
 * no entra aquí: se arregla.
 */
export const PENDIENTES: Readonly<Record<string, string>> = {};

/** Lo que una pantalla en TypeScript no escribe: una clase, un estilo en línea. */
export function faltasDeUnaPantalla(codigo: string): string[] {
  const faltas: string[] = [];
  if (/\bclassName\s*=/.test(codigo)) faltas.push("className");
  if (/\bstyle\s*=\s*\{/.test(codigo)) faltas.push("style");
  return faltas;
}

/** Lo que una hoja de una aplicación no tiene: una regla con valores. Solo importa hojas y declara letras. */
export function faltasDeUnaHoja(hoja: string): string[] {
  const sinComentarios = hoja.replace(/\/\*[\s\S]*?\*\//g, "");
  const sinLetras = sinComentarios.replace(/@font-face\s*\{[^}]*\}/g, "");
  const sinImportaciones = sinLetras.replace(/@import\s[^;]+;/g, "");
  return sinImportaciones.trim() === "" ? [] : ["una hoja con reglas y valores"];
}

/** Las etiquetas que piden el botón discreto sin su ícono, o con un ancho que no es el de su palabra. */
export function discretosMalEscritos(codigo: string): string[] {
  return [...codigo.matchAll(/<[A-Z]\w*(?=\s)/g)].flatMap((m) => {
    // Lo de esta etiqueta y nada más: termina en el primer «>» fuera de unas llaves, y lo que va dentro de
    // ellas (otra etiqueta, una función) no cuenta. Salvo lo de intent: ahí puede ir el discreto con una condición.
    let llaves = 0;
    let enIntent = false;
    let etiqueta = "";
    for (const letra of codigo.slice(m.index)) {
      if (letra === "}") llaves--;
      if (letra === "{" && llaves === 0) enIntent = /\sintent=$/.test(etiqueta);
      if (llaves === 0 || enIntent) etiqueta += letra;
      if (letra === "{") llaves++;
      if (letra === ">" && llaves === 0) break;
    }
    if (!/\sintent=(?:|\{[^}]*)"discreto"/.test(etiqueta)) return [];
    const mal = !/\sicono=/.test(etiqueta) || /\sancho=(?!"propio")/.test(etiqueta);
    return mal ? [etiqueta] : [];
  });
}

function archivos(carpeta: string): string[] {
  return readdirSync(carpeta).flatMap((nombre) => {
    if (["node_modules", "dist", "pruebas-e2e", ".resultados"].includes(nombre)) return [];
    const ruta = join(carpeta, nombre);
    return statSync(ruta).isDirectory() ? archivos(ruta) : [ruta];
  });
}

/** El código de las pantallas: lo que está en src/ de cada aplicación. */
function delCodigo(): string[] {
  return readdirSync(APLICACIONES)
    .map((app) => join(APLICACIONES, app, "src"))
    .filter((src) => {
      try {
        return statSync(src).isDirectory();
      } catch {
        return false;
      }
    })
    .flatMap(archivos)
    .filter((ruta) => /\.(tsx|css)$/.test(ruta));
}

describe("EX-17: las pantallas no escriben estilos", () => {
  const faltas = (ruta: string) => {
    const texto = readFileSync(ruta, "utf8");
    return ruta.endsWith(".css") ? faltasDeUnaHoja(texto) : faltasDeUnaPantalla(texto);
  };

  it("EX-17: ninguna pantalla de aplicaciones/ escribe className, style ni una hoja con valores", () => {
    const encontradas = delCodigo()
      .map((ruta) => ({ archivo: relative(RAIZ, ruta), cosas: faltas(ruta) }))
      .filter((f) => f.cosas.length > 0 && !(f.archivo in PENDIENTES))
      .map((f) => `${f.archivo}: ${f.cosas.join(", ")}`);
    expect(encontradas).toEqual([]);
  });

  it("EX-17: un archivo de la lista de pendientes que ya no escribe estilos se quita de la lista", () => {
    const sobran = Object.keys(PENDIENTES).filter((archivo) => {
      try {
        return faltas(join(RAIZ, archivo)).length === 0;
      } catch {
        return true;
      }
    });
    expect(sobran).toEqual([]);
  });

  it("control: una pantalla con className, o con style, o una hoja con valores, se ve como falta", () => {
    expect(faltasDeUnaPantalla('<div className="p-4">x</div>')).toEqual(["className"]);
    expect(faltasDeUnaPantalla('<div style={{ color: "red" }}>x</div>')).toEqual(["style"]);
    expect(faltasDeUnaHoja(".x { color: red; }")).toHaveLength(1);
    expect(faltasDeUnaPantalla("<Boton intent='principal'>Guardar</Boton>")).toEqual([]);
    expect(
      faltasDeUnaHoja('@import "x.css"; @font-face { font-family: "A"; src: url(a.woff2); }'),
    ).toEqual([]);
  });

  it("EX-17: encuentra el código de las pantallas, así que no pasa vacía", () => {
    expect(delCodigo().length).toBeGreaterThan(5);
  });
});

describe("EX-18: el botón discreto en las pantallas", () => {
  it("EX-18: ninguna pantalla escribe un botón discreto sin su ícono ni a todo el ancho, tampoco con el enlace del enrutador", () => {
    const faltas = delCodigo()
      .filter((ruta) => ruta.endsWith(".tsx"))
      .flatMap((ruta) =>
        discretosMalEscritos(readFileSync(ruta, "utf8")).map(
          (etiqueta) => `${relative(RAIZ, ruta)}: ${etiqueta}`,
        ),
      );
    expect(faltas).toEqual([]);
  });

  it("control: ve el que no lleva ícono y el que va a todo el ancho, y no se confunde con lo que hay dentro de unas llaves", () => {
    const mal = (codigo: string) => discretosMalEscritos(codigo).length;
    expect(mal('<BotonALaPagina to="/" intent="discreto">Volver</B>')).toBe(1);
    expect(
      mal('<BotonALaPagina to="/" intent="discreto" ancho="completo" icono={<I />}>V</B>'),
    ).toBe(1);
    expect(mal('<Boton intent="discreto" ancho={ancho} icono={<I />}>Salir</B>')).toBe(1);
    expect(mal('<Boton onClick={() => a > b} intent="discreto" icono={<I />}>Salir</B>')).toBe(0);
    expect(mal('<Boton intent="discreto" ancho="propio" icono={<I />}>Salir</B>')).toBe(0);
    // Pedido entre llaves o con una condición es el mismo botón: también lleva su ícono y su ancho.
    expect(mal('<Boton intent={"discreto"}>Salir</B>')).toBe(1);
    expect(mal('<Boton intent={a > b ? "discreto" : "enlace"}>Salir</B>')).toBe(1);
    expect(
      mal('<Boton icono={<I />} intent={a ? "enlace" : "discreto"} ancho="completo">S</B>'),
    ).toBe(1);
    expect(mal('<Boton intent={a ? "discreto" : "enlace"} icono={<I />}>Salir</B>')).toBe(0);
    expect(mal('<Boton intent={a ? "principal" : "secundario"} ancho="completo">S</B>')).toBe(0);
    expect(mal('<Boton intent={forma} titulo={"discreto"}>Salir</B>')).toBe(0);
    // Los demás botones van a todo el ancho y sin ícono, también al lado de un discreto.
    expect(mal('<Boton intent="principal" ancho="completo">Publicar</B>')).toBe(0);
    expect(
      mal(
        '<Vacio paso={<><B intent="discreto" icono={<I />}>A</B><B ancho="completo">B</B></>} />',
      ),
    ).toBe(0);
  });
});
