// El perfil a toques (RF-TAL-53, R45): las listas de cada país, sus topes, lo
// que no llega no se toca, lo retirado, el distrito, «Puedo empezar ya» y la
// copia que recibe el negocio, con las puertas de empleo como las llama el
// servidor. XA y XB son países de ensayo con otras listas y otros topes.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import {
  avisoVisible,
  consentimiento,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  leer,
  negocioNuevo,
  opcionDe,
  PERFIL_COMPLETO,
  postularComo,
  sembrarListasDelPerfil,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarListasDelPerfil(db);
  t = await equipo(db);
});
afterAll(async () => {
  await db?.close();
});

type Datos = Record<string, unknown>;
type MiPerfil = Datos & { version: number };

const GUARDAR = "select empleo.guardar_perfil($1, $2::jsonb, $3)";
const TRABAJO = { oficio: "panaderia", negocio: "panaderia", tiempo: "de_1_a_3" };
const LO_ELEGIDO: Datos = {
  pais: "XA",
  distritoCodigo: "XA-0001",
  estudios: "secundaria_completa",
  aniosDeExperiencia: "de_1_a_3",
  trabajosAnteriores: [TRABAJO],
  horarios: ["madrugadas", "mananas"],
  jornadas: ["por_horas"],
  distritosDondePuede: ["XA-0002", "XA-0001"],
  sabeHacer: ["masas_y_horno", "atender_clientes"],
  puedeEmpezarYa: true,
};

const miPerfil = (cuenta: string): Promise<MiPerfil | null> =>
  enPersona(
    db,
    cuenta,
    async () =>
      (await db.query<{ p: MiPerfil | null }>("select empleo.mi_perfil() as p")).rows[0]?.p ?? null,
  );

/** Guarda sobre la versión de ahora, como una página recién abierta. */
async function guardar(cuenta: string, datos: Datos): Promise<MiPerfil> {
  const version = (await miPerfil(cuenta))?.version ?? null;
  await enPersona(db, cuenta, () =>
    db.query(GUARDAR, [crypto.randomUUID(), JSON.stringify(datos), version]),
  );
  return (await miPerfil(cuenta)) as MiPerfil;
}

/** El error al guardar sobre la versión de ahora: su código y su detalle. */
async function rechazo(cuenta: string, datos: Datos): Promise<{ code: string; detail?: string }> {
  const version = (await miPerfil(cuenta))?.version ?? null;
  try {
    await enPersona(db, cuenta, () =>
      db.query(GUARDAR, [crypto.randomUUID(), JSON.stringify(datos), version]),
    );
  } catch (e) {
    const { code, detail } = e as { code: string; detail?: string };
    return { code, ...(detail ? { detail } : {}) };
  }
  return assert.fail(`se guardó ${JSON.stringify(datos)}`);
}

async function persona(datos: Datos = {}): Promise<string> {
  const cuenta = await cuentaDePrueba(db);
  await guardar(cuenta, { ...PERFIL_COMPLETO, ...datos });
  return cuenta;
}

async function copiaDe(id: string): Promise<Datos> {
  const r = await db.query<{ copia: Datos }>("select copia from empleo.postulacion where id = $1", [
    id,
  ]);
  return r.rows[0]?.copia as Datos;
}

