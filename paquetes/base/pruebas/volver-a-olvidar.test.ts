// R21 de Talento, solicitud 4 (RF-TAL-16, RNF-PRO-05): una copia de la base
// devuelve lo que se borró después de tomarla. Aquí se toma una copia, se olvida
// y se quita acceso en la base viva, se carga la copia en otra y se le pasa la
// lista de afuera.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { duenoDe } from "../destinos.ts";
import { baseMigrada, cuentaDePrueba } from "./apoyo.ts";
import {
  comoElFlujo,
  copiar,
  type Entrada,
  entrada,
  listaDe,
  NADA,
  rechazoDe,
  restaurar,
  todoLoGuardado,
  volverAOlvidar,
} from "./restaurar.ts";
import { dosNegocios } from "./salida.ts";
import {
  type Caso,
  direccionVerificada,
  type Equipo,
  enDias,
  enNegocio,
  enPersona,
  equipo,
  integrante,
  type Negocio,
  negocioNuevo,
  PERFIL_COMPLETO,
  personaConPerfil,
  postulacionCon,
  proponer,
  resumen,
  sembrarTalento,
} from "./talento.ts";

let viva: PGlite;
let t: Equipo;
/** Las bases cargadas de una copia, para cerrarlas al final. */
const cargadas: PGlite[] = [];
const cargar = async (copia: Blob): Promise<PGlite> => {
  const db = await restaurar(copia);
  cargadas.push(db);
  return db;
};
beforeAll(async () => {
  viva = await baseMigrada();
  await sembrarTalento(viva);
  t = await equipo(viva);
});
afterAll(async () => {
  for (const db of [viva, ...cargadas]) await db.close();
});

const olvidar = (db: PGlite, cuenta: string) =>
  enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));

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
  const olvidarLocales = (db: PGlite, g: Negocio) =>
    enNegocio(db, g, () => db.query("select identidad.olvidar_locales(gen_random_uuid())"));
  const locales = async (db: PGlite, g: Negocio) =>
    (
      await db.query<{ v: string }>(
        "select concat_ws('|', nombre, direccion, distrito, estado, olvidado_en is not null) as v from nucleo.establecimiento where tenant_id = $1",
        [g.negocio],
      )
    ).rows.map((f) => f.v);

  it("RF-TAL-16: un local olvidado después de la copia, con un aviso abierto y una cita pendiente, vuelve a quedar vacío, con su aviso cerrado y su cita cancelada", async () => {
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
              (select situacion || '|' || lado_que_cancelo from empleo.entrevista where id = $2) as cita,
              (select situacion from empleo.postulacion where id = $3) as postulacion`,
      [p.aviso, cita, p.id],
    );
    assert.deepStrictEqual(rows, [
      { aviso: "cerrado", cita: "cancelada|negocio", postulacion: "me_interesa" },
    ]);
    // Anotado con el id y el día de la lista, una sola vez.
    assert.deepStrictEqual(await listaDe(db), lista);
    assert.isAbove(lista.length, antes.length);

    const quedo = await todoLoGuardado(db);
    assert.deepStrictEqual((await volverAOlvidar(db, lista)).local, { ...NADA, ya_estaban: 3 });
    assert.deepStrictEqual(await todoLoGuardado(db), quedo);
  });
});

/** Las tablas de Talento con la cuenta de quien no es la persona que se olvida, con su porqué. */
const CUENTA_DE_OTRA: Readonly<Record<string, string>> = {
  "control.lectura_del_equipo":
    "la cuenta es de quien revisa en el equipo de Coddvisor, no de quien se olvida",
};

describe("RF-TAL-16: si a una persona le queda algo en Talento", () => {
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
      "select prosrc as cuerpo from pg_proc where oid = 'empleo.queda_algo_de(uuid, timestamptz)'::regprocedure",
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
  const lugar = async (db: PGlite, desde: string, hasta: string | null): Promise<string> =>
    (
      await db.query<{ id: string }>(
        `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, vigente_hasta, sistema, origen)
           values (gen_random_uuid(), $1, 'revisor', $2, $3, 'talento', 'piso') returning id`,
        [await cuentaDePrueba(db), desde, hasta],
      )
    ).rows[0]?.id as string;
  const cerrar = (db: PGlite, id: string | null, dia: string | null) =>
    comoElFlujo(
      db,
      async () =>
        (
          await db.query<{ v: boolean }>(
            "select identidad.cerrar_lugar_del_equipo_de($1, $2) as v",
            [id, dia],
          )
        ).rows[0]?.v,
    );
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

/** Lo que solo corre el flujo revisado: ningún rol de la aplicación lo ejecuta. */
/** Los núcleos que usa: quitan un acceso sin revisar quién lo pide. */
const NUCLEOS = [
  "identidad.quitar_acceso_de(uuid, uuid, text)",
  "identidad.cerrar_lugar_del_equipo_de(uuid, date)",
  "empleo.retirar_postulacion_de(uuid, uuid)",
  "empleo.cancelar_entrevista_de(uuid, uuid, text)",
  "empleo.bloquear_negocio_de(uuid, uuid)",
];
const SOLO_DEL_FLUJO = ["empleo.volver_a_olvidar(jsonb)", ...NUCLEOS];

describe("RF-TAL-16, RNF-PRO-05: quién ejecuta lo de restaurar", () => {
  it("RNF-PRO-05: ningún rol de la aplicación lo ejecuta, ni los núcleos que usa", async () => {
    for (const f of SOLO_DEL_FLUJO) {
      const { rows } = await viva.query<{ rol: string }>(
        `select r.rolname as rol from pg_roles r
          where r.rolname in ('coddvisor_app', 'coddvisor_libros', 'coddvisor_trabajos', 'coddvisor_padron')
            and has_function_privilege(r.oid, $1::regprocedure, 'execute')`,
        [f],
      );
      assert.deepStrictEqual(rows, [], f);
      const publico = await viva.query<{ si: boolean }>(
        "select coalesce(bool_or(a.grantee = 0), false) as si from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a where p.oid = $1::regprocedure",
        [f],
      );
      assert.isFalse(publico.rows[0]?.si, `${f} la ejecuta cualquiera`);
    }
  });
});
