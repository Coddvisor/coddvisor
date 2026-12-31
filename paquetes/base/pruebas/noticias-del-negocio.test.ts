// R56, T14 (RF-TAL-63, RF-TAL-10, RF-TAL-18): lo que cambió en un negocio, para quien mira. Con el rol de la aplicación,
// como el servidor.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import { guardar } from "./ficha.ts";
import {
  aceptar,
  avisoVisible,
  bloquear,
  type Equipo,
  enDias,
  enEquipo,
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
  retirarse,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  // Ningún rol de fábrica publica sin revisar, ni revisa sin publicar: estos son de la prueba.
  await db.exec(`
    insert into identidad.rol (codigo, clave_de_texto, orden)
      values ('solo_publica', 'prueba', 90), ('solo_revisa', 'prueba', 91);
    insert into identidad.permiso_de_rol (rol_codigo, permiso_codigo) values
      ('solo_publica', 'talento.publicar_avisos'), ('solo_revisa', 'talento.revisar_postulantes');`);
}, 180_000);
afterAll(async () => {
  await db.close();
});

interface Noticia {
  tipo: string;
  id: string;
  aviso_id: string | null;
  postulacion_id: string | null;
  establecimiento_id: string | null;
  puesto: string | null;
  primer_nombre: string | null;
  cambia_nombre: boolean | null;
  cambia_frase: boolean | null;
  ocurrido_en: Date;
  sin_leer: boolean;
}
const noticias = (g: Negocio, cuenta = g.cuenta, limite = 20) =>
  enNegocio(
    db,
    g,
    async () =>
      (
        await db.query<Noticia>(
          "select * from empleo.noticias_del_negocio(null, null, null, null, $1)",
          [limite],
        )
      ).rows,
    cuenta,
  );
const tipos = async (g: Negocio, cuenta = g.cuenta) =>
  (await noticias(g, cuenta)).map((n) => n.tipo);
const deEntrevistas = async (g: Negocio, cuenta = g.cuenta) =>
  (await noticias(g, cuenta)).filter((n) => n.tipo.startsWith("entrevista_"));

async function negocioConAviso() {
  const g = await negocioNuevo(db);
  return { g, aviso: await avisoVisible(db, g, t) };
}
/** Una persona con una entrevista propuesta por el negocio. */
async function conPropuesta(g: Negocio, aviso: string, nombre = "Ana Torres") {
  const cuenta = await personaConPerfil(db, { ...PERFIL_COMPLETO, nombre });
  const id = await postularComo(db, cuenta, aviso);
  const entrevista = await enNegocio(db, g, async () => {
    await leer(db, [id]);
    await responder(db, id, "me_interesa");
    return proponer(db, id, enDias(1));
  });
  return { cuenta, id, entrevista };
}
async function conAceptada(g: Negocio, aviso: string, nombre?: string) {
  const c = await conPropuesta(g, aviso, nombre);
  await enPersona(db, c.cuenta, () => aceptar(db, c.entrevista));
  return c;
}
const cancelaLaPersona = (c: { cuenta: string; entrevista: string }) =>
  enPersona(db, c.cuenta, () =>
    db.query(
      "select empleo.cancelar_mi_entrevista(gen_random_uuid(), $1, (select version from empleo.entrevista where id = $1))",
      [c.entrevista],
    ),
  );
async function resolverFicha(g: Negocio, aprobar: boolean, motivo: string | null = null) {
  const c = (
    await db.query<{ id: string; version: number }>(
      "select id, version from control.cambio_de_ficha where negocio_id = $1 and situacion = 'pendiente'",
      [g.negocio],
    )
  ).rows[0];
  await enEquipo(db, t, () =>
    db.query("select empleo.resolver_cambio_de_ficha($1, $2, $3, $4)", [
      c?.id,
      c?.version,
      aprobar,
      motivo,
    ]),
  );
}

