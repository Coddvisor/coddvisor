// R41, T1 a T3 (RF-TAL-49, RF-TAL-10, RF-TAL-21): quienes postulan a un aviso, agrupados por lo que el negocio ya
// les respondió. La etapa se calcula en un solo lugar, y de ahí salen la lista y las cantidades. Todo lo que
// entrega algo se llama con el rol de la aplicación y el negocio abierto por el portero, como el servidor.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import {
  aceptar,
  avisoVisible,
  bloquear,
  type Equipo,
  eligieronDeLasListas,
  enNegocio,
  enPersona,
  entrevista,
  equipo,
  integrante,
  leer,
  type Negocio,
  negocioNuevo,
  PERFIL_COMPLETO,
  personaConPerfil,
  postularComo,
  proponer,
  responder,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
}, 180_000);
afterAll(async () => {
  await db.close();
});

const op = () => crypto.randomUUID();

/** Un negocio con un aviso y tantas personas que postularon a él, de la más antigua a la más reciente. */
async function conPostulaciones(cuantas: number) {
  const g = await negocioNuevo(db);
  const aviso = await avisoVisible(db, g, t);
  const personas: { cuenta: string; id: string }[] = [];
  for (let i = 0; i < cuantas; i++) {
    const cuenta = await personaConPerfil(db);
    personas.push({ cuenta, id: await postularComo(db, cuenta, aviso) });
  }
  return { g, aviso, personas };
}
interface P {
  cuenta: string;
  id: string;
}
type ConPostulaciones = Awaited<ReturnType<typeof conPostulaciones>>;
const persona = (c: ConPostulaciones, i: number) => {
  const p = c.personas[i];
  assert.isDefined(p);
  return p as { cuenta: string; id: string };
};

/** El negocio abre la postulación y la responde. */
const daElToque = (g: Negocio, id: string, toque: string) =>
  enNegocio(db, g, async () => {
    await leer(db, [id]);
    await responder(db, id, toque, toque === "esta_vez_no" ? "otra_persona" : null);
  });
const propone = (g: Negocio, id: string) => enNegocio(db, g, () => proponer(db, id));
const cancela = async (g: Negocio, e: string) => {
  const { version } = await entrevista(db, e);
  await enNegocio(db, g, () =>
    db.query("select empleo.cancelar_entrevista_del_negocio($1, $2, $3)", [op(), e, version]),
  );
};
const retira = (p: P) =>
  enPersona(db, p.cuenta, () =>
    db.query(
      "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
      [op(), p.id],
    ),
  );
/** La hora de una entrevista aceptada ya pasó: se lee realizada. */
const yaPaso = (e: string) =>
  db.query(
    `update empleo.entrevista set propuesta_en = now() - interval '3 days', aceptada_en = now() - interval '2 days',
       inicia_en = now() - interval '1 hour' where id = $1`,
    [e],
  );

/** La etapa de cada postulación del aviso, leída sin puertas. */
async function etapas(c: ConPostulaciones): Promise<Record<string, string>> {
  const r = await db.query<{ id: string; etapa: string }>(
    "select id, etapa from empleo.postulaciones_con_etapa($1, $2, null, null, null, null)",
    [c.g.negocio, c.aviso],
  );
  return Object.fromEntries(r.rows.map((f) => [f.id, f.etapa]));
}

/** Suma al equipo del negocio a una cuenta que ya existe, en todo el negocio o en un solo local. */
async function sumarAlNegocio(g: Negocio, cuenta: string, local: string | null = null) {
  const m = crypto.randomUUID();
  await db.query("insert into identidad.membresia (tenant_id, id, cuenta_id) values ($1, $2, $3)", [
    g.negocio,
    m,
    cuenta,
  ]);
  await db.query(
    "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id) values ($1, gen_random_uuid(), $2, 'encargado', $3)",
    [g.negocio, m, local],
  );
}

