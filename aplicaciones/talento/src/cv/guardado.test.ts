// RF-TAL-29 (R17, T10): lo que queda del CV en el teléfono: se lee como se guardó, y lo que ya no se entiende o no
// cumple los topes no entra.
import { afterEach, assert, beforeEach, describe, it, vi } from "vitest";
import { borrarElCvGuardado, CLAVE_DEL_CV, hayCvGuardado } from "../cv-guardado.ts";
import { guardarElCv, leerElGuardado } from "./guardado.ts";
import { type Cv, crearCv } from "./modelo.ts";
import { datosDelCv } from "./pais-del-cv.ts";
import topes from "./topes.json" with { type: "json" };

const datos = datosDelCv();
const deCocina = (datos.oficios.cocina ?? []).map((t) => t.codigo);
const deVender = (datos.primerTrabajo[0]?.tareas ?? []).map((t) => t.codigo);

const ROSA: Cv = {
  ...crearCv(),
  respuesta: "si",
  trabajos: [
    {
      oficio: "cocina",
      lugar: "Restaurante de prueba",
      tiempo: datos.tiempos[1]?.codigo ?? "",
      tareas: deCocina.slice(0, 2),
      propias: ["Preparé las salsas de la casa"],
    },
  ],
  estudios: datos.estudios[0]?.codigo ?? "",
  primer: {
    respuestas: { vender: "si", atender: "no" },
    tareas: { vender: deVender.slice(0, 1) },
    propias: ["Una mía"],
  },
  nombre: "Rosa Quispe",
  distrito: "Comas",
  celular: "987 654 321",
  buscaOficios: ["cocina", "caja"],
  horarios: [datos.horarios[0]?.codigo ?? ""],
};

let guardado: Map<string, string>;
beforeEach(() => {
  guardado = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => guardado.get(k) ?? null,
    setItem: (k: string, v: string) => void guardado.set(k, v),
    removeItem: (k: string) => void guardado.delete(k),
  });
});
afterEach(() => void vi.unstubAllGlobals());

/** Lo guardado, con un cambio hecho a mano. */
function conCambio(cambio: Readonly<Record<string, unknown>>, version?: number) {
  guardarElCv(ROSA, "copia-1");
  const g = JSON.parse(guardado.get(CLAVE_DEL_CV) ?? "");
  guardado.set(
    CLAVE_DEL_CV,
    JSON.stringify({ version: version ?? g.version, cv: { ...g.cv, ...cambio } }),
  );
  return leerElGuardado(datos);
}

describe("RF-TAL-29: el CV guardado en el teléfono", () => {
  it("RF-TAL-29: vuelve igual a como se guardó, y borrado ya no está", () => {
    assert.isFalse(hayCvGuardado());
    assert.isNull(leerElGuardado(datos));
    assert.isTrue(guardarElCv(ROSA, "copia-1"));
    assert.isTrue(hayCvGuardado());
    assert.deepStrictEqual(leerElGuardado(datos), ROSA);
    borrarElCvGuardado();
    assert.isFalse(hayCvGuardado());
  });

  it("RF-TAL-29: lo que tocó antes de decir «no» vuelve también, sin contar", () => {
    const deAtender = (datos.primerTrabajo[1]?.tareas ?? []).map((t) => t.codigo);
    const luis: Cv = {
      ...crearCv(),
      respuesta: "todavia",
      nombre: "Luis",
      primer: {
        respuestas: { vender: "si", atender: "no" },
        tareas: { vender: deVender.slice(0, 5), atender: deAtender.slice(0, 5) },
        propias: ["Una mía"],
      },
    };
    guardarElCv(luis, "copia-1");
    assert.deepStrictEqual(leerElGuardado(datos), luis);
  });

  it("RF-TAL-29: sin espacio, o si el navegador no deja, dice que no y no rompe nada", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("lleno", "QuotaExceededError");
      },
    });
    assert.isFalse(guardarElCv(ROSA, "copia-1"));
    vi.stubGlobal("localStorage", undefined);
    assert.isFalse(guardarElCv(ROSA, "copia-1"));
    assert.isFalse(hayCvGuardado());
    assert.isNull(leerElGuardado(datos));
    assert.doesNotThrow(borrarElCvGuardado);
  });

  it("RF-TAL-29: lo que ya no se entiende empieza de cero y se borra: nadie más lo podría ver ni quitar", () => {
    for (const roto of ["{", "null", "[]", '{"version":1}', '{"version":1,"cv":{"nombre":5}}']) {
      guardado.set(CLAVE_DEL_CV, roto);
      assert.isNull(leerElGuardado(datos), roto);
      assert.isFalse(hayCvGuardado(), roto);
    }
    assert.isNull(conCambio({}, 99));
    assert.isNull(conCambio({ trabajos: "cocina" }));
    assert.isNull(conCambio({ respuesta: null }));
  });

  it("RF-TAL-29: no deja pasar más de lo que la página deja escribir", () => {
    const [uno] = ROSA.trabajos;
    const deMas = Array.from({ length: topes.trabajos + 1 }, () => uno);
    assert.isNull(conCambio({ trabajos: deMas }));
    assert.isNull(conCambio({ trabajos: [{ ...uno, tareas: deCocina }] }));
    assert.isNull(conCambio({ nombre: "a".repeat(topes.letrasDelNombre + 1) }));
  });

  it("RF-TAL-29: una tarjeta, un oficio o una opción que el país ya no tiene se deja fuera, y lo demás sigue", () => {
    const cv = conCambio({
      trabajos: [
        { ...ROSA.trabajos[0], tareas: ["ya_no_existe", deCocina[0]] },
        { ...ROSA.trabajos[0], oficio: "ya_no_existe", tareas: [] },
      ],
      buscaOficios: ["ya_no_existe", "caja"],
      estudios: "ya_no_existe",
    });
    assert.deepStrictEqual(cv?.trabajos[0]?.tareas, deCocina.slice(0, 1));
    assert.strictEqual(cv?.trabajos[1]?.oficio, "");
    assert.deepStrictEqual(cv?.buscaOficios, ["caja"]);
    assert.strictEqual(cv?.estudios, "");
    assert.strictEqual(cv?.nombre, "Rosa Quispe");
  });
});
