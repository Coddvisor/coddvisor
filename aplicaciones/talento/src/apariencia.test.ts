// RF-TAL-43: la elección de cómo se ve Talento, sin navegador: qué vale lo guardado, qué pasa si no se puede
// guardar, y que el archivo que corre antes de pintar diga lo mismo que este.
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  APARIENCIAS,
  CLAVE,
  ESQUEMA,
  elegir,
  laApariencia,
  seguirLaApariencia,
} from "./apariencia.ts";

/** Lo que la elección toca de la página: el atributo de la raíz y la etiqueta de color. */
function pagina() {
  const atributos = new Map([["data-tema", "claro"]]);
  const meta = { content: "light" };
  return {
    atributos,
    meta,
    documentElement: {
      setAttribute: (k: string, v: string) => void atributos.set(k, v),
      removeAttribute: (k: string) => void atributos.delete(k),
    },
    querySelector: () => meta,
  };
}
function almacen(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    datos,
    getItem: (k: string) => datos.get(k) ?? null,
    setItem: (k: string, v: string) => void datos.set(k, v),
  };
}
const cerrado = {
  getItem: () => {
    throw new Error("cerrado");
  },
  setItem: () => {
    throw new Error("cerrado");
  },
};

let doc: ReturnType<typeof pagina>;
let dejar: () => void;
let ventana: EventTarget;
const abrir = (guardado: unknown) => {
  vi.stubGlobal("localStorage", guardado);
  dejar = seguirLaApariencia();
};
beforeEach(() => {
  doc = pagina();
  ventana = new EventTarget();
  vi.stubGlobal("document", doc);
  vi.stubGlobal("window", ventana);
});
afterEach(() => {
  dejar?.();
  vi.unstubAllGlobals();
});

describe("RF-TAL-43: cómo se ve Talento", () => {
  it("RF-TAL-43: quien nunca eligió, y un valor que no es de la lista, ven claro", () => {
    for (const guardado of [{}, { [CLAVE]: "morado" }]) {
      abrir(almacen(guardado));
      expect(laApariencia()).toEqual({ elegida: "claro", guardada: true });
      expect(doc.atributos.get("data-tema")).toBe("claro");
      dejar();
    }
  });

  it("RF-TAL-43: elegir cambia la página y lo guarda", () => {
    const donde = almacen();
    abrir(donde);
    elegir("oscuro");
    expect(doc.atributos.get("data-tema")).toBe("oscuro");
    expect(donde.datos.get(CLAVE)).toBe("oscuro");
    elegir("dispositivo");
    expect(doc.atributos.has("data-tema")).toBe(false);
    expect(doc.meta.content).toBe("light dark");
  });

  it("RF-TAL-43: si el navegador no deja guardar, cambia igual y lo dice", () => {
    abrir(cerrado);
    elegir("oscuro");
    expect(laApariencia()).toEqual({ elegida: "oscuro", guardada: false });
    expect(doc.atributos.get("data-tema")).toBe("oscuro");
    // Volver con «atrás» no pierde lo elegido.
    ventana.dispatchEvent(new Event("pageshow"));
    expect(laApariencia().elegida).toBe("oscuro");
  });

  it("RF-TAL-43: lo que se elige en otra pestaña cambia esta", () => {
    const donde = almacen();
    abrir(donde);
    donde.datos.set(CLAVE, "oscuro");
    ventana.dispatchEvent(new Event("storage"));
    expect(laApariencia().elegida).toBe("oscuro");
    expect(doc.atributos.get("data-tema")).toBe("oscuro");
  });

  it("RF-TAL-43: el archivo de antes de pintar deja la página como la deja la web", async () => {
    const archivo = await readFile(new URL("./antes-de-pintar.js", import.meta.url), "utf8");
    const casos = [...APARIENCIAS.map((a) => almacen({ [CLAVE]: a })), almacen(), cerrado];
    for (const guardado of casos) {
      const antes = pagina();
      runInNewContext(archivo, { document: antes, localStorage: guardado });
      doc = pagina();
      vi.stubGlobal("document", doc);
      abrir(guardado);
      expect([...antes.atributos], CLAVE).toEqual([...doc.atributos]);
      expect(antes.meta.content).toBe(doc.meta.content);
      expect(Object.values(ESQUEMA)).toContain(antes.meta.content);
      dejar();
    }
  });
});
