// R56, T3 y T4 (RF-TAL-63): lo que quien busca trabajo tiene por hacer y lo que cambió en sus postulaciones.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import {
  aceptar,
  bloquear,
  type Caso,
  direccionVerificada,
  type Equipo,
  enDias,
  enNegocio,
  enPersona,
  entrevista,
  equipo,
  postulacionCon,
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

const op = () => crypto.randomUUID();
interface Noticia {
  tipo: string;
  postulacion_id: string;
  puesto: string;
  negocio: string | null;
  sin_leer: boolean;
}
const noticias = (c: Pick<Caso, "cuenta">, limite = 20) =>
  enPersona(
    db,
    c.cuenta,
    async () =>
      (
        await db.query<Noticia>("select * from empleo.mis_noticias(null, null, null, null, $1)", [
          limite,
        ])
      ).rows,
  );
const tipos = async (c: Pick<Caso, "cuenta">) => (await noticias(c)).map((n) => n.tipo);
const pendientes = (c: Pick<Caso, "cuenta">, limite = 20) =>
  enPersona(
    db,
    c.cuenta,
    async () =>
      (
        await db.query<{
          postulacion_id: string;
          inicia_en: Date;
          zona_horaria: string;
          total: number;
        }>("select * from empleo.mis_pendientes($1)", [limite])
      ).rows,
  );
const propuesta = (c: Caso, dias = 1) =>
  enNegocio(db, c.g, () => proponer(db, c.id, enDias(dias), "10:00"));
const cancelaElNegocio = (c: Caso, entrevista: string) =>
  enNegocio(db, c.g, () =>
    db.query("select empleo.cancelar_entrevista_del_negocio($1, $2, 1)", [op(), entrevista]),
  );
const escribeElNegocio = (c: Caso) =>
  enNegocio(db, c.g, () =>
    db.query("select empleo.escribir_mensaje_del_negocio($1, $2, 'Hola')", [op(), c.id]),
  );
const escribeLaPersona = (c: Caso) =>
  enPersona(db, c.cuenta, () =>
    db.query("select empleo.escribir_mi_mensaje($1, $2, 'Hola')", [op(), c.id]),
  );
/** Corre las fechas de un aviso, sin pasar por una puerta. */
const avisoTermina = (aviso: string, hace: string) =>
  db.query(
    `update empleo.aviso_publicado set publicado_en = now() - interval '60 days', vence_en = now() - $2::interval
      where id = $1`,
    [aviso, hace],
  );

describe("RF-TAL-63: por hacer, de quien busca trabajo", () => {
  it("RF-TAL-63: la entrevista propuesta sale con su hora y su huso, y se va al aceptarla", async () => {
    const c = await postulacionCon(db, t);
    assert.deepEqual(await pendientes(c), []);
    const id = await propuesta(c);
    const [fila, ...mas] = await pendientes(c);
    assert.lengthOf(mas, 0);
    assert.strictEqual(fila?.postulacion_id, c.id);
    assert.strictEqual(fila?.total, 1);
    assert.isString(fila?.zona_horaria);
    await enPersona(db, c.cuenta, () => aceptar(db, id));
    assert.deepEqual(await pendientes(c), []);
  });

  it("RF-TAL-63: con la hora pasada, el proceso detenido o la dirección sin verificar, no sale", async () => {
    const pasada = await postulacionCon(db, t);
    await db.query(
      "update empleo.entrevista set inicia_en = now() - interval '1 hour', propuesta_en = now() - interval '2 days' where id = $1",
      [await propuesta(pasada)],
    );
    assert.deepEqual(await pendientes(pasada), []);

    const detenido = await postulacionCon(db, t);
    await propuesta(detenido);
    assert.lengthOf(await pendientes(detenido), 1);
    await db.query(
      `insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
         values (nucleo.uuid_nuevo(), $1, $2, 'aviso_retirado')`,
      [detenido.g.negocio, detenido.aviso],
    );
    assert.deepEqual(await pendientes(detenido), []);

    const local = await postulacionCon(db, t);
    await direccionVerificada(db, local.g, t);
    await enNegocio(db, local.g, () =>
      proponer(db, local.id, enDias(1), "10:00", op(), "en_local"),
    );
    assert.lengthOf(await pendientes(local), 1);
    await direccionVerificada(db, local.g, t, local.g.local, false);
    assert.deepEqual(await pendientes(local), []);
  });

  it("RF-TAL-63: la más cercana primero, y dice cuántas hay aunque muestre menos", async () => {
    const a = await postulacionCon(db, t);
    const b = await postulacionCon(db, t);
    const suya = await postularComo(db, a.cuenta, b.aviso);
    await enNegocio(db, b.g, () => responder(db, suya, "me_interesa"));
    await propuesta(a, 3);
    await enNegocio(db, b.g, () => proponer(db, suya, enDias(1), "10:00"));
    assert.deepEqual(
      (await pendientes(a)).map((p) => p.postulacion_id),
      [suya, a.id],
    );
    const una = await pendientes(a, 1);
    assert.deepEqual([una.length, una[0]?.total], [1, 2]);
  });
});