describe("RF-TAL-63: la entrevista, por su último paso", () => {
  it("RF-TAL-63: propuesta no dice nada; aceptada, su aviso y su primer nombre; cancelada después, solo que la canceló", async () => {
    const { g, aviso } = await negocioConAviso();
    const c = await conPropuesta(g, aviso);
    assert.deepEqual(await deEntrevistas(g), []);
    await enPersona(db, c.cuenta, () => aceptar(db, c.entrevista));
    const [una, ...mas] = await deEntrevistas(g);
    assert.lengthOf(mas, 0);
    assert.deepInclude(una, {
      tipo: "entrevista_aceptada",
      id: c.entrevista,
      aviso_id: aviso,
      postulacion_id: c.id,
      establecimiento_id: g.local,
      puesto: "Ayudante de cocina",
      primer_nombre: "Ana",
      sin_leer: true,
    });
    await cancelaLaPersona(c);
    assert.deepEqual(
      (await deEntrevistas(g)).map((n) => n.tipo),
      ["entrevista_cancelada"],
    );
  });

  it("RF-TAL-63: la que canceló el negocio, también al responder, no es noticia para él", async () => {
    const { g, aviso } = await negocioConAviso();
    const c = await conAceptada(g, aviso);
    await enNegocio(db, g, () =>
      db.query("select empleo.cancelar_entrevista_del_negocio(gen_random_uuid(), $1, 2)", [
        c.entrevista,
      ]),
    );
    assert.deepEqual(await deEntrevistas(g), []);
  });

  it("RF-TAL-63: con otra entrevista después, la de antes ya no dice nada; ni con otra respuesta", async () => {
    const { g, aviso } = await negocioConAviso();
    const c = await conAceptada(g, aviso);
    await cancelaLaPersona(c);
    const otra = await enNegocio(db, g, () => proponer(db, c.id, enDias(2)));
    assert.deepEqual(await deEntrevistas(g), [], "la nueva espera a la persona");
    await enPersona(db, c.cuenta, () => aceptar(db, otra));
    assert.deepEqual(
      (await deEntrevistas(g)).map((n) => [n.tipo, n.id]),
      [["entrevista_aceptada", otra]],
    );
    // Ya se hizo, y el negocio responde que esta vez no.
    await db.query(
      "update empleo.entrevista set inicia_en = now() - interval '1 hour', propuesta_en = now() - interval '2 days' where id = $1",
      [otra],
    );
    await enNegocio(db, g, () => responder(db, c.id, "esta_vez_no", "otra_persona"));
    assert.deepEqual(await deEntrevistas(g), []);
  });

  it("RF-TAL-63: de un local que ya no está no sale nada: su página no se abre", async () => {
    const { g, aviso } = await negocioConAviso();
    await conAceptada(g, aviso);
    await db.query("update nucleo.establecimiento set estado = 'inactivo' where id = $1", [
      g.local,
    ]);
    assert.deepEqual(await noticias(g), []);
  });

  it("RF-TAL-10: el nombre, solo si el negocio la abrió y no es de quien mira", async () => {
    const { g, aviso } = await negocioConAviso();
    const c = await conAceptada(g, aviso);
    // Postuló y después se sumó al negocio.
    const m = crypto.randomUUID();
    await db.query(
      `insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion)
         values ($1, $2, $3, false, 'activa')`,
      [g.negocio, m, c.cuenta],
    );
    await db.query(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'encargado')",
      [g.negocio, m],
    );
    assert.deepEqual(
      (await deEntrevistas(g, c.cuenta)).map((n) => n.primer_nombre),
      [null],
    );
    await db.query("update empleo.postulacion set vista_primera_en = null where id = $1", [c.id]);
    assert.deepEqual(
      (await deEntrevistas(g)).map((n) => n.primer_nombre),
      [null],
    );
  });

  it("RF-TAL-10: retirarse, bloquear, olvidarse y el retiro del equipo la sacan", async () => {
    const irse: Readonly<
      Record<string, (c: { cuenta: string; id: string; aviso: string }) => Promise<unknown>>
    > = {
      retirarse: (c) => retirarse(db, c.cuenta, c.id),
      bloquear: (c) => bloquear(db, c.cuenta, c.id),
      olvidarse: (c) =>
        enPersona(db, c.cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())")),
      "el equipo retira el aviso": (c) => retirarAviso(db, t, c.aviso),
    };
    for (const [como, hacer] of Object.entries(irse)) {
      const { g, aviso } = await negocioConAviso();
      const c = await conAceptada(g, aviso);
      assert.lengthOf(await deEntrevistas(g), 1, `control: ${como}`);
      await hacer({ ...c, aviso });
      assert.deepEqual(await deEntrevistas(g), [], como);
    }
  });
});

