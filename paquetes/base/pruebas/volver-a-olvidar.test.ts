// R21 de Talento, solicitud 4 (RF-TAL-16, RNF-PRO-05): una copia de la base
// devuelve lo que se borró después de tomarla. Aquí se toma una copia, se olvida
// y se quita acceso en la base viva, se carga la copia en otra y se le pasa la
// lista de afuera.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { duenoDe } from "../destinos.ts";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import { cambiosDe, enElAviso, guardar, resolverElQueEspera } from "./ficha.ts";
import { comoEsta as enLaLista, guardarEnMiGente, NOMBRE, preguntar } from "./mi-gente.ts";
import {
  comoElFlujo,
  comoQuedo,
  conSuNucleo,
  copiar,
  DEL_FLUJO,
  type Entrada,
  entrada,
  idDelDia,
  listaDe,
  NADA,
  NINGUNO,
  pendientesDe,
  rechazoDe,
  restaurar,
  todoLoGuardado,
  type Ultimas,
  ultimasDe,
  volverAOlvidar,
} from "./restaurar.ts";
import { conPlan, dosNegocios, invitarConEnlace, sesionConSegundoPaso } from "./salida.ts";
import {
  aceptar,
  avisoVisible,
  bloquear,
  type Caso,
  casoPendiente,
  direccionVerificada,
  type Equipo,
  enDias,
  enEquipo,
  enNegocio,
  enPersona,
  entrevista,
  equipo,
  guardarPerfil,
  integrante,
  type Negocio,
  negocioNuevo,
  PERFIL_COMPLETO,
  personaConPerfil,
  postulacionCon,
  postularComo,
  proponer,
  reportado,
  responder,
  resumen,
  retirarAviso,
  retirarse,
  sembrarTalento,
  sesionConGoogle,
  volverAPublicar,
} from "./talento.ts";

let viva: PGlite;
let t: Equipo;
/** Las bases cargadas de una copia. Cada bloque cierra las suyas: todas abiertas a la vez agotan la memoria. */
const cargadas: PGlite[] = [];
const cargar = async (copia: Blob): Promise<PGlite> => {
  const db = await restaurar(copia);
  cargadas.push(db);
  return db;
};
const cerrarLasCopias = async () => {
  for (const db of cargadas.splice(0)) await db.close();
};
beforeAll(async () => {
  viva = await baseMigrada();
  await sembrarTalento(viva);
  t = await equipo(viva);
});
afterAll(async () => {
  await viva.close();
});

const olvidar = (db: PGlite, cuenta: string) =>
  enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));

/** El código con que falla, o null si no falla. */
const codigoDe = (fn: () => Promise<unknown>): Promise<string | null> =>
  fn().then(
    () => null,
    (e: { code?: string }) => e.code ?? "sin código",
  );

/** Lo que queda de una persona en la base. */
const loDe = async (db: PGlite, c: { cuenta: string; id?: string }) =>
  (
    await db.query<Record<string, unknown>>(
      `select (select estado || '|' || (correo like 'olvidado:%') from control.cuenta where id = $1) as cuenta,
              (select count(*)::int from empleo.perfil_postulante where cuenta_id = $1) as perfiles,
              (select count(*)::int from empleo.operacion_de_persona where cuenta_id = $1) as operaciones,
              (select situacion || '|' || (copia is null and celular_enviado is null and cuenta_id is null)
                 from empleo.postulacion where id = $2) as postulacion`,
      [c.cuenta, c.id ?? null],
    )
  ).rows[0];
const OLVIDADA = { cuenta: "eliminado|true", perfiles: 0, operaciones: 0 };

const anotado = async (db: PGlite, huella: string) =>
  (
    await db.query<{ id: string; tipo: string; dia: string }>(
      "select id, tipo, ((olvidado_en at time zone 'UTC')::date)::text as dia from control.olvido where resumen = $1",
      [huella],
    )
  ).rows;

describe("RF-TAL-16: volver a olvidar a las personas después de restaurar una copia", () => {
  afterAll(cerrarLasCopias);

  let copia: Blob;
  let lista: Entrada[];
  let b: Caso;
  let deAntes: string;
  let integranteOlvidada: string;
  let nueva: string;
  beforeAll(async () => {
    b = await postulacionCon(viva, t);
    deAntes = await personaConPerfil(viva);
    await olvidar(viva, deAntes);
    const g = await negocioNuevo(viva);
    integranteOlvidada = await integrante(viva, g, "vendedor");
    await enPersona(viva, integranteOlvidada, () =>
      viva.query("select empleo.guardar_perfil(gen_random_uuid(), $1::jsonb, null)", [
        JSON.stringify(PERFIL_COMPLETO),
      ]),
    );
    copia = await copiar(viva);
    nueva = await personaConPerfil(viva);
    for (const cuenta of [b.cuenta, integranteOlvidada, nueva]) await olvidar(viva, cuenta);
    // El día de lo que la copia no tenía no es hoy: así se ve de dónde sale.
    lista = (await listaDe(viva)).map((e) =>
      e.huella === resumen(deAntes) ? e : { ...e, dia: "2026-12-01" },
    );
  });

  it("RF-TAL-16: una persona olvidada después de la copia queda olvidada otra vez", async () => {
    const db = await cargar(copia);
    assert.include(await loDe(db, b), { cuenta: "activo|false", perfiles: 1 });
    await volverAOlvidar(db, lista);
    assert.deepStrictEqual(await loDe(db, b), { ...OLVIDADA, postulacion: "olvidada|true" });
    // Quien es integrante de un negocio conserva su cuenta, y pierde lo de Talento.
    assert.include(await loDe(db, { cuenta: integranteOlvidada }), {
      cuenta: "activo|false",
      perfiles: 0,
      operaciones: 0,
    });
  });

  it("RF-TAL-16: cuenta cuántas olvidó, cuántas ya estaban y cuántas no existían, y repetir no cambia nada", async () => {
    const db = await cargar(copia);
    assert.deepStrictEqual(await volverAOlvidar(db, lista), {
      cuenta: { ...NADA, aplicadas: 2, ya_estaban: 1, no_existian: 1 },
    });
    const antes = await todoLoGuardado(db);
    assert.deepStrictEqual(await volverAOlvidar(db, lista), {
      cuenta: { ...NADA, ya_estaban: 4 },
    });
    assert.deepStrictEqual(await todoLoGuardado(db), antes);
  });

  it("RF-TAL-16: toda entrada que la copia no tenía queda anotada con su mismo id y el día de la lista", async () => {
    const db = await cargar(copia);
    // A una ya olvidada la copia puede no tenerla en su lista: el reloj que
    // vence los perfiles olvida sin anotar.
    const sinAnotar = await cuentaDePrueba(db);
    await db.query("select empleo.olvidar_persona_de($1, false)", [sinAnotar]);
    const suya = await entrada(db, "cuenta", sinAnotar, null, "2026-11-30");
    const [antes] = await anotado(db, resumen(deAntes));
    assert.deepStrictEqual(await volverAOlvidar(db, [...lista, suya]), {
      cuenta: { ...NADA, aplicadas: 2, ya_estaban: 2, no_existian: 1 },
    });
    assert.deepStrictEqual(await anotado(db, suya.huella), [
      { id: suya.id, tipo: "cuenta", dia: "2026-11-30" },
    ]);
    for (const cuenta of [b.cuenta, integranteOlvidada, nueva]) {
      const e = lista.find((x) => x.huella === resumen(cuenta));
      assert.deepStrictEqual(
        await anotado(db, resumen(cuenta)),
        [{ id: e?.id as string, tipo: "cuenta", dia: "2026-12-01" }],
        cuenta,
      );
    }
    // La que la copia ya tenía sigue con su día.
    assert.deepStrictEqual(await anotado(db, resumen(deAntes)), antes ? [antes] : []);
  });

  it("RF-TAL-16: el orden de la lista no importa, ni que una huella venga dos veces", async () => {
    const db = await cargar(copia);
    const e = lista.find((x) => x.huella === resumen(b.cuenta)) as Entrada;
    const otraVez = await entrada(db, "cuenta", b.cuenta);
    assert.deepStrictEqual(await volverAOlvidar(db, [otraVez, ...lista.toReversed()]), {
      cuenta: { ...NADA, aplicadas: 2, ya_estaban: 2, no_existian: 1 },
    });
    assert.strictEqual((await anotado(db, resumen(b.cuenta)))[0]?.id, e.id);
  });

  it("RF-TAL-16: una lista vacía no hace nada", async () => {
    const db = await cargar(copia);
    const antes = await todoLoGuardado(db);
    assert.deepStrictEqual(await volverAOlvidar(db, []), {});
    assert.deepStrictEqual(await todoLoGuardado(db), antes);
  });

  it("RF-TAL-16: una lista con una entrada mal formada se rechaza entera y no olvida a nadie", async () => {
    const db = await cargar(copia);
    const antes = await todoLoGuardado(db);
    const [buena] = lista;
    const con = (cambio: Record<string, unknown>) => [...lista, { ...buena, ...cambio }];
    const sin = (clave: keyof Entrada) => {
      const { [clave]: _, ...resto } = buena as Entrada;
      return [...lista, resto];
    };
    const malas: Record<string, unknown> = {
      "sin id": sin("id"),
      "con un id que no es un id": con({ id: "1" }),
      "con un id que no dice cuándo se anotó": con({ id: crypto.randomUUID() }),
      "sin tipo": sin("tipo"),
      "con un tipo que no existe": con({ tipo: "negocio" }),
      "sin huella": sin("huella"),
      "con una huella corta": con({ huella: "a".repeat(63) }),
      "con una huella que no es una huella": con({ huella: "Z".repeat(64) }),
      "sin día": sin("dia"),
      "con un día que no es fecha": con({ dia: "2026-02-30" }),
      "con un día con hora": con({ dia: "2026-12-01T10:00:00Z" }),
      "con un día que es un número": con({ dia: 20261201 }),
      "un olvido que dice cómo quedó": con({ como_quedo: "de_baja" }),
      "con el mismo id dos veces": con({ huella: resumen("otra") }),
      "una entrada que no es una entrada": [...lista, "cuenta"],
      "algo que no es una lista": { lista },
      nada: null,
    };
    for (const [cual, mala] of Object.entries(malas))
      assert.strictEqual(await rechazoDe(db, mala), "CV420", cual);
    assert.deepStrictEqual(await todoLoGuardado(db), antes);
  });

  it("RF-TAL-16: una entrada que la copia tiene con otros datos se rechaza: lo anotado no cambia", async () => {
    const db = await cargar(copia);
    const antes = await todoLoGuardado(db);
    const suya = lista.find((x) => x.huella === resumen(deAntes)) as Entrada;
    const otras = lista.filter((x) => x !== suya);
    assert.strictEqual(
      await rechazoDe(db, [...otras, { ...suya, huella: resumen("otra") }]),
      "CV420",
    );
    assert.deepStrictEqual(await todoLoGuardado(db), antes);
  });

  it("RF-TAL-16: a una persona del equipo con su rol vigente en la copia se le cierra el rol y se la olvida", async () => {
    const delEquipo = await equipo(viva);
    const porEmpezar = await cuentaDePrueba(viva);
    await viva.query(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'revisor', now() + interval '30 days', 'talento', 'piso')",
      [porEmpezar],
    );
    const db = await cargar(await copiar(viva));
    const suyas = [
      await entrada(db, "cuenta", delEquipo.cuenta),
      await entrada(db, "cuenta", porEmpezar),
    ];
    assert.deepStrictEqual(await volverAOlvidar(db, suyas), { cuenta: { ...NADA, aplicadas: 2 } });
    for (const cuenta of [delEquipo.cuenta, porEmpezar]) {
      assert.include(await loDe(db, { cuenta }), OLVIDADA);
      const vigentes = await db.query(
        "select 1 from control.equipo_coddvisor where cuenta_id = $1 and estado = 'activo' and (vigente_hasta is null or vigente_hasta > now())",
        [cuenta],
      );
      assert.lengthOf(vigentes.rows, 0, "su rol sigue vigente");
    }
    // El rol de otra persona del equipo sigue igual.
    const otra = await db.query(
      "select 1 from control.equipo_coddvisor where cuenta_id = $1 and estado = 'activo' and vigente_hasta is null",
      [t.cuenta],
    );
    assert.lengthOf(otra.rows, 1);
  });
});

