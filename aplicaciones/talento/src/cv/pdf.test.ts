// RF-TAL-29 (R17, T5): el PDF del CV a toques, leído con un lector de verdad
// (pdfjs-dist, que entra solo a las pruebas). Una hoja, una columna, texto que se
// selecciona, con tildes y eñe, y sin ningún dato vetado.
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { assert, describe, it } from "vitest";
import { leerCvDePais } from "./datos.ts";
import cvGenerado from "./generado/cv.json" with { type: "json" };
import { aLetraDelPdf, anchoDeTexto } from "./letra.ts";
import {
  agregarPropia,
  agregarTrabajo,
  alternarTarea,
  armarDocumento,
  type Cv,
  cambiarCampo,
  cambiarRespuesta,
  crearCv,
  marcarTareaDeHecho,
  responderHecho,
} from "./modelo.ts";
import { armarPdf, type Rotulos } from "./pdf.ts";
import topes from "./topes.json" with { type: "json" };

const peru = leerCvDePais(cvGenerado.paises.PE, "pe");
/** Las frases y los códigos salen de los datos: la prueba no repite lo que el país escribe. */
const cocina = peru.oficios.cocina ?? [];
const f0 = cocina[0]?.texto ?? "";
const vender = peru.primerTrabajo[0];
const tiempo = peru.tiempos[1] ?? { codigo: "", texto: "" };
const estudio = peru.estudios[2] ?? { codigo: "", texto: "" };
const turnoA = peru.horarios[0] ?? { codigo: "", texto: "" };
const turnoB = peru.horarios[4] ?? { codigo: "", texto: "" };
const rotulos: Rotulos = {
  celular: "Celular",
  busca: "Busca trabajo en",
  horarios: "Puede trabajar",
  experiencia: "Experiencia",
  sabeHacer: "Lo que sé hacer",
  estudios: "Estudios",
};

function ok(r: { ok: boolean }): Cv {
  assert.isTrue(r.ok, JSON.stringify(r));
  return (r as { ok: true; cv: Cv }).cv;
}

/** El CV más largo que dejan los topes de quien ya trabajó. */
function elMasLargoConTrabajo(): Cv {
  let cv = ok(cambiarRespuesta(crearCv(), "si"));
  cv = ok(
    cambiarCampo(cv, "nombre", "María de los Ángeles Peña Núñez ".repeat(4).trim().slice(0, 120)),
  );
  cv = ok(cambiarCampo(cv, "distrito", "San Juan de Lurigancho ".repeat(6).trim().slice(0, 120)));
  cv = ok(cambiarCampo(cv, "celular", "9".repeat(15)));
  cv = ok(cambiarCampo(cv, "estudios", estudio?.codigo ?? ""));
  cv = ok(
    cambiarCampo(cv, "buscaOficios", [
      "tienda",
      "cocina",
      "mesas",
      "caja",
      "reparto",
      "almacen",
      "limpieza",
      "panaderia",
      "ventas",
      "otro",
    ]),
  );
  cv = ok(
    cambiarCampo(
      cv,
      "horarios",
      peru.horarios.map((h) => h.codigo),
    ),
  );
  for (const codigo of ["cocina", "ventas", "tienda"]) {
    cv = ok(agregarTrabajo(cv));
    const i = cv.trabajos.length - 1;
    cv = ok(cambiarCampo(cv, "oficio", codigo, i));
    cv = ok(cambiarCampo(cv, "lugar", "L".repeat(topes.letrasDelLugar), i));
    cv = ok(cambiarCampo(cv, "tiempo", tiempo?.codigo ?? "", i));
    for (const t of (peru.oficios[codigo] ?? []).slice(
      0,
      topes.tareasPorTrabajo - topes.propiasPorTrabajo,
    )) {
      cv = ok(alternarTarea(cv, i, t.codigo));
    }
    for (let k = 0; k < topes.propiasPorTrabajo; k++) {
      cv = ok(
        agregarPropia(cv, i, `Tarea ${k} ${"ñandú ".repeat(30)}`.slice(0, topes.letrasPorPropia)),
      );
    }
  }
  return cv;
}