interface Fila {
  id: string;
  situacion: string;
  etapa: string;
  nombre: string | null;
  se_puede_responder: boolean;
  pasos: { toque: string; requiereMotivo: boolean }[];
  distrito: string | null;
  experiencia: string | null;
  es_suya: boolean;
  version: number;
  entrevista_situacion: string | null;
}
/** La lista del aviso por su puerta: toda, o la de una etapa. */
const lista = (
  c: ConPostulaciones,
  { etapa = null as string | null, cursor = null as string | null, limite = 50 } = {},
  cuenta = c.g.cuenta,
) =>
  enNegocio(
    db,
    c.g,
    async () =>
      (
        await db.query<Fila>("select * from empleo.postulaciones_del_aviso($1, $2, $3, $4)", [
          c.aviso,
          cursor,
          limite,
          etapa,
        ])
      ).rows,
    cuenta,
  );
const ids = (filas: readonly { id: string }[]) => filas.map((f) => f.id);
/** Lo que gastó y anotó el negocio al leer. */
const huella = async (g: Negocio) =>
  (
    await db.query(
      `select (select count(*)::int from control.postulacion_vista where negocio_id = $1) as vistas,
              (select count(*)::int from empleo.operacion where tenant_id = $1) as operaciones`,
      [g.negocio],
    )
  ).rows[0];

