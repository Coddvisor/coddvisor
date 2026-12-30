// RF-TAL-29 (R17, T7): el camino de preguntas del CV a toques: qué sigue según lo que la persona respondió, cuánto le
// falta y qué dice la dirección.
import { assert, describe, it } from "vitest";
import {
  avanceDe,
  type Cv,
  direccionDe,
  faltaEn,
  INICIO,
  idDe,
  pasoDe,
  pasosDe,
  seccionDe,
  siguienteDe,
} from "./camino.ts";
import { agregarTrabajo, crearCv } from "./modelo.ts";
import topes from "./topes.json" with { type: "json" };

const ids = (cv: Cv) => pasosDe(cv).map(idDe);
const conTrabajos = (cuantos: number): Cv => {
  let cv: Cv = { ...crearCv(), respuesta: "si" };
  for (let i = 0; i < cuantos; i++) {
    const r = agregarTrabajo(cv);
    if (!r.ok) assert.fail(r.motivo);
    cv = r.cv;
  }
  return cv;
};
const DE_TODOS = ["nombre", "distrito", "celular", "busca", "horarios", "revisa", "listo"];

describe("RF-TAL-29: el camino de quien ya trabajó", () => {
  it("RF-TAL-29: por cada trabajo pregunta el oficio, el lugar, el tiempo y las tareas; después, los estudios y lo de todos", () => {
    assert.deepStrictEqual(ids(conTrabajos(1)), [
      "inicio",
      "antes",
      "oficio-0",
      "lugar-0",
      "tiempo-0",
      "tareas-0",
      "otro",
      "estudios",
      ...DE_TODOS,
    ]);
  });

  it("RF-TAL-29: con el máximo de trabajos ya no ofrece otro", () => {
    assert.include(ids(conTrabajos(topes.trabajos - 1)), "otro");
    assert.notInclude(ids(conTrabajos(topes.trabajos)), "otro");
    assert.include(ids(conTrabajos(topes.trabajos)), `tareas-${topes.trabajos - 1}`);
  });

  it("RF-TAL-29: antes de responder cuenta como quien ya trabajó, para que lo que falta no salte de golpe", () => {
    assert.deepStrictEqual(ids(crearCv()), ids(conTrabajos(1)));
  });
});

describe("RF-TAL-29: el camino de «Mi primer trabajo»", () => {
  const cv: Cv = {
    ...crearCv(),
    respuesta: "todavia",
    primer: { respuestas: { vender: "no", atender: "si" }, tareas: {}, propias: [] },
  };

  it("RF-TAL-29: son cuatro preguntas, cada «sí» abre sus tarjetas y no pregunta estudios", () => {
    assert.deepStrictEqual(ids(cv), [
      "inicio",
      "antes",
      "hecho-vender",
      "hecho-atender",
      "tareas_de_hecho-atender",
      "hecho-organizar",
      "hecho-preparar",
      "propias",
      ...DE_TODOS,
    ]);
  });
});

describe("RF-TAL-29: moverse por el camino", () => {
  it("RF-TAL-29: cada paso se encuentra por su nombre, y uno que ya no está, no", () => {
    const cv = conTrabajos(2);
    for (const paso of pasosDe(cv)) assert.deepStrictEqual(pasoDe(idDe(paso), cv), paso);
    assert.isNull(pasoDe("oficio-2", cv));
    assert.isNull(pasoDe("hecho-vender", cv));
    assert.isNull(pasoDe(undefined, cv));
  });

  it("RF-TAL-29: sin ningún trabajo, del primero solo está el oficio: lo demás no se podría responder", () => {
    const cv = conTrabajos(0);
    assert.deepStrictEqual(pasoDe("oficio-0", cv), { que: "oficio", trabajo: 0 });
    for (const id of ["lugar-0", "tiempo-0", "tareas-0"]) assert.isNull(pasoDe(id, cv), id);
  });

  it("RF-TAL-29: sigue a la pregunta que viene, y la última es la última", () => {
    const cv = conTrabajos(1);
    assert.strictEqual(idDe(siguienteDe(INICIO, cv)), "antes");
    assert.strictEqual(idDe(siguienteDe({ que: "tareas", trabajo: 0 }, cv)), "otro");
    assert.strictEqual(idDe(siguienteDe({ que: "listo" }, cv)), "listo");
  });

  it("RF-TAL-29: cada pregunta es de una parte del CV, y las de una parte van seguidas", () => {
    const partes = pasosDe(conTrabajos(2)).map(seccionDe);
    // Seguidas y sin repetir: una parte que se corrige se recorre entera y se vuelve.
    assert.deepStrictEqual(
      partes.filter((p, i) => p !== partes[i - 1]),
      [...new Set(partes)],
    );
    assert.strictEqual(partes.filter((p) => p === "trabajo-1").length, 4);
    assert.strictEqual(partes.filter((p) => p === "datos").length, 3);
  });

  it("RF-TAL-29: dice qué número de pregunta es; la entrada, la revisión y el final no son preguntas", () => {
    const cv = conTrabajos(1);
    assert.deepStrictEqual(avanceDe({ que: "antes" }, cv), { numero: 1, total: 12 });
    assert.deepStrictEqual(avanceDe({ que: "horarios" }, cv), { numero: 12, total: 12 });
    for (const que of ["inicio", "revisa", "listo"] as const)
      assert.isNull(avanceDe({ que }, cv), que);
  });

  it("RF-TAL-29: la dirección dice solo el número del paso, nunca lo escrito ni lo respondido", () => {
    const cv: Cv = { ...conTrabajos(1), nombre: "Rosa Quispe" };
    assert.strictEqual(direccionDe(INICIO, cv, "/cv"), "/cv");
    for (const paso of pasosDe(cv).slice(1))
      assert.match(direccionDe(paso, cv, "/cv"), /^\/cv\?paso=\d+$/, idDe(paso));
  });
});

describe("RF-TAL-29: lo que hace falta responder", () => {
  it("RF-TAL-29, EX-04: lo que no se puede saltar dice qué falta; lo demás pasa vacío", () => {
    const cv = conTrabajos(1);
    const faltan = pasosDe(cv).filter((p) => faltaEn(p, { ...cv, respuesta: null }) !== null);
    assert.deepStrictEqual(faltan.map(idDe), [
      "antes",
      "oficio-0",
      "tiempo-0",
      "nombre",
      "distrito",
    ]);
    const primer: Cv = { ...crearCv(), respuesta: "todavia" };
    assert.isNotNull(faltaEn({ que: "hecho", hecho: "vender" }, primer));
    assert.isNull(
      faltaEn(
        { que: "hecho", hecho: "vender" },
        { ...primer, primer: { ...primer.primer, respuestas: { vender: "no" } } },
      ),
    );
  });

  it("RF-TAL-29: un nombre de solo espacios es un nombre que falta", () => {
    assert.isNotNull(faltaEn({ que: "nombre" }, { ...crearCv(), nombre: "   " }));
    assert.isNull(faltaEn({ que: "nombre" }, { ...crearCv(), nombre: "Rosa" }));
  });
});
