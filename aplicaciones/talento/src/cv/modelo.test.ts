// RF-TAL-29 (R17, T4): lo que la persona escribe en el CV a toques, sus topes y lo
// que entra al documento. Solo cuenta lo que ella tocó o escribió.
import { assert, describe, it } from "vitest";
import { leerCvDePais } from "./datos.ts";
import cvGenerado from "./generado/cv.json" with { type: "json" };
import {
  agregarPropia,
  agregarTrabajo,
  alternarTarea,
  armarDocumento,
  cambiarCampo,
  cambiarRespuesta,
  crearCv,
  marcarTareaDeHecho,
  responderHecho,
  tarjetasDelOficio,
} from "./modelo.ts";
import topes from "./topes.json" with { type: "json" };

const peru = leerCvDePais(cvGenerado.paises.PE, "pe");
const nombreDelOficio = (codigo: string) => `Oficio ${codigo}`;

function ok<T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> {
  assert.isTrue(r.ok, JSON.stringify(r));
  return r as Extract<T, { ok: true }>;
}

/** Un CV de quien ya trabajó, con un trabajo de cocina y lo de todos. */
function conTrabajo() {
  let cv = crearCv();
  cv = ok(cambiarRespuesta(cv, "si")).cv;
  cv = ok(agregarTrabajo(cv)).cv;
  cv = ok(cambiarCampo(cv, "nombre", "María Peña Núñez")).cv;
  cv = ok(cambiarCampo(cv, "distrito", "San Juan de Lurigancho")).cv;
  return cv;
}

describe("RF-TAL-29: las tarjetas de cada oficio", () => {
  it("RF-TAL-29: cocina sale con sus tarjetas, y el trabajo nuevo no trae ninguna marcada", () => {
    assert.deepStrictEqual(tarjetasDelOficio(peru, "cocina"), peru.oficios.cocina);
    const cv = ok(cambiarCampo(conTrabajo(), "oficio", "cocina", 0)).cv;
    assert.deepStrictEqual(cv.trabajos[0]?.tareas, []);
    assert.deepStrictEqual(cv.trabajos[0]?.propias, []);
  });

  it("RF-TAL-29: «Otro» y un oficio sin tarjetas ven las generales", () => {
    assert.deepStrictEqual(tarjetasDelOficio(peru, "otro"), peru.generales);
    assert.deepStrictEqual(tarjetasDelOficio(peru, "no_existe"), peru.generales);
  });

  it("RF-TAL-29: cambiar de oficio quita las tarjetas marcadas del oficio anterior", () => {
    let cv = ok(cambiarCampo(conTrabajo(), "oficio", "cocina", 0)).cv;
    cv = ok(alternarTarea(cv, 0, "preparar_platos")).cv;
    assert.deepStrictEqual(cv.trabajos[0]?.tareas, ["preparar_platos"]);
    cv = ok(cambiarCampo(cv, "oficio", "caja", 0)).cv;
    assert.deepStrictEqual(cv.trabajos[0]?.tareas, []);
  });
});