describe("RF-TAL-63: lo que cambió, de quien busca trabajo", () => {
  it("RF-TAL-63: cada respuesta del negocio es una noticia, con el puesto, y postular no", async () => {
    const nueva = await postulacionCon(db, t, null);
    assert.deepEqual(await noticias(nueva), []);
    for (const toque of ["me_interesa", "para_la_proxima"]) {
      const c = await postulacionCon(db, t, toque);
      const [n, ...mas] = await noticias(c);
      assert.lengthOf(mas, 0);
      assert.deepInclude(n, { tipo: toque, postulacion_id: c.id, sin_leer: true });
      assert.isNotEmpty(n?.puesto);
    }
  });

  it("RF-TAL-63: una fila por postulación: la entrevista propuesta tapa «le interesa», y «esta vez no», a las dos", async () => {
    const c = await postulacionCon(db, t);
    await propuesta(c);
    assert.deepEqual(await tipos(c), [], "lo que falta está en por hacer");
    await enNegocio(db, c.g, () => responder(db, c.id, "esta_vez_no", "otra_persona"));
    assert.deepEqual(await tipos(c), ["esta_vez_no"], "la que cancela al responder no sale aparte");
  });

  it("RF-TAL-63: la entrevista que cancela el negocio sale; la que cancela la persona, no", async () => {
    const c = await postulacionCon(db, t);
    await cancelaElNegocio(c, await propuesta(c));
    assert.deepEqual(await tipos(c), ["entrevista_cancelada"]);
    await propuesta(c, 2);
    assert.deepEqual(await tipos(c), [], "con otra propuesta, la cancelada ya no dice nada");

    // El negocio cancela una que ya pasó, para poder proponer otra: no es una noticia.
    const pasada = await postulacionCon(db, t);
    const deAyer = await propuesta(pasada);
    await db.query(
      "update empleo.entrevista set inicia_en = now() - interval '1 day', propuesta_en = now() - interval '2 days' where id = $1",
      [deAyer],
    );
    await db.query(
      "update empleo.postulacion set respondida_en = now() - interval '3 days' where id = $1",
      [pasada.id],
    );
    const { version } = await entrevista(db, deAyer);
    await enNegocio(db, pasada.g, () =>
      db.query("select empleo.cancelar_entrevista_del_negocio($1, $2, $3)", [
        op(),
        deAyer,
        version,
      ]),
    );
    assert.notInclude(await tipos(pasada), "entrevista_cancelada");

    const suya = await postulacionCon(db, t);
    const e = await propuesta(suya);
    await enPersona(db, suya.cuenta, () =>
      db.query("select empleo.cancelar_mi_entrevista($1, $2, 1)", [op(), e]),
    );
    assert.deepEqual(await tipos(suya), []);
  });

  it("RF-TAL-63: el mensaje sale si lo último es del negocio, y no si está silenciada o bloqueado", async () => {
    const c = await postulacionCon(db, t);
    await escribeElNegocio(c);
    assert.sameMembers(await tipos(c), ["mensaje", "me_interesa"]);
    await escribeLaPersona(c);
    assert.deepEqual(await tipos(c), ["me_interesa"]);
    await escribeElNegocio(c);
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.silenciar_conversacion($1, $2, true)", [op(), c.id]),
    );
    assert.deepEqual(await tipos(c), ["me_interesa"]);

    const b = await postulacionCon(db, t);
    await escribeElNegocio(b);
    await bloquear(db, b.cuenta, b.id);
    assert.deepEqual(
      await tipos(b),
      [],
      "nada de un negocio bloqueado, tampoco lo que ya le respondió",
    );

    const sinRespuesta = await postulacionCon(db, t, null);
    await bloquear(db, sinRespuesta.cuenta, sinRespuesta.id);
    await enNegocio(db, sinRespuesta.g, () =>
      db.query("select empleo.cerrar_aviso($1, $2, 'termino', 'publicado')", [
        op(),
        sinRespuesta.aviso,
      ]),
    );
    assert.deepEqual(await tipos(sinRespuesta), []);
  });

  it("RF-TAL-63: el aviso que venció o se cerró sin respuesta sale con el día en que terminó", async () => {
    const c = await postulacionCon(db, t, null);
    await avisoTermina(c.aviso, "2 days");
    assert.deepEqual(await tipos(c), ["aviso_vencido"]);
    const r = await enPersona(db, c.cuenta, () =>
      db.query<{ dias: number }>(
        "select round(extract(epoch from now() - ocurrido_en) / 86400)::int as dias from empleo.mis_noticias(null, null, null, null, 5)",
      ),
    );
    assert.strictEqual(r.rows[0]?.dias, 2);
    // Vuelto a publicar: ya no terminó.
    await db.query(
      "update empleo.aviso_publicado set vence_en = now() + interval '30 days' where id = $1",
      [c.aviso],
    );
    assert.deepEqual(await tipos(c), []);

    const cerrada = await postulacionCon(db, t, null);
    await enNegocio(db, cerrada.g, () =>
      db.query("select empleo.cerrar_aviso($1, $2, 'termino', 'publicado')", [op(), cerrada.aviso]),
    );
    assert.deepEqual(await tipos(cerrada), ["aviso_cerrado"]);
  });

  it("RF-TAL-63: lo de hace más de 30 días, lo retirado y lo quitado de la lista no salen", async () => {
    const vieja = await postulacionCon(db, t, null);
    await avisoTermina(vieja.aviso, "31 days");
    assert.deepEqual(await tipos(vieja), []);

    const quitada = await postulacionCon(db, t, null);
    await avisoTermina(quitada.aviso, "1 day");
    await enPersona(db, quitada.cuenta, () =>
      db.query("select empleo.retirar_postulacion($1, $2, 'aviso_vencido')", [op(), quitada.id]),
    );
    assert.deepEqual(await tipos(quitada), []);

    const retirada = await postulacionCon(db, t);
    await enPersona(db, retirada.cuenta, () =>
      db.query("select empleo.retirar_postulacion($1, $2, 'me_interesa')", [op(), retirada.id]),
    );
    assert.deepEqual(await tipos(retirada), []);
  });

  it("RF-TAL-63: si el equipo retira el aviso, la persona lee que se canceló su entrevista", async () => {
    const c = await postulacionCon(db, t);
    await propuesta(c);
    await retirarAviso(db, t, c.aviso);
    assert.deepEqual(await tipos(c), ["entrevista_cancelada"]);
  });
});