describe("RF-TAL-16: volver a olvidar los locales después de restaurar una copia", () => {
  afterAll(cerrarLasCopias);

  const olvidarLocales = (db: PGlite, g: Negocio) =>
    enNegocio(db, g, () => db.query("select identidad.olvidar_locales(gen_random_uuid())"));
  const locales = async (db: PGlite, g: Negocio) =>
    (
      await db.query<{ v: string }>(
        "select concat_ws('|', nombre, direccion, distrito, estado, olvidado_en is not null) as v from nucleo.establecimiento where tenant_id = $1",
        [g.negocio],
      )
    ).rows.map((f) => f.v);

  it("RF-TAL-16: un local olvidado después de la copia, con varios avisos abiertos y una cita pendiente, vuelve a quedar vacío, con sus avisos cerrados y su cita cancelada", async () => {
    // Uno que ya estaba olvidado en la copia, uno que nadie olvida y uno que la
    // copia no conoce.
    const deAntes = await negocioNuevo(viva);
    await olvidar(viva, deAntes.cuenta);
    await olvidarLocales(viva, deAntes);
    const sigue = await negocioNuevo(viva);
    const p = await postulacionCon(viva, t);
    await direccionVerificada(viva, p.g, t);
    const cita = await enNegocio(viva, p.g, () =>
      proponer(viva, p.id, enDias(1), "10:00", undefined, "en_local"),
    );
    const otroAviso = await avisoVisible(viva, p.g, t);
    const copia = await copiar(viva);
    const antes = await listaDe(viva);
    const nuevo = await negocioNuevo(viva);
    for (const g of [p.g, nuevo]) {
      await olvidar(viva, g.cuenta);
      await olvidarLocales(viva, g);
    }
    const db = await cargar(copia);
    assert.notInclude((await locales(db, p.g))[0], "eliminado");

    const lista = await listaDe(viva);
    const dice = await volverAOlvidar(db, lista);
    assert.deepStrictEqual(dice.local, {
      ...NADA,
      aplicadas: 1,
      ya_estaban: 1,
      no_existian: 1,
    });
    // La dueña no tenía nada suyo en Talento: su cuenta sigue, y ya estaba.
    assert.include(dice.cuenta, { aplicadas: 0, no_existian: 1 });
    assert.deepStrictEqual(await locales(db, p.g), ["eliminado|t"]);
    assert.notInclude((await locales(db, sigue))[0], "eliminado");
    const { rows } = await db.query(
      `select (select situacion from empleo.aviso where id = $1) as aviso,
              (select situacion from empleo.aviso where id = $4) as otro,
              (select situacion || '|' || lado_que_cancelo from empleo.entrevista where id = $2) as cita,
              (select situacion from empleo.postulacion where id = $3) as postulacion`,
      [p.aviso, cita, p.id, otroAviso],
    );
    assert.deepStrictEqual(rows, [
      {
        aviso: "cerrado",
        otro: "cerrado",
        cita: "cancelada|negocio",
        postulacion: "me_interesa",
      },
    ]);
    // Anotado con el id y el día de la lista, una sola vez.
    assert.deepStrictEqual(await listaDe(db), lista);
    assert.isAbove(lista.length, antes.length);

    const quedo = await todoLoGuardado(db);
    assert.deepStrictEqual((await volverAOlvidar(db, lista)).local, { ...NADA, ya_estaban: 3 });
    assert.deepStrictEqual(await todoLoGuardado(db), quedo);
  });

  it("RF-TAL-54, RF-TAL-16: lo que el negocio escribió de sí mismo se vacía otra vez: su frase, también en su aviso, y el cambio que esperaba al equipo", async () => {
    const g = await negocioNuevo(viva);
    const aviso = await avisoVisible(viva, g, t);
    assert.isNull(await guardar(viva, g, { frase: "Atendemos a todo el barrio" }));
    await resolverElQueEspera(viva, g, t);
    assert.isNull(await guardar(viva, g, { frase: "Abrimos también los domingos" }));
    const copia = await copiar(viva);
    await olvidar(viva, g.cuenta);
    await olvidarLocales(viva, g);

    const db = await cargar(copia);
    const lo = async (en: PGlite) => ({
      ficha: (
        await en.query("select frase from empleo.ficha_del_negocio where tenant_id = $1", [
          g.negocio,
        ])
      ).rows,
      aviso: (await enElAviso(en, aviso)).frase,
      cambios: (await cambiosDe(en, g)).map((c) => `${c.situacion}|${c.frase}`),
    });
    assert.deepStrictEqual(await lo(db), {
      ficha: [{ frase: "Atendemos a todo el barrio" }],
      aviso: "Atendemos a todo el barrio",
      cambios: ["aprobado|Atendemos a todo el barrio", "pendiente|Abrimos también los domingos"],
    });
    await volverAOlvidar(db, await listaDe(viva));
    assert.deepStrictEqual(await lo(db), {
      ficha: [{ frase: null }],
      aviso: null,
      cambios: ["aprobado|null", "cancelado|null"],
    });
    assert.deepStrictEqual(await lo(db), await lo(viva));
  });
});