describe("RF-TAL-63: lo que decidió el equipo", () => {
  it("RF-TAL-63: el aviso aprobado sale una vez y solo mientras se ve", async () => {
    const { g, aviso } = await negocioConAviso();
    const [una, ...mas] = await noticias(g);
    assert.lengthOf(mas, 0);
    assert.deepInclude(una, {
      tipo: "aviso_aprobado",
      id: aviso,
      aviso_id: aviso,
      establecimiento_id: g.local,
      puesto: "Ayudante de cocina",
      postulacion_id: null,
      primer_nombre: null,
    });
    // El segundo aviso ya no espera al equipo: publicarlo no es noticia.
    await avisoVisible(db, g, t);
    assert.deepEqual(await tipos(g), ["aviso_aprobado"]);
    for (const deja of [
      "situacion = 'pausado'",
      "situacion = 'cerrado'",
      "publicado_en = now() + interval '1 hour', vence_en = now() + interval '9 days'",
      "publicado_en = now() - interval '9 days', vence_en = now() - interval '1 day'",
    ]) {
      await db.query(`update empleo.aviso set ${deja} where id = $1`, [aviso]);
      assert.deepEqual(await tipos(g), [], deja);
      await db.query(
        `update empleo.aviso set situacion = 'publicado', vence_en = now() + interval '9 days',
           publicado_en = (select resuelto_en from control.revision_del_equipo where aviso_id = $1) where id = $1`,
        [aviso],
      );
      assert.deepEqual(await tipos(g), ["aviso_aprobado"], `control: ${deja}`);
    }
  });

  it("RF-TAL-63: el nombre y la frase de la ficha, aprobados o no, dicen qué cambiaba, solo a quien la administra", async () => {
    const { g } = await negocioConAviso();
    const encargado = await integrante(db, g, "encargado");
    assert.isNull(await guardar(db, g, { nombre: "Panadería Rosa" }));
    assert.deepEqual(await tipos(g), ["aviso_aprobado"], "mientras espera, nada");
    await resolverFicha(g, true);
    const [una] = await noticias(g);
    assert.deepInclude(una, {
      tipo: "ficha_aprobada",
      cambia_nombre: true,
      cambia_frase: false,
      aviso_id: null,
      puesto: null,
    });
    assert.isNull(await guardar(db, g, { frase: "Pan caliente todo el día" }));
    const motivo = (
      await db.query<{ codigo: string }>("select codigo from empleo.motivo_de_la_ficha limit 1")
    ).rows[0]?.codigo as string;
    await resolverFicha(g, false, motivo);
    const [otra] = await noticias(g);
    assert.deepInclude(otra, {
      tipo: "ficha_no_aprobada",
      cambia_nombre: false,
      cambia_frase: true,
    });
    assert.notInclude(JSON.stringify(await noticias(g)), "Pan caliente");
    assert.deepEqual(await tipos(g, encargado), ["aviso_aprobado"]);
    // Al guardar otra cosa, Mi negocio ya no dice el motivo: la noticia tampoco manda a leerlo.
    assert.isNull(await guardar(db, g, { frase: "Pan de la casa" }));
    assert.deepEqual(await tipos(g), ["ficha_aprobada", "aviso_aprobado"]);
  });
});

describe("RF-TAL-18: cada quien, lo de sus locales y su papel", () => {
  it("RF-TAL-18: el encargado de un local no recibe nada de otro", async () => {
    const { g, aviso } = await negocioConAviso();
    await conAceptada(g, aviso);
    const local = await otroLocal(db, g);
    assert.deepEqual(await tipos(g, await integrante(db, g, "encargado", local)), []);
    assert.sameMembers(await tipos(g, await integrante(db, g, "encargado", g.local)), [
      "entrevista_aceptada",
      "aviso_aprobado",
    ]);
  });

  it("RF-TAL-18: quien solo publica no recibe nada de personas; quien solo revisa, nada del aviso; el vendedor, nada", async () => {
    const { g, aviso } = await negocioConAviso();
    await conAceptada(g, aviso);
    assert.deepEqual(await tipos(g, await integrante(db, g, "solo_publica")), ["aviso_aprobado"]);
    assert.deepEqual(await tipos(g, await integrante(db, g, "solo_revisa")), [
      "entrevista_aceptada",
    ]);
    assert.deepEqual(await tipos(g, await integrante(db, g, "vendedor")), []);
  });

  it("RNF-SEG-01: nada de otro negocio, y sin negocio abierto se rechaza", async () => {
    const { g, aviso } = await negocioConAviso();
    await conAceptada(g, aviso);
    const otro = await negocioNuevo(db);
    assert.deepEqual(await noticias(otro), []);
    await enPersona(db, g.cuenta, async () => {
      assert.strictEqual(
        await codigoDeError(
          db,
          "select * from empleo.noticias_del_negocio(null, null, null, null, 20)",
          [],
        ),
        "CV042",
      );
    });
  });
});

