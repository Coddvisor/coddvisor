// Revisión adversaria de R15, la primera entrevista por llamada (RF-TAL-14 y
// RF-TAL-25). Cada prueba es un hallazgo de los revisores: falló con la
// migración 20261224090000_primera_entrevista_por_llamada.sql como estaba y
// pasa con su arreglo. Cerrado por defecto: lo que no es una persona jurídica
// con su RUC activo y habido cuenta como persona natural.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import { columnas, restosDeLaCuenta, sha256 } from "./salida.ts";
import {
  aceptar,
  type Caso,
  corridaA,
  direccionVerificada,
  type Equipo,
  enDias,
  enEquipo,
  enNegocio,
  enPersona,
  equipo,
  huellaDeHoy,
  type Negocio,
  negocioNuevo,
  postulacionCon,
  proponer,
  rucConsultado,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
}, 600_000);
afterAll(async () => {
  await db.close();
});

/** Lo que anotaría la ruta de publicar con lo que responde la consulta del país. */
const anotar = (g: Negocio, situacion: string, natural: boolean) =>
  enNegocio(db, g, () =>
    db.query(
      "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), $1, $2, 'consulta', clock_timestamp())",
      [situacion, natural],
    ),
  );

const intentar = (c: Caso, modalidad: "en_local" | "por_llamada" = "en_local") =>
  enNegocio(db, c.g, () =>
    codigoDeError(db, "select empleo.proponer_entrevista($1, $2, $3::date, '10:00'::time, $4)", [
      crypto.randomUUID(),
      c.id,
      enDias(1),
      modalidad,
    ]),
  );

const verificar = async (g: Negocio, local: string = g.local, huella?: string) => {
  const vista = huella ?? (await huellaDeHoy(db, g, local));
  return enEquipo(db, t, () =>
    codigoDeError(db, "select empleo.verificar_direccion_del_local($1, $2, true, $3)", [
      g.negocio,
      local,
      vista,
    ]),
  );
};

const seguimiento = (c: Caso) =>
  enNegocio(
    db,
    c.g,
    async () =>
      (
        await db.query<{ s: { enLocal: { permitido: boolean; motivo: string | null } } }>(
          "select empleo.seguimiento_de_postulacion($1) as s",
          [c.id],
        )
      ).rows[0]?.s,
  );

const casoDelPrimerAviso = async (g: Negocio) =>
  (
    await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where negocio_id = $1 and motivo_de_entrada = 'primer_aviso'",
      [g.negocio],
    )
  ).rows[0]?.id as string;

const leerCaso = async (g: Negocio) => {
  const rev = await casoDelPrimerAviso(g);
  return enEquipo(
    db,
    t,
    async () =>
      (
        await db.query<{ c: { direccionDelLocal: Record<string, unknown> | null } }>(
          "select empleo.leer_caso($1) as c",
          [rev],
        )
      ).rows[0]?.c,
  );
};

describe("Revisión de R15: cerrado por defecto en la base (RF-TAL-14)", () => {
  it("RF-TAL-14: un RUC que no existe (persona_natural = false) cuenta como persona natural", async () => {
    const c = await postulacionCon(db, t);
    // consultaFalsaDelRuc respondía así a un RUC 10 con un número mal escrito.
    await anotar(c.g, "no_existe", false);
    const s = await seguimiento(c);
    assert.deepEqual(
      { motivo: s?.enLocal.motivo, verificar: await verificar(c.g) },
      { motivo: "persona_natural", verificar: "CV172" },
    );
    assert.isNull((await leerCaso(c.g))?.direccionDelLocal);
  });

  it("RF-TAL-25: un RUC 10 mal escrito no deja verificar la dirección de su local (CV172)", async () => {
    const g = await negocioNuevo(db, { nombre: "N", ruc: "10123456780", direccion: "Mi casa" });
    await enNegocio(db, g, () =>
      db.query(
        "select empleo.anotar_verificacion('10123456780', 'no_existe', false, 'consulta', now())",
      ),
    );
    assert.strictEqual(await verificar(g), "CV172");
  });

  it("RF-TAL-14: un RUC no habido o de baja tampoco abre la primera en el local, aunque tuviera la marca", async () => {
    for (const situacion of ["no_habido", "de_baja"]) {
      const c = await postulacionCon(db, t);
      await direccionVerificada(db, c.g, t);
      await anotar(c.g, situacion, false);
      // Proponer ya no llega: un RUC no habido o de baja saca el aviso de la vista.
      assert.strictEqual((await seguimiento(c))?.enLocal.motivo, "persona_natural", situacion);
      assert.strictEqual(await verificar(c.g), "CV172", situacion);
    }
  });
});