describe("RF-TAL-16: volver a quitar los accesos después de restaurar una copia", () => {
  afterAll(cerrarLasCopias);

  /** Un negocio con una integrante que publica y revisa, y su membresía. */
  async function conIntegrante() {
    const g = await negocioNuevo(viva);
    await conPlan(viva, g);
    const cuenta = await integrante(viva, g, "encargado");
    return { g, cuenta, m: await membresiaDe(g, cuenta) };
  }
  const membresiaDe = async (g: Negocio, cuenta: string) =>
    (
      await viva.query<{ id: string }>(
        "select id from identidad.membresia where tenant_id = $1 and cuenta_id = $2",
        [g.negocio, cuenta],
      )
    ).rows[0]?.id as string;
  /** El dueño cambia la situación o el rol de esa persona por su puerta. */
  const suDueno = async (x: { g: Negocio; m: string }, hacia: string) => {
    const sesion = await sesionConSegundoPaso(viva, x.g.cuenta);
    const [que, valores] =
      hacia === "otro_rol"
        ? ["cambiar_rol(gen_random_uuid(), $1, $2, m.version, 'vendedor', $3::uuid)", [x.g.local]]
        : ["cambiar_situacion(gen_random_uuid(), $1, $2, m.version, $3)", [hacia]];
    await enNegocio(viva, x.g, () =>
      viva.query(`select identidad.${que} from identidad.membresia m where m.id = $2`, [
        sesion,
        x.m,
        ...(valores as string[]),
      ]),
    );
  };
  const lugarDe = async (cuenta: string) =>
    (
      await viva.query<{ id: string }>(
        "select id from control.equipo_coddvisor where cuenta_id = $1",
        [cuenta],
      )
    ).rows[0]?.id as string;
  const cerrarLugar = (db: PGlite, id: string) =>
    db.query("update control.equipo_coddvisor set vigente_hasta = now() where id = $1", [id]);
  const conCita = async () => {
    const p = await postulacionCon(viva, t);
    const cita = await enNegocio(viva, p.g, () => proponer(viva, p.id, enDias(1)));
    await enPersona(viva, p.cuenta, () => aceptar(viva, cita));
    return { ...p, cita };
  };

  /** Cómo está una integrante: su situación y cuántos roles activos tiene. */
  const comoEsta = async (db: PGlite, m: string) =>
    (
      await db.query<{ v: string }>(
        `select m.situacion || ' ' || (select count(*) from identidad.asignacion a where a.membresia_id = m.id and a.estado = 'activo') as v
           from identidad.membresia m where m.id = $1`,
        [m],
      )
    ).rows[0]?.v;
  /** Lo que el portero le contesta a esa cuenta en ese negocio, y si puede revisar postulantes. */
  const entra = (db: PGlite, x: { g: Negocio; cuenta: string }) =>
    enNegocio(
      db,
      x.g,
      async () =>
        (
          await db.query<{ v: boolean }>(
            "select identidad.tiene_permiso('talento.revisar_postulantes', $1) as v",
            [x.g.local],
          )
        ).rows[0]?.v,
      x.cuenta,
    ).catch(() => "no abre");
  const anotadas = async (db: PGlite, fila: string) =>
    (
      await db.query<Entrada>(
        "select id, tipo, resumen as huella, como_quedo, fecha_de_retiro::text as dia from control.acceso_retirado where resumen = $1 order by id",
        [resumen(fila)],
      )
    ).rows;

  type Integrante = Awaited<ReturnType<typeof conIntegrante>>;
  type Cita = Awaited<ReturnType<typeof conCita>>;
  let baja: Integrante & { invitacion: string };
  let suspendida: Integrante;
  let otroRol: Integrante;
  let vuelta: Integrante;
  let nueva: Integrante;
  let lugar: string;
  let olvidadaDelEquipo: Equipo;
  let retirada: Caso;
  let citas: Record<"persona" | "negocio" | "coddvisor", Cita>;
  let bloqueada: Cita & { segunda: string };
  /** Estaban en Mi gente en la copia, una sin responder, y salieron después. */
  let salieron: (Caso & { gente: string })[];
  let copia: Blob;
  let lista: Entrada[];
  let db: PGlite;
  let dice: Awaited<ReturnType<typeof volverAOlvidar>>;
  /** Cuántas entradas de cada tipo tenía ya la copia, también las que dejaron los casos de arriba. */
  const deLaCopiaPorTipo = new Map<string, number>();
  beforeAll(async () => {
    const conInvitacion = await conIntegrante();
    const { id: invitacion } = await invitarConEnlace(
      viva,
      conInvitacion.g,
      `pendiente-${crypto.randomUUID()}@example.com`,
    );
    await viva.query("update identidad.invitacion set invito_membresia_id = $2 where id = $1", [
      invitacion,
      conInvitacion.m,
    ]);
    baja = { ...conInvitacion, invitacion };
    suspendida = await conIntegrante();
    otroRol = await conIntegrante();
    // Dada de baja y vuelta a invitar, las dos cosas antes de la copia.
    const g = await negocioNuevo(viva);
    await conPlan(viva, g);
    const correo = `vuelve-${crypto.randomUUID()}@example.com`;
    const cuenta = await cuentaDePrueba(viva, correo);
    const entrar = async () => {
      const { token } = await invitarConEnlace(viva, g, correo);
      await enPersona(viva, cuenta, () =>
        viva.query("select identidad.aceptar_invitacion($1, $2)", [g.negocio, resumen(token)]),
      );
    };
    await entrar();
    vuelta = { g, cuenta, m: await membresiaDe(g, cuenta) };
    await suDueno(vuelta, "de_baja");
    await entrar();
    lugar = await lugarDe((await equipo(viva)).cuenta);
    olvidadaDelEquipo = await equipo(viva);
    retirada = await postulacionCon(viva, t);
    await enNegocio(viva, retirada.g, () =>
      viva.query("select empleo.escribir_mensaje_del_negocio(gen_random_uuid(), $1, 'Hola')", [
        retirada.id,
      ]),
    );
    citas = { persona: await conCita(), negocio: await conCita(), coddvisor: await conCita() };
    bloqueada = { ...(await conCita()), segunda: "" };
    await direccionVerificada(viva, citas.coddvisor.g, t);
    const [acepto, sinResponder] = [
      await postulacionCon(viva, t, "para_la_proxima"),
      await postulacionCon(viva, t, "para_la_proxima"),
    ];
    salieron = [
      { ...acepto, gente: await guardarEnMiGente(viva, acepto) },
      { ...sinResponder, gente: await preguntar(viva, sinResponder) },
    ];
    copia = await copiar(viva);

    // Lo que pasa después de la copia.
    for (const x of salieron)
      await conSuNucleo(viva, "empleo.sacar_de_mi_gente_a($1, $2)", [x.cuenta, x.gente]);
    await suDueno(baja, "de_baja");
    await suDueno(suspendida, "suspendida");
    await suDueno(otroRol, "otro_rol");
    nueva = await conIntegrante();
    await suDueno(nueva, "de_baja");
    await cerrarLugar(viva, lugar);
    await cerrarLugar(viva, await lugarDe(olvidadaDelEquipo.cuenta));
    await olvidar(viva, olvidadaDelEquipo.cuenta);
    await retirarse(viva, retirada.cuenta, retirada.id);
    const { version } = await entrevista(viva, citas.persona.cita);
    await enPersona(viva, citas.persona.cuenta, () =>
      viva.query("select empleo.cancelar_mi_entrevista(gen_random_uuid(), $1, $2)", [
        citas.persona.cita,
        version,
      ]),
    );
    await enNegocio(viva, citas.negocio.g, () =>
      responder(viva, citas.negocio.id, "esta_vez_no", "otra_persona"),
    );
    await retirarAviso(viva, t, citas.coddvisor.aviso);
    await direccionVerificada(viva, citas.coddvisor.g, t, citas.coddvisor.g.local, false);
    // La bloquea desde una postulación que la copia no tiene.
    bloqueada.segunda = await postularComo(
      viva,
      bloqueada.cuenta,
      await avisoVisible(viva, bloqueada.g, t),
    );
    await bloquear(viva, bloqueada.cuenta, bloqueada.segunda);

    const deLaCopia = await cargar(copia);
    const suyas = await listaDe(deLaCopia);
    const tenia = new Set(suyas.map((e) => e.id));
    for (const e of suyas) deLaCopiaPorTipo.set(e.tipo, (deLaCopiaPorTipo.get(e.tipo) ?? 0) + 1);
    // El día de lo que la copia no tenía no es hoy: así se ve de dónde sale.
    lista = (await listaDe(viva)).map((e) => (tenia.has(e.id) ? e : { ...e, dia: "2026-12-20" }));
    // La baja anota «sin_rol» y después «de_baja» en la misma transacción. Si las dos
    // caen en el mismo milisegundo, el azar del id decide cuál va primero, y con
    // «de_baja» antes la otra ya estaba. Aquí van como se anotaron, para poder contar.
    const deLaBaja = (como: string) => {
      const suya = lista.find((e) => e.huella === resumen(baja.m) && e.como_quedo === como);
      assert.isDefined(suya, `la baja anota ${como}`);
      return suya as Entrada;
    };
    const [sinRol, deBaja] = [deLaBaja("sin_rol"), deLaBaja("de_baja")];
    if (sinRol.id > deBaja.id) [sinRol.id, deBaja.id] = [deBaja.id, sinRol.id];
    // Al dueño principal nadie le quita el acceso: solo una lista equivocada.
    lista.push(
      await entrada(
        viva,
        "membresia",
        await membresiaDe(suspendida.g, suspendida.g.cuenta),
        "de_baja",
      ),
    );
    db = await cargar(copia);
    dice = await volverAOlvidar(db, lista);
  }, 180_000);

  it("RF-TAL-16: una integrante dada de baja queda de baja, sin roles ni invitaciones pendientes, y ya no entra", async () => {
    assert.isTrue(await entra(await cargar(copia), baja), "en la copia entraba");
    assert.strictEqual(await comoEsta(db, baja.m), "de_baja 0");
    assert.strictEqual(await entra(db, baja), "no abre");
    const { rows } = await db.query(
      "select situacion, correo from identidad.invitacion where id = $1",
      [baja.invitacion],
    );
    assert.deepStrictEqual(rows, [{ situacion: "cancelada", correo: null }]);
  });

  it("RF-TAL-16: una suspendida queda suspendida; quien cambió de rol, sin rol: el nuevo se perdió con la copia", async () => {
    assert.strictEqual(await comoEsta(db, suspendida.m), "suspendida 1");
    assert.strictEqual(await entra(db, suspendida), "no abre");
    assert.strictEqual(await comoEsta(db, otroRol.m), "activa 0");
    assert.isFalse(await entra(db, otroRol));
  });

  it("RF-TAL-16: una dada de baja y vuelta a invitar antes de la copia sigue activa: la copia ya tiene su entrada", async () => {
    assert.strictEqual(await comoEsta(db, vuelta.m), "activa 1");
    assert.notStrictEqual(await entra(db, vuelta), "no abre");
  });

  it("RF-TAL-16: un lugar del equipo cerrado queda cerrado, también si una migración lo cerró antes en la copia", async () => {
    const vigente =
      "select estado = 'activo' and (vigente_hasta is null or vigente_hasta > now()) as v from control.equipo_coddvisor where id = $1";
    assert.deepStrictEqual((await db.query(vigente, [lugar])).rows, [{ v: false }]);
    // La migración que se vuelve a correr al restaurar deja su propia entrada.
    const conMigracion = await cargar(copia);
    await cerrarLugar(conMigracion, lugar);
    await volverAOlvidar(conMigracion, lista);
    assert.deepStrictEqual((await conMigracion.query(vigente, [lugar])).rows, [{ v: false }]);
    assert.lengthOf(await anotadas(conMigracion, lugar), 2);
  });

  it("RF-TAL-16: una persona del equipo cuyo rol se cerró y que después se olvidó se vuelve a olvidar (sin CV072)", async () => {
    assert.include(await loDe(db, { cuenta: olvidadaDelEquipo.cuenta }), OLVIDADA);
  });

  it("RF-TAL-16: una postulación retirada queda como en la base viva, con la copia, el celular y la conversación vacíos", async () => {
    const quedo = await comoQuedo(db, retirada.id);
    assert.deepStrictEqual(quedo, await comoQuedo(viva, retirada.id));
    assert.deepInclude(quedo as object, {
      postulacion: ["retirada", true, true, true, "activo"],
      mensajes: [["negocio", true, true, "eliminado"]],
    });
  });

  it("RF-TAL-14, RF-TAL-16: una entrevista cancelada queda cancelada, por el mismo lado", async () => {
    for (const [lado, c] of Object.entries(citas))
      assert.include(await entrevista(db, c.cita), {
        situacion: "cancelada",
        lado_que_cancelo: lado,
      });
    // Cancelar no retira la postulación.
    const { rows } = await db.query("select situacion from empleo.postulacion where id = $1", [
      citas.persona.id,
    ]);
    assert.deepStrictEqual(rows, [{ situacion: "me_interesa" }]);
  });

  it("RF-TAL-13, RF-TAL-16: un bloqueo se vuelve a poner, aunque la copia no tenga la postulación desde la que se bloqueó", async () => {
    const { rows } = await db.query(
      "select postulacion_id from empleo.bloqueo where cuenta_id = $1 and negocio_id = $2 and estado = 'activo'",
      [bloqueada.cuenta, bloqueada.g.negocio],
    );
    assert.deepStrictEqual(rows, [{ postulacion_id: bloqueada.id }]);
    assert.include(await entrevista(db, bloqueada.cita), {
      situacion: "cancelada",
      lado_que_cancelo: "persona",
    });
  });

  it("RF-TAL-64, RF-TAL-16: quien salió de Mi gente sigue fuera, sin su nombre", async () => {
    const antes = await cargar(copia);
    assert.deepInclude(await enLaLista(antes, salieron[0]?.gente as string), {
      situacion: "guardada",
      nombre: NOMBRE,
    });
    for (const x of salieron)
      assert.deepInclude(await enLaLista(db, x.gente), { situacion: "fuera", nombre: null });
  });

  it("RF-NEG-04, RF-TAL-16: al dueño principal no lo toca, y lo cuenta aparte", async () => {
    assert.strictEqual(await entra(db, { g: suspendida.g, cuenta: suspendida.g.cuenta }), true);
    assert.strictEqual(dice.membresia?.del_principal, 1);
  });

  it("RF-TAL-16: cuenta cuántos aplicó de cada tipo, cuántos ya estaban y cuántos no existían", async () => {
    // Sin rol las dos que perdieron el suyo, de baja una y suspendida otra. No
    // existían las dos entradas de quien entró después de la copia.
    const yaEstaban = (tipo: string) => ({ ...NADA, ya_estaban: deLaCopiaPorTipo.get(tipo) ?? 0 });
    assert.strictEqual(deLaCopiaPorTipo.get("membresia"), 2, "las de quien volvió");
    // Una baja anota dos entradas en el mismo instante, y su id solo dice el
    // milisegundo: si la baja va primero, ya le archivó el rol a la otra.
    const [primera] = lista
      .filter((e) => e.huella === resumen(baja.m))
      .toSorted((x, y) => (x.id < y.id ? -1 : 1));
    const yaArchivado = primera?.como_quedo === "de_baja" ? 1 : 0;
    assert.deepStrictEqual(dice.membresia, {
      ...NADA,
      ya_estaban: 2 + yaArchivado,
      aplicadas: 4 - yaArchivado,
      no_existian: 2,
      del_principal: 1,
    });
    assert.deepStrictEqual(dice.equipo, { ...yaEstaban("equipo"), aplicadas: 2 });
    assert.deepStrictEqual(dice.postulacion, { ...yaEstaban("postulacion"), aplicadas: 1 });
    assert.deepStrictEqual(dice.entrevista, { ...yaEstaban("entrevista"), aplicadas: 4 });
    assert.deepStrictEqual(dice.bloqueo, { ...yaEstaban("bloqueo"), aplicadas: 1, no_existian: 1 });
    assert.deepStrictEqual(dice.aviso, { ...yaEstaban("aviso"), aplicadas: 1 });
    assert.deepStrictEqual(dice.direccion, { ...yaEstaban("direccion"), aplicadas: 1 });
    assert.deepStrictEqual(dice.mi_gente, { ...yaEstaban("mi_gente"), aplicadas: 2 });
  });

  it("RF-TAL-16: cada entrada queda anotada con su mismo id y el día de la lista, aplicada o no, y ninguna dos veces", async () => {
    assert.deepStrictEqual(
      await listaDe(db),
      lista.toSorted((x, y) => (x.id < y.id ? -1 : 1)),
    );
  });

  it("RF-TAL-16: después de aplicarla no queda nada pendiente, y antes sí, sin nada perdido ni viejo", async () => {
    assert.deepStrictEqual(await pendientesDe(db, lista), {});
    const antes = await cargar(copia);
    const falta = await pendientesDe(antes, lista, await ultimasDe(antes));
    assert.sameMembers(Object.keys(falta), [
      "cuenta",
      "membresia",
      "equipo",
      "postulacion",
      "entrevista",
      "bloqueo",
      "aviso",
      "direccion",
      "mi_gente",
    ]);
    for (const n of Object.values(falta)) assert.include(n, { perdidas: 0, viejas: 0 });
    // Quien se dio de baja y volvió a entrar, sin restaurar nada, no está pendiente.
    assert.strictEqual(await comoEsta(viva, vuelta.m), "activa 1");
    assert.deepStrictEqual(await pendientesDe(viva, await listaDe(viva)), {});
  });

  it("RF-TAL-16: repetir no cambia nada", async () => {
    const quedo = await todoLoGuardado(db);
    const otraVez = await volverAOlvidar(db, lista);
    for (const n of Object.values(otraVez))
      assert.deepStrictEqual(n, { ...NADA, ya_estaban: n.ya_estaban });
    assert.deepStrictEqual(await todoLoGuardado(db), quedo);
  });

  it("RF-TAL-16: por partes, en el orden en que la aplica, todo queda como con la lista entera", async () => {
    // Cada entrada toma candados hasta el final de su llamada, y la tabla de
    // candados tiene un tope: una lista larga se aplica por partes. La parte más
    // chica es la más exigente: ninguna entrada llega con las de su operación.
    const TIPOS =
      "entrevista postulacion bloqueo aviso direccion mi_gente membresia equipo cuenta local".split(
        " ",
      );
    const porPartes = await cargar(copia);
    const ultimas = await ultimasDe(porPartes);
    const ordenada = lista.toSorted(
      (x, y) => TIPOS.indexOf(x.tipo) - TIPOS.indexOf(y.tipo) || (x.id < y.id ? -1 : 1),
    );
    for (const e of ordenada) await volverAOlvidar(porPartes, [e]);
    assert.deepStrictEqual(await pendientesDe(porPartes, lista, ultimas), {});
    for (const m of [baja.m, suspendida.m, otroRol.m, vuelta.m])
      assert.strictEqual(await comoEsta(porPartes, m), await comoEsta(db, m));
    for (const p of [retirada, ...Object.values(citas), bloqueada])
      assert.deepStrictEqual(await comoQuedo(porPartes, p.id), await comoQuedo(db, p.id));
    const loDelEquipo = async (b: PGlite) =>
      (
        await b.query(
          `select a.situacion, a.motivo_del_equipo, p.situacion as cara,
                  (select array_agg(r.situacion order by r.id) from control.revision_del_equipo r where r.aviso_id = a.id) as casos,
                  (select array_agg(d.fuente || ' ' || d.esta_verificada order by d.id) from control.direccion_verificada d where d.establecimiento_id = a.establecimiento_id) as marcas
             from empleo.aviso a join empleo.aviso_publicado p on p.id = a.id where a.id = $1`,
          [citas.coddvisor.aviso],
        )
      ).rows;
    assert.deepStrictEqual(await loDelEquipo(porPartes), await loDelEquipo(db));
    assert.deepInclude((await loDelEquipo(db))[0] as object, {
      cara: "cerrado",
      marcas: ["equipo true", "al_restaurar false"],
    });
    // Una baja archiva también los roles, y lo que esa parte anotó de más es solo eso.
    const pedidas = new Set(lista.map((e) => e.id));
    for (const e of (await listaDe(porPartes)).filter((x) => !pedidas.has(x.id)))
      assert.strictEqual(`${e.tipo} ${e.como_quedo}`, "membresia sin_rol");
  });

  it("RF-TAL-16: lo que ya no da ese acceso en la copia no cambia, y una entrada con su forma equivocada se rechaza", async () => {
    // Una postulación ya olvidada, una entrevista que se hizo y una suspendida que ya está de baja.
    const [hecha, olvidada] = [await conCita(), await postulacionCon(viva, t)];
    await viva.query("update empleo.entrevista set situacion = 'realizada' where id = $1", [
      hecha.cita,
    ]);
    await olvidar(viva, olvidada.cuenta);
    const otra = await cargar(await copiar(viva));
    const suelta = async (tipo: string, fila: string, como: string) =>
      Object.values(await volverAOlvidar(otra, [await entrada(otra, tipo, fila, como)]))[0];
    const yaEstaba = { ...NADA, ya_estaban: 1 };
    assert.deepStrictEqual(await suelta("postulacion", olvidada.id, "retirada"), yaEstaba);
    assert.deepStrictEqual(await suelta("bloqueo", olvidada.id, "bloqueado"), yaEstaba);
    assert.deepStrictEqual(
      await suelta("entrevista", hecha.cita, "cancelada_por_persona"),
      yaEstaba,
    );
    assert.deepStrictEqual(await suelta("membresia", baja.m, "suspendida"), yaEstaba);

    // La lista acepta para cada tipo lo mismo que su tabla.
    const formas = [
      null,
      "suspendida",
      "de_baja",
      "sin_rol",
      "cerrado",
      "retirada",
      "cancelada_por_persona",
      "cancelada_por_negocio",
      "cancelada_por_coddvisor",
      "bloqueado",
      "retirado",
      "revocada",
      "fuera",
    ];
    const tipos = "membresia equipo postulacion entrevista bloqueo aviso direccion mi_gente".split(
      " ",
    );
    const aceptadas = new Set<string>();
    for (const tipo of tipos)
      for (const como of formas) {
        const e = await entrada(otra, tipo, crypto.randomUUID(), como);
        const laTabla = await enTransaccion(otra, () =>
          codigoDeError(
            otra,
            "insert into control.acceso_retirado (id, tipo, resumen, como_quedo, fecha_de_retiro) values ($1, $2, $3, $4, $5)",
            [e.id, tipo, e.huella, como, e.dia],
          ),
        );
        assert.strictEqual(
          (await rechazoDe(otra, [e])) === null,
          laTabla === null,
          `${tipo} ${como}`,
        );
        if (laTabla === null) aceptadas.add(tipo);
      }
    assert.sameMembers([...aceptadas], tipos, "un tipo no acepta ninguna forma");
    // Lo anotado no cambia, tampoco de tipo.
    const [suya] = (await listaDe(otra)).filter((e) => e.tipo === "membresia") as [Entrada];
    for (const cambio of [{ como_quedo: "sin_rol" }, { dia: "2026-01-01" }, { tipo: "cuenta" }]) {
      const e = { ...suya, ...cambio, ...("tipo" in cambio ? { como_quedo: null } : {}) };
      if (e.como_quedo === suya.como_quedo && e.dia === suya.dia && e.tipo === suya.tipo) continue;
      assert.strictEqual(await rechazoDe(otra, [e]), "CV420", JSON.stringify(cambio));
    }
  });
});

