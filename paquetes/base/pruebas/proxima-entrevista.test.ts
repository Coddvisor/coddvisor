// R51, T4 y T5 (RF-TAL-58, RF-TAL-10): cuántas entrevistas aceptadas tiene el negocio en los próximos días y, de la más
// cercana, el día, la hora en el huso de su local y el primer nombre. Con el rol de la aplicación, como el servidor.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import {
  aceptar,
  avisoVisible,
  bloquear,
  type Equipo,
  enDias,
  enNegocio,
  enPersona,
  equipo,
  integrante,
  leer,
  type Negocio,
  negocioNuevo,
  otroLocal,
  PERFIL_COMPLETO,
  personaConPerfil,
  postularComo,
  proponer,
  responder,
  retirarAviso,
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

interface Fila {
  dias: number;
  cuantas: number;
  inicia_en: Date | null;
  zona_horaria: string | null;
  primer_nombre: string | null;
}
const proxima = (g: Negocio, cuenta = g.cuenta) =>
  enNegocio(
    db,
    g,
    async () =>
      (await db.query<Fila>("select * from empleo.proxima_entrevista_del_negocio()")).rows[0],
    cuenta,
  );

/** Una persona con su entrevista aceptada, mañana si no se dice otra cosa. */
async function conEntrevista(
  g: Negocio,
  aviso: string,
  nombre = "Ana Torres",
  aceptada = true,
  dia = enDias(1),
) {
  const cuenta = await personaConPerfil(db, { ...PERFIL_COMPLETO, nombre });
  const id = await postularComo(db, cuenta, aviso);
  const entrevista = await enNegocio(db, g, async () => {
    await leer(db, [id]);
    await responder(db, id, "me_interesa");
    return proponer(db, id, dia);
  });
  if (aceptada) await enPersona(db, cuenta, () => aceptar(db, entrevista));
  return { cuenta, id, entrevista };
}
/** La mueve a un momento: lo que en la vida pasa solo con el tiempo. */
const mover = (entrevista: string, cuando: string) =>
  db.query(`update empleo.entrevista set inicia_en = ${cuando} where id = $1`, [entrevista]);
async function negocioConAviso() {
  const g = await negocioNuevo(db);
  return { g, aviso: await avisoVisible(db, g, t) };
}

describe("RF-TAL-58: las entrevistas de los próximos días", () => {
  it("RF-TAL-58: sin ninguna, cero; con dos, las cuenta y dice la más cercana con su primer nombre", async () => {
    const { g, aviso } = await negocioConAviso();
    assert.deepEqual(await proxima(g), {
      dias: 7,
      cuantas: 0,
      inicia_en: null,
      zona_horaria: null,
      primer_nombre: null,
    });
    const lejos = await conEntrevista(g, aviso, "Luis Quispe");
    await mover(lejos.entrevista, "now() + interval '3 days'");
    await conEntrevista(g, aviso, "  Ana   Torres ");
    const f = await proxima(g);
    assert.deepInclude(f, { cuantas: 2, zona_horaria: "UTC", primer_nombre: "Ana" });
    assert.strictEqual(f?.inicia_en?.toISOString(), `${enDias(1)}T10:00:00.000Z`);
  });

  it("RF-TAL-58: cuenta la de dentro de siete días, a cualquier hora, y no la de ocho", async () => {
    const { g, aviso } = await negocioConAviso();
    const e = await conEntrevista(g, aviso);
    const elDia = (n: number, hora: string) =>
      mover(e.entrevista, `date_trunc('day', now(), 'UTC') + interval '${n} days ${hora}'`);
    await elDia(7, "23 hours 59 minutes");
    assert.strictEqual((await proxima(g))?.cuantas, 1);
    await elDia(8, "0 hours");
    assert.strictEqual((await proxima(g))?.cuantas, 0);
  });

  it("RF-TAL-58: los días se cuentan por el calendario del local, no por el de la base", async () => {
    const { g } = await negocioConAviso();
    // Catorce horas adelante: allá ya puede ser el día siguiente.
    const zona = "Pacific/Kiritimati";
    const local = await otroLocal(db, g, zona);
    const enElOtro = await avisoVisible(db, { ...g, local }, t);
    const e = await conEntrevista(g, enElOtro, "Ana Torres", true, enDias(3));
    const elDia = (n: number, hora: string) =>
      mover(
        e.entrevista,
        `((now() at time zone '${zona}')::date + interval '${n} days ${hora}') at time zone '${zona}'`,
      );
    await elDia(7, "23 hours 59 minutes");
    assert.deepInclude(await proxima(g), { cuantas: 1, zona_horaria: zona });
    await elDia(8, "0 hours");
    assert.strictEqual((await proxima(g))?.cuantas, 0);
  });

  it("RF-TAL-58: propuesta, cancelada o con su hora ya pasada, no cuenta", async () => {
    const { g, aviso } = await negocioConAviso();
    await conEntrevista(g, aviso, "Ana Torres", false);
    assert.strictEqual((await proxima(g))?.cuantas, 0, "propuesta");
    const e = await conEntrevista(g, aviso);
    assert.strictEqual((await proxima(g))?.cuantas, 1, "control: aceptada");
    await mover(e.entrevista, "now() - interval '1 minute'");
    assert.strictEqual((await proxima(g))?.cuantas, 0, "ya pasó");
    const c = await conEntrevista(g, aviso);
    await enPersona(db, c.cuenta, () =>
      db.query(
        "select empleo.cancelar_mi_entrevista(gen_random_uuid(), $1, (select version from empleo.entrevista where id = $1))",
        [c.entrevista],
      ),
    );
    assert.strictEqual((await proxima(g))?.cuantas, 0, "cancelada");
  });

  it("RF-TAL-58: el aviso ya cerrado no quita la entrevista: la persona igual va a ir", async () => {
    const { g, aviso } = await negocioConAviso();
    await conEntrevista(g, aviso);
    await db.query("update empleo.aviso set situacion = 'cerrado' where id = $1", [aviso]);
    assert.strictEqual((await proxima(g))?.cuantas, 1);
  });
});