describe("Revisión de R15: sospechas baratas de cerrar (RF-TAL-14)", () => {
  it("RF-TAL-14: un local que no está activo no recibe la primera entrevista, aunque tenga la marca", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    await db.query(
      "update nucleo.establecimiento set estado = 'inactivo' where tenant_id = $1 and id = $2",
      [c.g.negocio, c.g.local],
    );
    assert.deepEqual((await seguimiento(c))?.enLocal, {
      permitido: false,
      motivo: "direccion_sin_verificar",
    });
  });

  it("RF-TAL-14: una marca anterior a una consulta que dijo persona natural no vuelve a valer", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    await rucConsultado(db, c.g, true);
    await rucConsultado(db, c.g, false);
    assert.strictEqual(await intentar(c), "CV171");
    // Con una marca nueva, posterior a la consulta, sí.
    await direccionVerificada(db, c.g, t);
    assert.isNull(await intentar(c));
  });
});

/** Lo que ve la persona de su entrevista. */
const miEntrevista = (c: Caso) =>
  enPersona(
    db,
    c.cuenta,
    async () =>
      (
        await db.query<{ e: Record<string, unknown> | null }>(
          "select empleo.mi_entrevista($1) as e",
          [c.id],
        )
      ).rows[0]?.e ?? null,
  );

/** La primera entrevista, en el local verificado. */
const primeraEnElLocal = async (c: Caso) => {
  await direccionVerificada(db, c.g, t);
  return enNegocio(db, c.g, () =>
    proponer(db, c.id, enDias(1), "10:00", crypto.randomUUID(), "en_local"),
  );
};

describe("Revisión de R15: la dirección que recibe la persona es la que se verificó (RF-TAL-14)", () => {
  it("RF-TAL-14: el negocio no muda la dirección después de proponer la primera en el local: aceptar falla (CV171)", async () => {
    const c = await postulacionCon(db, t);
    const e = await primeraEnElLocal(c);
    // Con la entrevista ya propuesta, la dirección del local cambia por una que
    // nadie verificó. La aplicación no escribe el local directo (BD-05, «Lo que
    // cambia solo por una puerta»): lo cambia el dueño de la base, como lo
    // cambiaría la puerta que algún día edite un local.
    await db.query(
      "update nucleo.establecimiento set direccion = 'Casa sin verificar 123' where tenant_id = $1 and id = $2",
      [c.g.negocio, c.g.local],
    );
    const v = (
      await db.query<{ v: number }>("select version as v from empleo.entrevista where id = $1", [e])
    ).rows[0]?.v;
    const codigo = await enPersona(db, c.cuenta, () =>
      codigoDeError(db, "select empleo.aceptar_entrevista($1, $2, $3)", [
        crypto.randomUUID(),
        e,
        v,
      ]),
    );
    assert.strictEqual(codigo, "CV171");
    const vista = await miEntrevista(c);
    assert.isNull(vista?.direccion ?? null);
    assert.strictEqual(vista?.direccionPorRevisar, true);
    const s = await enNegocio(
      db,
      c.g,
      async () =>
        (
          await db.query<{ s: { entrevista: Record<string, unknown> } }>(
            "select empleo.seguimiento_de_postulacion($1) as s",
            [c.id],
          )
        ).rows[0]?.s,
    );
    assert.strictEqual(s?.entrevista.direccionPorRevisar, true);
  });

  it("RF-TAL-14: si la dirección cambia después de aceptar la primera en el local, la persona no recibe una dirección que nadie verificó", async () => {
    const c = await postulacionCon(db, t);
    const e = await primeraEnElLocal(c);
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    const antes = await miEntrevista(c);
    assert.strictEqual(antes?.direccion, "D");
    assert.strictEqual(antes?.direccionPorRevisar, false);
    await db.query(
      "update nucleo.establecimiento set direccion = 'Una casa sin revisar 123' where tenant_id = $1 and id = $2",
      [c.g.negocio, c.g.local],
    );
    const vista = await miEntrevista(c);
    assert.isNull(vista?.direccion ?? null);
    assert.strictEqual(vista?.direccionPorRevisar, true);
  });

  it("RF-TAL-14: cambiar el aviso de local no lleva la primera entrevista en el local a una dirección sin verificar", async () => {
    const c = await postulacionCon(db, t);
    const e = await primeraEnElLocal(c);
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    // Por las puertas del negocio: suma un local (sin verificar), cierra el
    // aviso, lo guarda en el local nuevo y lo vuelve a publicar.
    const casa = "Calle de mi casa 123";
    await enNegocio(db, c.g, async () => {
      const otro = (
        await db.query<{ id: string }>(
          "select identidad.agregar_local($1, 'Casa', $2, 'Distrito', 'XA-01', 'UTC') as id",
          [crypto.randomUUID(), casa],
        )
      ).rows[0]?.id;
      await db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), c.aviso],
      );
      const v = (
        await db.query<{ v: number }>("select version as v from empleo.aviso where id = $1", [
          c.aviso,
        ])
      ).rows[0]?.v;
      await db.query(
        "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', false, $4::jsonb, $5)",
        [
          crypto.randomUUID(),
          c.aviso,
          otro,
          JSON.stringify([
            { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
          ]),
          v,
        ],
      );
      await db.query("select empleo.publicar_aviso($1, $2, 'borrador')", [
        crypto.randomUUID(),
        c.aviso,
      ]);
    });
    const mia = await miEntrevista(c);
    assert.strictEqual(mia?.modalidad, "en_local");
    // La entrevista recuerda su local: la dirección es la que le dijeron.
    assert.strictEqual(mia?.direccion, "D");
  });

  it("RF-TAL-14: desde la segunda entrevista, en el local de una persona jurídica, nada cambia", async () => {
    const c = await postulacionCon(db, t);
    const primera = await enNegocio(db, c.g, () => proponer(db, c.id, enDias(1)));
    await enPersona(db, c.cuenta, () => aceptar(db, primera));
    await db.query(
      `update empleo.entrevista set ${corridaA("now() - interval '1 hour'")} where id = $1`,
      [primera],
    );
    const segunda = await enNegocio(db, c.g, () =>
      proponer(db, c.id, enDias(2), "10:00", crypto.randomUUID(), "en_local"),
    );
    await enPersona(db, c.cuenta, () => aceptar(db, segunda));
    const vista = await miEntrevista(c);
    assert.strictEqual(vista?.direccion, "D");
    assert.strictEqual(vista?.direccionPorRevisar, false);
  });
});