describe("RF-TAL-49: cada postulación está en una sola etapa", () => {
  it("RF-TAL-49 y RF-TAL-21: toda situación que el negocio puede ver tiene su etapa, y lo que no ve, ninguna", async () => {
    // Las situaciones salen de la regla de la tabla: una nueva sin etapa falla aquí, no esconde a nadie.
    const regla = await db.query<{ d: string }>(
      `select pg_get_constraintdef(oid) as d from pg_constraint
        where conrelid = 'empleo.postulacion'::regclass and conname = 'postulacion_situacion_valida'`,
    );
    const situaciones = [...(regla.rows[0]?.d ?? "").matchAll(/'([a-z_]+)'::text/g)].map(
      (m) => m[1],
    );
    assert.isAbove(situaciones.length, 5);
    const r = await db.query<{ s: string; e: string | null }>(
      "select s, empleo.etapa_de_postulacion(s, null) as e from unnest($1::text[]) s",
      [situaciones],
    );
    assert.deepEqual(Object.fromEntries(r.rows.map((f) => [f.s, f.e])), {
      enviada: "nuevos",
      me_interesa: "me_interesan",
      para_la_proxima: "para_la_proxima",
      esta_vez_no: "esta_vez_no",
      aviso_cerrado: "cerradas",
      aviso_vencido: "cerradas",
      retirada: null,
      olvidada: null,
    });
    const codigo = await enTransaccion(db, () =>
      codigoDeError(db, "select empleo.etapa_de_postulacion('una_nueva', null)"),
    );
    assert.strictEqual(codigo, "20000");
  });

  it("RF-TAL-49: cada respuesta del negocio lleva a su etapa, y sin respuesta es nueva aunque ya la abriera", async () => {
    const c = await conPostulaciones(5);
    await daElToque(c.g, persona(c, 0).id, "me_interesa");
    await daElToque(c.g, persona(c, 1).id, "para_la_proxima");
    await daElToque(c.g, persona(c, 2).id, "esta_vez_no");
    await enNegocio(db, c.g, () => leer(db, [persona(c, 3).id]));
    assert.deepEqual(await etapas(c), {
      [persona(c, 0).id]: "me_interesan",
      [persona(c, 1).id]: "para_la_proxima",
      [persona(c, 2).id]: "esta_vez_no",
      [persona(c, 3).id]: "nuevos",
      [persona(c, 4).id]: "nuevos",
    });
  });

  it("RF-TAL-49 y RF-TAL-14: con la entrevista propuesta, aceptada o realizada está en Entrevista; cancelada, vuelve a Me interesan", async () => {
    const c = await conPostulaciones(1);
    const p = persona(c, 0);
    const etapa = async () => (await etapas(c))[p.id];
    await daElToque(c.g, p.id, "me_interesa");
    const primera = await propone(c.g, p.id);
    assert.strictEqual(await etapa(), "entrevista", "propuesta");
    await enPersona(db, p.cuenta, () => aceptar(db, primera));
    assert.strictEqual(await etapa(), "entrevista", "aceptada");
    await yaPaso(primera);
    assert.strictEqual(await etapa(), "entrevista", "realizada");
    // Manda la última: otra que se cancela la devuelve, aunque la primera se haya realizado.
    const segunda = await propone(c.g, p.id);
    assert.strictEqual(await etapa(), "entrevista", "otra propuesta");
    await cancela(c.g, segunda);
    assert.strictEqual(await etapa(), "me_interesan", "la última, cancelada");
  });

  it("RF-TAL-49 y RF-TAL-14: la vigente manda aunque otra, ya cancelada, se haya anotado con una hora posterior", async () => {
    // Pasa si una propuesta empieza antes y entra después: propuesta_en es la hora en que empezó.
    const c = await conPostulaciones(1);
    const p = persona(c, 0);
    await daElToque(c.g, p.id, "me_interesa");
    await cancela(c.g, await propone(c.g, p.id));
    const vigente = await propone(c.g, p.id);
    await db.query(
      "update empleo.entrevista set propuesta_en = propuesta_en - interval '1 hour' where id = $1",
      [vigente],
    );
    const [f] = await lista(c);
    assert.deepEqual([f?.etapa, f?.entrevista_situacion], ["entrevista", "propuesta"]);
  });

  it("RF-TAL-49 y RF-TAL-12: quien recibió otra respuesta sale de Entrevista", async () => {
    const c = await conPostulaciones(1);
    const p = persona(c, 0);
    await daElToque(c.g, p.id, "me_interesa");
    await propone(c.g, p.id);
    await daElToque(c.g, p.id, "para_la_proxima");
    assert.strictEqual((await etapas(c))[p.id], "para_la_proxima");
  });

  it("RF-TAL-49 y RF-TAL-23: al vencer el aviso, quien esperaba pasa a Cerradas sin ningún trabajo, y los demás siguen donde estaban", async () => {
    const c = await conPostulaciones(3);
    await daElToque(c.g, persona(c, 0).id, "me_interesa");
    await daElToque(c.g, persona(c, 1).id, "para_la_proxima");
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 minute' where id = $1",
      [c.aviso],
    );
    assert.deepEqual(await etapas(c), {
      [persona(c, 0).id]: "me_interesan",
      [persona(c, 1).id]: "para_la_proxima",
      [persona(c, 2).id]: "cerradas",
    });
  });

  it("RF-TAL-49 y RF-TAL-23: con el aviso en corrección sigue en Nuevos; pasado el plazo, está en Cerradas", async () => {
    const c = await conPostulaciones(1);
    const corregirHasta = (cuando: string) =>
      db.query(
        `update empleo.aviso_publicado set situacion = 'cerrado', publicado_en = now() - interval '2 days',
           corregir_hasta = now() + $2::interval where id = $1`,
        [c.aviso, cuando],
      );
    await corregirHasta("1 day");
    assert.strictEqual((await etapas(c))[persona(c, 0).id], "nuevos");
    await corregirHasta("-1 minute");
    assert.strictEqual((await etapas(c))[persona(c, 0).id], "cerradas");
  });
});

const LAS_DOS_LISTAS = [
  "select * from empleo.postulaciones_del_aviso($1, null, 50)",
  "select * from empleo.postulantes_por_etapa($1, 50)",
];