describe("RF-TAL-63: sin leer y por páginas", () => {
  it("RF-TAL-63: marcar hasta la más nueva deja todo leído, y lo de después sigue sin leer", async () => {
    const c = await postulacionCon(db, t);
    await enPersona(db, c.cuenta, () =>
      db.query(
        "select empleo.marcar_novedades_vistas((select max(ocurrido_en) from empleo.mis_noticias(null, null, null, null, 20)))",
      ),
    );
    assert.deepEqual(
      (await noticias(c)).map((n) => n.sin_leer),
      [false],
    );
    await escribeElNegocio(c);
    assert.deepEqual(
      (await noticias(c)).map((n) => [n.tipo, n.sin_leer]),
      [
        ["mensaje", true],
        ["me_interesa", false],
      ],
    );
  });

  it("RF-TAL-63: por páginas no repite ni salta, y conserva lo que estaba sin leer al empezar", async () => {
    const c = await postulacionCon(db, t);
    await escribeElNegocio(c);
    const filas = await enPersona(db, c.cuenta, async () => {
      const uno = (
        await db.query<Noticia & { ocurrido: string; visto: string | null }>(
          "select *, ocurrido_en::text as ocurrido, visto_hasta::text as visto from empleo.mis_noticias(null, null, null, null, 1)",
        )
      ).rows[0];
      assert.isDefined(uno);
      await db.query("select empleo.marcar_novedades_vistas($1::timestamptz)", [uno?.ocurrido]);
      const dos = (
        await db.query<Noticia>("select * from empleo.mis_noticias($1, $2, $3, $4, 5)", [
          uno?.ocurrido,
          uno?.postulacion_id,
          uno?.tipo,
          uno?.visto ?? "-infinity",
        ])
      ).rows;
      return [uno as Noticia, ...dos];
    });
    assert.deepEqual(
      filas.map((n) => [n.tipo, n.sin_leer]),
      [
        ["mensaje", true],
        ["me_interesa", true],
      ],
    );
  });

  it("RF-TAL-59: con un negocio abierto, lo de la persona no se entrega", async () => {
    const c = await postulacionCon(db, t);
    for (const sql of [
      "select * from empleo.mis_noticias(null, null, null, null, 5)",
      "select * from empleo.mis_pendientes(5)",
    ])
      assert.strictEqual(await enNegocio(db, c.g, () => codigoDeError(db, sql)), "CV058");
  });

  it("RF-TAL-63: los días son una política para todos: ni un solo día ni una por país", async () => {
    for (const [pais, valor] of [
      [null, 1],
      ["PE", 10],
    ])
      assert.strictEqual(
        await enTransaccion(db, () =>
          codigoDeError(
            db,
            `insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente)
               values (gen_random_uuid(), $1, 'talento.dias_de_novedades', '2030-01-01', $2, 'prueba')`,
            [pais, valor],
          ),
        ),
        "23514",
      );
  });
});