describe("RF-TAL-53: las listas de cada país", () => {
  it("RF-TAL-53: un país da sus opciones activas, en su orden, y los topes que rigen; uno sin listas, ninguna", async () => {
    const listas = async (pais: string) =>
      enTransaccion(db, async () => {
        await comoRol(db, "coddvisor_app");
        const r = await db.query<{
          l: { topes: Datos; opciones: { lista: string; codigo: string; nombre: string }[] };
        }>("select empleo.listas_del_perfil($1) as l", [pais]);
        return r.rows[0]?.l;
      });
    const xa = await listas("XA");
    assert.deepStrictEqual(
      xa?.opciones.filter((o) => o.lista === "estudios"),
      [
        { lista: "estudios", codigo: "primaria", nombre: "Primaria" },
        { lista: "estudios", codigo: "secundaria_completa", nombre: "Secundaria completa" },
      ],
    );
    assert.deepStrictEqual(xa?.topes, {
      oficios: 5,
      trabajosAnteriores: 3,
      distritos: 5,
      diasDeEmpezarYa: 14,
    });
    const xb = await listas("XB");
    assert.strictEqual(xb?.topes.oficios, 2);
    assert.lengthOf(xb?.opciones ?? [], 2);
    assert.deepStrictEqual((await listas("XC"))?.opciones, []);
  });

  it("RF-TAL-53: la aplicación no escribe las listas, y nadie las borra", async () => {
    for (const tabla of ["opcion_de_perfil", "requisito", "requisito_de_oficio"]) {
      const app = await enTransaccion(db, async () => {
        await comoRol(db, "coddvisor_app");
        return codigoDeError(db, `update empleo.${tabla} set estado = 'inactivo'`);
      });
      assert.strictEqual(app, "42501", tabla);
      const borrar = await enTransaccion(db, () =>
        codigoDeError(db, `delete from empleo.${tabla}`),
      );
      assert.isNotNull(borrar, tabla);
    }
  });
});

describe("RF-TAL-53: guardar lo que se elige", () => {
  it("RF-TAL-53: lo elegido sigue igual al volver, con el nombre de sus distritos", async () => {
    const p = await miPerfil(await persona(LO_ELEGIDO));
    const { distritosDondePuede: _d, ...resto } = LO_ELEGIDO;
    for (const [campo, valor] of Object.entries(resto))
      assert.deepStrictEqual(p?.[campo], valor, campo);
    assert.strictEqual(p?.distrito, "Distrito 1, Lima");
    assert.deepStrictEqual(p?.distritosDondePuede, [
      { codigo: "XA-0002", nombre: "Distrito 2, Lima" },
      { codigo: "XA-0001", nombre: "Distrito 1, Lima" },
    ]);
    assert.deepStrictEqual(p?.retiradas, []);
  });

  it("RF-TAL-53: lo que no llega no se toca: una página de antes guarda y no borra nada de lo nuevo", async () => {
    const cuenta = await persona(LO_ELEGIDO);
    const antes = await miPerfil(cuenta);
    // Lo que manda la web de hoy: sus siete campos, con el distrito escrito.
    const despues = await guardar(cuenta, {
      ...PERFIL_COMPLETO,
      distrito: "Distrito 1, Lima",
      celular: "911222333",
    });
    assert.deepStrictEqual(
      { ...despues, version: 0 },
      { ...antes, celular: "911222333", version: 0 },
    );
  });

  it("RF-TAL-53: un campo vacío se quita, y los demás siguen", async () => {
    const cuenta = await persona(LO_ELEGIDO);
    const p = await guardar(cuenta, {
      estudios: null,
      trabajosAnteriores: [],
      horarios: [],
      sabeHacer: null,
      puedeEmpezarYa: false,
      experiencia: null,
    });
    assert.isNull(p.estudios);
    assert.deepStrictEqual(p.trabajosAnteriores, []);
    assert.deepStrictEqual(p.horarios, []);
    assert.deepStrictEqual(p.sabeHacer, []);
    assert.isFalse(p.puedeEmpezarYa);
    assert.isNull(p.experiencia);
    assert.strictEqual(p.aniosDeExperiencia, "de_1_a_3");
    assert.strictEqual(p.nombre, PERFIL_COMPLETO.nombre);
  });

  it("RF-TAL-53: lo que no está en su lista se rechaza entero", async () => {
    const cuenta = await persona({ pais: "XA" });
    const antes = await miPerfil(cuenta);
    for (const datos of [
      { estudios: "doctorado" },
      { estudios: "oficio_antiguo" },
      { aniosDeExperiencia: "de_9" },
      { horarios: ["mananas", "siempre"] },
      { horarios: ["mananas", "mananas"] },
      { horarios: "mananas" },
      { jornadas: [1] },
      { sabeHacer: ["conocer_la_carta"] },
      { sabeHacer: ["conocer_los_productos"] },
      { distritosDondePuede: ["XA-9999"] },
      { distritoCodigo: "XA-9999" },
      { trabajosAnteriores: [{ ...TRABAJO, negocio: "banco" }] },
      { trabajosAnteriores: [{ ...TRABAJO, tiempo: "siglos" }] },
      { trabajosAnteriores: [{ ...TRABAJO, oficio: "astronauta" }] },
      { trabajosAnteriores: [{ ...TRABAJO, nombreDelNegocio: "Panadería de Rosa" }] },
      { trabajosAnteriores: [{ oficio: "panaderia" }] },
      { trabajosAnteriores: ["panaderia"] },
      { trabajosAnteriores: "panaderia" },
      { oficios: ["astronauta"] },
      { pais: "XB", horarios: ["madrugadas"] },
    ] as Datos[])
      assert.strictEqual(
        (await rechazo(cuenta, { celular: "900000000", ...datos })).code,
        "22023",
        JSON.stringify(datos),
      );
    assert.deepStrictEqual(await miPerfil(cuenta), antes);
  });

  it("RF-TAL-53: lo que se elige de una lista lleva su país, y al cambiar de país lo del otro no queda", async () => {
    const cuenta = await persona();
    assert.strictEqual((await rechazo(cuenta, { estudios: "primaria" })).code, "22023");
    // Vaciar no pide país: así se escribe el distrito a mano cuando la lista no bajó.
    const aMano = await guardar(cuenta, {
      distrito: "Donde mi tía",
      distritoCodigo: null,
      estudios: null,
      horarios: [],
      trabajosAnteriores: [],
    });
    assert.strictEqual(aMano.distrito, "Donde mi tía");
    await guardar(cuenta, LO_ELEGIDO);
    const p = await guardar(cuenta, { pais: "XB", estudios: "nivel_basico" });
    assert.strictEqual(p.estudios, "nivel_basico");
    assert.isNull(p.distritoCodigo);
    assert.strictEqual(p.distrito, "Distrito 1, Lima");
    assert.deepStrictEqual(p.trabajosAnteriores, []);
    assert.deepStrictEqual(p.sabeHacer, []);
  });
});

