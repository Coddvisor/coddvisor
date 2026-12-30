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
  conLasLetrasDelPdf,
  crearCv,
  cuantasTareas,
  devolverTrabajo,
  escribirPropias,
  marcarTareaDeHecho,
  quitarTrabajo,
  responderHecho,
  tarjetasDelOficio,
} from "./modelo.ts";
import topes from "./topes.json" with { type: "json" };

const peru = leerCvDePais(cvGenerado.paises.PE, "pe");
/** Las frases y los códigos salen de los datos: la prueba no repite lo que el país escribe. */
const cocina = peru.oficios.cocina ?? [];
const c0 = cocina[0]?.codigo ?? "";
const c1 = cocina[1]?.codigo ?? "";
const f0 = cocina[0]?.texto ?? "";
const f1 = cocina[1]?.texto ?? "";
const vender = peru.primerTrabajo[0];
const atender = peru.primerTrabajo[1];
const tiempo = peru.tiempos[1] ?? { codigo: "", texto: "" };
const estudio = peru.estudios[2] ?? { codigo: "", texto: "" };
const turnoA = peru.horarios[0] ?? { codigo: "", texto: "" };
const turnoB = peru.horarios[4] ?? { codigo: "", texto: "" };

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
    cv = ok(alternarTarea(cv, 0, c0)).cv;
    assert.deepStrictEqual(cv.trabajos[0]?.tareas, [c0]);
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
    cv = ok(cambiarCampo(cv, "tiempo", tiempo?.codigo ?? "", 0)).cv;
    cv = ok(alternarTarea(cv, 0, c0)).cv;
    cv = ok(alternarTarea(cv, 0, c1)).cv;
    cv = ok(agregarPropia(cv, 0, "Aprendí a preparar anticuchos")).cv;
    const doc = armarDocumento(cv, peru);
    assert.deepStrictEqual(doc.trabajos, [
      {
        oficio: "Cocina",
        lugar: "Pollería El Rincón",
        tiempo: tiempo?.texto,
        tareas: [f0, f1, "Aprendí a preparar anticuchos"],
      },
    ]);
  });

  it("RF-TAL-29: un código que ya no existe en los datos se ignora, sin romper el CV", () => {
    let cv = ok(cambiarCampo(conTrabajo(), "oficio", "cocina", 0)).cv;
    cv = ok(alternarTarea(cv, 0, c0)).cv;
    const viejo = {
      ...cv,
      trabajos: [{ ...cv.trabajos[0], tareas: ["ya_no_existe", c0] }],
    } as typeof cv;
    const doc = armarDocumento(viejo, peru);
    assert.deepStrictEqual(doc.trabajos[0]?.tareas, [f0]);
  });

  it("RF-TAL-29: sin celular, el documento no lleva ninguno; con celular, lo lleva", () => {
    const sin = armarDocumento(conTrabajo(), peru);
    assert.isUndefined(sin.celular);
    const con = armarDocumento(ok(cambiarCampo(conTrabajo(), "celular", " 987 654 321 ")).cv, peru);
    assert.strictEqual(con.celular, "987 654 321");
  });

  it("RF-TAL-29: «Todavía no»: las tareas de los «sí», sin estudios ni trabajos, aunque ya los hubiera escrito", () => {
    let cv = ok(cambiarCampo(conTrabajo(), "oficio", "cocina", 0)).cv;
    cv = ok(alternarTarea(cv, 0, c0)).cv;
    cv = ok(cambiarCampo(cv, "estudios", estudio?.codigo ?? "")).cv;
    cv = ok(cambiarRespuesta(cv, "todavia")).cv;
    cv = ok(marcarTareaDeHecho(cv, "atender", atender?.tareas[0]?.codigo ?? "", true)).cv;
    cv = ok(marcarTareaDeHecho(cv, "vender", vender?.tareas[0]?.codigo ?? "", true)).cv;
    cv = ok(agregarPropia(cv, "primer", "Ayudé a organizar la feria del barrio")).cv;
    const doc = armarDocumento(cv, peru);
    assert.deepStrictEqual(doc.trabajos, []);
    assert.isUndefined(doc.estudios);
    assert.deepStrictEqual(doc.primerTrabajo, [
      vender?.tareas[0]?.texto ?? "",
      atender?.tareas[0]?.texto ?? "",
      "Ayudé a organizar la feria del barrio",
    ]);
    // Cambiar de respuesta no borró lo escrito: al volver a «Sí», todo sigue.
    const de_vuelta = ok(cambiarRespuesta(cv, "si")).cv;
    assert.deepStrictEqual(de_vuelta.trabajos[0]?.tareas, [c0]);
    assert.strictEqual(de_vuelta.estudios, estudio?.codigo ?? "");
  });

  it("RF-TAL-29: «Mi primer trabajo» también lleva hasta 6 tareas, tocadas y propias juntas", () => {
    let cv = ok(cambiarRespuesta(crearCv(), "todavia")).cv;
    for (const t of (vender?.tareas ?? []).slice(0, 4)) {
      cv = ok(marcarTareaDeHecho(cv, "vender", t.codigo, true)).cv;
    }
    cv = ok(agregarPropia(cv, "primer", "Una mía")).cv;
    cv = ok(agregarPropia(cv, "primer", "Otra mía")).cv;
    assert.deepStrictEqual(
      marcarTareaDeHecho(cv, "atender", atender?.tareas[0]?.codigo ?? "", true),
      {
        ok: false,
        motivo: "tope_de_tareas",
      },
    );
    assert.deepStrictEqual(agregarPropia(cv, "primer", "Una tercera"), {
      ok: false,
      motivo: "tope_de_propias",
    });
    // Quitar una tocada deja lugar.
    cv = ok(marcarTareaDeHecho(cv, "vender", vender?.tareas[0]?.codigo ?? "", false)).cv;
    assert.isTrue(marcarTareaDeHecho(cv, "atender", atender?.tareas[0]?.codigo ?? "", true).ok);
  });

  it("RF-TAL-29: volver a decir «sí» a un hecho no deja pasar de 6 tareas", () => {
    let cv = ok(cambiarRespuesta(crearCv(), "todavia")).cv;
    const marcar = (hecho: "vender" | "atender", cuantas: number) => {
      const tareas = (hecho === "vender" ? vender : atender)?.tareas ?? [];
      for (const t of tareas.slice(0, cuantas))
        cv = ok(marcarTareaDeHecho(cv, hecho, t.codigo, true)).cv;
    };
    marcar("vender", 4);
    cv = ok(responderHecho(cv, "vender", "no")).cv;
    marcar("atender", 5);
    // Las cuatro de antes ya no caben: quedan las que entran, en su orden.
    cv = ok(responderHecho(cv, "vender", "si")).cv;
    assert.strictEqual(cuantasTareas(cv, "primer"), topes.tareasPorTrabajo);
    assert.deepStrictEqual(cv.primer.tareas.vender, [vender?.tareas[0]?.codigo ?? ""]);
    assert.lengthOf(armarDocumento(cv, peru).primerTrabajo, topes.tareasPorTrabajo);
  });

  it("RF-TAL-29: las tareas propias quedan como están en sus dos espacios, y los vacíos no cuentan", () => {
    let cv = ok(escribirPropias(conTrabajo(), 0, ["", "Preparé las salsas"])).cv;
    assert.deepStrictEqual(cv.trabajos[0]?.propias, ["Preparé las salsas"]);
    cv = ok(escribirPropias(cv, 0, ["Preparé  las salsas de la casa ", " "])).cv;
    assert.deepStrictEqual(cv.trabajos[0]?.propias, ["Preparé las salsas de la casa"]);
    assert.strictEqual(cuantasTareas(cv, 0), 1);
    cv = ok(escribirPropias(cv, "primer", ["Una mía", "Otra mía"])).cv;
    assert.deepStrictEqual(cv.primer.propias, ["Una mía", "Otra mía"]);
    // Con un tope de por medio no cambia nada.
    assert.deepStrictEqual(escribirPropias(cv, 0, ["a".repeat(topes.letrasPorPropia + 1), ""]), {
      ok: false,
      motivo: "propia_muy_larga",
    });
  });

  it("RF-TAL-29, EX-11: un trabajo quitado vuelve a su lugar, y lo que cambió después en los otros se queda", () => {
    let cv = ok(cambiarCampo(conTrabajo(), "lugar", "Uno", 0)).cv;
    cv = ok(agregarTrabajo(cv)).cv;
    cv = ok(cambiarCampo(cv, "lugar", "Dos", 1)).cv;
    const uno = cv.trabajos[0];
    if (!uno) assert.fail("falta el trabajo");
    cv = ok(quitarTrabajo(cv, 0)).cv;
    cv = ok(cambiarCampo(cv, "lugar", "Dos, corregido", 0)).cv;
    cv = ok(devolverTrabajo(cv, 0, uno)).cv;
    assert.deepStrictEqual(
      cv.trabajos.map((t) => t.lugar),
      ["Uno", "Dos, corregido"],
    );
    // Si mientras tanto llenó los tres, no hay lugar.
    cv = ok(agregarTrabajo(cv)).cv;
    assert.deepStrictEqual(devolverTrabajo(cv, 0, uno), { ok: false, motivo: "tope_de_trabajos" });
  });

  it("RF-TAL-29: con seis tarjetas tocadas ya no se escribe otra", () => {
    let cv = conTrabajo();
    cv = ok(cambiarCampo(cv, "oficio", "cocina", 0)).cv;
    for (const t of cocina.slice(0, topes.tareasPorTrabajo))
      cv = ok(alternarTarea(cv, 0, t.codigo)).cv;
    assert.deepStrictEqual(escribirPropias(cv, 0, ["Una mía", ""]), {
      ok: false,
      motivo: "tope_de_tareas",
    });
  });

  it("RF-TAL-29: el celular entra como la gente lo copia, y sin ningún número no sale", () => {
    for (const numero of ["987 654 321", "987.654.321", "(01) 234-5678", "+51 987654321"]) {
      const cv = ok(cambiarCampo(conTrabajo(), "celular", numero)).cv;
      assert.strictEqual(armarDocumento(cv, peru).celular, numero);
    }
    // Un contacto copiado trae marcas que no se ven, un guion que no parte la línea o espacios de otro ancho.
    const copiado = ok(
      cambiarCampo(conTrabajo(), "celular", "\u202a987\u2003654\u2011321\u202c"),
    ).cv;
    assert.strictEqual(armarDocumento(copiado, peru).celular, "987 654-321");
    // Con muchos signos no se arma una hoja: se frena al escribir.
    assert.deepStrictEqual(
      cambiarCampo(conTrabajo(), "celular", `9${"-".repeat(topes.letrasDelCelular)}`),
      { ok: false, motivo: "campo_muy_largo" },
    );
    const sinNumeros = ok(cambiarCampo(conTrabajo(), "celular", "+ - ()")).cv;
    assert.notProperty(armarDocumento(sinNumeros, peru), "celular");
  });

  it("RF-TAL-29: con las letras del PDF, un nombre de solo emojis es un nombre que falta", () => {
    let cv = conTrabajo();
    cv = ok(cambiarCampo(cv, "nombre", "🌹🌹")).cv;
    cv = ok(cambiarCampo(cv, "lugar", "Pollería 🍗 Ōkami", 0)).cv;
    cv = ok(escribirPropias(cv, 0, ["Horneé 🍞 pan", "🍞"])).cv;
    const limpio = conLasLetrasDelPdf(cv);
    assert.deepStrictEqual(armarDocumento(limpio, peru).falta, ["nombre"]);
    assert.strictEqual(limpio.trabajos[0]?.lugar, "Pollería Okami");
    assert.deepStrictEqual(limpio.trabajos[0]?.propias, ["Horneé pan"]);
  });

  it("RF-TAL-29: las cuatro respuestas «no»: baja nombre, distrito, oficios y horarios, sin secciones vacías", () => {
    let cv = ok(cambiarRespuesta(crearCv(), "todavia")).cv;
    for (const codigo of ["vender", "atender", "organizar", "preparar"] as const) {
      cv = ok(responderHecho(cv, codigo, "no")).cv;
    }
    cv = ok(cambiarCampo(cv, "nombre", "José Quispe")).cv;
    cv = ok(cambiarCampo(cv, "distrito", "Villa El Salvador")).cv;
    cv = ok(cambiarCampo(cv, "buscaOficios", ["tienda", "caja"])).cv;
    cv = ok(cambiarCampo(cv, "horarios", [turnoA?.codigo ?? "", turnoB?.codigo ?? ""])).cv;
    const doc = armarDocumento(cv, peru);
    assert.strictEqual(doc.nombre, "José Quispe");
    assert.strictEqual(doc.distrito, "Villa El Salvador");
    assert.deepStrictEqual(doc.busca, ["Tienda o bodega", "Caja"]);
    assert.deepStrictEqual(doc.horarios, [turnoA?.texto, turnoB?.texto]);
    assert.deepStrictEqual(doc.trabajos, []);
    assert.deepStrictEqual(doc.primerTrabajo, []);
    assert.isUndefined(doc.estudios);
  });

  it("RF-TAL-29: sin nombre el documento no está completo, y dice qué falta", () => {
    const doc = armarDocumento(crearCv(), peru);
    assert.deepStrictEqual(doc.falta, ["nombre", "distrito"]);
    const listo = armarDocumento(conTrabajo(), peru);
    assert.deepStrictEqual(listo.falta, []);
  });
});