describe("Revisión de R15: el equipo verifica la dirección que vio (RF-TAL-25)", () => {
  it("RF-TAL-25: el caso trae la huella de la dirección, y con ella se verifica", async () => {
    const c = await postulacionCon(db, t);
    const caso = (await leerCaso(c.g))?.direccionDelLocal as { direccion: string; huella: string };
    assert.strictEqual(caso.direccion, "D");
    assert.match(caso.huella, /^[0-9a-f]{64}$/);
    assert.isNull(await verificar(c.g, c.g.local, caso.huella));
    assert.isNull(await intentar(c));
  });

  it("RF-TAL-25: si la dirección cambia entre que el equipo lee el caso y verifica, no se verifica (CV173)", async () => {
    const c = await postulacionCon(db, t);
    const caso = (await leerCaso(c.g)) as { direccionDelLocal: { huella: string } };
    const vista = caso.direccionDelLocal.huella;
    // Entre que el equipo lee el caso y pulsa «verificar», la dirección cambia.
    // La cambia el dueño de la base: la aplicación no escribe el local directo (BD-05).
    await db.query(
      "update nucleo.establecimiento set direccion = 'Casa sin verificar 456' where tenant_id = $1 and id = $2",
      [c.g.negocio, c.g.local],
    );
    assert.strictEqual(await verificar(c.g, c.g.local, vista), "CV173");
    assert.strictEqual(await intentar(c), "CV171");
  });

  it("RF-TAL-25: revocar no pide la huella: quitar la marca siempre se puede", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    const codigo = await enEquipo(db, t, () =>
      codigoDeError(db, "select empleo.verificar_direccion_del_local($1, $2, false, null)", [
        c.g.negocio,
        c.g.local,
      ]),
    );
    assert.isNull(codigo);
    assert.strictEqual(await intentar(c), "CV171");
  });
});