describe("RF-TAL-53: los topes", () => {
  it("RF-TAL-53: pasarse de un tope se rechaza y dice cuál es el máximo", async () => {
    const cuenta = await persona({ pais: "XA" });
    assert.deepStrictEqual(
      await rechazo(cuenta, {
        oficios: ["tienda", "cocina", "mesas", "caja", "reparto", "almacen"],
      }),
      { code: "CV390", detail: "oficios,5" },
    );
    assert.deepStrictEqual(await rechazo(cuenta, { trabajosAnteriores: Array(4).fill(TRABAJO) }), {
      code: "CV390",
      detail: "trabajosAnteriores,3",
    });
    assert.deepStrictEqual(
      await rechazo(cuenta, {
        distritosDondePuede: [1, 2, 3, 4, 5, 6].map((n) => `XA-000${n}`),
      }),
      { code: "CV390", detail: "distritos,5" },
    );
    // En su tope justo, sí; y otro país tiene los suyos.
    await guardar(cuenta, {
      oficios: ["tienda", "cocina", "mesas", "caja", "reparto"],
      trabajosAnteriores: Array(3).fill(TRABAJO),
    });
    assert.deepStrictEqual(
      await rechazo(cuenta, { pais: "XB", oficios: ["tienda", "cocina", "almacen"] }),
      {
        code: "CV390",
        detail: "oficios,2",
      },
    );
  });

  it("RF-TAL-53: quien ya tenía 7 oficios cambia su celular, puede quitar y no puede sumar", async () => {
    const siete = ["tienda", "cocina", "mesas", "caja", "reparto", "almacen", "limpieza"];
    const cuenta = await persona({ pais: "XA" });
    await db.query("update empleo.perfil_postulante set oficios = $2 where cuenta_id = $1", [
      cuenta,
      siete,
    ]);
    const p = await guardar(cuenta, { ...PERFIL_COMPLETO, celular: "911222333", oficios: siete });
    assert.deepStrictEqual(p.oficios, siete);
    assert.strictEqual(p.celular, "911222333");
    assert.strictEqual((await rechazo(cuenta, { oficios: [...siete, "ventas"] })).code, "CV390");
    const seis = siete.slice(0, 6);
    assert.deepStrictEqual((await guardar(cuenta, { oficios: seis })).oficios, seis);
    // Cambiar uno por otro también es sumar.
    assert.strictEqual(
      (await rechazo(cuenta, { oficios: [...seis.slice(0, 5), "ventas"] })).code,
      "CV390",
    );
    await guardar(cuenta, { oficios: [...seis.slice(0, 4), "ventas"] });
  });

  it("RF-TAL-53: con más trabajos que el tope, los que ya tenía quedan y otro no entra", async () => {
    const cuenta = await persona({ pais: "XA" });
    const otro = { ...TRABAJO, negocio: "bodega" };
    const cinco = [TRABAJO, TRABAJO, otro, TRABAJO, otro];
    await db.query(
      "update empleo.perfil_postulante set trabajos_anteriores = $2::jsonb where cuenta_id = $1",
      [cuenta, JSON.stringify(cinco)],
    );
    await guardar(cuenta, { trabajosAnteriores: cinco });
    await guardar(cuenta, { trabajosAnteriores: cinco.slice(0, 4) });
    // Cambiar uno por otro que ya tenía, también: decía dos en bodega y ahora diría tres.
    assert.strictEqual(
      (await rechazo(cuenta, { trabajosAnteriores: [otro, otro, otro, TRABAJO] })).code,
      "CV390",
    );
    // Uno repetido más también es sumar: ya son cuatro.
    assert.strictEqual((await rechazo(cuenta, { trabajosAnteriores: cinco })).code, "CV390");
  });
});