describe("RF-TAL-10: la lista dice el nombre de quien el negocio ya abrió, y de nadie más", () => {
  it("RF-TAL-10: sin abrirla no entrega ningún dato de la persona ni deja responderla", async () => {
    const c = await conPostulaciones(1);
    const [f] = await lista(c);
    assert.strictEqual(f?.nombre, null);
    assert.isFalse(f?.se_puede_responder);
    assert.deepEqual([f?.pasos, f?.distrito, f?.experiencia], [[], null, null]);
    const todo = JSON.stringify(f);
    for (const dato of [
      PERFIL_COMPLETO.nombre,
      PERFIL_COMPLETO.distrito,
      PERFIL_COMPLETO.experiencia,
      PERFIL_COMPLETO.celular,
      persona(c, 0).cuenta,
    ])
      assert.notInclude(todo, dato as string);
  });

  it("RF-TAL-10: abierta, otro integrante que revisa en ese local lee el nombre, y no se anota otra vista ni baja el cupo", async () => {
    const c = await conPostulaciones(2);
    // Las dos eligieron su distrito y sus años de experiencia: la que nadie abrió tampoco los dice.
    const elegido = await eligieronDeLasListas(db, c.aviso);
    await enNegocio(db, c.g, () => leer(db, [persona(c, 0).id]));
    const antes = await huella(c.g);
    const encarga = await integrante(db, c.g, "encargado");
    for (const cuenta of [c.g.cuenta, encarga]) {
      const filas = await lista(c, {}, cuenta);
      assert.deepEqual(
        filas.map((f) => [f.id, f.nombre, f.se_puede_responder]),
        [
          [persona(c, 1).id, null, false],
          [persona(c, 0).id, PERFIL_COMPLETO.nombre, true],
        ],
      );
      // Solo el nombre, el distrito y los años de experiencia, que se eligen de una lista: ni el celular, ni la
      // cuenta, ni lo que escribió a mano, que puede traer un número.
      assert.deepEqual(
        filas.map((f) => [f.distrito, f.experiencia]),
        [
          [null, null],
          [elegido.distrito, elegido.experiencia],
        ],
      );
      assert.notInclude(JSON.stringify(filas), PERFIL_COMPLETO.experiencia as string);
      const claves = Object.keys(filas[1] ?? {});
      for (const k of ["copia", "cuenta_id", "celular_enviado"]) assert.notInclude(claves, k);
      assert.notInclude(JSON.stringify(filas), PERFIL_COMPLETO.celular as string);
    }
    assert.deepEqual(await huella(c.g), antes);
  });

  it("RF-TAL-10: el distrito que escribió a mano no sale en la lista: puede traer un celular", async () => {
    const c = await conPostulaciones(1);
    await db.query(
      `update empleo.postulacion set copia = copia || '{"distrito": "Ate, llámeme al 912345678"}' where aviso_publicado_id = $1`,
      [c.aviso],
    );
    await enNegocio(db, c.g, () => leer(db, [persona(c, 0).id]));
    for (const q of LAS_DOS_LISTAS) {
      const { rows } = await enNegocio(db, c.g, () => db.query<Fila>(q, [c.aviso]));
      assert.deepEqual(
        rows.map((f) => [f.nombre, f.distrito]),
        [[PERFIL_COMPLETO.nombre, null]],
      );
      assert.notInclude(JSON.stringify(rows), "912345678");
    }
  });

  it("RF-TAL-10: sin su vista anotada no dice nada de la persona, aunque quede la fecha en que se abrió", async () => {
    const c = await conPostulaciones(1);
    await eligieronDeLasListas(db, c.aviso);
    await db.query(
      "update empleo.postulacion set vista_primera_en = now() where aviso_publicado_id = $1",
      [c.aviso],
    );
    for (const q of LAS_DOS_LISTAS) {
      const { rows } = await enNegocio(db, c.g, () => db.query<Fila>(q, [c.aviso]));
      assert.deepEqual(
        rows.map((f) => [f.nombre, f.pasos, f.distrito, f.experiencia]),
        [[null, [], null, null]],
      );
    }
  });

  it("RF-TAL-10: al retirarse, bloquear al negocio o pedir el olvido, el nombre sale de la lista", async () => {
    const c = await conPostulaciones(4);
    const [a, b, d, queda] = [0, 1, 2, 3].map((i) => persona(c, i)) as [P, P, P, P];
    await enNegocio(db, c.g, () => leer(db, ids(c.personas)));
    assert.lengthOf(
      (await lista(c)).filter((f) => f.nombre),
      4,
    );
    await retira(a);
    await bloquear(db, b.cuenta, b.id);
    await enPersona(db, d.cuenta, () => db.query("select empleo.olvidar_persona($1)", [op()]));
    assert.deepEqual(ids(await lista(c)), [queda.id]);
  });

  it("RF-TAL-10 y RF-TAL-18: quien postuló antes de sumarse al negocio no lee su nombre ni se responde", async () => {
    const c = await conPostulaciones(1);
    const p = persona(c, 0);
    await enNegocio(db, c.g, () => leer(db, [p.id]));
    await sumarAlNegocio(c.g, p.cuenta);
    const [suya] = await lista(c, {}, p.cuenta);
    assert.deepEqual([suya?.es_suya, suya?.nombre, suya?.se_puede_responder], [true, null, false]);
    assert.deepEqual([suya?.pasos, suya?.distrito, suya?.experiencia], [[], null, null]);
    const [otra] = await lista(c);
    assert.deepEqual([otra?.es_suya, otra?.nombre], [false, PERFIL_COMPLETO.nombre]);
  });

  it("RF-TAL-49 y RF-TAL-12: se puede responder si está abierta y le queda una respuesta posible", async () => {
    const c = await conPostulaciones(3);
    await daElToque(c.g, persona(c, 0).id, "me_interesa");
    await daElToque(c.g, persona(c, 1).id, "esta_vez_no");
    await enNegocio(db, c.g, () => leer(db, [persona(c, 2).id]));
    const puede = async () =>
      Object.fromEntries((await lista(c)).map((f) => [f.id, f.se_puede_responder]));
    assert.deepEqual(await puede(), {
      [persona(c, 0).id]: true,
      [persona(c, 1).id]: false,
      [persona(c, 2).id]: true,
    });
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 minute' where id = $1",
      [c.aviso],
    );
    // Lo que la persona ya leyó cerrado no recibe respuesta (RF-TAL-23); quien está en Me interesa, sí.
    assert.deepEqual(await puede(), {
      [persona(c, 0).id]: true,
      [persona(c, 1).id]: false,
      [persona(c, 2).id]: false,
    });
  });
});

