// R41 (RF-TAL-49): estados y respuestas que no deberían existir en Postulantes por etapa. Las escribió la revisión
// adversaria de la S1: en cada estado del aviso, las etapas, la lista, Mis avisos y responder dicen lo mismo.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import {
  aceptar,
  avisoVisible,
  bloquear,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  leer,
  type Negocio,
  negocioNuevo,
  personaConPerfil,
  postularComo,
  proponer,
  responder,
  retirarAviso,
  sembrarTalento,
  volverAPublicar,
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
interface Fila {
  id: string;
  etapa: string;
  nombre: string | null;
  se_puede_responder: boolean;
  pasos: { toque: string; requiereMotivo: boolean }[];
  entrevista_situacion: string | null;
  cuantas?: number;
}
async function caso(n: number) {
  const g = await negocioNuevo(db);
  const aviso = await avisoVisible(db, g, t);
  const p: { cuenta: string; id: string }[] = [];
  for (let i = 0; i < n; i++) {
    const cuenta = await personaConPerfil(db);
    p.push({ cuenta, id: await postularComo(db, cuenta, aviso) });
  }
  return { g, aviso, p };
}
const lista = (
  g: Negocio,
  aviso: string,
  etapa: string | null = null,
  cursor: string | null = null,
  limite = 50,
) =>
  enNegocio(
    db,
    g,
    async () =>
      (
        await db.query<Fila>("select * from empleo.postulaciones_del_aviso($1,$2,$3,$4)", [
          aviso,
          cursor,
          limite,
          etapa,
        ])
      ).rows,
  );
const porEtapa = (g: Negocio, aviso: string, limite = 50) =>
  enNegocio(
    db,
    g,
    async () =>
      (await db.query<Fila>("select * from empleo.postulantes_por_etapa($1,$2)", [aviso, limite]))
        .rows,
  );
const esperan = (g: Negocio, aviso: string) =>
  enNegocio(
    db,
    g,
    async () =>
      (
        await db.query<{ n: number }>(
          "select esperan_respuesta as n from empleo.lo_que_espera_al_negocio(array[$1]::uuid[])",
          [aviso],
        )
      ).rows[0]?.n,
  );
const vence = async (g: Negocio, aviso: string) => {
  await db.query(
    "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 minute' where id = $1",
    [aviso],
  );
  await db.query(
    "update empleo.aviso set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 minute' where tenant_id = $1 and id = $2",
    [g.negocio, aviso],
  );
};
const cierra = (g: Negocio, aviso: string, motivo: string) =>
  enNegocio(db, g, () =>
    db.query(
      "select empleo.cerrar_aviso($1,$2,$3,(select a.situacion from empleo.aviso a where a.id=$2))",
      [op(), aviso, motivo],
    ),
  );

/** Todo lo que debe cumplirse en cualquier estado del aviso. */
async function invariantes(g: Negocio, aviso: string) {
  const todas = await lista(g, aviso);
  const grupos = await porEtapa(g, aviso);
  assert.sameMembers(
    grupos.map((f) => f.id),
    todas.map((f) => f.id),
  );
  assert.lengthOf(new Set(grupos.map((f) => f.id)), grupos.length);
  const etapas = [...new Set(todas.map((f) => f.etapa))];
  for (const e of etapas) {
    const suyas = todas.filter((f) => f.etapa === e).map((f) => f.id);
    for (const f of grupos.filter((x) => x.etapa === e))
      assert.strictEqual(f.cuantas, suyas.length, e);
    const paginas: string[] = [];
    let cursor: string | null = null;
    for (let i = 0; i <= suyas.length; i++) {
      const pag: Fila[] = await lista(g, aviso, e, cursor, 1);
      if (!pag[0]) break;
      paginas.push(pag[0].id);
      cursor = pag[0].id;
    }
    assert.deepEqual(paginas, suyas, `de a una, ${e}`);
  }
  assert.strictEqual(
    todas.filter((f) => f.etapa === "nuevos").length,
    await esperan(g, aviso),
    "Mis avisos",
  );
  // se_puede_responder dice lo mismo que responder.
  for (const f of todas) {
    let codigo: string | null = null;
    await enNegocio(db, g, async () => {
      // Con lo que trae el seguimiento, como la pantalla: la versión y la entrevista que se vio (RF-TAL-14).
      const { v, e, pasos } = (
        await db.query<{ v: number; e: { id: string; version: number } | null; pasos: unknown }>(
          "select (s ->> 'version')::int as v, s -> 'entrevista' as e, s -> 'pasos' as pasos from empleo.seguimiento_de_postulacion($1) s",
          [f.id],
        )
      ).rows[0] as { v: number; e: { id: string; version: number } | null; pasos: unknown };
      // Los botones de la tarjeta son los de la ficha, ni uno más ni uno menos (RF-TAL-12).
      assert.deepEqual(f.pasos, pasos, `${f.etapa}: los toques de la fila y los del seguimiento`);
      await db.exec("savepoint x");
      codigo = await codigoDeError(
        db,
        "select empleo.responder($1, $2, 'para_la_proxima', null, $3, $4, $5)",
        [op(), f.id, v, e?.id ?? null, e?.version ?? null],
      );
      await db.exec("rollback to savepoint x");
    });
    const acepta = !codigo;
    assert.strictEqual(f.se_puede_responder, acepta, `${f.etapa}: responder da ${codigo}`);
  }
}