describe("RF-TAL-53: lo que Coddvisor retira de una lista", () => {
  it("RF-TAL-53: quien lo tenía lo sigue viendo con su nombre y guarda lo demás; nadie más lo marca", async () => {
    const cuenta = await persona(LO_ELEGIDO);
    const nuevo = await persona({ pais: "XA" });
    await db.exec(`
      insert into empleo.opcion_de_perfil (pais_codigo, lista, codigo, nombre, orden) values ('XA', 'horario', 'siesta', 'A la siesta', 9);
      insert into empleo.requisito (pais_codigo, codigo, nombre, deja_fuera, grupos, es_de_todo_oficio, orden)
        values ('XA', 'usar_fax', 'Usar el fax', 'no lo usó', '{suma}', true, 9)`);
    const suyo = { horarios: ["mananas", "siesta"], sabeHacer: ["usar_fax"] };
    await guardar(cuenta, suyo);
    await db.exec(`
      update empleo.opcion_de_perfil set estado = 'inactivo' where codigo = 'siesta';
      update empleo.requisito set estado = 'inactivo' where codigo = 'usar_fax'`);
    const p = await guardar(cuenta, { ...suyo, celular: "911222333" });
    assert.deepStrictEqual(p.horarios, suyo.horarios);
    assert.deepStrictEqual(p.retiradas, [
      { lista: "horario", codigo: "siesta", nombre: "A la siesta" },
      { lista: "sabe_hacer", codigo: "usar_fax", nombre: "Usar el fax" },
    ]);
    assert.strictEqual((await rechazo(nuevo, { horarios: ["siesta"] })).code, "22023");
    assert.strictEqual((await rechazo(nuevo, { sabeHacer: ["usar_fax"] })).code, "22023");
    // Un tipo de negocio retirado sigue en el trabajo que lo tenía, y en ninguno nuevo.
    await db.exec(
      "insert into empleo.opcion_de_perfil (pais_codigo, lista, codigo, nombre, orden) values ('XA', 'tipo_de_negocio', 'cabina', 'Cabina', 9)",
    );
    const deCabina = { ...TRABAJO, negocio: "cabina" };
    await guardar(cuenta, { trabajosAnteriores: [deCabina] });
    await db.exec("update empleo.opcion_de_perfil set estado = 'inactivo' where codigo = 'cabina'");
    await guardar(cuenta, { trabajosAnteriores: [deCabina, TRABAJO] });
    assert.strictEqual(
      (await rechazo(cuenta, { trabajosAnteriores: [deCabina, { ...deCabina, oficio: "tienda" }] }))
        .code,
      "22023",
    );
    // Lo quitó: ya no lo puede volver a marcar.
    await guardar(cuenta, { horarios: ["mananas"] });
    assert.strictEqual((await rechazo(cuenta, { horarios: suyo.horarios })).code, "22023");
  });
});