describe("RF-TAL-49 y RF-TAL-21: la lista de una etapa", () => {
  it("RF-TAL-49 y RF-TAL-21: trae solo las suyas, la más reciente primero, por páginas y sin repetir ni saltar aunque se responda en medio", async () => {
    const c = await conPostulaciones(6);
    await daElToque(c.g, persona(c, 2).id, "me_interesa");
    const nuevas = [5, 4, 3, 1, 0].map((i) => persona(c, i).id);
    assert.deepEqual(ids(await lista(c, { etapa: "nuevos" })), nuevas);
    assert.deepEqual(ids(await lista(c, { etapa: "me_interesan" })), [persona(c, 2).id]);
    assert.deepEqual(ids(await lista(c, { etapa: "cerradas" })), []);
    const primera = ids(await lista(c, { etapa: "nuevos", limite: 2 }));
    assert.deepEqual(primera, nuevas.slice(0, 2));
    // Otra persona del equipo responde la última de la página: el cursor ya no está en la etapa y sigue sirviendo.
    await daElToque(c.g, primera[1] as string, "para_la_proxima");
    const segunda = ids(
      await lista(c, { etapa: "nuevos", limite: 2, cursor: primera[1] as string }),
    );
    assert.deepEqual(segunda, nuevas.slice(2, 4));
    const tercera = ids(
      await lista(c, { etapa: "nuevos", limite: 2, cursor: segunda[1] as string }),
    );
    assert.deepEqual(tercera, nuevas.slice(4));
  });

  it("RF-TAL-49: seguir desde una postulación de otro aviso se rechaza, y desde una que se retiró sigue", async () => {
    const c = await conPostulaciones(3);
    const otro = await conPostulaciones(1);
    const codigo = (cursor: string) =>
      enNegocio(db, c.g, () =>
        codigoDeError(db, "select * from empleo.postulaciones_del_aviso($1, $2, 50)", [
          c.aviso,
          cursor,
        ]),
      );
    assert.strictEqual(await codigo(persona(otro, 0).id), "22023");
    assert.strictEqual(await codigo(op()), "22023");
    const p = persona(c, 1);
    await retira(p);
    assert.deepEqual(ids(await lista(c, { cursor: p.id })), [persona(c, 0).id]);
  });

  it("RF-TAL-49: el servidor de antes, que la llama con tres datos, recibe todas", async () => {
    const c = await conPostulaciones(2);
    await daElToque(c.g, persona(c, 0).id, "me_interesa");
    const r = await enNegocio(db, c.g, () =>
      db.query<{ id: string }>("select id from empleo.postulaciones_del_aviso($1, $2, $3)", [
        c.aviso,
        null,
        50,
      ]),
    );
    assert.deepEqual(ids(r.rows), [persona(c, 1).id, persona(c, 0).id]);
  });
});