describe("RF-TAL-29: los topes", () => {
  it("RF-TAL-29: hasta 3 trabajos; el cuarto no se ofrece", () => {
    let cv = conTrabajo();
    cv = ok(agregarTrabajo(cv)).cv;
    cv = ok(agregarTrabajo(cv)).cv;
    assert.lengthOf(cv.trabajos, topes.trabajos);
    const cuarto = agregarTrabajo(cv);
    assert.deepStrictEqual(cuarto, { ok: false, motivo: "tope_de_trabajos" });
  });

  it("RF-TAL-29: hasta 6 tareas por trabajo, contando las propias; la séptima pide quitar una", () => {
    let cv = ok(cambiarCampo(conTrabajo(), "oficio", "cocina", 0)).cv;
    for (const t of peru.oficios.cocina?.slice(0, 5) ?? [])
      cv = ok(alternarTarea(cv, 0, t.codigo)).cv;
    cv = ok(agregarPropia(cv, 0, "Preparé el menú de los domingos")).cv;
    assert.strictEqual(
      (cv.trabajos[0]?.tareas.length ?? 0) + (cv.trabajos[0]?.propias.length ?? 0),
      topes.tareasPorTrabajo,
    );
    const septima = alternarTarea(cv, 0, peru.oficios.cocina?.[5]?.codigo ?? "");
    assert.deepStrictEqual(septima, { ok: false, motivo: "tope_de_tareas" });
    // Tocar una ya marcada la quita, y entonces cabe otra.
    cv = ok(alternarTarea(cv, 0, peru.oficios.cocina?.[0]?.codigo ?? "")).cv;
    assert.isTrue(alternarTarea(cv, 0, peru.oficios.cocina?.[5]?.codigo ?? "").ok);
  });

  it("RF-TAL-29: hasta 2 tareas propias por trabajo, de 120 letras como máximo", () => {
    let cv = ok(cambiarCampo(conTrabajo(), "oficio", "cocina", 0)).cv;
    cv = ok(agregarPropia(cv, 0, "a".repeat(topes.letrasPorPropia))).cv;
    cv = ok(agregarPropia(cv, 0, "Otra tarea mía")).cv;
    assert.deepStrictEqual(agregarPropia(cv, 0, "Una tercera"), {
      ok: false,
      motivo: "tope_de_propias",
    });
    const larga = agregarPropia(
      ok(cambiarCampo(conTrabajo(), "oficio", "cocina", 0)).cv,
      0,
      "a".repeat(121),
    );
    assert.deepStrictEqual(larga, { ok: false, motivo: "propia_muy_larga" });
    const vacia = agregarPropia(ok(cambiarCampo(conTrabajo(), "oficio", "cocina", 0)).cv, 0, "   ");
    assert.deepStrictEqual(vacia, { ok: false, motivo: "propia_vacia" });
  });

  it("RF-TAL-29: el largo de cada campo: nombre y distrito 120, lugar 60, celular 15 números", () => {
    const cv = conTrabajo();
    assert.isTrue(cambiarCampo(cv, "nombre", "n".repeat(120)).ok);
    assert.deepStrictEqual(cambiarCampo(cv, "nombre", "n".repeat(121)), {
      ok: false,
      motivo: "campo_muy_largo",
    });
    assert.isTrue(cambiarCampo(cv, "distrito", "d".repeat(120)).ok);
    assert.deepStrictEqual(cambiarCampo(cv, "distrito", "d".repeat(121)), {
      ok: false,
      motivo: "campo_muy_largo",
    });
    assert.isTrue(cambiarCampo(cv, "lugar", "l".repeat(60), 0).ok);
    assert.deepStrictEqual(cambiarCampo(cv, "lugar", "l".repeat(61), 0), {
      ok: false,
      motivo: "campo_muy_largo",
    });
    assert.isTrue(cambiarCampo(cv, "celular", "987 654 321").ok);
    assert.isTrue(cambiarCampo(cv, "celular", "9".repeat(15)).ok);
    assert.deepStrictEqual(cambiarCampo(cv, "celular", "9".repeat(16)), {
      ok: false,
      motivo: "campo_muy_largo",
    });
    assert.deepStrictEqual(cambiarCampo(cv, "celular", "llámeme"), {
      ok: false,
      motivo: "celular_invalido",
    });
  });
});