describe("RF-TAL-53 y RF-TAL-32: el distrito donde vive", () => {
  it("RF-TAL-32: con un código manda el nombre de la lista; escrito a mano, queda el texto y sin código", async () => {
    const cuenta = await persona({ pais: "XA", distrito: "sjl", distritoCodigo: "XA-0003" });
    let p = await miPerfil(cuenta);
    assert.strictEqual(p?.distrito, "Distrito 3, Lima");
    p = await guardar(cuenta, { distrito: "Donde mi tía", distritoCodigo: null });
    assert.strictEqual(p.distrito, "Donde mi tía");
    assert.isNull(p.distritoCodigo);
    // Una página de antes, que no conoce el código, cambia el texto: el código de antes ya no vale.
    await guardar(cuenta, { distritoCodigo: "XA-0003" });
    p = await guardar(cuenta, { distrito: "Otro lugar" });
    assert.isNull(p.distritoCodigo);
    // Y quitar el distrito quita los dos.
    await guardar(cuenta, { distritoCodigo: "XA-0003" });
    p = await guardar(cuenta, { distrito: "" });
    assert.isNull(p.distrito);
    assert.isNull(p.distritoCodigo);
  });

  it("RF-TAL-32: un distrito que sale de la lista no le impide guardar a quien vive ahí", async () => {
    const cuenta = await persona({
      pais: "XA",
      distritoCodigo: "XA-0007",
      distritosDondePuede: ["XA-0007"],
    });
    await db.exec(
      "update nucleo.division_territorial set estado = 'inactivo' where pais_codigo = 'XA' and codigo = 'XA-0007'",
    );
    const p = await guardar(cuenta, {
      celular: "911222333",
      distritoCodigo: "XA-0007",
      distritosDondePuede: ["XA-0007"],
    });
    assert.strictEqual(p.distrito, "Distrito 7, Lima");
    assert.strictEqual(
      (await rechazo(await persona({ pais: "XA" }), { distritoCodigo: "XA-0007" })).code,
      "22023",
    );
  });

  it("RF-TAL-53: con solo los cuatro datos de siempre, y el distrito escrito a mano, se postula", async () => {
    const cuenta = await cuentaDePrueba(db);
    const { nombre, fechaNacimiento, celular } = PERFIL_COMPLETO;
    await guardar(cuenta, { nombre, fechaNacimiento, celular, distrito: "Donde mi tía" });
    const id = await postularComo(db, cuenta, await avisoVisible(db, await negocioNuevo(db), t));
    assert.strictEqual((await copiaDe(id)).distrito, "Donde mi tía");
  });
});