describe("RF-TAL-63: hasta dónde vio, los días y las páginas", () => {
  it("RF-TAL-63: marcar es de esa cuenta en ese negocio: el encargado conserva lo suyo sin leer", async () => {
    const { g, aviso } = await negocioConAviso();
    await conAceptada(g, aviso);
    const encargado = await integrante(db, g, "encargado");
    await enNegocio(db, g, () =>
      db.query(
        "select empleo.marcar_novedades_vistas((select max(ocurrido_en) from empleo.noticias_del_negocio(null, null, null, null, 20)))",
      ),
    );
    assert.deepEqual(
      (await noticias(g)).map((n) => n.sin_leer),
      [false, false],
    );
    assert.deepEqual(
      (await noticias(g, encargado)).map((n) => n.sin_leer),
      [true, true],
    );
    // Lo visto en su negocio no toca lo suyo como persona.
    const { rows } = await db.query(
      "select negocio_id from empleo.novedades_vistas where cuenta_id = $1",
      [g.cuenta],
    );
    assert.deepEqual(rows, [{ negocio_id: g.negocio }]);
  });

  it("RF-TAL-63: de hace más de 30 días, no sale", async () => {
    const { g, aviso } = await negocioConAviso();
    const c = await conAceptada(g, aviso);
    const hace = async (dias: number) => {
      await db.query(
        `update empleo.postulacion_evento set ocurrido_en = now() - make_interval(days => $2)
          where entrevista_id = $1 and hacia = 'entrevista_aceptada'`,
        [c.entrevista, dias],
      );
      await db.query(
        "update control.revision_del_equipo set resuelto_en = now() - make_interval(days => $2) where aviso_id = $1",
        [aviso, dias],
      );
      await db.query(
        `update empleo.aviso set publicado_en = (select resuelto_en from control.revision_del_equipo where aviso_id = $1)
          where id = $1`,
        [aviso],
      );
    };
    await hace(31);
    assert.deepEqual(await noticias(g), []);
    await hace(29);
    assert.lengthOf(await noticias(g), 2);
  });

  it("RF-TAL-63: por páginas, de la más nueva a la más vieja, sin repetir ni saltar", async () => {
    const { g, aviso } = await negocioConAviso();
    for (const nombre of ["Ana A", "Luis B", "Eva C"]) await conAceptada(g, aviso, nombre);
    const todas = await noticias(g);
    assert.lengthOf(todas, 4);
    const de = await enNegocio(db, g, async () => {
      const vistas: string[] = [];
      let desde: [string | null, string | null, string | null] = [null, null, null];
      for (;;) {
        const [n] = (
          await db.query<{ tipo: string; id: string; cuando: string }>(
            "select tipo, id, ocurrido_en::text as cuando from empleo.noticias_del_negocio($1::timestamptz, $2, $3, null, 1)",
            desde,
          )
        ).rows;
        if (!n) return vistas;
        vistas.push(n.id);
        desde = [n.cuando, n.id, n.tipo];
      }
    });
    assert.deepEqual(
      de,
      todas.map((n) => n.id),
    );
  });

  it("RF-TAL-39: mirar no gasta lecturas ni anota una vista", async () => {
    const { g, aviso } = await negocioConAviso();
    await conAceptada(g, aviso);
    const huella = async () =>
      (
        await db.query(
          `select (select count(*)::int from control.postulacion_vista where negocio_id = $1) as vistas,
                  (select count(*)::int from empleo.operacion where tenant_id = $1) as operaciones`,
          [g.negocio],
        )
      ).rows[0];
    const antes = await huella();
    await noticias(g);
    assert.deepEqual(await huella(), antes);
  });
});