/** El CV más largo de «Mi primer trabajo»: los cuatro «sí», con el tope de tareas entre tocadas y propias. */
function elMasLargoSinTrabajo(): Cv {
  let cv = ok(cambiarRespuesta(crearCv(), "todavia"));
  cv = ok(cambiarCampo(cv, "nombre", "J".repeat(120)));
  cv = ok(cambiarCampo(cv, "distrito", "D".repeat(120)));
  cv = ok(cambiarCampo(cv, "celular", "987654321"));
  cv = ok(cambiarCampo(cv, "buscaOficios", ["tienda", "caja"]));
  cv = ok(
    cambiarCampo(
      cv,
      "horarios",
      peru.horarios.map((h) => h.codigo),
    ),
  );
  for (const p of peru.primerTrabajo) {
    cv = ok(marcarTareaDeHecho(cv, p.codigo, p.tareas[0]?.codigo ?? "", true));
  }
  for (let k = 0; k < topes.propiasPorTrabajo; k++) {
    cv = ok(
      agregarPropia(
        cv,
        "primer",
        `Mi tarea ${k} ${"ñandú ".repeat(30)}`.slice(0, topes.letrasPorPropia),
      ),
    );
  }
  return cv;
}

interface Leido {
  paginas: number;
  ancho: number;
  alto: number;
  texto: string;
  items: { x: number; y: number; ancho: number; texto: string }[];
}

async function leer(bytes: Uint8Array): Promise<Leido> {
  const doc = await getDocument({ data: bytes.slice(), useSystemFonts: false, verbosity: 0 })
    .promise;
  const pagina = await doc.getPage(1);
  const [, , ancho = 0, alto = 0] = pagina.view;
  const contenido = await pagina.getTextContent();
  const items = contenido.items.flatMap((i) =>
    "str" in i && i.str.trim() !== ""
      ? [{ x: i.transform[4] ?? 0, y: i.transform[5] ?? 0, ancho: i.width, texto: i.str }]
      : [],
  );
  return {
    paginas: doc.numPages,
    ancho,
    alto,
    items,
    texto: items.map((i) => i.texto).join("\n"),
  };
}

const VETADO =
  /(edad|a[ñn]os de edad|nacimiento|naci[oó]|DNI|estado civil|soltero|casad|sexo|g[eé]nero|puntaje|puntos|score|foto)/i;

