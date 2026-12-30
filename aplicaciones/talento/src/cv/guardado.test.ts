// RF-TAL-29 (R17, T10): lo que queda del CV en el teléfono: se lee como se guardó, y lo que ya no se entiende o no
// cumple los topes no entra.
import { afterEach, assert, beforeEach, describe, it, vi } from "vitest";
import { borrarElCvGuardado, CLAVE_DEL_CV, hayCvGuardado } from "../cv-guardado.ts";
import { CODIGOS_DE_PRIMER_TRABAJO } from "./datos.ts";
import { guardarElCv, leerElGuardado } from "./guardado.ts";
import {
  agregarTrabajo,
  alternarTarea,
  type Cambio,
  type Cv,
  cambiarCampo,
  cambiarRespuesta,
  crearCv,
  cuantasTareas,
  escribirPropias,
  marcarTareaDeHecho,
  quitarTrabajo,
  responderHecho,
  tarjetasDelOficio,
} from "./modelo.ts";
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

/** Números que parecen al azar y salen siempre iguales. */
function azar(semilla: number) {
  let s = semilla;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

/** Una lista de tarjetas vacía dice lo mismo que ninguna. */
const sinVacias = (cv: Cv | null) => ({
  ...cv,
  primer: {
    ...cv?.primer,
    tareas: Object.fromEntries(
      Object.entries(cv?.primer.tareas ?? {}).filter(([, tareas]) => tareas.length > 0),
    ),
  },
});

it("RF-TAL-29: con cualquier serie de cambios, los topes se cumplen y lo guardado vuelve igual", () => {
  const FRASES = ["", "  ", "Hice pan", "x".repeat(120), "🍞", "José", " y "];
  for (let semilla = 1; semilla <= 200; semilla++) {
    const r = azar(semilla);
    const una = <T>(l: readonly T[]): T => l[Math.floor(r() * l.length)] as T;
    let cv = crearCv();
    /** Un cambio que no se puede no cambia nada. */
    const con = (c: Cambio) => {
      if (c.ok) cv = c.cv;
    };
    con(cambiarRespuesta(cv, una(["si", "todavia"])));
    for (let i = 0; i < 80; i++) {
      const cual = Math.floor(r() * topes.trabajos);
      const hecho = una(CODIGOS_DE_PRIMER_TRABAJO);
      const tarjetas = datos.primerTrabajo.find((p) => p.codigo === hecho)?.tareas ?? [];
      const oficio = cv.trabajos[cual]?.oficio;
      una([
        () => con(agregarTrabajo(cv)),
        () => con(quitarTrabajo(cv, cual)),
        () => con(cambiarCampo(cv, "oficio", una(Object.keys(datos.nombres)), cual)),
        () => con(cambiarCampo(cv, "lugar", una(FRASES), cual)),
        () => con(cambiarCampo(cv, "tiempo", una(datos.tiempos).codigo, cual)),
        () => oficio && con(alternarTarea(cv, cual, una(tarjetasDelOficio(datos, oficio)).codigo)),
        () => con(escribirPropias(cv, cual, [una(FRASES), una(FRASES)])),
        () => con(escribirPropias(cv, "primer", [una(FRASES), una(FRASES)])),
        () => con(responderHecho(cv, hecho, una(["si", "no"]))),
        () =>
          cv.primer.respuestas[hecho] === "si" &&
          con(marcarTareaDeHecho(cv, hecho, una(tarjetas).codigo, r() > 0.3)),
        () => con(cambiarCampo(cv, "nombre", una(FRASES))),
        () => con(cambiarCampo(cv, "celular", una(["+51 987 654 321", "", " 98-7 "]))),
        () => con(cambiarRespuesta(cv, una(["si", "todavia"]))),
      ])();
      for (const donde of [0, 1, 2, "primer"] as const)
        assert.isAtMost(cuantasTareas(cv, donde), topes.tareasPorTrabajo, `semilla ${semilla}`);
    }
    guardarElCv(cv, "copia-1");
    assert.deepStrictEqual(sinVacias(leerElGuardado(datos)), sinVacias(cv), `semilla ${semilla}`);
  }
});