describe("Revisión de R15: la huella de la dirección no se confirma con una lista (RF-TAL-14)", () => {
  it("RF-TAL-14: la huella va firmada con el secreto de la base, y la columna es [personal] sin resúmenes (BD-17)", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    const fila = (
      await db.query<{ huella: string; distrito: string; division: string }>(
        `select d.huella_de_la_direccion as huella, l.distrito, l.division_territorial as division
           from control.direccion_verificada d
           join nucleo.establecimiento l on l.tenant_id = d.negocio_id and l.id = d.establecimiento_id
          where d.negocio_id = $1`,
        [c.g.negocio],
      )
    ).rows[0] as { huella: string; distrito: string; division: string };
    // Con el distrito y la división (los dice el aviso público) y una lista de
    // direcciones, un SHA-256 sin secreto se confirmaba. jsonb::text ordena las
    // claves por largo: distrito, division, direccion.
    const candidata = `{"distrito": ${JSON.stringify(fila.distrito.toLowerCase())}, "division": ${JSON.stringify(fila.division.toLowerCase())}, "direccion": "d"}`;
    assert.isFalse(sha256(candidata) === fila.huella, "la huella se confirma sin el secreto");
    const col = (
      await db.query<{ comentario: string; estadisticas: number }>(
        `select col_description(c.oid, a.attnum) as comentario, coalesce(a.attstattarget, -1)::int as estadisticas
           from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
          where n.nspname = 'control' and c.relname = 'direccion_verificada' and a.attname = 'huella_de_la_direccion'`,
      )
    ).rows[0];
    assert.match(col?.comentario ?? "", /^\[(personal|sensible)\]/);
    assert.notInclude(col?.comentario ?? "", "No guarda la dirección");
    assert.strictEqual(col?.estadisticas, 0);
  });
});

describe("Revisión de R15: quién marcó la dirección deja de decirse (RF-TAL-25)", () => {
  it("RF-TAL-25: antes del plazo, nadie vacía quién marcó, y una marca nace con quién", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    await db.exec("begin");
    const vaciar = await codigoDeError(
      db,
      "update control.direccion_verificada set verificada_por = null where negocio_id = $1",
      [c.g.negocio],
    );
    const sinQuien = await codigoDeError(
      db,
      "insert into control.direccion_verificada (id, negocio_id, establecimiento_id, huella_de_la_direccion, esta_verificada, fuente, verificada_por, verificada_en) values (gen_random_uuid(), $1, $2, repeat('a', 64), true, 'equipo', null, now())",
      [c.g.negocio, c.g.local],
    );
    await db.exec("rollback");
    assert.deepEqual({ vaciar, sinQuien }, { vaciar: "CV002", sinQuien: "23502" });
  });

  it("RF-TAL-16: olvidar a quien fue del equipo deja su cuenta en la marca solo con el motivo de lo anotado (GUARDAN_LA_CUENTA)", async () => {
    const e = await equipo(db);
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, e);
    await db.query(
      "update control.equipo_coddvisor set vigente_hasta = now() - interval '1 second', vigente_desde = now() - interval '2 hours' where cuenta_id = $1",
      [e.cuenta],
    );
    await enPersona(db, e.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    const restos = await restosDeLaCuenta(db, await columnas(db), e.cuenta);
    assert.notInclude(
      restos,
      "control.direccion_verificada.verificada_por",
      JSON.stringify(restos),
    );
  });

  // La última del archivo: cambia la política de los años con nombre para toda la base.
  it("RF-TAL-25: pasados los años de la política, la marca de la dirección no dice quién la puso", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    await db.query(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), null, 'talento.anios_con_nombre_en_lo_anotado', current_date, 0, 'prueba')",
    );
    let cursor: string | null = null;
    for (let i = 0; i < 20; i++) {
      await db.exec("begin");
      try {
        await db.exec("set local role coddvisor_trabajos");
        const v = (
          await db.query<{ r: Record<string, number | string | null> }>(
            "select empleo.trabajo_anonimizar_vencidos(500, $1) as r",
            [cursor],
          )
        ).rows[0]?.r as Record<string, number | string | null>;
        await db.exec("commit");
        cursor = (v.cursor as string | null) ?? null;
        if (!cursor && Object.entries(v).every(([k, n]) => k === "cursor" || n === 0)) break;
      } catch (e) {
        await db.exec("rollback");
        throw e;
      }
    }
    const r = await db.query<{ n: number; marcas: number }>(
      "select count(*) filter (where verificada_por is not null)::int as n, count(*)::int as marcas from control.direccion_verificada",
    );
    assert.strictEqual(r.rows[0]?.n, 0, "la marca sigue diciendo quién del equipo la puso");
    assert.isAbove(r.rows[0]?.marcas ?? 0, 0, "las marcas siguen, sin quién");
  });
});