interface FilaPorEtapa extends Fila {
  cuantas: number;
}
const porEtapa = (c: ConPostulaciones, limite = 50, cuenta = c.g.cuenta) =>
  enNegocio(
    db,
    c.g,
    async () =>
      (
        await db.query<FilaPorEtapa>("select * from empleo.postulantes_por_etapa($1, $2)", [
          c.aviso,
          limite,
        ])
      ).rows,
    cuenta,
  );
const cantidades = (filas: readonly FilaPorEtapa[]) =>
  Object.fromEntries(filas.map((f) => [f.etapa, f.cuantas]));

describe("RF-TAL-49: cuántas hay en cada etapa", () => {
  it("RF-TAL-49 y RF-TAL-39: las cantidades suman la lista, las filas son las mismas y Nuevos es lo que dice Mis avisos", async () => {
    const c = await conPostulaciones(7);
    await daElToque(c.g, persona(c, 0).id, "me_interesa");
    await daElToque(c.g, persona(c, 1).id, "me_interesa");
    await propone(c.g, persona(c, 1).id);
    await daElToque(c.g, persona(c, 2).id, "para_la_proxima");
    await daElToque(c.g, persona(c, 3).id, "esta_vez_no");
    const filas = await porEtapa(c);
    assert.deepEqual(cantidades(filas), {
      nuevos: 3,
      me_interesan: 1,
      entrevista: 1,
      para_la_proxima: 1,
      esta_vez_no: 1,
    });
    // Cada una está una sola vez, con los mismos datos que en la lista.
    const deLaLista = await lista(c);
    assert.lengthOf(filas, 7);
    const sinCuantas = new Map(filas.map(({ cuantas: _, ...f }) => [f.id, f]));
    for (const f of deLaLista) assert.deepEqual(sinCuantas.get(f.id), f);
    const enMisAvisos = await enNegocio(db, c.g, () =>
      db.query<{ n: number }>(
        "select esperan_respuesta as n from empleo.lo_que_espera_al_negocio(array[$1]::uuid[])",
        [c.aviso],
      ),
    );
    assert.strictEqual(enMisAvisos.rows[0]?.n, 3);
  });

  it("RF-TAL-49 y RF-TAL-21: con más que una página, la cantidad las cuenta todas y cada etapa sigue desde donde quedó", async () => {
    const c = await conPostulaciones(5);
    const primeras = await porEtapa(c, 2);
    assert.deepEqual(cantidades(primeras), { nuevos: 5 });
    assert.deepEqual(ids(primeras), [persona(c, 4).id, persona(c, 3).id]);
    const siguen = await lista(c, { etapa: "nuevos", limite: 50, cursor: persona(c, 3).id });
    assert.deepEqual(ids([...primeras, ...siguen]), ids([...c.personas].reverse()));
  });

  it("RF-TAL-49 y RF-TAL-10: contar y recorrer no gasta lecturas ni anota vistas, y dice el nombre solo de lo ya abierto", async () => {
    const c = await conPostulaciones(3);
    await enNegocio(db, c.g, () => leer(db, [persona(c, 0).id]));
    const antes = await huella(c.g);
    const filas = await porEtapa(c);
    await lista(c, { etapa: "nuevos" });
    assert.deepEqual(
      filas.map((f) => [f.id, f.nombre]),
      [
        [persona(c, 2).id, null],
        [persona(c, 1).id, null],
        [persona(c, 0).id, PERFIL_COMPLETO.nombre],
      ],
    );
    assert.deepEqual(await huella(c.g), antes);
  });

  it("RF-TAL-49, RF-TAL-09 y RF-TAL-13: quien se retira o bloquea al negocio deja de contar en su etapa", async () => {
    const c = await conPostulaciones(4);
    await daElToque(c.g, persona(c, 0).id, "me_interesa");
    await daElToque(c.g, persona(c, 1).id, "me_interesa");
    assert.deepEqual(cantidades(await porEtapa(c)), { nuevos: 2, me_interesan: 2 });
    await bloquear(db, persona(c, 0).cuenta, persona(c, 0).id);
    await retira(persona(c, 2));
    assert.deepEqual(cantidades(await porEtapa(c)), { nuevos: 1, me_interesan: 1 });
  });

  it("RF-TAL-49 y RF-TAL-18: quien no revisa en ese local, u otro negocio, no recibe las etapas ni pasando el número del aviso", async () => {
    const c = await conPostulaciones(1);
    const otro = await conPostulaciones(0);
    const codigo = (g: Negocio, cuenta: string) =>
      enNegocio(
        db,
        g,
        () => codigoDeError(db, "select * from empleo.postulantes_por_etapa($1, 50)", [c.aviso]),
        cuenta,
      );
    assert.strictEqual(await codigo(c.g, await integrante(db, c.g, "vendedor")), "CV044");
    assert.strictEqual(await codigo(otro.g, otro.g.cuenta), "CV043");
  });

  it("RF-TAL-10, RF-TAL-49 y RF-TAL-18: quien revisa solo en otro local no recibe ninguna de las dos listas", async () => {
    const c = await conPostulaciones(1);
    const otro = crypto.randomUUID();
    await db.query(
      `insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, zona_horaria)
       select tenant_id, $2, empresa_id, 'Segundo local', 'Calle 2', 'Distrito 2', 'UTC'
         from nucleo.establecimiento where tenant_id = $1 and id = $3`,
      [c.g.negocio, otro, c.g.local],
    );
    const cuenta = await cuentaDePrueba(db);
    await sumarAlNegocio(c.g, cuenta, otro);
    for (const llamada of [
      "select * from empleo.postulantes_por_etapa($1, 50)",
      "select * from empleo.postulaciones_del_aviso($1, null, 50)",
    ])
      assert.strictEqual(
        await enNegocio(db, c.g, () => codigoDeError(db, llamada, [c.aviso]), cuenta),
        "CV043",
      );
  });

  it("RF-TAL-49, RF-TAL-16 y RF-TAL-23: Cerradas también se cuenta, y a quien pidió el olvido no", async () => {
    const c = await conPostulaciones(3);
    await enPersona(db, persona(c, 0).cuenta, () =>
      db.query("select empleo.olvidar_persona($1)", [op()]),
    );
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 minute' where id = $1",
      [c.aviso],
    );
    assert.deepEqual(cantidades(await porEtapa(c)), { cerradas: 2 });
  });

  it("RF-TAL-49: un aviso sin postulaciones no trae ninguna", async () => {
    assert.deepEqual(await porEtapa(await conPostulaciones(0)), []);
  });
});