describe("RF-TAL-53: «Puedo empezar ya» se apaga solo", () => {
  it("RF-TAL-53: la base no acepta un tope ni un plazo absurdo", async () => {
    for (const [clave, valor] of [
      ["talento.dias_de_empezar_ya", 366],
      ["talento.oficios_del_perfil", 11],
      ["talento.distritos_del_perfil", 0],
    ] as const)
      assert.strictEqual(
        await enTransaccion(db, () =>
          codigoDeError(
            db,
            "insert into empleo.politica (id, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), $1, '2026-12-02', $2, 'prueba')",
            [clave, valor],
          ),
        ),
        "23514",
        clave,
      );
  });

  const envejecer = (cuenta: string, dias: number) =>
    db.query(
      "update empleo.perfil_postulante set puede_empezar_desde = now() - make_interval(days => $2) where cuenta_id = $1",
      [cuenta, dias],
    );
  const desde = async (cuenta: string) =>
    (
      await db.query<{ d: string }>(
        "select puede_empezar_desde::text as d from empleo.perfil_postulante where cuenta_id = $1",
        [cuenta],
      )
    ).rows[0]?.d;

  it("RF-TAL-53: guardar otra cosa no renueva el plazo; vencido, ya no lo dice, y se puede volver a marcar", async () => {
    const cuenta = await persona({ puedeEmpezarYa: true });
    await envejecer(cuenta, 13);
    const marcado = await desde(cuenta);
    assert.isTrue(
      (await guardar(cuenta, { celular: "911222333", puedeEmpezarYa: true })).puedeEmpezarYa,
    );
    assert.strictEqual(await desde(cuenta), marcado);
    await envejecer(cuenta, 14);
    assert.isFalse((await miPerfil(cuenta))?.puedeEmpezarYa);
    assert.isTrue((await guardar(cuenta, { puedeEmpezarYa: true })).puedeEmpezarYa);
  });
});