describe("RF-TAL-10: de la persona sale solo el primer nombre, y solo si ya se podía ver", () => {
  it("RF-TAL-10: retirarse, bloquear, olvidarse y el retiro del equipo la sacan, con su nombre", async () => {
    const irse: Readonly<
      Record<string, (c: { cuenta: string; id: string; aviso: string }) => Promise<unknown>>
    > = {
      retirarse: (c) =>
        enPersona(db, c.cuenta, () =>
          db.query("select empleo.retirar_postulacion(gen_random_uuid(), $1, 'me_interesa')", [
            c.id,
          ]),
        ),
      bloquear: (c) => bloquear(db, c.cuenta, c.id),
      olvidarse: (c) =>
        enPersona(db, c.cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())")),
      "el equipo retira el aviso": (c) => retirarAviso(db, t, c.aviso),
    };
    for (const [como, hacer] of Object.entries(irse)) {
      const { g, aviso } = await negocioConAviso();
      const e = await conEntrevista(g, aviso);
      assert.strictEqual((await proxima(g))?.primer_nombre, "Ana", `control: ${como}`);
      await hacer({ ...e, aviso });
      assert.deepInclude(await proxima(g), { cuantas: 0, primer_nombre: null }, como);
    }
  });

  it("RF-TAL-10: la postulación de quien mira cuenta, sin su nombre", async () => {
    const { g, aviso } = await negocioConAviso();
    const e = await conEntrevista(g, aviso);
    const m = crypto.randomUUID();
    // Postuló y después se sumó al negocio: se le da la membresía a su misma cuenta.
    await db.query(
      `insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion)
         values ($1, $2, $3, false, 'activa')`,
      [g.negocio, m, e.cuenta],
    );
    await db.query(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'encargado')",
      [g.negocio, m],
    );
    assert.deepInclude(await proxima(g, e.cuenta), { cuantas: 1, primer_nombre: null });
    assert.strictEqual((await proxima(g))?.primer_nombre, "Ana", "la dueña sí lo ve");
  });

  it("RF-TAL-10: solo la primera palabra, aunque la separe un espacio pegado de otro lado o empiece con uno", async () => {
    const { g, aviso } = await negocioConAviso();
    const e = await conEntrevista(g, aviso);
    for (const nombre of [
      "Ana\u00a0Torres",
      "Ana\u202fTorres",
      "Ana\u200bTorres",
      "\tAna Torres",
      "\u00a0Ana\nTorres",
      "Ana",
    ]) {
      await db.query(
        "update empleo.postulacion set copia = jsonb_set(copia, '{nombre}', to_jsonb($2::text)) where id = $1",
        [e.id, nombre],
      );
      assert.strictEqual((await proxima(g))?.primer_nombre, "Ana", JSON.stringify(nombre));
    }
  });

  it("RF-TAL-10: si el negocio no la abrió, no dice el nombre", async () => {
    const { g, aviso } = await negocioConAviso();
    const e = await conEntrevista(g, aviso);
    await db.query("update empleo.postulacion set vista_primera_en = null where id = $1", [e.id]);
    assert.deepInclude(await proxima(g), { cuantas: 1, primer_nombre: null });
  });

  it("RF-TAL-18: el encargado de un local no recibe la de otro; quien no revisa no recibe fila", async () => {
    const { g, aviso } = await negocioConAviso();
    await conEntrevista(g, aviso);
    const local = await otroLocal(db, g);
    assert.strictEqual(
      (await proxima(g, await integrante(db, g, "encargado", local)))?.cuantas,
      0,
      "la de otro local",
    );
    assert.strictEqual(
      (await proxima(g, await integrante(db, g, "encargado", g.local)))?.cuantas,
      1,
    );
    assert.isUndefined(await proxima(g, await integrante(db, g, "vendedor")));
  });

  it("RF-TAL-10: mirar no gasta lecturas ni anota una vista", async () => {
    const { g, aviso } = await negocioConAviso();
    await conEntrevista(g, aviso);
    const huella = async () =>
      (
        await db.query(
          `select (select count(*)::int from control.postulacion_vista where negocio_id = $1) as vistas,
                  (select count(*)::int from empleo.operacion where tenant_id = $1) as operaciones`,
          [g.negocio],
        )
      ).rows[0];
    const antes = await huella();
    await proxima(g);
    assert.deepEqual(await huella(), antes);
  });
});

describe("RF-TAL-58: los días son un dato", () => {
  it("RF-TAL-58: cero o un número negativo se rechaza", async () => {
    for (const valor of [0, -1])
      assert.strictEqual(
        await enTransaccion(db, () =>
          codigoDeError(
            db,
            `insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente)
               values (gen_random_uuid(), null, 'talento.dias_de_entrevistas_en_inicio', '2030-01-01', $1, 'prueba')`,
            [valor],
          ),
        ),
        "23514",
      );
  });
});