describe("RF-TAL-29: el PDF del CV", () => {
  it("RF-TAL-29: el CV más largo de quien ya trabajó es una hoja A4, de una columna, con tildes y eñe", async () => {
    const doc = armarDocumento(elMasLargoConTrabajo(), peru);
    const leido = await leer(armarPdf(doc, rotulos, peru.hoja));
    assert.strictEqual(leido.paginas, 1);
    assert.closeTo(leido.ancho, 595.28, 0.01);
    assert.closeTo(leido.alto, 841.89, 0.01);
    assert.include(leido.texto, "María");
    assert.include(leido.texto, "Peña");
    assert.include(leido.texto, "Núñez");
    assert.include(leido.texto, "ñandú");
    assert.include(leido.texto, f0);
    // Una columna: todo empieza en el margen o en la sangría, y nada pasa del margen derecho.
    const izquierdas = new Set(leido.items.map((i) => Math.round(i.x)));
    assert.isAtMost(izquierdas.size, 3, [...izquierdas].join(", "));
    for (const i of leido.items) assert.isAtMost(i.x + i.ancho, leido.ancho - 40, i.texto);
    for (const i of leido.items) assert.isAbove(i.y, 30, i.texto);
  });

  it("RF-TAL-29: el CV más largo de «Mi primer trabajo» también es una hoja", async () => {
    const doc = armarDocumento(elMasLargoSinTrabajo(), peru);
    const leido = await leer(armarPdf(doc, rotulos, peru.hoja));
    assert.strictEqual(leido.paginas, 1);
    assert.include(leido.texto, "Lo que sé hacer");
    assert.include(leido.texto, vender?.tareas[0]?.texto ?? "");
    assert.notInclude(leido.texto, "Estudios");
    assert.notInclude(leido.texto, "Experiencia");
  });

  it("RF-TAL-29: sin foto, edad, fecha de nacimiento, DNI, estado civil, sexo ni puntaje", async () => {
    for (const cv of [elMasLargoConTrabajo(), elMasLargoSinTrabajo()]) {
      const bytes = armarPdf(armarDocumento(cv, peru), rotulos, peru.hoja);
      const leido = await leer(bytes);
      assert.notMatch(leido.texto, VETADO);
      const crudo = new TextDecoder("latin1").decode(bytes);
      for (const marca of ["/Image", "/XObject", "/Annots", "/Info", "/Author", "/Creator"]) {
        assert.notInclude(crudo, marca, marca);
      }
    }
  });

  it("RF-TAL-29: sin celular no lleva ninguno; con celular lo lleva", async () => {
    let cv = ok(cambiarRespuesta(crearCv(), "si"));
    cv = ok(cambiarCampo(cv, "nombre", "Rosa Quispe"));
    cv = ok(cambiarCampo(cv, "distrito", "Ate"));
    const sin = await leer(armarPdf(armarDocumento(cv, peru), rotulos, peru.hoja));
    assert.notInclude(sin.texto, "Celular");
    assert.notMatch(sin.texto, /\d{3}/);
    cv = ok(cambiarCampo(cv, "celular", "987 654 321"));
    const con = await leer(armarPdf(armarDocumento(cv, peru), rotulos, peru.hoja));
    assert.include(con.texto, "987 654 321");
  });

  it("RF-TAL-29: con las cuatro respuestas «no» baja un CV con su nombre, distrito, oficios y horarios, sin secciones vacías", async () => {
    let cv = ok(cambiarRespuesta(crearCv(), "todavia"));
    for (const p of peru.primerTrabajo) cv = ok(responderHecho(cv, p.codigo, "no"));
    cv = ok(cambiarCampo(cv, "nombre", "José Quispe"));
    cv = ok(cambiarCampo(cv, "distrito", "Villa El Salvador"));
    cv = ok(cambiarCampo(cv, "buscaOficios", ["tienda", "caja"]));
    cv = ok(cambiarCampo(cv, "horarios", [turnoA?.codigo ?? "", turnoB?.codigo ?? ""]));
    const leido = await leer(armarPdf(armarDocumento(cv, peru), rotulos, peru.hoja));
    assert.include(leido.texto, "José Quispe");
    assert.include(leido.texto, "Villa El Salvador");
    assert.include(leido.texto, "Tienda o bodega");
    assert.include(leido.texto, turnoB?.texto ?? "");
    for (const vacia of ["Experiencia", "Lo que sé hacer", "Estudios"]) {
      assert.notInclude(leido.texto, vacia);
    }
  });

  it("RF-TAL-29: una letra que el PDF no tiene se cambia o se quita, y el PDF se lee igual", async () => {
    let cv = ok(cambiarRespuesta(crearCv(), "si"));
    cv = ok(cambiarCampo(cv, "nombre", "Ana 🍗 “Anita” Núñez – Ōtsuka"));
    cv = ok(cambiarCampo(cv, "distrito", "Ate"));
    const leido = await leer(armarPdf(armarDocumento(cv, peru), rotulos, peru.hoja));
    assert.include(leido.texto, "Ana “Anita” Núñez – Otsuka");
    assert.notInclude(leido.texto, "🍗");
  });

  it("RF-TAL-29: un nombre sin espacios más ancho que la hoja se parte y no se sale", async () => {
    let cv = ok(cambiarRespuesta(crearCv(), "si"));
    cv = ok(cambiarCampo(cv, "nombre", "W".repeat(120)));
    cv = ok(cambiarCampo(cv, "distrito", "Ate"));
    const leido = await leer(armarPdf(armarDocumento(cv, peru), rotulos, peru.hoja));
    for (const i of leido.items)
      assert.isAtMost(i.x + i.ancho, leido.ancho - 40, i.texto.slice(0, 20));
    assert.strictEqual(
      leido.items
        .map((i) => i.texto)
        .join("")
        .replace(/\s/g, "")
        .match(/W/g)?.length,
      120,
    );
  });

  it("RF-TAL-29: la hoja la dice el país: una Carta mide 612 por 792", async () => {
    const cv = ok(
      cambiarCampo(
        ok(cambiarCampo(ok(cambiarRespuesta(crearCv(), "si")), "nombre", "Ana")),
        "distrito",
        "Ate",
      ),
    );
    const leido = await leer(armarPdf(armarDocumento(cv, peru), rotulos, "Carta"));
    assert.deepStrictEqual([leido.ancho, leido.alto], [612, 792]);
  });
});

