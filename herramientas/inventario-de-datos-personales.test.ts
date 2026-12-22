// RNF-PRI-06 (R21, T6): los lugares fuera de la base en el inventario de datos
// personales. Cada lugar dice para qué, cuánto tiempo, en qué país, qué empresa
// lo recibe, si está encendido y el archivo que lo prueba. La máquina revisa lo
// que puede ver: la región de la base, los flujos de GitHub que se conectan a
// una base real, el registro del servidor y el cruce con la lista de quién
// recibe datos (RNF-PRI-03). Las columnas de la base las revisa
// paquetes/base/pruebas/inventario-de-datos-personales.test.ts.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { assert, beforeAll, describe, it } from "vitest";
import { REGIONES_DE_LOS_DATOS } from "../aplicaciones/servidor/src/despliegue/region.ts";
import { leerInventario, politicasSembradas } from "../paquetes/base/inventario.ts";
import { baseMigrada } from "../paquetes/base/pruebas/apoyo.ts";
import {
  type Contexto,
  flujosConBaseReal,
  type Lugar,
  REGISTRO_DEL_SERVIDOR,
  revisarLugares,
} from "./inventario-de-datos-personales.ts";

/** Lo que una prueba cambia de un lugar; un campo en undefined se quita. */
type Cambios = { -readonly [K in keyof Lugar]?: Lugar[K] | undefined };

/** Un lugar completo y encendido, con los cambios de la prueba. */
function lugar(cambios: Cambios = {}): Lugar {
  const armado: Cambios = {
    lugar: "La base de Talento",
    que: "Las tablas de la base.",
    para: "Guardar lo de Talento.",
    plazo: { regla: "Lo que dice cada columna en «tablas»." },
    pais: "Brasil (São Paulo)",
    empresa: "Supabase",
    encendido: true,
    archivo: "aplicaciones/servidor/src/despliegue/region.ts",
    region: "sa-east-1",
    ...cambios,
  };
  for (const campo of Object.keys(armado) as (keyof Lugar)[]) {
    if (armado[campo] === undefined) delete armado[campo];
  }
  return armado as Lugar;
}

/** Lo que rodea a los lugares armados: todo en orden. */
function contexto(cambios: Partial<Contexto> = {}): Contexto {
  return {
    empresas: ["Supabase", "GitHub"],
    regiones: ["sa-east-1"],
    politicas: ["talento.dias_perfil_sin_uso"],
    flujos: ["aislamiento-talento.yml", "plan-antes-del-codigo.yml"],
    flujosConBaseReal: ["aislamiento-talento.yml"],
    existe: () => true,
    ...cambios,
  };
}

/** Los lugares que dejan en orden el contexto de arriba. */
const EN_ORDEN: readonly Lugar[] = [
  lugar(),
  lugar({
    lugar: "El aislamiento en la base de Talento",
    pais: "Estados Unidos",
    empresa: "GitHub",
    flujo: "aislamiento-talento.yml",
    ve_datos_personales: true,
    region: undefined,
  }),
  lugar({
    lugar: "El registro del servidor",
    archivo: REGISTRO_DEL_SERVIDOR,
    region: undefined,
  }),
];