describe("RF-TAL-10 y RF-TAL-53: la copia que recibe el negocio", () => {
  it("RF-TAL-10: con la versión 1 del consentimiento no viaja nada de lo nuevo", async () => {
    // Rige la 2: se vuelve a la 1 mientras dura la prueba.
    const poner = (estado: string) =>
      db.query("update empleo.consentimiento_version set estado = $1 where numero > 1", [estado]);
    await poner("inactivo");
    try {
      assert.strictEqual(await consentimiento(db), 1);
      const id = await postularComo(
        db,
        await persona(LO_ELEGIDO),
        await avisoVisible(db, await negocioNuevo(db), t),
      );
      assert.sameMembers(Object.keys(await copiaDe(id)), [
        "nombre",
        "distrito",
        "oficios",
        "experiencia",
        "presentacion",
      ]);
    } finally {
      await poner("activo");
    }
  });

  it("RF-TAL-08, RF-TAL-10: rige la versión 2, que lo dice, y viaja el nombre de lo elegido, sin correo, celular ni nacimiento", async () => {
    const numero = await consentimiento(db);
    assert.strictEqual(numero, 2);
    {
      const g = await negocioNuevo(db);
      const aviso = await avisoVisible(db, g, t);
      const cuenta = await persona(LO_ELEGIDO);
      const id = await postularComo(db, cuenta, aviso);
      const copia = {
        nombre: PERFIL_COMPLETO.nombre,
        distrito: "Distrito 1, Lima",
        oficios: PERFIL_COMPLETO.oficios,
        experiencia: PERFIL_COMPLETO.experiencia,
        presentacion: PERFIL_COMPLETO.presentacion,
        estudios: "Secundaria completa",
        aniosDeExperiencia: "De 1 a 3 años",
        trabajosAnteriores: [
          { oficio: "panaderia", negocio: "Panadería", tiempo: "De 1 a 3 años" },
        ],
        horarios: ["Mañanas", "Madrugadas"],
        jornadas: ["Por horas"],
        distritosDondePuede: ["Distrito 2, Lima", "Distrito 1, Lima"],
        sabeHacer: ["Atender a los clientes", "Preparar masas y hornear"],
        puedeEmpezarYa: true,
      };
      assert.deepStrictEqual(await copiaDe(id), copia);
      // Ni la persona ni una lista que cambia después tocan lo enviado.
      await guardar(cuenta, { horarios: ["mananas"], estudios: null, puedeEmpezarYa: false });
      assert.deepStrictEqual(await copiaDe(id), copia);
      const vista = await enNegocio(db, g, async () => (await leer(db, [id]))[0]?.copia);
      assert.deepStrictEqual(vista, copia);
      const version = await db.query<{ v: number }>(
        "select consentimiento_version as v from empleo.postulacion where id = $1",
        [id],
      );
      assert.strictEqual(version.rows[0]?.v, numero);

      // Lo que no llenó no se menciona, y «Puedo empezar ya» vencido tampoco.
      const poco = await persona({ pais: "XA", horarios: [], sabeHacer: [], puedeEmpezarYa: true });
      await db.query(
        "update empleo.perfil_postulante set puede_empezar_desde = now() - interval '15 days' where cuenta_id = $1",
        [poco],
      );
      const corta = await copiaDe(await postularComo(db, poco, aviso));
      assert.sameMembers(Object.keys(corta), [
        "nombre",
        "distrito",
        "oficios",
        "experiencia",
        "presentacion",
      ]);

      // Sin experiencia, sus trabajos anteriores no viajan, ni lo que escribió antes de ellos. Sigue en su
      // perfil: si cambia su respuesta, vuelve a viajar.
      const sin = await persona({ ...LO_ELEGIDO, aniosDeExperiencia: "sin_experiencia" });
      const suya = await copiaDe(await postularComo(db, sin, aviso));
      assert.notProperty(suya, "trabajosAnteriores");
      assert.strictEqual(suya.aniosDeExperiencia, "Sin experiencia");
      assert.isNull(suya.experiencia);
      assert.strictEqual((await miPerfil(sin))?.experiencia, PERFIL_COMPLETO.experiencia);
      await guardar(sin, { pais: "XA", aniosDeExperiencia: "de_1_a_3" });
      const otroAviso = await avisoVisible(db, await negocioNuevo(db), t);
      assert.strictEqual(
        (await copiaDe(await postularComo(db, sin, otroAviso))).experiencia,
        PERFIL_COMPLETO.experiencia,
      );

      // Quien manda la versión de antes recibe que cambió, con la vigente.
      const { opcion, version: v } = await opcionDe(db, otroAviso);
      const tarde = await persona();
      assert.strictEqual(
        await enPersona(db, tarde, () =>
          codigoDeError(db, "select empleo.postular($1, $2, $3, $4)", [
            crypto.randomUUID(),
            opcion,
            v,
            1,
          ]),
        ),
        "CV062",
      );
    }
  });
});

describe("RF-TAL-16: olvidar a la persona", () => {
  it("RF-TAL-16: no queda nada de lo que eligió", async () => {
    const cuenta = await persona(LO_ELEGIDO);
    const id = (
      await db.query<{ id: string }>(
        "select id from empleo.perfil_postulante where cuenta_id = $1",
        [cuenta],
      )
    ).rows[0]?.id;
    await db.query("select empleo.olvidar_persona_de($1, true)", [cuenta]);
    const fila = (
      await db.query<{ f: Datos }>(
        "select to_jsonb(p) as f from empleo.perfil_postulante p where id = $1",
        [id],
      )
    ).rows[0]?.f as Datos;
    const conAlgo = Object.keys(fila).filter((c) => fila[c] !== null);
    assert.sameMembers(conAlgo, [
      "id",
      "creado_en",
      "actualizado_en",
      "version",
      "estado",
      "olvidado_en",
    ]);
  });
});