describe("RF-TAL-29: lo que no cabe", () => {
  it("RF-TAL-29: todo lo que los topes dejan escribir cabe en la hoja, también con las letras más anchas", async () => {
    // Las palabras un poco más largas que medio renglón son las que más hoja gastan: queda vacía la otra mitad.
    for (const letra of ["W", "@", "M ", `${"m".repeat(35)} `, `${"W".repeat(17)} `]) {
      const lleno = (n: number) => letra.repeat(n).slice(0, n);
      const largo = elMasLargoConTrabajo();
      const cv: Cv = {
        ...largo,
        nombre: lleno(topes.letrasDelNombre),
        distrito: lleno(topes.letrasDelDistrito),
        trabajos: largo.trabajos.map(() => ({
          oficio: "caja",
          lugar: lleno(topes.letrasDelLugar),
          tiempo: tiempo.codigo,
          tareas: (peru.oficios.caja ?? [])
            .slice(0, topes.tareasPorTrabajo - topes.propiasPorTrabajo)
            .map((t) => t.codigo),
          propias: Array(topes.propiasPorTrabajo).fill(lleno(topes.letrasPorPropia)),
        })),
      };
      for (const hoja of ["A4", "Carta"] as const) {
        const leido = await leer(armarPdf(armarDocumento(cv, peru), rotulos, hoja));
        assert.strictEqual(leido.paginas, 1, `${letra}, ${hoja}`);
      }
    }
  });

  it("RF-TAL-29: si alguien sube los topes y ya no cabe en una hoja, el PDF lo dice y no sale en dos", () => {
    const doc = armarDocumento(elMasLargoConTrabajo(), peru);
    const demasiado = {
      ...doc,
      primerTrabajo: Array.from({ length: 90 }, (_, i) => `Tarea número ${i}`),
    };
    assert.throws(() => armarPdf(demasiado, rotulos, peru.hoja), /no cabe en una hoja/);
  });
});

describe("RF-TAL-29: la letra del PDF", () => {
  it("RF-TAL-29: los anchos son los de Helvetica", () => {
    assert.closeTo(anchoDeTexto("i", "normal", 1000), 222, 0.001);
    assert.closeTo(anchoDeTexto("W", "normal", 1000), 944, 0.001);
    assert.closeTo(anchoDeTexto("ñ", "normal", 1000), 556, 0.001);
    assert.closeTo(anchoDeTexto(" ", "negrita", 1000), 278, 0.001);
  });

  it("RF-TAL-29: dice qué letras quitó y cuáles cambió", () => {
    assert.deepStrictEqual(aLetraDelPdf("Pollería Núñez"), {
      texto: "Pollería Núñez",
      quitadas: [],
      cambiadas: [],
      cambio: false,
    });
    const r = aLetraDelPdf("Ana 🍗 Ōtsuka Ñ");
    assert.strictEqual(r.texto, "Ana  Otsuka Ñ");
    assert.deepStrictEqual(r.quitadas, ["🍗"]);
    assert.deepStrictEqual(r.cambiadas, ["Ō"]);
    assert.isTrue(r.cambio);
  });

  it("RF-TAL-29: una tilde o una eñe escritas en dos partes, como las pega una computadora, no se pierden", () => {
    const enDosPartes = "José Núñez".normalize("NFD");
    assert.notStrictEqual(enDosPartes, "José Núñez");
    const r = aLetraDelPdf(enDosPartes);
    assert.strictEqual(r.texto, "José Núñez");
    // Se ve igual que como lo escribió: no hay nada que avisar.
    assert.deepStrictEqual([r.quitadas, r.cambiadas], [[], []]);
  });

  it("RF-TAL-29: un espacio de otro ancho, pegado de otra parte, es un espacio: no junta el nombre con el apellido", () => {
    for (const espacio of ["\u2003", "\u3000", "\u00a0", "\u2028", "\t"]) {
      const r = aLetraDelPdf(`Rosa${espacio}Quispe`);
      assert.deepStrictEqual([r.texto, r.quitadas], ["Rosa Quispe", []]);
    }
  });
});