describe("RNF-PRI-06: los lugares fuera de la base, con inventarios armados", () => {
  it("RNF-PRI-06: los lugares en orden no dan ninguna falta", () => {
    assert.deepStrictEqual(revisarLugares(EN_ORDEN, contexto()), []);
  });

  it("RNF-PRI-06: un lugar sin para qué, plazo, país, empresa o estado es una falta", () => {
    const incompleto: Cambios = { ...lugar({ lugar: "La copia", region: undefined }) };
    delete incompleto.para;
    delete incompleto.pais;
    delete incompleto.encendido;
    incompleto.empresa = "";
    incompleto.plazo = {};
    const faltas = revisarLugares([...EN_ORDEN, incompleto as Lugar], contexto());
    for (const falta of [
      "La copia: le falta para",
      "La copia: le falta pais",
      "La copia: le falta empresa",
      "La copia: no dice si está encendido (encendido: true o false)",
      "La copia: su plazo dice una política («politica») o una regla escrita («regla»), una de las dos",
    ])
      assert.include(faltas, falta);
  });

  it("RNF-PRI-06: un lugar apagado sin su condición, o con un archivo que no existe, es una falta", () => {
    const apagado = lugar({
      lugar: "La copia de cada noche",
      encendido: false,
      archivo: "sistema/herramientas/copias/no-existe.mjs",
      region: undefined,
    });
    const faltas = revisarLugares(
      [...EN_ORDEN, apagado],
      contexto({ existe: (ruta) => ruta !== apagado.archivo }),
    );
    assert.include(
      faltas,
      "La copia de cada noche: está apagado y no dice con qué condición se enciende",
    );
    assert.include(
      faltas,
      `La copia de cada noche: el archivo que lo prueba, ${apagado.archivo}, no existe`,
    );
  });

  it("RNF-PRI-06: un plazo que cita una política que no está sembrada en empleo.politica es una falta", () => {
    const conPolitica = lugar({
      lugar: "La copia diaria",
      region: undefined,
      plazo: { politica: "talento.dias_inventados" },
    });
    assert.include(
      revisarLugares([...EN_ORDEN, conPolitica], contexto()),
      "La copia diaria: su plazo cita la política talento.dias_inventados, que no está sembrada en empleo.politica",
    );
  });

  it("RNF-PRI-06: la región de la base distinta de REGIONES_DE_LOS_DATOS es una falta, en los dos sentidos", () => {
    const enOtra = [lugar({ region: "us-east-1" }), ...EN_ORDEN.slice(1)];
    const faltas = revisarLugares(enOtra, contexto());
    assert.include(
      faltas,
      "La base de Talento: dice la región us-east-1, y los datos solo pueden vivir en sa-east-1 (REGIONES_DE_LOS_DATOS)",
    );
    assert.include(
      faltas,
      "ningún lugar dice la región sa-east-1, que REGIONES_DE_LOS_DATOS permite",
    );
  });

  it("RNF-PRI-06: un flujo con conexión a una base real que el inventario no nombra es una falta", () => {
    const faltas = revisarLugares(
      EN_ORDEN,
      contexto({
        flujos: ["aislamiento-talento.yml", "padron-sunat.yml"],
        flujosConBaseReal: ["aislamiento-talento.yml", "padron-sunat.yml"],
      }),
    );
    assert.deepStrictEqual(faltas, [
      ".github/workflows/padron-sunat.yml: se conecta a una base real y ningún lugar lo nombra",
    ]);
  });

  it("RNF-PRI-06: un lugar que nombra un flujo que no existe, o sin decir si ve datos personales, es una falta", () => {
    const sinDecir = lugar({
      lugar: "La carga del padrón",
      empresa: "GitHub",
      flujo: "padron-viejo.yml",
      region: undefined,
    });
    const faltas = revisarLugares([...EN_ORDEN, sinDecir], contexto());
    assert.include(faltas, "La carga del padrón: nombra el flujo padron-viejo.yml, que no existe");
    assert.include(
      faltas,
      "La carga del padrón: es un flujo y no dice si ve datos personales (ve_datos_personales)",
    );
  });

  it("RNF-PRI-06: el registro del servidor sin lugar en el inventario es una falta", () => {
    assert.deepStrictEqual(revisarLugares(EN_ORDEN.slice(0, 2), contexto()), [
      `${REGISTRO_DEL_SERVIDOR}: el servidor escribe ahí su registro, que guarda Supabase, y ningún lugar lo nombra`,
    ]);
  });

  it("RNF-PRI-06: una empresa de un lugar que no está en destinatarios.json, y una de la lista sin lugar, son faltas", () => {
    const deOtra = lugar({
      lugar: "El buzón del equipo",
      empresa: "Zoho",
      encendido: false,
      condicion: "Cuando se abra.",
      region: undefined,
    });
    const faltas = revisarLugares(
      [...EN_ORDEN, deOtra],
      contexto({ empresas: ["Supabase", "GitHub", "Resend"] }),
    );
    assert.include(
      faltas,
      "El buzón del equipo: nombra a Zoho, que no está en arquitectura/consultas/destinatarios.json",
    );
    assert.include(
      faltas,
      "Resend: está en arquitectura/consultas/destinatarios.json y ningún lugar del inventario la nombra",
    );
  });

  it("RNF-PRI-06: un lugar encendido cuya empresa la lista no nombra es una falta", () => {
    const encendido = lugar({ lugar: "El buzón del equipo", empresa: "Zoho", region: undefined });
    assert.include(
      revisarLugares([...EN_ORDEN, encendido], contexto()),
      "El buzón del equipo: está encendido y su empresa, Zoho, no está en arquitectura/consultas/destinatarios.json",
    );
  });

  // Sin las llaves de GitHub alrededor (${{ … }}): lo que cuenta es el nombre del secreto.
  it("RNF-PRI-06: un flujo se conecta a una base real si lee un secreto de conexión, aunque su nombre se arme en la corrida", () => {
    const flujos = [
      { nombre: "a.yml", texto: "env:\n  X: secrets.TALENTO_MIGRAR_CONEXION\n" },
      { nombre: "b.yml", texto: "env:\n  X: secrets.BASE_DE_DATOS_URL_PADRON\n" },
      { nombre: "c.yml", texto: "env:\n  X: secrets[matrix.secreto]\n" },
      {
        nombre: "d.yml",
        texto:
          "env:\n  X: postgresql://postgres:clave@localhost:5432/postgres\n  Y: secrets.SUPABASE_ACCESS_TOKEN\n",
      },
    ];
    assert.deepStrictEqual(flujosConBaseReal(flujos), ["a.yml", "b.yml", "c.yml"]);
  });
});

describe("RNF-PRI-06: los lugares del inventario real", () => {
  let politicas: string[] = [];
  beforeAll(async () => {
    const db = await baseMigrada("talento-comunidad");
    try {
      politicas = await politicasSembradas(async (sql) => (await db.query(sql)).rows as never[]);
    } finally {
      await db.close();
    }
  }, 300_000);

  it("RNF-PRI-06: cada lugar está completo, cruzado con destinatarios.json, la región y los flujos", async () => {
    const raiz = new URL("../", import.meta.url);
    const carpeta = new URL(".github/workflows/", raiz);
    const flujos = readdirSync(carpeta)
      .filter((n) => n.endsWith(".yml"))
      .map((nombre) => ({ nombre, texto: readFileSync(new URL(nombre, carpeta), "utf8") }));
    const destinatarios = JSON.parse(
      readFileSync(new URL("arquitectura/consultas/destinatarios.json", raiz), "utf8"),
    ) as { destinatarios: { empresa: string }[] };
    const { lugares } = await leerInventario();
    const faltas = revisarLugares(lugares as Lugar[], {
      empresas: destinatarios.destinatarios.map((d) => d.empresa),
      regiones: REGIONES_DE_LOS_DATOS,
      politicas,
      flujos: flujos.map((f) => f.nombre),
      flujosConBaseReal: flujosConBaseReal(flujos),
      existe: (ruta) => existsSync(new URL(ruta, raiz)),
    });
    assert.deepStrictEqual(faltas, []);
  });
});