interface Seguimiento {
  abierta: boolean;
  pasos: { toque: string; requiereMotivo: boolean }[];
  motivos: { codigo: string; clave: string }[];
  version: number;
}
const seguimiento = (c: ConPostulaciones, id: string) =>
  enNegocio(db, c.g, async () => {
    const r = await db.query<{ s: Seguimiento }>(
      "select empleo.seguimiento_de_postulacion($1) as s",
      [id],
    );
    return r.rows[0]?.s as Seguimiento;
  });

describe("RF-TAL-12 y RF-TAL-49: el seguimiento trae lo que hace falta para responder desde la lista", () => {
  it("RF-TAL-12 y RF-TAL-49: abierta, trae los mismos toques y motivos que la ficha, sin gastar lecturas", async () => {
    const c = await conPostulaciones(1);
    const p = persona(c, 0);
    const deLaFicha = await enNegocio(db, c.g, async () => {
      const r = await db.query<{ pasos: unknown; motivos: unknown }>(
        "select pasos, motivos from empleo.leer_postulaciones($1, array[$2]::uuid[])",
        [op(), p.id],
      );
      return r.rows[0];
    });
    const antes = await huella(c.g);
    const s = await seguimiento(c, p.id);
    assert.isTrue(s.abierta);
    assert.deepEqual({ pasos: s.pasos, motivos: s.motivos }, deLaFicha as object);
    assert.sameMembers(
      s.pasos.map((x) => x.toque),
      ["me_interesa", "para_la_proxima", "esta_vez_no"],
    );
    assert.isNotEmpty(s.motivos);
    assert.deepEqual(await huella(c.g), antes);
  });

  it("RF-TAL-49 y RF-TAL-10: una que nadie abrió no trae ninguno, y responderla se rechaza", async () => {
    const c = await conPostulaciones(1);
    const p = persona(c, 0);
    const s = await seguimiento(c, p.id);
    assert.deepEqual([s.abierta, s.pasos, s.motivos], [false, [], []]);
    const codigo = await enNegocio(db, c.g, () =>
      codigoDeError(db, "select empleo.responder($1, $2, 'me_interesa', null, $3)", [
        op(),
        p.id,
        s.version,
      ]),
    );
    assert.strictEqual(codigo, "CV069");
  });

  it("RF-TAL-49 y RF-TAL-23: lo que ya terminó no tiene ningún toque, aunque se haya abierto", async () => {
    const c = await conPostulaciones(1);
    const p = persona(c, 0);
    await enNegocio(db, c.g, () => leer(db, [p.id]));
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 minute' where id = $1",
      [c.aviso],
    );
    const s = await seguimiento(c, p.id);
    assert.deepEqual([s.abierta, s.pasos, s.motivos], [true, [], []]);
  });

  it("RF-TAL-49 y RF-TAL-10: responder otro día lo que ya estaba abierto cambia de etapa y no gasta otra lectura", async () => {
    const c = await conPostulaciones(1);
    const p = persona(c, 0);
    // La abrió ayer: lo anotado no se cambia, así que se anota directamente con esa fecha.
    await db.query(
      `insert into control.postulacion_vista (id, negocio_id, postulacion_id, membresia_id, leido_en, fecha_local, usa_cupo, puerta)
       select gen_random_uuid(), $1, $2, m.id, now() - interval '1 day', current_date - 1, true, 'leer_postulaciones'
         from identidad.membresia m where m.tenant_id = $1 and m.cuenta_id = $3`,
      [c.g.negocio, p.id, c.g.cuenta],
    );
    await db.query(
      "update empleo.postulacion set vista_primera_en = now() - interval '1 day' where id = $1",
      [p.id],
    );
    const vistas = async () => ((await huella(c.g)) as { vistas: number }).vistas;
    const antes = await vistas();
    const { version } = await seguimiento(c, p.id);
    await enNegocio(db, c.g, () =>
      db.query("select empleo.responder($1, $2, 'me_interesa', null, $3)", [op(), p.id, version]),
    );
    assert.strictEqual((await lista(c))[0]?.etapa, "me_interesan");
    assert.strictEqual(await vistas(), antes);
  });
});