// Los casos de R21, solicitud 11: lo que el equipo quitó después de la copia, un
// aviso o una dirección. Las entradas se escriben a mano, una por fila, y en la
// base viva se hace lo mismo por las puertas, para comparar cómo queda.
describe("RF-TAL-16, RF-TAL-17: volver a retirar los avisos después de restaurar una copia", () => {
  afterAll(cerrarLasCopias);

  /** El equipo retiró el aviso: sus postulaciones ya no se abren. */
  const RETIRADO = "CV174";
  const AL_RESTAURAR = "retirado_al_restaurar";
  const op = () => crypto.randomUUID();
  const OPCIONES = JSON.stringify([
    { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
  ]);
  const rucDe = (db: PGlite, g: Negocio, situacion: string) =>
    enNegocio(db, g, () =>
      db.query(
        "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), $1, false, 'prueba', clock_timestamp())",
        [situacion],
      ),
    );
  /** El negocio guarda el aviso: uno nuevo, o el que se da, que queda en borrador. */
  const guardarAviso = async (db: PGlite, g: Negocio, aviso: string = op()): Promise<string> => {
    await enNegocio(db, g, () =>
      db.query(
        `select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Otro puesto', 'Tareas', false, $4::jsonb,
           (select a.version from empleo.aviso a where a.id = $2))`,
        [op(), aviso, g.local, OPCIONES],
      ),
    );
    return aviso;
  };
  /** El negocio publica el aviso desde como lo ve hoy. Devuelve cómo queda. */
  const publicar = (db: PGlite, g: Negocio, aviso: string) =>
    enNegocio(
      db,
      g,
      async () =>
        (
          await db.query<{ s: string }>(
            "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2)) as s",
            [op(), aviso],
          )
        ).rows[0]?.s,
    );
  const cerrarAviso = (db: PGlite, c: Pick<Caso, "g" | "aviso">, motivo: "termino" | "corregir") =>
    enNegocio(db, c.g, () =>
      db.query(
        "select empleo.cerrar_aviso($1, $2, $3, (select a.situacion from empleo.aviso a where a.id = $2))",
        [op(), c.aviso, motivo],
      ),
    );
  const resolver = (db: PGlite, caso: string, aprobar: boolean) =>
    enEquipo(db, t, () =>
      codigoDeError(db, "select empleo.resolver_revision($1, $2, $3)", [
        caso,
        aprobar,
        aprobar ? null : "no_es_un_trabajo",
      ]),
    );
  /** La persona reporta el aviso desde su postulación, esté como esté. */
  const reportarDesde = (db: PGlite, c: Caso) =>
    enPersona(db, c.cuenta, () =>
      db.query("select empleo.reportar_desde_postulacion($1, $2, 'pide_datos_sensibles')", [
        op(),
        c.id,
      ]),
    );

  /** El aviso y su cara pública, si la tiene. */
  const elAviso = async (db: PGlite, aviso: string) =>
    (
      await db.query<Record<string, unknown>>(
        `select a.situacion, a.motivo_del_equipo as motivo, p.situacion as cara,
                coalesce(p.corregir_hasta > clock_timestamp(), false) as plazo_por_venir
           from empleo.aviso a left join empleo.aviso_publicado p on p.id = a.id where a.id = $1`,
        [aviso],
      )
    ).rows[0];
  /** Los casos de un aviso, del primero al último: «entrada situación motivo quién versión anotada». */
  const casosDe = async (db: PGlite, aviso: string) =>
    (
      await db.query<{ v: string }>(
        `select concat_ws(' ', r.motivo_de_entrada, r.situacion, r.motivo_codigo,
                  case when r.resuelto_por is not null then 'con quién' end, 'v' || r.numero_de_version_retirada,
                  case when exists (select 1 from control.lectura_del_equipo l where l.revision_id = r.id and l.puerta = 'decision') then 'anotada' end) as v
           from control.revision_del_equipo r where r.aviso_id = $1 order by r.creado_en, r.id`,
        [aviso],
      )
    ).rows.map((f) => f.v);
  /** Lo que responde cada puerta con que el negocio lee, responde y escribe. */
  const puertasDelNegocio = (db: PGlite, c: Caso) =>
    enNegocio(db, c.g, async () => [
      await codigoDeError(db, "select * from empleo.leer_postulaciones($1, array[$2]::uuid[])", [
        op(),
        c.id,
      ]),
      await codigoDeError(db, "select empleo.responder($1, $2, 'para_la_proxima', null, 1)", [
        op(),
        c.id,
      ]),
      await codigoDeError(db, "select empleo.escribir_mensaje_del_negocio($1, $2, 'Hola')", [
        op(),
        c.id,
      ]),
      (await db.query("select id from empleo.postulaciones_del_aviso($1, null, 50)", [c.aviso]))
        .rows.length,
    ]);
  const deAviso = (db: PGlite, aviso: string) => entrada(db, "aviso", aviso, "retirado");
  /** Aplica solo esas entradas en una base recién cargada. */
  const conSolo = async (copia: Blob, ...lista: Entrada[]) => {
    const db = await cargar(copia);
    return { db, dice: (await volverAOlvidar(db, lista)).aviso };
  };

  /** Cómo puede estar en la copia un aviso con cara pública que el equipo retira después. */
  const SITUACIONES: Record<string, { antes: string; preparar: (c: Caso) => Promise<unknown> }> = {
    "a la vista": { antes: "publicado", preparar: async () => {} },
    pausado: { antes: "pausado", preparar: (c) => rucDe(viva, c.g, "no_habido") },
    vencido: {
      antes: "publicado",
      preparar: async (c) => {
        for (const tabla of ["aviso", "aviso_publicado"])
          await viva.query(
            `update empleo.${tabla} set publicado_en = now() - interval '31 days', vence_en = now() - interval '1 day' where id = $1`,
            [c.aviso],
          );
      },
    },
    cerrado: { antes: "cerrado", preparar: (c) => cerrarAviso(viva, c, "termino") },
    "en corrección": {
      antes: "borrador",
      preparar: async (c) => {
        await cerrarAviso(viva, c, "corregir");
        await guardarAviso(viva, c.g, c.aviso);
      },
    },
  };
  type Armado = Caso & { cita: string; reportado: boolean; antes: string; nombre: string };
  const armados: Armado[] = [];
  /** El primer aviso de un negocio nuevo, que espera al equipo. */
  let primero: { g: Negocio; aviso: string };
  /** Uno retirado que el negocio volvió a publicar: su vuelta espera al equipo. */
  let vuelta: Caso;
  /** Un borrador de un negocio ya aprobado. */
  let borrador: { g: Negocio; aviso: string };
  /** Uno retirado cuya vuelta aprobó el equipo: está a la vista con su versión nueva. */
  let volvio: Caso;
  /** Uno que en la copia ya estaba retirado. */
  let yaRetirado: Caso;
  let copia: Blob;
  let lista: Entrada[];
  let db: PGlite;
  let dice: Awaited<ReturnType<typeof volverAOlvidar>>;
  beforeAll(async () => {
    for (const [nombre, s] of Object.entries(SITUACIONES))
      for (const conReporte of [false, true]) {
        const p = await postulacionCon(viva, t);
        const cita = await enNegocio(viva, p.g, () => proponer(viva, p.id, enDias(1)));
        await enPersona(viva, p.cuenta, () => aceptar(viva, cita));
        if (conReporte) await reportado(viva, p.aviso);
        await s.preparar(p);
        armados.push({ ...p, cita, reportado: conReporte, antes: s.antes, nombre });
      }
    const nuevo = await negocioNuevo(viva);
    await rucDe(viva, nuevo, "activo_y_habido");
    primero = { g: nuevo, aviso: await guardarAviso(viva, nuevo) };
    assert.strictEqual(await publicar(viva, nuevo, primero.aviso), "en_revision");
    vuelta = await postulacionCon(viva, t);
    await retirarAviso(viva, t, vuelta.aviso);
    assert.strictEqual(await publicar(viva, vuelta.g, vuelta.aviso), "en_revision");
    const aprobado = await negocioNuevo(viva);
    // Con el plan gratis no le alcanzan las publicaciones del mes.
    await conPlan(viva, aprobado);
    await avisoVisible(viva, aprobado, t);
    borrador = { g: aprobado, aviso: await guardarAviso(viva, aprobado) };
    volvio = await postulacionCon(viva, t);
    await retirarAviso(viva, t, volvio.aviso);
    await volverAPublicar(viva, volvio.g, t, volvio.aviso);
    yaRetirado = await postulacionCon(viva, t);
    await retirarAviso(viva, t, yaRetirado.aviso);
    copia = await copiar(viva);

    lista = [];
    for (const a of armados) {
      if (!a.reportado) await reportarDesde(viva, a);
      assert.isNull(
        await resolver(viva, await casoPendiente(viva, a.aviso, "reporte"), false),
        a.nombre,
      );
      lista.push(await deAviso(viva, a.aviso));
    }
    db = await cargar(copia);
    dice = await volverAOlvidar(db, lista);
  }, 180_000);

  for (const [nombre, s] of Object.entries(SITUACIONES))
    it(`RF-TAL-17: ${nombre}, con un reporte pendiente y sin él: queda retirado, como por la puerta`, async () => {
      const deLaCopia = await cargar(copia);
      const suyos = armados.filter((a) => a.nombre === nombre);
      assert.lengthOf(suyos, 2);
      for (const a of suyos) {
        const enLaCopia = await elAviso(deLaCopia, a.aviso);
        assert.strictEqual(enLaCopia?.situacion, s.antes, "control: la situación en la copia");
        assert.strictEqual((await entrevista(deLaCopia, a.cita)).situacion, "aceptada", "control");
        assert.deepStrictEqual(await elAviso(db, a.aviso), {
          situacion: "rechazado",
          motivo: AL_RESTAURAR,
          cara: "cerrado",
          plazo_por_venir: false,
        });
        // Un solo caso de reporte, sin quién y sin una decisión anotada: nadie lo decidió otra vez.
        assert.deepStrictEqual(await casosDe(db, a.aviso), [
          "primer_aviso aprobada con quién anotada",
          `reporte retirada_por_el_equipo ${AL_RESTAURAR} v1`,
        ]);
        // El negocio no lee, no responde, no escribe y no lo ve en su lista.
        assert.deepStrictEqual(await puertasDelNegocio(db, a), [RETIRADO, RETIRADO, RETIRADO, 0]);
        assert.include(await entrevista(db, a.cita), {
          situacion: "cancelada",
          lado_que_cancelo: "coddvisor",
        });
        assert.deepStrictEqual(await comoQuedo(db, a.id), await comoQuedo(viva, a.id));
      }
    });

  it("RF-TAL-16: cuenta los que aplicó, y repetir no cambia nada", async () => {
    assert.deepStrictEqual(dice, { aviso: { ...NADA, aplicadas: armados.length } });
    const quedo = await todoLoGuardado(db);
    assert.deepStrictEqual(await volverAOlvidar(db, lista), {
      aviso: { ...NADA, ya_estaban: armados.length },
    });
    assert.deepStrictEqual(await todoLoGuardado(db), quedo);
  });

  it("RF-TAL-17: volver a publicarlo espera al equipo, y aprobada su vuelta sale otra vez", async () => {
    const otra = await cargar(copia);
    await volverAOlvidar(otra, lista);
    for (const nombre of Object.keys(SITUACIONES)) {
      const a = armados.find((x) => x.nombre === nombre) as Armado;
      if (nombre === "pausado") await rucDe(otra, a.g, "activo_y_habido");
      await volverAPublicar(otra, a.g, t, a.aviso);
      assert.include(
        await elAviso(otra, a.aviso),
        { situacion: "publicado", cara: "visible" },
        nombre,
      );
    }
  });

  it("RF-TAL-17: el primer aviso de un negocio nuevo que esperaba al equipo queda rechazado, y nadie lo puede aprobar", async () => {
    const { db: otra, dice: n } = await conSolo(copia, await deAviso(viva, primero.aviso));
    assert.deepStrictEqual(n, { ...NADA, aplicadas: 1 });
    assert.deepStrictEqual(await elAviso(otra, primero.aviso), {
      situacion: "rechazado",
      motivo: AL_RESTAURAR,
      cara: null,
      plazo_por_venir: false,
    });
    assert.deepStrictEqual(await casosDe(otra, primero.aviso), [
      `primer_aviso rechazada ${AL_RESTAURAR}`,
    ]);
    const caso = await casoPendiente(viva, primero.aviso, "primer_aviso");
    assert.strictEqual(await resolver(otra, caso, true), "CV054");
    // Al publicarlo otra vez espera al equipo, como todo primer aviso.
    assert.strictEqual(await publicar(otra, primero.g, primero.aviso), "en_revision");
  });

  it("RF-TAL-17: una vuelta que esperaba al equipo queda rechazada: cuenta una aplicada y ninguna que ya estaba", async () => {
    const { db: otra, dice: n } = await conSolo(copia, await deAviso(viva, vuelta.aviso));
    assert.deepStrictEqual(n, { ...NADA, aplicadas: 1 });
    assert.include(await elAviso(otra, vuelta.aviso), {
      situacion: "rechazado",
      motivo: AL_RESTAURAR,
      cara: "cerrado",
    });
    // No abre otro reporte: su versión ya estaba retirada.
    assert.deepStrictEqual(await casosDe(otra, vuelta.aviso), [
      "primer_aviso aprobada con quién anotada",
      "reporte retirada_por_el_equipo no_es_un_trabajo con quién v1 anotada",
      `aviso_retirado rechazada ${AL_RESTAURAR}`,
    ]);
    const caso = await casoPendiente(viva, vuelta.aviso, "aviso_retirado");
    assert.strictEqual(await resolver(otra, caso, true), "CV054");
    assert.strictEqual(await publicar(otra, vuelta.g, vuelta.aviso), "en_revision");
    assert.match((await casosDe(otra, vuelta.aviso)).at(-1) as string, /^aviso_retirado pendiente/);
  });

  it("RF-TAL-17: uno que esperaba al equipo y además tenía un reporte termina con los dos casos resueltos", async () => {
    // Por las puertas no se encontró cómo llegar aquí: se siembra como dueño.
    const c = await postulacionCon(viva, t);
    await reportado(viva, c.aviso);
    await cerrarAviso(viva, c, "termino");
    await viva.query("update empleo.aviso set situacion = 'en_revision' where id = $1", [c.aviso]);
    await viva.query(
      "insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada) values (nucleo.uuid_nuevo(), $1, $2, 'primer_aviso')",
      [c.g.negocio, c.aviso],
    );
    const { db: otra, dice: n } = await conSolo(await copiar(viva), await deAviso(viva, c.aviso));
    assert.deepStrictEqual(n, { ...NADA, aplicadas: 1 });
    assert.deepStrictEqual(await casosDe(otra, c.aviso), [
      "primer_aviso aprobada con quién anotada",
      `reporte retirada_por_el_equipo ${AL_RESTAURAR} v1`,
      `primer_aviso rechazada ${AL_RESTAURAR}`,
    ]);
  });

  it("RF-TAL-17: uno que volvió a la vista antes de la copia sigue ahí si la copia tiene su entrada, y se retira si el retiro es otro", async () => {
    const deAntes = await deAviso(viva, volvio.aviso);
    const conSuEntrada = await cargar(copia);
    await conSuEntrada.query(
      "insert into control.acceso_retirado (id, tipo, resumen, como_quedo, fecha_de_retiro) values ($1, $2, $3, $4, $5)",
      [deAntes.id, deAntes.tipo, deAntes.huella, deAntes.como_quedo, deAntes.dia],
    );
    assert.deepStrictEqual((await volverAOlvidar(conSuEntrada, [deAntes])).aviso, {
      ...NADA,
      ya_estaban: 1,
    });
    assert.include(await elAviso(conSuEntrada, volvio.aviso), { cara: "visible" });
    // Retirado otra vez después de la copia, en su versión nueva.
    const { db: otra, dice: n } = await conSolo(copia, await deAviso(viva, volvio.aviso));
    assert.deepStrictEqual(n, { ...NADA, aplicadas: 1 });
    assert.include(await elAviso(otra, volvio.aviso), { situacion: "rechazado", cara: "cerrado" });
    assert.strictEqual(
      (await casosDe(otra, volvio.aviso)).at(-1),
      `reporte retirada_por_el_equipo ${AL_RESTAURAR} v2`,
    );
  });

  it("RF-TAL-17: el núcleo no deja a nadie abierto, retire el aviso, rechace lo que esperaba o no haya nada que hacer", async () => {
    const otra = await cargar(copia);
    const alVista = armados[0] as Armado;
    for (const { g, aviso } of [alVista, primero]) {
      const e = await deAviso(viva, aviso);
      await otra.query(
        "insert into control.acceso_retirado (id, tipo, resumen, como_quedo, fecha_de_retiro) values ($1, $2, $3, $4, $5)",
        [e.id, e.tipo, e.huella, e.como_quedo, e.dia],
      );
      const retirar = () =>
        conSuNucleo<boolean>(otra, "empleo.retirar_aviso_de($1, $2, null, $3)", [
          g.negocio,
          aviso,
          AL_RESTAURAR,
        ]);
      assert.isTrue(await retirar());
      assert.isFalse(await retirar(), "ya estaba");
    }
  });

  it("RF-TAL-17: otro negocio que usa el id de un aviso ajeno no averigua si el equipo lo retiró", async () => {
    const ajeno = crypto.randomUUID(); // Se publicó y se retiró después de la copia.
    const { db: otra, dice: n } = await conSolo(copia, await deAviso(viva, ajeno));
    assert.deepStrictEqual(n, { ...NADA, no_existian: 1 });
    await guardarAviso(otra, borrador.g, ajeno);
    assert.strictEqual(await publicar(otra, borrador.g, ajeno), "publicado");
  });

  it("RF-TAL-16: uno que en la copia ya estaba retirado no cambia, y uno que la copia no conoce no existía", async () => {
    const antes = await cargar(copia);
    const { db: otra, dice: n } = await conSolo(
      copia,
      await deAviso(viva, yaRetirado.aviso),
      await deAviso(viva, crypto.randomUUID()),
    );
    assert.deepStrictEqual(n, { ...NADA, ya_estaban: 1, no_existian: 1 });
    assert.deepStrictEqual(
      await casosDe(otra, yaRetirado.aviso),
      await casosDe(antes, yaRetirado.aviso),
    );
    assert.deepStrictEqual(
      await elAviso(otra, yaRetirado.aviso),
      await elAviso(antes, yaRetirado.aviso),
    );
  });

  it("RF-TAL-16: dos retiros del mismo aviso, juntos o en partes distintas, dejan lo mismo", async () => {
    const a = armados[0] as Armado;
    const dos = [await deAviso(viva, a.aviso), await deAviso(viva, a.aviso)];
    const { db: juntos, dice: n } = await conSolo(copia, ...dos);
    assert.deepStrictEqual(n, { ...NADA, aplicadas: 1, ya_estaban: 1 });
    const porPartes = await cargar(copia);
    for (const e of dos) await volverAOlvidar(porPartes, [e]);
    for (const mira of [elAviso, casosDe])
      assert.deepStrictEqual(await mira(porPartes, a.aviso), await mira(juntos, a.aviso));
    assert.deepStrictEqual(await comoQuedo(porPartes, a.id), await comoQuedo(juntos, a.id));
  });

  it("RF-TAL-16, RF-TAL-17: uno que en la copia era un borrador, de un negocio ya aprobado, va a la cola al publicarlo, y después sigue como todos", async () => {
    const deLaCopia = await cargar(copia);
    assert.strictEqual(
      await publicar(deLaCopia, borrador.g, borrador.aviso),
      "publicado",
      "control: sin su entrada sale sin pasar por la cola",
    );
    const { db: otra, dice: n } = await conSolo(copia, await deAviso(viva, borrador.aviso));
    assert.deepStrictEqual(n, { ...NADA, no_existian: 1 });
    assert.include(await elAviso(otra, borrador.aviso), { situacion: "borrador", cara: null });
    assert.strictEqual(await publicar(otra, borrador.g, borrador.aviso), "en_revision");
    const caso = await casoPendiente(otra, borrador.aviso, "primer_aviso");
    assert.isNull(await resolver(otra, caso, true));
    assert.include(await elAviso(otra, borrador.aviso), { cara: "visible" });
    // Otro aviso del mismo negocio no espera a nadie.
    assert.strictEqual(
      await publicar(otra, borrador.g, await guardarAviso(otra, borrador.g)),
      "publicado",
    );
    // Un retiro nuevo pide su vuelta, y con ella aprobada vuelve a salir.
    await retirarAviso(otra, t, borrador.aviso);
    await volverAPublicar(otra, borrador.g, t, borrador.aviso);
    assert.include(await elAviso(otra, borrador.aviso), { cara: "visible" });
    // Ya salió, así que su entrada no lo vuelve a mandar a la cola.
    await cerrarAviso(otra, borrador, "termino");
    assert.strictEqual(await publicar(otra, borrador.g, borrador.aviso), "publicado");
  });
});

describe("RF-TAL-14, RF-TAL-16: volver a quitar las direcciones después de restaurar una copia", () => {
  afterAll(cerrarLasCopias);

  const SIN_VERIFICAR = "CV171";
  const deDireccion = (db: PGlite, local: string, dia?: string) =>
    entrada(db, "direccion", local, "revocada", dia);
  const enElLocal = (db: PGlite, c: Caso, fecha = enDias(1)) =>
    enNegocio(db, c.g, () =>
      codigoDeError(
        db,
        "select empleo.proponer_entrevista(gen_random_uuid(), $1, $2::date, '10:00'::time, 'en_local')",
        [c.id, fecha],
      ),
    );
  const aceptarla = (db: PGlite, c: Caso, cita: string) =>
    enPersona(db, c.cuenta, () =>
      codigoDeError(
        db,
        "select empleo.aceptar_entrevista(gen_random_uuid(), $1, (select version from empleo.entrevista where id = $1))",
        [cita],
      ),
    );
  /** La dirección que lee la persona en su cita. */
  const laDireccion = (db: PGlite, c: Caso & { cita: string }) =>
    enPersona(
      db,
      c.cuenta,
      async () =>
        (
          await db.query<{ e: { direccion: string | null } }>(
            "select empleo.mi_entrevista($1) as e",
            [c.id],
          )
        ).rows[0]?.e.direccion ?? null,
    );
  const conVerificada = async () => {
    const c = await postulacionCon(viva, t);
    await direccionVerificada(viva, c.g, t);
    return c;
  };
  const conCita = async (acepta: boolean) => {
    const c = await conVerificada();
    const cita = await enNegocio(viva, c.g, () =>
      proponer(viva, c.id, enDias(1), "10:00", undefined, "en_local"),
    );
    if (acepta) await enPersona(viva, c.cuenta, () => aceptar(viva, cita));
    return { ...c, cita };
  };

  it("RF-TAL-14: la primera entrevista en ese local no se propone, una propuesta no se acepta y una aceptada queda sin la dirección", async () => {
    const [sinCita, propuesta, aceptada] = [
      await conVerificada(),
      await conCita(false),
      await conCita(true),
    ];
    // Desde la segunda entrevista, la marca ya no hace falta.
    const segunda = await conCita(true);
    await viva.query(
      "update empleo.entrevista set inicia_en = now() - interval '1 hour' where id = $1",
      [segunda.cita],
    );
    const copia = await copiar(viva);
    const deHoy = (
      await viva.query<{ v: string }>("select ((now() at time zone 'UTC')::date)::text as v")
    ).rows[0]?.v;
    // Una con el día en que se verificó: manda la hora en que se quita.
    const lista = [
      await deDireccion(viva, sinCita.g.local, deHoy),
      ...(await Promise.all(
        [propuesta, aceptada, segunda].map((c) => deDireccion(viva, c.g.local)),
      )),
    ];
    const enLaCopia = await cargar(copia);
    assert.isNull(await enElLocal(enLaCopia, sinCita), "control: en la copia se podía");
    assert.isNull(await aceptarla(enLaCopia, propuesta, propuesta.cita), "control");
    assert.isNotNull(await laDireccion(enLaCopia, aceptada), "control");

    const db = await cargar(copia);
    assert.deepStrictEqual(await volverAOlvidar(db, lista), {
      direccion: { ...NADA, aplicadas: 4 },
    });
    assert.strictEqual(await enElLocal(db, sinCita), SIN_VERIFICAR);
    assert.strictEqual(await aceptarla(db, propuesta, propuesta.cita), SIN_VERIFICAR);
    assert.isNull(await laDireccion(db, aceptada));
    assert.strictEqual((await entrevista(db, aceptada.cita)).situacion, "aceptada");
    assert.isNull(await enElLocal(db, segunda, enDias(2)));
    // El equipo la puede verificar otra vez.
    await direccionVerificada(db, sinCita.g, t);
    assert.isNull(await enElLocal(db, sinCita));
    // Y repetir la lista no la quita: esas entradas ya están.
    const quedo = await todoLoGuardado(db);
    assert.deepStrictEqual(await volverAOlvidar(db, lista), {
      direccion: { ...NADA, ya_estaban: 4 },
    });
    assert.deepStrictEqual(await todoLoGuardado(db), quedo);
  });

  it("RF-TAL-14: si la copia ya la tenía sin verificar, ya estaba; si nunca tuvo marca, no existía; y una que volvió a verificarse antes de la copia sigue verificada", async () => {
    const [quitada, nunca, volvio] = [
      await conVerificada(),
      await postulacionCon(viva, t),
      await conVerificada(),
    ];
    await direccionVerificada(viva, quitada.g, t, quitada.g.local, false);
    await direccionVerificada(viva, volvio.g, t, volvio.g.local, false);
    await direccionVerificada(viva, volvio.g, t);
    const db = await cargar(await copiar(viva));
    // La que se quitó antes de la copia está en la copia y en la lista, con el mismo id.
    const deAntes = await deDireccion(viva, volvio.g.local);
    await db.query(
      "insert into control.acceso_retirado (id, tipo, resumen, como_quedo, fecha_de_retiro) values ($1, $2, $3, $4, $5)",
      [deAntes.id, deAntes.tipo, deAntes.huella, deAntes.como_quedo, deAntes.dia],
    );
    const dice = await volverAOlvidar(db, [
      deAntes,
      await deDireccion(viva, quitada.g.local),
      await deDireccion(viva, nunca.g.local),
    ]);
    assert.deepStrictEqual(dice, { direccion: { ...NADA, ya_estaban: 2, no_existian: 1 } });
    assert.isNull(await enElLocal(db, volvio));
    assert.strictEqual(await enElLocal(db, quitada), SIN_VERIFICAR);
  });

  it("RF-TAL-14, RF-TAL-16: si después se olvidó el local, queda olvidado con todas sus huellas vacías", async () => {
    const c = await conVerificada();
    const copia = await copiar(viva);
    const revocada = await deDireccion(viva, c.g.local);
    await olvidar(viva, c.g.cuenta);
    await enNegocio(viva, c.g, () =>
      viva.query("select identidad.olvidar_locales(gen_random_uuid())"),
    );
    const db = await cargar(copia);
    const dice = await volverAOlvidar(db, [
      ...(await listaDe(viva)).filter((e) =>
        [resumen(c.g.local), resumen(c.g.cuenta)].includes(e.huella),
      ),
      revocada,
    ]);
    assert.include(dice.direccion, { aplicadas: 1 });
    assert.include(dice.local, { aplicadas: 1 });
    const { rows } = await db.query(
      "select estado, huella_de_la_direccion as huella, count(*)::int as n from control.direccion_verificada where establecimiento_id = $1 group by 1, 2",
      [c.g.local],
    );
    assert.deepStrictEqual(rows, [{ estado: "eliminado", huella: null, n: 2 }]);
  });

  it("RF-TAL-16: una lista que perdió un local y conserva la dirección del mismo local dice un local perdido", async () => {
    const c = await conVerificada();
    await direccionVerificada(viva, c.g, t, c.g.local, false);
    await olvidar(viva, c.g.cuenta);
    await enNegocio(viva, c.g, () =>
      viva.query("select identidad.olvidar_locales(gen_random_uuid())"),
    );
    const db = await cargar(await copiar(viva));
    const huella = resumen(c.g.local);
    const todas = await listaDe(db);
    assert.sameMembers(
      todas.filter((e) => e.huella === huella).map((e) => e.tipo),
      ["direccion", "local"],
    );
    const sinElLocal = todas.filter((e) => e.huella !== huella || e.tipo !== "local");
    assert.deepInclude(await pendientesDe(db, sinElLocal, await ultimasDe(db)), {
      local: { ...NINGUNO, perdidas: 1 },
    });
  });
});

describe("RF-TAL-16, RNF-PRO-05: si queda algo por volver a olvidar", () => {
  afterAll(cerrarLasCopias);

  /** Lo que tiene anotado la base, y una entrada anotada a mano de algo que nadie olvidó. */
  const anotar = async (db: PGlite, tipo: "cuenta" | "local", fila: string) => {
    const e = await entrada(db, tipo, fila);
    await db.query(
      "insert into control.olvido (id, tipo, resumen, olvidado_en) values ($1, $2, $3, $4)",
      [e.id, tipo, e.huella, e.dia],
    );
    return e;
  };

  it("RF-TAL-16: con todo aplicado no queda nada, y mirar no cambia nada", async () => {
    const db = await cargar(await copiar(viva));
    const lista = await listaDe(db);
    // Hay de los dos olvidos y de varios accesos.
    assert.includeMembers(
      lista.map((e) => e.tipo),
      ["cuenta", "local", "membresia", "postulacion"],
    );
    const antes = await todoLoGuardado(db);
    assert.deepStrictEqual(await pendientesDe(db, lista, await ultimasDe(db)), {});
    assert.deepStrictEqual(await pendientesDe(db, lista), {});
    assert.deepStrictEqual(await todoLoGuardado(db), antes);
  });

  it("RF-TAL-16: una entrada que su tabla no tiene está pendiente, de cualquier tipo, exista o no en la copia", async () => {
    const db = await cargar(await copiar(viva));
    const lista = await listaDe(db);
    const viva1 = await personaConPerfil(db);
    const g = await negocioNuevo(db);
    const falta = [
      await entrada(db, "cuenta", viva1),
      await entrada(db, "local", g.local),
      await entrada(db, "membresia", crypto.randomUUID(), "de_baja"),
      await entrada(db, "equipo", crypto.randomUUID(), "cerrado"),
      await entrada(db, "postulacion", crypto.randomUUID(), "retirada"),
      await entrada(db, "entrevista", crypto.randomUUID(), "cancelada_por_negocio"),
      await entrada(db, "bloqueo", crypto.randomUUID(), "bloqueado"),
      await entrada(db, "aviso", crypto.randomUUID(), "retirado"),
      await entrada(db, "direccion", crypto.randomUUID(), "revocada"),
    ];
    const uno = { ...NINGUNO, pendientes: 1 };
    assert.deepStrictEqual(
      await pendientesDe(db, [...lista, ...falta]),
      Object.fromEntries(falta.map((e) => [e.tipo, uno])),
    );
    await volverAOlvidar(db, [...lista, ...falta]);
    assert.deepStrictEqual(await pendientesDe(db, [...lista, ...falta]), {});
  });

  it("RF-TAL-16: anotada pero con algo suyo todavía en Talento, está pendiente: basta una postulación sin perfil", async () => {
    const db = await cargar(await copiar(viva));
    const p = await postulacionCon(db, t);
    // La base no borra un perfil: se apagan sus reglas, como dueño, en esta copia.
    await db.exec("alter table empleo.perfil_postulante disable trigger user");
    await db.query("delete from empleo.perfil_postulante where cuenta_id = $1", [p.cuenta]);
    await db.exec("alter table empleo.perfil_postulante enable trigger user");
    await anotar(db, "cuenta", p.cuenta);
    // Un local anotado que sigue con sus datos, y su local vecino, que nadie olvidó.
    await anotar(db, "local", p.g.local);
    const lista = await listaDe(db);
    const uno = { ...NINGUNO, pendientes: 1 };
    assert.deepStrictEqual(await pendientesDe(db, lista), { cuenta: uno, local: uno });
    // No depende de que la lista la traiga.
    const sin = lista.filter((e) => e.huella !== resumen(p.cuenta));
    assert.deepStrictEqual((await pendientesDe(db, sin)).cuenta, {
      ...NINGUNO,
      pendientes: 1,
      perdidas: 1,
    });
  });

  it("RF-TAL-16: una integrante olvidada pasa, con su cuenta activa y aunque después guarde datos nuevos", async () => {
    const db = await cargar(await copiar(viva));
    const g = await negocioNuevo(db);
    const cuenta = await integrante(db, g, "vendedor");
    const guardar = () =>
      enPersona(db, cuenta, () =>
        db.query("select empleo.guardar_perfil(gen_random_uuid(), $1::jsonb, null)", [
          JSON.stringify(PERFIL_COMPLETO),
        ]),
      );
    await guardar();
    await olvidar(db, cuenta);
    assert.include(await loDe(db, { cuenta }), { cuenta: "activo|false", perfiles: 0 });
    assert.deepStrictEqual(await pendientesDe(db, await listaDe(db)), {});
    await guardar();
    assert.include(await loDe(db, { cuenta }), { perfiles: 1 });
    assert.deepStrictEqual(await pendientesDe(db, await listaDe(db)), {});
  });

  it("RNF-PRO-05: lo que una integrante guardó mientras se olvidaba no queda pendiente para siempre", async () => {
    // Su transacción empezó antes que la de olvidarla y guardó después, cuando
    // le tocó el turno: lo guardado dice la hora en que empezó, no la de guardar.
    const db = await cargar(await copiar(viva));
    const cuenta = await integrante(db, await negocioNuevo(db), "vendedor");
    await olvidar(db, cuenta);
    await enPersona(db, cuenta, () => guardarPerfil(db));
    await db.exec("alter table empleo.perfil_postulante disable trigger user");
    await db.query(
      `update empleo.perfil_postulante set creado_en =
          (select o.creado_en - interval '5 milliseconds' from control.olvido o where o.resumen = $2) where cuenta_id = $1`,
      [cuenta, resumen(cuenta)],
    );
    await db.exec("alter table empleo.perfil_postulante enable trigger user");
    assert.deepStrictEqual(await pendientesDe(db, await listaDe(db)), {});
  });

  it("RF-TAL-16: lo que la copia tenía y la lista perdió se dice por tipo, y lo que se anotó después de cargarla no", async () => {
    const db = await cargar(await copiar(viva));
    const ultimas = await ultimasDe(db);
    const lista = await listaDe(db);
    const primera = (tipo: string) => lista.find((e) => e.tipo === tipo) as Entrada;
    const perdidas = [primera("cuenta"), primera("membresia")];
    const quedan = lista.filter((e) => !perdidas.includes(e));
    const una = { ...NINGUNO, perdidas: 1 };
    assert.deepStrictEqual(await pendientesDe(db, quedan, ultimas), {
      cuenta: una,
      membresia: una,
    });
    // Lo anotado al volver a correr una migración no estaba en la copia.
    const { rows } = await db.query<{ id: string }>(
      "update control.equipo_coddvisor set vigente_hasta = now() where cuenta_id = $1 returning id",
      [(await equipo(db)).cuenta],
    );
    assert.lengthOf(rows, 1);
    assert.deepStrictEqual(await pendientesDe(db, lista, ultimas), {});
    assert.deepStrictEqual(await pendientesDe(db, lista), { equipo: una });
  });

  it("RNF-PRO-05: una entrada anotada más de un día antes de la última de la copia, y que la copia no tiene, es de una lista alterada", async () => {
    const db = await cargar(await copiar(viva));
    const lista = await listaDe(db);
    const ultimas = {
      olvido: idDelDia("2026-12-10T12:00:00Z"),
      acceso: idDelDia("2026-12-20T12:00:00Z"),
    };
    const con = async (tipo: string, como: string | null, dia: string) => {
      const e = { ...(await entrada(db, tipo, crypto.randomUUID(), como)), id: idDelDia(dia) };
      const { [tipo]: dice } = await pendientesDe(db, [...lista, e], ultimas);
      return dice?.viejas;
    };
    // Cada tabla con su última.
    assert.strictEqual(await con("cuenta", null, "2026-12-09T11:00:00Z"), 1);
    assert.strictEqual(await con("local", null, "2026-12-09T11:00:00Z"), 1);
    assert.strictEqual(await con("cuenta", null, "2026-12-09T13:00:00Z"), 0);
    assert.strictEqual(await con("cuenta", null, "2026-12-11T00:00:00Z"), 0);
    assert.strictEqual(await con("membresia", "de_baja", "2026-12-19T11:00:00Z"), 1);
    assert.strictEqual(await con("membresia", "de_baja", "2026-12-19T13:00:00Z"), 0);
    // La base ya anotó cosas después (hoy): la medida es la de la copia como llegó.
    assert.isAbove(((await ultimasDe(db)).acceso as string).localeCompare(ultimas.acceso), 0);
    // Sin nada anotado en la copia no hay con qué medir.
    const vieja = { ...(await entrada(db, "cuenta", "x")), id: idDelDia("2020-01-01T00:00:00Z") };
    assert.deepStrictEqual(await pendientesDe(db, [...lista, vieja]), {
      cuenta: { ...NINGUNO, pendientes: 1 },
    });
    // Una que la copia sí tiene no es vieja, aunque lo sea.
    const futura = {
      olvido: idDelDia("2099-01-01T00:00:00Z"),
      acceso: idDelDia("2099-01-01T00:00:00Z"),
    };
    assert.deepStrictEqual(await pendientesDe(db, lista, futura), {});
  });

  it("RF-TAL-16: una lista mal formada, o una última que no dice cuándo se anotó, se rechaza", async () => {
    const codigo = (lista: unknown, ultimas?: Ultimas) =>
      pendientesDe(viva, lista, ultimas).then(
        () => null,
        (e: { code?: string }) => e.code,
      );
    assert.strictEqual(await codigo(null), "CV420");
    assert.strictEqual(await codigo([{ tipo: "cuenta" }]), "CV420");
    // El uuid de ceros no es de ninguna versión: con él, nada saldría perdido.
    for (const mala of [crypto.randomUUID(), "00000000-0000-0000-0000-000000000000"]) {
      assert.strictEqual(await codigo([], { olvido: mala, acceso: null }), "CV420", mala);
      assert.strictEqual(await codigo([], { olvido: null, acceso: mala }), "CV420", mala);
    }
  });
});

describe("RF-TAL-16: cerrar las sesiones y cancelar las invitaciones que devolvió la copia", () => {
  afterAll(cerrarLasCopias);

  const contar = (db: PGlite, sql: string) => conSuNucleo<number>(db, sql, [], DEL_FLUJO);
  const cerrarSesiones = (db: PGlite) => contar(db, "identidad.cerrar_todas_las_sesiones()");
  const cancelarTodas = (db: PGlite) => contar(db, "identidad.cancelar_invitaciones_pendientes()");

  it("RF-TAL-16: una sesión de la copia ya no sirve, tampoco una que se cerró después de tomarla", async () => {
    const g = await negocioNuevo(viva);
    await conPlan(viva, g);
    const sesion = await sesionConSegundoPaso(viva, g.cuenta);
    const invita = (db: PGlite, s: string) =>
      codigoDe(() =>
        enNegocio(db, g, () =>
          db.query("select id from identidad.invitar(gen_random_uuid(), $1, $2, 'vendedor', $3)", [
            s,
            `sesion-${crypto.randomUUID()}@example.com`,
            g.local,
          ]),
        ),
      );
    const copia = await copiar(viva);
    await viva.query("update control.sesion set estado = 'eliminado' where id = $1", [sesion]);
    const db = await cargar(copia);
    assert.isNull(await invita(db, sesion), "en la copia servía");
    const abiertas =
      "select count(*)::int as n from control.sesion where estado = 'activo' and vence_en > now()";
    const antes = (await db.query<{ n: number }>(abiertas)).rows[0]?.n as number;
    assert.isAbove(antes, 1);
    assert.strictEqual(await cerrarSesiones(db), antes);
    assert.deepStrictEqual((await db.query(abiertas)).rows, [{ n: 0 }]);
    assert.isNotNull(await invita(db, sesion));
    // Repetirlo no cambia nada, y una sesión nueva sirve.
    const quedo = await todoLoGuardado(db);
    assert.strictEqual(await cerrarSesiones(db), 0);
    assert.deepStrictEqual(await todoLoGuardado(db), quedo);
    assert.isNull(await invita(db, await sesionConSegundoPaso(db, g.cuenta)));
  });

  it("RF-TAL-16, RF-TAL-20: cerrar las sesiones no alarga el plazo de un perfil sin uso", async () => {
    const db = await cargar(await copiar(viva));
    const cuenta = await personaConPerfil(db);
    const sesion = await sesionConGoogle(db, cuenta);
    // Entró por última vez hace 729 días, y nunca cerró su sesión, que venció.
    for (const x of ["cuenta", "sesion"])
      await db.exec(`alter table control.${x} disable trigger user`);
    await db.query(
      "update control.cuenta set creado_en = now() - interval '729 days' where id = $1",
      [cuenta],
    );
    await db.query(
      `update control.sesion set creado_en = now() - interval '729 days', actualizado_en = now() - interval '729 days',
          vence_en = now() - interval '722 days' where id = $1`,
      [sesion],
    );
    for (const x of ["cuenta", "sesion"])
      await db.exec(`alter table control.${x} enable trigger user`);
    const sinUso = async () =>
      (
        await db.query(
          "select * from identidad.ultima_entrada_antes_de(now() - interval '700 days', array[$1::uuid])",
          [cuenta],
        )
      ).rows.length;
    assert.strictEqual(await sinUso(), 1, "no entra hace más de 700 días");
    await cerrarSesiones(db);
    assert.strictEqual(await sinUso(), 1, "parece que entró hoy");
  });

  it("RF-TAL-16: cancelar las pendientes no toma un candado por negocio", async () => {
    // Los candados duran hasta confirmar, y la tabla de candados tiene un tope:
    // con miles de negocios la función fallaría siempre, y Talento no abriría.
    const db = await cargar(await copiar(viva));
    const negocios = 4;
    for (let i = 0; i < negocios; i++) {
      const g = await negocioNuevo(db);
      await conPlan(db, g);
      await invitarConEnlace(db, g, `candado-${crypto.randomUUID()}@example.com`);
    }
    const candados = await comoElFlujo(db, async () => {
      const { rows } = await db.query<{ n: number }>(
        "select identidad.cancelar_invitaciones_pendientes() as n",
      );
      assert.isAtLeast(rows[0]?.n as number, negocios);
      await db.exec("reset role");
      return (
        await db.query<{ n: number }>(
          "select count(*)::int as n from pg_locks where locktype = 'advisory'",
        )
      ).rows[0]?.n;
    });
    assert.strictEqual(candados, 0);
  });

  it("RF-TAL-16: toda invitación pendiente queda cancelada, sin correo, y su enlace ya no sirve, también la que se aceptó después y cuya integrante se dio de baja", async () => {
    const [a, b] = [await negocioNuevo(viva), await negocioNuevo(viva)];
    const invitada = async (g: Negocio) => {
      const correo = `invitada-${crypto.randomUUID()}@example.com`;
      const cuenta = await cuentaDePrueba(viva, correo);
      return { g, cuenta, ...(await invitarConEnlace(viva, g, correo)) };
    };
    for (const g of [a, b]) await conPlan(viva, g);
    const [pendiente, deOtro, aceptada] = [await invitada(a), await invitada(b), await invitada(b)];
    const yaCerrada = await invitada(a);
    const aceptar = (db: PGlite, i: typeof pendiente) =>
      enPersona(db, i.cuenta, () =>
        db.query("select identidad.aceptar_invitacion($1, $2)", [i.g.negocio, resumen(i.token)]),
      );
    await aceptar(viva, yaCerrada);
    const copia = await copiar(viva);
    await aceptar(viva, aceptada);
    const sesion = await sesionConSegundoPaso(viva, b.cuenta);
    await enNegocio(viva, b, () =>
      viva.query(
        "select identidad.cambiar_situacion(gen_random_uuid(), $1, m.id, m.version, 'de_baja') from identidad.membresia m where m.cuenta_id = $2",
        [sesion, aceptada.cuenta],
      ),
    );
    const db = await cargar(copia);
    const lista = await listaDe(viva);
    await volverAOlvidar(db, lista);

    const de = (sql: string) => db.query<{ n: number }>(sql).then((r) => r.rows[0]?.n as number);
    const correos = "select count(*)::int as n from control.envio_de_correo";
    const pendientes =
      "select count(*)::int as n from identidad.invitacion where situacion = 'pendiente'";
    const [conCorreo, habia] = [await de(correos), await de(pendientes)];
    assert.isAtLeast(habia, 3);
    assert.strictEqual(await cancelarTodas(db), habia);
    assert.strictEqual(await de(pendientes), 0);
    assert.strictEqual(await de(correos), conCorreo, "mandó un correo");
    for (const i of [pendiente, deOtro, aceptada]) {
      const { rows } = await db.query(
        `select i.situacion, i.correo, a.estado, a.correo as alta from identidad.invitacion i
           join control.alta_permitida a on a.invitacion_id = i.id where i.id = $1`,
        [i.id],
      );
      assert.lengthOf(rows, 1);
      assert.deepInclude(rows[0] as object, {
        situacion: "cancelada",
        correo: null,
        estado: "inactivo",
      });
      assert.match((rows[0] as { alta: string }).alta, /^cancelada:/);
      assert.strictEqual(await codigoDe(() => aceptar(db, i)), "CV085");
    }
    // La que ya se había cerrado queda como estaba.
    const otra = await db.query("select situacion from identidad.invitacion where id = $1", [
      yaCerrada.id,
    ]);
    assert.deepStrictEqual(otra.rows, [{ situacion: "aceptada" }]);
    const quedo = await todoLoGuardado(db);
    assert.strictEqual(await cancelarTodas(db), 0);
    assert.deepStrictEqual(await todoLoGuardado(db), quedo);
  });
});

/** Las tablas de Talento con la cuenta de quien no es la persona que se olvida, con su porqué. */
const CUENTA_DE_OTRA: Readonly<Record<string, string>> = {
  "control.lectura_del_equipo":
    "la cuenta es de quien revisa en el equipo de Coddvisor, no de quien se olvida",
};

describe("RF-TAL-16: si a una persona le queda algo en Talento", () => {
  afterAll(cerrarLasCopias);

  const conCuenta = async (): Promise<string[]> =>
    (
      await viva.query<{ esquema: string; tabla: string }>(
        `select n.nspname as esquema, c.relname as tabla from pg_attribute a
           join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
          where a.attname = 'cuenta_id' and not a.attisdropped and c.relkind = 'r' and n.nspname in ('empleo', 'control')
          order by 1, 2`,
      )
    ).rows
      .filter((f) => duenoDe(f.esquema, f.tabla) === "talento-comunidad")
      .map((f) => `${f.esquema}.${f.tabla}`)
      .filter((tabla) => !(tabla in CUENTA_DE_OTRA));

  it("RF-TAL-16: empleo.queda_algo_de mira toda tabla de Talento con la cuenta de una persona", async () => {
    const { rows } = await viva.query<{ cuerpo: string }>(
      "select prosrc as cuerpo from pg_proc where oid = 'empleo.queda_algo_de(uuid, uuid)'::regprocedure",
    );
    const mira = [...(rows[0]?.cuerpo ?? "").matchAll(/ from ([a-z_]+\.[a-z_]+) x /g)].map(
      (m) => m[1],
    );
    assert.sameMembers(mira, await conCuenta());
  });

  it("RF-TAL-16: a quien ya se olvidó del todo no le queda nada, y a quien no, sí", async () => {
    const mundo = await dosNegocios(viva, t);
    const personas = [mundo.sinLeer, mundo.conEntrevista, mundo.deB, mundo.propuesta].map(
      (x) => x.p.cuenta,
    );
    // Lo que tienen entre todas, para saber qué se está probando.
    const llenas: string[] = [];
    for (const tabla of await conCuenta()) {
      const { rows } = await viva.query(
        `select 1 from ${tabla} where cuenta_id = any($1) limit 1`,
        [personas],
      );
      if (rows.length > 0) llenas.push(tabla);
    }
    assert.includeMembers(llenas, [
      "empleo.perfil_postulante",
      "empleo.postulacion",
      "empleo.entrevista",
      "empleo.mensaje",
      "control.reporte_de_aviso",
    ]);
    const copia = await copiar(viva);
    const lista = await Promise.all(personas.map((c) => entrada(viva, "cuenta", c)));
    const sinOlvidar = await cargar(copia);
    assert.deepStrictEqual(await volverAOlvidar(sinOlvidar, lista), {
      cuenta: { ...NADA, aplicadas: 4 },
    });
    const olvidadas = await cargar(copia);
    for (const c of personas)
      await olvidadas.query("select empleo.olvidar_persona_de($1, false)", [c]);
    assert.deepStrictEqual(await volverAOlvidar(olvidadas, lista), {
      cuenta: { ...NADA, ya_estaban: 4 },
    });
  });
});

describe("RF-TAL-16: volver a cerrar un lugar del equipo de Coddvisor", () => {
  afterAll(cerrarLasCopias);

  const lugar = async (db: PGlite, desde: string, hasta: string | null): Promise<string> =>
    (
      await db.query<{ id: string }>(
        `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, vigente_hasta, sistema, origen)
           values (gen_random_uuid(), $1, 'revisor', $2, $3, 'talento', 'piso') returning id`,
        [await cuentaDePrueba(db), desde, hasta],
      )
    ).rows[0]?.id as string;
  const cerrar = (db: PGlite, id: string | null, dia: string | null) =>
    conSuNucleo<boolean>(db, "identidad.cerrar_lugar_del_equipo_de($1, $2)", [id, dia]);
  const como = async (db: PGlite, id: string) =>
    (
      await db.query<{ v: string }>(
        "select estado || ' ' || coalesce(to_char(vigente_hasta at time zone 'UTC', 'YYYY-MM-DD HH24:MI'), 'sin fin') as v from control.equipo_coddvisor where id = $1",
        [id],
      )
    ).rows[0]?.v;

  it("RF-TAL-16: deja de valer al empezar ese día, y repetirlo no cambia nada", async () => {
    const id = await lugar(viva, "2026-01-10T15:00:00Z", null);
    assert.isTrue(await cerrar(viva, id, "2026-11-20"));
    assert.strictEqual(await como(viva, id), "activo 2026-11-20 00:00");
    assert.isFalse(await cerrar(viva, id, "2026-11-20"));
    assert.isFalse(await cerrar(viva, id, "2026-12-20"), "no se alarga");
    assert.strictEqual(await como(viva, id), "activo 2026-11-20 00:00");
  });

  it("RF-TAL-16: uno con fin programado se adelanta", async () => {
    const id = await lugar(viva, "2026-01-10T15:00:00Z", "2099-01-01T00:00:00Z");
    assert.isTrue(await cerrar(viva, id, "2026-11-20"));
    assert.strictEqual(await como(viva, id), "activo 2026-11-20 00:00");
  });

  it("RF-TAL-16: uno que empezó ese mismo día o después se desactiva: no termina antes de empezar", async () => {
    for (const desde of ["2026-11-20T00:00:00Z", "2026-11-20T15:00:00Z", "2099-01-01T00:00:00Z"]) {
      const id = await lugar(viva, desde, null);
      assert.isTrue(await cerrar(viva, id, "2026-11-20"), desde);
      assert.strictEqual(await como(viva, id), "inactivo sin fin", desde);
      assert.isFalse(await cerrar(viva, id, "2026-11-20"), desde);
    }
  });

  it("RF-TAL-16: sin su id o sin el día, o si no existe, lo dice", async () => {
    const id = await lugar(viva, "2026-01-10T15:00:00Z", null);
    const codigo = (id: string | null, dia: string | null) =>
      cerrar(viva, id, dia).then(
        () => null,
        (e: { code?: string }) => e.code,
      );
    assert.strictEqual(await codigo(null, "2026-11-20"), "22004");
    assert.strictEqual(await codigo(id, null), "22004");
    assert.strictEqual(await codigo(crypto.randomUUID(), "2026-11-20"), "CV043");
  });
});

/** Lo que corre el flujo de restaurar, y nadie más. */
const SOLO_DEL_FLUJO = [
  "empleo.lista_de_olvidados()",
  "empleo.volver_a_olvidar(jsonb)",
  "empleo.olvidos_pendientes(jsonb, uuid, uuid)",
  "identidad.cerrar_todas_las_sesiones()",
  "identidad.cancelar_invitaciones_pendientes()",
  "identidad.cancelar_invitaciones_al_equipo()",
];
/** Lo que usan esas por dentro: quita un acceso sin revisar quién lo pide. Tampoco lo ejecuta el flujo. */
const NUCLEOS = [
  "identidad.quitar_acceso_de(uuid, uuid, text)",
  "identidad.cancelar_invitacion_de(uuid)",
  "identidad.cerrar_lugar_del_equipo_de(uuid, date)",
  "identidad.olvidar_local_de(uuid, uuid)",
  "empleo.olvidar_persona_de(uuid, boolean)",
  "empleo.retirar_postulacion_de(uuid, uuid, text)",
  "empleo.cancelar_entrevista_de(uuid, uuid, text)",
  "empleo.bloquear_negocio_de(uuid, uuid)",
];

describe("RF-TAL-16, RNF-PRO-05: el rol del flujo de restaurar", () => {
  afterAll(cerrarLasCopias);

  /** Quién tiene permiso de ejecutarla, sin contar a su dueño. */
  const quienes = async (f: string) =>
    (
      await viva.query<{ rol: string }>(
        `select coalesce(r.rolname, 'cualquiera') as rol
           from pg_proc p cross join aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
           left join pg_roles r on r.oid = a.grantee
          where p.oid = $1::regprocedure and a.privilege_type = 'EXECUTE' and a.grantee <> p.proowner
          order by 1`,
        [f],
      )
    ).rows.map((x) => x.rol);

  it("RNF-PRO-05: es el único que ejecuta la lista, volver a olvidar, los pendientes, cerrar las sesiones y cancelar las invitaciones", async () => {
    for (const f of SOLO_DEL_FLUJO) assert.deepStrictEqual(await quienes(f), [DEL_FLUJO], f);
    // Los núcleos los llaman las puertas, nunca un rol que entra ni el del flujo.
    for (const f of NUCLEOS)
      for (const rol of await quienes(f)) assert.match(rol, /^coddvisor_puertas_/, f);
  });

  it("RNF-PRO-05: no ejecuta ninguna otra función de Coddvisor, no lee ni escribe ninguna tabla, y no entra ni es de otro rol", async () => {
    const { rows: funciones } = await viva.query<{ f: string }>(
      `select p.oid::regprocedure::text as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname not in ('pg_catalog', 'information_schema') and n.nspname not like 'pg\\_%'
          and has_schema_privilege($1, n.oid, 'usage') and has_function_privilege($1, p.oid, 'execute')
        order by 1`,
      [DEL_FLUJO],
    );
    assert.sameMembers(
      funciones.map((x) => x.f),
      SOLO_DEL_FLUJO.map((f) => f.replaceAll(", ", ",")),
    );
    const tablas = await viva.query(
      `select c.oid::regclass::text as t from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname not in ('pg_catalog', 'information_schema') and n.nspname not like 'pg\\_%'
          and c.relkind in ('r', 'p', 'v', 'm', 'f')
          and (has_table_privilege($1, c.oid, 'select, insert, update, delete, truncate, references, trigger')
               or has_any_column_privilege($1, c.oid, 'select, insert, update, references'))`,
      [DEL_FLUJO],
    );
    assert.deepStrictEqual(tablas.rows, []);
    const { rows } = await viva.query(
      `select r.rolsuper or r.rolbypassrls or r.rolcanlogin or r.rolcreaterole or r.rolcreatedb or r.rolreplication as de_mas,
              exists (select 1 from pg_auth_members m where m.member = r.oid) as es_de_otro
         from pg_roles r where r.rolname = $1`,
      [DEL_FLUJO],
    );
    assert.deepStrictEqual(rows, [{ de_mas: false, es_de_otro: false }]);
    for (const t of ["control.olvido", "control.acceso_retirado"])
      assert.strictEqual(
        await codigoDe(() => comoElFlujo(viva, () => viva.query(`select 1 from ${t}`))),
        "42501",
        t,
      );
  });

  it("RF-TAL-16: lee por su función la lista entera, con los diez tipos, en el orden en que se anotó", async () => {
    const lista = await comoElFlujo(viva, () =>
      viva.query<Entrada>(
        "select id, tipo, huella, como_quedo, dia::text as dia from empleo.lista_de_olvidados()",
      ),
    );
    assert.sameMembers(
      [...new Set(lista.rows.map((e) => e.tipo))],
      "cuenta local membresia equipo postulacion entrevista bloqueo aviso direccion mi_gente".split(
        " ",
      ),
    );
    assert.deepStrictEqual(lista.rows, await listaDe(viva));
    assert.deepStrictEqual(
      lista.rows.map((e) => e.id),
      lista.rows.map((e) => e.id).toSorted(),
    );
    // Lo que lee, como sale, es lo que vuelve a olvidar recibe.
    const { rows } = await comoElFlujo(viva, () =>
      viva.query<{ v: unknown }>(
        "select coalesce(jsonb_agg(to_jsonb(l)), '[]') as v from empleo.lista_de_olvidados() l",
      ),
    );
    const db = await cargar(await copiar(viva));
    for (const n of Object.values(await volverAOlvidar(db, rows[0]?.v)))
      assert.deepStrictEqual(n, { ...NADA, ya_estaban: n.ya_estaban });
    assert.deepStrictEqual(await pendientesDe(db, rows[0]?.v), {});
  });
});