describe("RF-TAL-49: las etapas en cada estado del aviso", () => {
  it("RF-TAL-49: mezcla de respuestas, empates en la hora, y el aviso pausado, corrigiendo, vencido, terminado, retirado y vuelto", async () => {
    const { g, aviso, p } = await caso(8);
    const id = (i: number) => (p[i] as { id: string }).id;
    await enNegocio(db, g, () =>
      leer(
        db,
        p.slice(0, 6).map((x) => x.id),
      ),
    );
    await enNegocio(db, g, async () => {
      await responder(db, id(0), "me_interesa");
      await responder(db, id(1), "me_interesa");
      await responder(db, id(2), "para_la_proxima");
      await responder(db, id(3), "esta_vez_no", "otra_persona");
    });
    const e = await enNegocio(db, g, () => proponer(db, id(1)));
    await enPersona(db, (p[1] as { cuenta: string }).cuenta, () => aceptar(db, e));
    await db.query(
      "update empleo.postulacion set enviada_en = date_trunc('second', now()) - interval '1 hour' where aviso_publicado_id = $1",
      [aviso],
    );
    await invariantes(g, aviso);
    await bloquear(db, (p[5] as { cuenta: string }).cuenta, id(5));
    await invariantes(g, aviso);
    await cierra(g, aviso, "corregir");
    await invariantes(g, aviso);
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '9 days', corregir_hasta = now() - interval '1 second' where id = $1",
      [aviso],
    );
    await invariantes(g, aviso);
    await cierra(g, aviso, "termino");
    await invariantes(g, aviso);
  });
  it("RF-TAL-49 y RF-TAL-17: retirado por el equipo no queda nadie; vuelto, solo lo nuevo, y un cursor de lo oculto sigue sirviendo", async () => {
    const { g, aviso, p } = await caso(3);
    await enNegocio(db, g, () => leer(db, [(p[0] as { id: string }).id]));
    await retirarAviso(db, t, aviso);
    assert.deepEqual(await porEtapa(g, aviso), []);
    await invariantes(g, aviso);
    await volverAPublicar(db, g, t, aviso);
    const cuenta = await personaConPerfil(db);
    const nueva = await postularComo(db, cuenta, aviso);
    await invariantes(g, aviso);
    assert.deepEqual(
      (await lista(g, aviso)).map((f) => f.id),
      [nueva],
    );
    assert.deepEqual(await lista(g, aviso, null, (p[2] as { id: string }).id), []);
  });
  it("RF-TAL-49 y RF-TAL-16: seguir desde quien se olvidó no repite ni salta", async () => {
    const { g, aviso, p } = await caso(4);
    const [a, b, c] = p as [{ id: string }, { id: string }, { id: string; cuenta: string }];
    await enPersona(db, c.cuenta, () => db.query("select empleo.olvidar_persona($1)", [op()]));
    assert.deepEqual(
      (await lista(g, aviso, "nuevos", c.id)).map((f) => f.id),
      [b.id, a.id],
    );
    await invariantes(g, aviso);
  });
  it("RF-TAL-49: pausado por el RUC", async () => {
    const { g, aviso, p } = await caso(2);
    await enNegocio(db, g, () => leer(db, [(p[0] as { id: string }).id]));
    await enNegocio(db, g, () =>
      db.query(
        "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'no_habido', false, 'prueba', clock_timestamp())",
      ),
    );
    const s = await db.query<{ s: string }>(
      "select situacion as s from empleo.aviso_publicado where id = $1",
      [aviso],
    );
    assert.strictEqual(s.rows[0]?.s, "pausado");
    await invariantes(g, aviso);
    await vence(g, aviso);
    await invariantes(g, aviso);
  });
});

describe("RF-TAL-49: lo que halló la revisión adversaria", () => {
  it("RF-TAL-49 y RF-TAL-20: se_puede_responder dice que no si responder la va a rechazar porque su vista ya venció", async () => {
    const { g, aviso, p } = await caso(1);
    const x = p[0] as { id: string };
    await enNegocio(db, g, async () => {
      await leer(db, [x.id]);
      await responder(db, x.id, "me_interesa");
    });
    // Hace 731 días (talento.dias_de_vistas es 730); el aviso se renovó y sigue a la vista.
    await db.exec("alter table control.postulacion_vista disable trigger inmutable");
    await db.query(
      "update control.postulacion_vista set leido_en = now() - interval '731 days' where postulacion_id = $1",
      [x.id],
    );
    await db.exec("alter table control.postulacion_vista enable always trigger inmutable");
    await db.query(
      "update empleo.postulacion set vista_primera_en = now() - interval '731 days' where id = $1",
      [x.id],
    );
    await db.exec("begin; set local role coddvisor_trabajos;");
    await db.query("select empleo.trabajo_anonimizar_vencidos(500, null, false)");
    await db.exec("commit");
    await invariantes(g, aviso);
  });
  it("RF-TAL-49: una etapa que no existe se rechaza, no responde «nadie»", async () => {
    const { g, aviso } = await caso(1);
    const codigo = await enNegocio(db, g, () =>
      codigoDeError(db, "select * from empleo.postulaciones_del_aviso($1, null, 50, 'nuevo')", [
        aviso,
      ]),
    );
    assert.strictEqual(codigo, "22023");
  });
  it("RF-TAL-49: una situación de entrevista que no conoce falla, como dice su comentario", async () => {
    const codigo = await enTransaccion(db, () =>
      codigoDeError(db, "select empleo.etapa_de_postulacion('me_interesa', 'no_vino')"),
    );
    assert.strictEqual(codigo, "20000");
  });
});