describe("RF-TAL-29: lo que entra al documento", () => {
  it("RF-TAL-29: cocina: el documento lleva solo las tarjetas que tocó, con su frase", () => {
    let cv = ok(cambiarCampo(conTrabajo(), "oficio", "cocina", 0)).cv;
    cv = ok(cambiarCampo(cv, "lugar", "Pollería El Rincón", 0)).cv;
    cv = ok(cambiarCampo(cv, "tiempo", "de_1_a_2_anios", 0)).cv;
    cv = ok(alternarTarea(cv, 0, "preparar_platos")).cv;
    cv = ok(alternarTarea(cv, 0, "lavar_vajilla")).cv;
    cv = ok(agregarPropia(cv, 0, "Aprendí a preparar anticuchos")).cv;
    const doc = armarDocumento(cv, peru, nombreDelOficio);
    assert.deepStrictEqual(doc.trabajos, [
      {
        oficio: "Oficio cocina",
        lugar: "Pollería El Rincón",
        tiempo: "De 1 a 2 años",
        tareas: [
          "Preparar platos y menús del día",
          "Lavar la vajilla y las ollas",
          "Aprendí a preparar anticuchos",
        ],
      },
    ]);
  });

  it("RF-TAL-29: un código que ya no existe en los datos se ignora, sin romper el CV", () => {
    let cv = ok(cambiarCampo(conTrabajo(), "oficio", "cocina", 0)).cv;
    cv = ok(alternarTarea(cv, 0, "preparar_platos")).cv;
    const viejo = {
      ...cv,
      trabajos: [{ ...cv.trabajos[0], tareas: ["ya_no_existe", "preparar_platos"] }],
    } as typeof cv;
    const doc = armarDocumento(viejo, peru, nombreDelOficio);
    assert.deepStrictEqual(doc.trabajos[0]?.tareas, ["Preparar platos y menús del día"]);
  });

  it("RF-TAL-29: sin celular, el documento no lleva ninguno; con celular, lo lleva", () => {
    const sin = armarDocumento(conTrabajo(), peru, nombreDelOficio);
    assert.isUndefined(sin.celular);
    const con = armarDocumento(
      ok(cambiarCampo(conTrabajo(), "celular", " 987 654 321 ")).cv,
      peru,
      nombreDelOficio,
    );
    assert.strictEqual(con.celular, "987 654 321");
  });

  it("RF-TAL-29: «Todavía no»: las tareas de los «sí», sin estudios ni trabajos, aunque ya los hubiera escrito", () => {
    let cv = ok(cambiarCampo(conTrabajo(), "oficio", "cocina", 0)).cv;
    cv = ok(alternarTarea(cv, 0, "preparar_platos")).cv;
    cv = ok(cambiarCampo(cv, "estudios", "secundaria_completa")).cv;
    cv = ok(cambiarRespuesta(cv, "todavia")).cv;
    cv = ok(marcarTareaDeHecho(cv, "atender", "recibir", true)).cv;
    cv = ok(marcarTareaDeHecho(cv, "vender", "cobrar", true)).cv;
    cv = ok(agregarPropia(cv, "primer", "Ayudé a organizar la feria del barrio")).cv;
    const doc = armarDocumento(cv, peru, nombreDelOficio);
    assert.deepStrictEqual(doc.trabajos, []);
    assert.isUndefined(doc.estudios);
    assert.deepStrictEqual(doc.primerTrabajo, [
      "Cobrar y dar el vuelto",
      "Recibir y orientar a las personas",
      "Ayudé a organizar la feria del barrio",
    ]);
    // Cambiar de respuesta no borró lo escrito: al volver a «Sí», todo sigue.
    const de_vuelta = ok(cambiarRespuesta(cv, "si")).cv;
    assert.deepStrictEqual(de_vuelta.trabajos[0]?.tareas, ["preparar_platos"]);
    assert.strictEqual(de_vuelta.estudios, "secundaria_completa");
  });

  it("RF-TAL-29: las cuatro respuestas «no»: baja nombre, distrito, oficios y horarios, sin secciones vacías", () => {
    let cv = ok(cambiarRespuesta(crearCv(), "todavia")).cv;
    for (const codigo of ["vender", "atender", "organizar", "preparar"] as const) {
      cv = ok(responderHecho(cv, codigo, "no")).cv;
    }
    cv = ok(cambiarCampo(cv, "nombre", "José Quispe")).cv;
    cv = ok(cambiarCampo(cv, "distrito", "Villa El Salvador")).cv;
    cv = ok(cambiarCampo(cv, "buscaOficios", ["tienda", "caja"])).cv;
    cv = ok(cambiarCampo(cv, "horarios", ["manana", "fin_de_semana"])).cv;
    const doc = armarDocumento(cv, peru, nombreDelOficio);
    assert.strictEqual(doc.nombre, "José Quispe");
    assert.strictEqual(doc.distrito, "Villa El Salvador");
    assert.deepStrictEqual(doc.busca, ["Oficio tienda", "Oficio caja"]);
    assert.deepStrictEqual(doc.horarios, ["Por la mañana", "Sábados y domingos"]);
    assert.deepStrictEqual(doc.trabajos, []);
    assert.deepStrictEqual(doc.primerTrabajo, []);
    assert.isUndefined(doc.estudios);
  });

  it("RF-TAL-29: sin nombre el documento no está completo, y dice qué falta", () => {
    const doc = armarDocumento(crearCv(), peru, nombreDelOficio);
    assert.deepStrictEqual(doc.falta, ["nombre", "distrito"]);
    const listo = armarDocumento(conTrabajo(), peru, nombreDelOficio);
    assert.deepStrictEqual(listo.falta, []);
  });
});
