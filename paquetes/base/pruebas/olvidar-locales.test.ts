// R21 de Talento, solicitud 3 (RF-TAL-16, RF-TAL-32): la única persona de un
// negocio, que ya pidió que la olviden, borra además la dirección de sus
// locales. Aquí van los casos de la base; lo que pasa a la vez va en las
// carreras del servidor, y que no quede rastro, en olvidar-locales-sin-rastro.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba } from "./apoyo.ts";
import {
  aceptar,
  avisoVisible,
  bloquear,
  conAppQueVale,
  direccionVerificada,
  type Equipo,
  enDias,
  enEquipo,
  enNegocio,
  enPersona,
  equipo,
  huellaDeHoy,
  integrante,
  leer,
  type Negocio,
  negocioNuevo,
  personaConPerfil,
  postularComo,
  proponer,
  responder,
  resumen,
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
});
afterAll(async () => {
  await db.close();
});

/** La dueña pide que la olviden: lo que hace falta antes de borrar la dirección. */
const olvidarPersona = (cuenta: string) =>
  enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));

const OLVIDAR = "select identidad.olvidar_locales($1) as n";
/** Borra los locales por la puerta, con el negocio abierto. Devuelve cuántos olvidó. */
const olvidarLocales = (g: Negocio, op: string = crypto.randomUUID(), cuenta = g.cuenta) =>
  enNegocio(db, g, async () => (await db.query<{ n: number }>(OLVIDAR, [op])).rows[0]?.n, cuenta);
/** El código con que la puerta lo rechaza, o null si no lo rechaza. */
const rechazo = (g: Negocio, cuenta = g.cuenta) =>
  enNegocio(db, g, () => codigoDeError(db, OLVIDAR, [crypto.randomUUID()]), cuenta);

interface DatosDelLocal {
  nombre: string;
  direccion: string;
  distrito: string;
  division: string | null;
}
const AGREGAR = "select identidad.agregar_local($1, $2, $3, $4, $5, 'UTC') as id";
/** Suma un local por su puerta. Devuelve su id. */
const sumarLocal = (g: Negocio, d: DatosDelLocal, op: string = crypto.randomUUID()) =>
  enNegocio(
    db,
    g,
    async () =>
      (await db.query<{ id: string }>(AGREGAR, [op, d.nombre, d.direccion, d.distrito, d.division]))
        .rows[0]?.id as string,
  );
const SEGUNDO: DatosDelLocal = {
  nombre: "Bodega de Rosa",
  direccion: "Jr. Las Flores 123",
  distrito: "Comas",
  division: "XA-02",
};

const locales = async (g: Negocio) =>
  (
    await db.query<Record<string, unknown>>(
      `select nombre, direccion, distrito, division_territorial as division, estado,
              olvidado_en is not null as olvidado
         from nucleo.establecimiento where tenant_id = $1 order by creado_en, id`,
      [g.negocio],
    )
  ).rows;
const VACIO = {
  nombre: null,
  direccion: null,
  distrito: null,
  division: null,
  estado: "eliminado",
  olvidado: true,
};

describe("RF-TAL-16: la única persona de un negocio borra la dirección de sus locales", () => {
  it("RF-TAL-16: la calle, el distrito, su código y el nombre de cada local quedan vacíos, y el local, eliminado y con su fecha", async () => {
    const g = await negocioNuevo(db);
    const otro = await sumarLocal(g, SEGUNDO);
    // Uno desactivado también guarda la dirección.
    await db.query("update nucleo.establecimiento set estado = 'inactivo' where id = $1", [otro]);
    const ajeno = await negocioNuevo(db);
    const antes = await locales(ajeno);
    await olvidarPersona(g.cuenta);
    assert.strictEqual(await olvidarLocales(g), 2);
    assert.deepStrictEqual(await locales(g), [VACIO, VACIO]);
    assert.deepStrictEqual(await locales(ajeno), antes, "tocó el local de otro negocio");
  });

  it("RF-TAL-16: la membresía, la cuenta y el negocio siguen, y el negocio sigue suyo", async () => {
    const g = await negocioNuevo(db);
    await olvidarPersona(g.cuenta);
    await olvidarLocales(g);
    const r = await db.query(
      `select (select situacion || '|' || estado || '|' || es_principal from identidad.membresia where tenant_id = $1) as membresia,
              (select nombre || '|' || estado from control.cuenta where id = $2) as cuenta,
              (select nombre || '|' || estado from nucleo.tenant where id = $1) as negocio,
              (select count(*)::int from nucleo.empresa where tenant_id = $1 and estado = 'activo') as empresas`,
      [g.negocio, g.cuenta],
    );
    assert.deepStrictEqual(r.rows, [
      {
        membresia: "activa|activo|true",
        cuenta: "Persona de Prueba|activo",
        negocio: "N|activo",
        empresas: 1,
      },
    ]);
    await enNegocio(db, g, async () => null);
  });

  it("RF-TAL-16: con otra persona activa o suspendida se rechaza y los locales siguen igual; una de baja no cuenta", async () => {
    const g = await negocioNuevo(db);
    const otra = await integrante(db, g, "encargado");
    await olvidarPersona(g.cuenta);
    const antes = await locales(g);
    const conSituacion = (s: string) =>
      db.query(
        "update identidad.membresia set situacion = $3 where tenant_id = $1 and cuenta_id = $2",
        [g.negocio, otra, s],
      );
    for (const s of ["activa", "suspendida"]) {
      await conSituacion(s);
      assert.strictEqual(await rechazo(g), "CV195", s);
      assert.deepStrictEqual(await locales(g), antes, s);
    }
    await conSituacion("de_baja");
    assert.strictEqual(await olvidarLocales(g), 1);
    assert.deepStrictEqual(await locales(g), [VACIO]);
  });

  it("RF-TAL-16: sin el permiso de administrar no se borra, aunque quien pide no sea la única", async () => {
    const g = await negocioNuevo(db);
    const vendedora = await integrante(db, g, "vendedor");
    assert.strictEqual(await rechazo(g, vendedora), "CV044");
  });

  it("RF-TAL-16: las invitaciones pendientes se cancelan, sin su correo", async () => {
    const g = await negocioNuevo(db);
    await db.query(
      "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), 'contrata_seguido', now() - interval '1 minute')",
      [g.negocio],
    );
    const sesion = crypto.randomUUID();
    await db.query(
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '1 hour')",
      [sesion, g.cuenta, resumen(sesion)],
    );
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [g.cuenta, sesion],
    );
    // Invitar da un acceso: pide una app de códigos que ya valga (RF-NEG-15).
    await conAppQueVale(db, g.cuenta);
    const correo = `invitada-${crypto.randomUUID()}@example.com`;
    const invitacion = (
      await enNegocio(db, g, () =>
        db.query<{ id: string; token: string }>(
          "select id, token from identidad.invitar(gen_random_uuid(), $1, $2, 'vendedor', $3)",
          [sesion, correo, g.local],
        ),
      )
    ).rows[0];
    assert.isDefined(invitacion);
    await olvidarPersona(g.cuenta);
    await olvidarLocales(g);
    const r = await db.query(
      `select i.situacion, i.correo,
              (select a.correo || '|' || a.estado from control.alta_permitida a where a.invitacion_id = i.id) like 'cancelada:%|inactivo' as alta_vacia
         from identidad.invitacion i where i.tenant_id = $1`,
      [g.negocio],
    );
    assert.deepStrictEqual(r.rows, [{ situacion: "cancelada", correo: null, alta_vacia: true }]);
    const invitada = await cuentaDePrueba(db, correo);
    assert.strictEqual(
      await enPersona(db, invitada, () =>
        codigoDeError(db, "select identidad.aceptar_invitacion($1, $2)", [
          g.negocio,
          resumen(invitacion?.token ?? ""),
        ]),
      ),
      "CV085",
      "el enlace de la invitación todavía sirve",
    );
  });

  it("RF-TAL-16: el mismo op_id dos veces da lo mismo, y con otra operación se rechaza", async () => {
    const g = await negocioNuevo(db);
    await sumarLocal(g, SEGUNDO);
    await olvidarPersona(g.cuenta);
    const op = crypto.randomUUID();
    assert.strictEqual(await olvidarLocales(g, op), 2);
    const despues = await db.query(
      "select * from nucleo.establecimiento where tenant_id = $1 order by id",
      [g.negocio],
    );
    assert.strictEqual(await olvidarLocales(g, op), 2);
    // Con otro op_id ya no queda ninguno: nada cambia.
    assert.strictEqual(await olvidarLocales(g), 0);
    const otraVez = await db.query(
      "select * from nucleo.establecimiento where tenant_id = $1 order by id",
      [g.negocio],
    );
    assert.deepStrictEqual(otraVez.rows, despues.rows);
    assert.strictEqual(
      await enNegocio(db, g, () => codigoDeError(db, AGREGAR, [op, "N", "D", "X", null])),
      "CV051",
    );
  });

  it("RF-TAL-16: ninguna huella guardada coincide con la de un pedido que lleve el nombre, la calle, el distrito o su código", async () => {
    const g = await negocioNuevo(db);
    const op = crypto.randomUUID();
    const local = await sumarLocal(g, SEGUNDO, op);
    const huella = async (pedido: unknown) =>
      (
        await db.query<{ h: string }>("select identidad.huella($1::jsonb) as h", [
          JSON.stringify(pedido),
        ])
      ).rows[0]?.h;
    const huellas = async () =>
      (
        await db.query<{ huella: string }>(
          "select huella from identidad.operacion where tenant_id = $1",
          [g.negocio],
        )
      ).rows.map((f) => f.huella);
    const pedido = { ...SEGUNDO, zona: "UTC" };
    assert.include(await huellas(), await huella(pedido), "la prueba no arma la huella del pedido");
    await olvidarPersona(g.cuenta);
    await olvidarLocales(g);
    const quedan = await huellas();
    const claves = Object.keys(SEGUNDO) as (keyof DatosDelLocal)[];
    for (let m = 1; m < 1 << claves.length; m++) {
      const elegidas = claves.filter((_, i) => m & (1 << i));
      const parte = Object.fromEntries(elegidas.map((k) => [k, SEGUNDO[k]]));
      const conNulos = Object.fromEntries(
        claves.map((k) => [k, elegidas.includes(k) ? SEGUNDO[k] : null]),
      );
      for (const p of [parte, { ...parte, zona: "UTC" }, { ...conNulos, zona: "UTC" }])
        assert.notInclude(quedan, await huella(p), JSON.stringify(p));
    }
    // Repetir el pedido viejo ya no suma el local ni dice si la dirección era esa.
    assert.strictEqual(
      await enNegocio(db, g, () =>
        codigoDeError(db, AGREGAR, [
          op,
          SEGUNDO.nombre,
          SEGUNDO.direccion,
          SEGUNDO.distrito,
          SEGUNDO.division,
        ]),
      ),
      "CV051",
    );
    assert.isString(local);
  });

  it("RF-TAL-16: el núcleo vacía un solo local, sin contexto, se repite sin daño y vuelve al contexto de quien llamó", async () => {
    const g = await negocioNuevo(db);
    const segundo = await sumarLocal(g, SEGUNDO);
    const nucleo = async (local: string) =>
      (
        await db.query<{ olvidado: boolean }>(
          "select identidad.olvidar_local_de($1, $2) as olvidado",
          [g.negocio, local],
        )
      ).rows[0]?.olvidado;
    await db.exec("begin");
    try {
      // Con el rol de las puertas y sin nadie abierto, como lo hará volver a olvidar (T51).
      await db.exec("set local role coddvisor_puertas_identidad");
      assert.isTrue(await nucleo(segundo));
      assert.isFalse(await nucleo(segundo), "olvidó dos veces el mismo local");
      const c = await db.query("select tenant, cuenta from nucleo.contexto_firmado()");
      assert.deepStrictEqual(c.rows, [{ tenant: null, cuenta: null }]);
      assert.strictEqual(
        await codigoDeError(db, "select identidad.olvidar_local_de($1, $2)", [
          g.negocio,
          crypto.randomUUID(),
        ]),
        "CV043",
      );
      await db.exec("commit");
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
    const [primero, vaciado] = await locales(g);
    assert.strictEqual(primero?.estado, "activo", "vació también el otro local");
    assert.deepStrictEqual(vaciado, VACIO);
    // La aplicación no lo ejecuta: entra solo por la puerta.
    assert.strictEqual(
      await enNegocio(db, g, () =>
        codigoDeError(db, "select identidad.olvidar_local_de($1, $2)", [g.negocio, g.local]),
      ),
      "42501",
    );
  });
});

// Lo de Talento (T37 a T42): lo hace un disparador de empleo sobre el local
// olvidado, en la misma transacción que la puerta de identidad.

const OPCIONES = JSON.stringify([
  { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
]);
const ruc = (situacion: string) =>
  db.query(
    "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), $1, false, 'prueba', clock_timestamp())",
    [situacion],
  );
const PUBLICAR = "select empleo.publicar_aviso($1, $2, $3) as s";

/** Un aviso en borrador en ese local, y si se pide, enviado a publicar. Devuelve su id. */
async function avisoGuardado(g: Negocio, local = g.local, enviar = false): Promise<string> {
  const id = crypto.randomUUID();
  await enNegocio(db, g, async () => {
    await ruc("activo_y_habido");
    await db.query(
      "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', false, $4::jsonb, null)",
      [crypto.randomUUID(), id, local, OPCIONES],
    );
    if (enviar) await db.query(PUBLICAR, [crypto.randomUUID(), id, "borrador"]);
  });
  return id;
}
const situacionDe = async (aviso: string) =>
  (
    await db.query<{ aviso: string; publico: string | null; casos: string[] | null }>(
      `select a.situacion as aviso, (select p.situacion from empleo.aviso_publicado p where p.id = a.id) as publico,
              (select json_agg(r.situacion order by r.creado_en) from control.revision_del_equipo r where r.aviso_id = a.id) as casos
         from empleo.aviso a where a.id = $1`,
      [aviso],
    )
  ).rows[0];
const casosDe = async (aviso: string) =>
  (
    await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 order by creado_en",
      [aviso],
    )
  ).rows.map((f) => f.id);

/** Un negocio que ya puede borrar: su dueña pidió antes que la olviden. */
async function negocioQueSeVa(): Promise<Negocio> {
  const g = await negocioNuevo(db);
  await olvidarPersona(g.cuenta);
  return g;
}

/** Una postulación en Me interesa a ese aviso, de una persona nueva. */
async function enMeInteresa(g: Negocio, aviso: string): Promise<{ cuenta: string; id: string }> {
  const cuenta = await personaConPerfil(db);
  const id = await postularComo(db, cuenta, aviso);
  await enNegocio(db, g, async () => {
    await leer(db, [id]);
    await responder(db, id, "me_interesa");
  });
  return { cuenta, id };
}
interface MiEntrevista {
  situacion: string;
  canceladaPor: string | null;
  direccion: string | null;
  local: string | null;
  distrito: string | null;
  direccionPorRevisar: boolean;
  procesoDetenido: boolean;
}
const miEntrevista = (cuenta: string, postulacion: string) =>
  enPersona(
    db,
    cuenta,
    async () =>
      (
        await db.query<{ e: MiEntrevista | null }>("select empleo.mi_entrevista($1) as e", [
          postulacion,
        ])
      ).rows[0]?.e,
  );

describe("RF-TAL-16: borrar la dirección pide haber pedido antes que la olviden", () => {
  it("RF-TAL-16: la única persona que no lo pidió no borra, y todo sigue igual", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const antes = [await locales(g), await situacionDe(aviso)];
    assert.strictEqual(await rechazo(g), "CV196");
    assert.deepStrictEqual([await locales(g), await situacionDe(aviso)], antes);
    await olvidarPersona(g.cuenta);
    assert.isNull(await rechazo(g));
  });

  it("RF-TAL-16: que otra persona o un local estén en la lista no alcanza", async () => {
    const g = await negocioNuevo(db);
    await db.query(
      "insert into control.olvido (id, tipo, resumen) values (gen_random_uuid(), 'local', $1)",
      [resumen(g.cuenta)],
    );
    assert.strictEqual(await rechazo(g), "CV196");
  });
});

describe("RF-TAL-16: al borrar la dirección, los avisos del negocio se cierran", () => {
  const CASOS: Record<string, (g: Negocio) => Promise<string>> = {
    borrador: (g) => avisoGuardado(g),
    en_revision: (g) => avisoGuardado(g, g.local, true),
    publicado: (g) => avisoVisible(db, g, t),
    pausado: async (g) => {
      const aviso = await avisoVisible(db, g, t);
      await enNegocio(db, g, () => ruc("de_baja"));
      return aviso;
    },
    rechazado: async (g) => {
      const aviso = await avisoGuardado(g, g.local, true);
      const [caso] = await casosDe(aviso);
      await enEquipo(db, t, () =>
        db.query("select empleo.resolver_revision($1, false, 'no_es_un_trabajo')", [caso]),
      );
      return aviso;
    },
  };
  for (const [situacion, preparar] of Object.entries(CASOS)) {
    it(`RF-TAL-16: uno ${situacion} se cierra, con su cara pública, y sale de la cola del equipo`, async () => {
      const g = await negocioQueSeVa();
      const aviso = await preparar(g);
      const antes = await situacionDe(aviso);
      assert.strictEqual(antes?.aviso, situacion, "la prueba no armó el caso");
      await olvidarLocales(g);
      const despues = await situacionDe(aviso);
      assert.strictEqual(despues?.aviso, "cerrado");
      assert.strictEqual(despues?.publico, antes?.publico ? "cerrado" : null);
      assert.notInclude(despues?.casos ?? [], "pendiente", "su caso sigue en la cola");
      if (situacion === "en_revision")
        assert.deepStrictEqual(despues?.casos, ["cerrada_por_el_negocio"]);
    });
  }

  it("RF-TAL-16, RF-TAL-23: quien esperaba respuesta lee que el aviso se cerró y su cupo se libera", async () => {
    const g = await negocioQueSeVa();
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso);
    await olvidarLocales(g);
    const r = await db.query(
      `select p.situacion, (select json_agg(x.hacia || ':' || x.quien order by x.ocurrido_en) from empleo.postulacion_evento x
                             where x.postulacion_id = p.id) as pasos
         from empleo.postulacion p where p.id = $1`,
      [id],
    );
    assert.deepStrictEqual(r.rows, [
      { situacion: "aviso_cerrado", pasos: ["enviada:persona", "aviso_cerrado:aviso"] },
    ]);
  });

  it("RF-TAL-16, RF-TAL-23: uno cerrado para corregir termina también: quien esperaba lo lee y el negocio ya no le responde", async () => {
    // Lo trajo la revisión adversaria: esperaba hasta que venciera el plazo.
    const g = await negocioQueSeVa();
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso);
    await enNegocio(db, g, () =>
      db.query("select empleo.cerrar_aviso(gen_random_uuid(), $1, 'corregir', 'publicado')", [
        aviso,
      ]),
    );
    await olvidarLocales(g);
    const suya = await enPersona(db, cuenta, () =>
      db.query(
        "select situacion_a_la_vista, ocupa_cupo, corregir_hasta from empleo.mis_postulaciones(null, 50)",
      ),
    );
    assert.deepStrictEqual(suya.rows, [
      { situacion_a_la_vista: "aviso_cerrado", ocupa_cupo: false, corregir_hasta: null },
    ]);
    assert.strictEqual(
      await enNegocio(db, g, () =>
        codigoDeError(
          db,
          "select empleo.responder(gen_random_uuid(), $1, 'me_interesa', null, (select version from empleo.leer_postulaciones(gen_random_uuid(), array[$1::uuid])))",
          [id],
        ),
      ),
      "CV094",
    );
  });

  it("RF-TAL-16, RF-TAL-17: uno que el equipo retiró sigue retirado, con su motivo, y pierde las palabras de su enlace", async () => {
    // Lo trajo la revisión adversaria: cerrar no deshace un retiro (RF-TAL-23).
    const g = await negocioQueSeVa();
    const aviso = await avisoVisible(db, g, t);
    await retirarAviso(db, t, aviso);
    await olvidarLocales(g);
    const r = await db.query(
      `select a.situacion, a.motivo_del_equipo, p.situacion as publico, d.palabras
         from empleo.aviso a join empleo.aviso_publicado p on p.id = a.id
         join empleo.direccion_de_aviso d on d.id = a.id where a.id = $1`,
      [aviso],
    );
    assert.deepStrictEqual(r.rows, [
      {
        situacion: "rechazado",
        motivo_del_equipo: "no_es_un_trabajo",
        publico: "cerrado",
        palabras: "",
      },
    ]);
  });

  it("RF-TAL-16: con un local más, se cierran también los avisos de ese; los de otro negocio, no", async () => {
    const g = await negocioQueSeVa();
    const segundo = await sumarLocal(g, SEGUNDO);
    const suyos = [await avisoGuardado(g), await avisoGuardado(g, segundo)];
    const otro = await negocioNuevo(db);
    const ajeno = await avisoVisible(db, otro, t);
    assert.strictEqual(await olvidarLocales(g), 2);
    for (const a of suyos) assert.strictEqual((await situacionDe(a))?.aviso, "cerrado");
    assert.deepStrictEqual(await situacionDe(ajeno), {
      aviso: "publicado",
      publico: "visible",
      casos: ["aprobada"],
    });
  });
});

describe("RF-TAL-16: las citas en el local se cancelan y las de llamada siguen", () => {
  /** Un negocio que se va, con la dirección verificada y tres citas: en el local aceptada, en el local propuesta y por llamada aceptada. */
  async function conCitas() {
    const g = await negocioQueSeVa();
    const aviso = await avisoVisible(db, g, t);
    await direccionVerificada(db, g, t);
    const citas = [];
    for (const [modalidad, acepta] of [
      ["en_local", true],
      ["en_local", false],
      ["por_llamada", true],
    ] as const) {
      const p = await enMeInteresa(g, aviso);
      const entrevista = await enNegocio(db, g, () =>
        proponer(db, p.id, enDias(1), "10:00", undefined, modalidad),
      );
      if (acepta) await enPersona(db, p.cuenta, () => aceptar(db, entrevista));
      citas.push({ ...p, entrevista });
    }
    const [aceptada, propuesta, llamada] = citas;
    assert.isDefined(aceptada);
    assert.isDefined(propuesta);
    assert.isDefined(llamada);
    return { g, aviso, aceptada, propuesta, llamada } as {
      g: Negocio;
      aviso: string;
    } & Record<
      "aceptada" | "propuesta" | "llamada",
      { cuenta: string; id: string; entrevista: string }
    >;
  }

  it("RF-TAL-16, RF-TAL-14: las del local quedan canceladas por el negocio, la aceptada cuenta y quien postuló lo lee", async () => {
    const { g, aceptada, propuesta, llamada } = await conCitas();
    assert.strictEqual((await miEntrevista(aceptada.cuenta, aceptada.id))?.direccion, "D");
    await olvidarLocales(g);
    for (const c of [aceptada, propuesta]) {
      const e = await miEntrevista(c.cuenta, c.id);
      assert.strictEqual(e?.situacion, "cancelada");
      assert.strictEqual(e?.canceladaPor, "negocio");
      assert.isNull(e?.direccion);
    }
    const contadas = await db.query(
      "select entrevista_id as id from control.cancelacion_del_negocio where negocio_id = $1",
      [g.negocio],
    );
    assert.deepStrictEqual(contadas.rows, [{ id: aceptada.entrevista }]);
    const pasos = await db.query(
      "select quien from empleo.postulacion_evento where entrevista_id = $1 and hacia = 'entrevista_cancelada'",
      [propuesta.entrevista],
    );
    assert.deepStrictEqual(pasos.rows, [{ quien: "negocio" }]);
    const e = await miEntrevista(llamada.cuenta, llamada.id);
    assert.strictEqual(e?.situacion, "aceptada", "la llamada no siguió");
  });

  it("RF-TAL-16: con más citas aceptadas canceladas que el tope, el negocio entra a la cola y el caso se lee sin distrito", async () => {
    const g = await negocioQueSeVa();
    const aviso = await avisoVisible(db, g, t);
    await direccionVerificada(db, g, t);
    const tope = (
      await db.query<{ n: number }>(
        "select empleo.politica_de_hoy('XA', 'talento.cancelaciones_para_revisar') as n",
      )
    ).rows[0]?.n as number;
    for (let i = 0; i < tope; i++) {
      const p = await enMeInteresa(g, aviso);
      const e = await enNegocio(db, g, () =>
        proponer(db, p.id, enDias(1), "10:00", undefined, "en_local"),
      );
      await enPersona(db, p.cuenta, () => aceptar(db, e));
    }
    await olvidarLocales(g);
    const caso = (
      await db.query<{ id: string }>(
        "select id from control.revision_del_equipo where negocio_id = $1 and motivo_de_entrada = 'cancelaciones' and situacion = 'pendiente'",
        [g.negocio],
      )
    ).rows[0]?.id;
    assert.isString(caso);
    await enEquipo(db, t, async () => {
      const cola = await db.query<{ revision_id: string; distrito: string | null }>(
        "select revision_id, distrito from empleo.cola_del_equipo(100)",
      );
      assert.deepInclude(cola.rows, { revision_id: caso as string, distrito: null });
      const leido = await db.query<{ d: unknown }>(
        "select empleo.leer_caso($1) -> 'distrito' as d",
        [caso],
      );
      assert.isNull(leido.rows[0]?.d);
    });
  });

  it("RF-TAL-16: quien ya tuvo su entrevista en ese local no ve la dirección, el nombre ni que esté por revisar", async () => {
    const { g, aceptada } = await conCitas();
    await db.query(
      "update empleo.entrevista set inicia_en = now() - interval '1 hour' where id = $1",
      [aceptada.entrevista],
    );
    const antes = await miEntrevista(aceptada.cuenta, aceptada.id);
    assert.deepInclude(antes, { situacion: "realizada", direccion: "D", local: "L" });
    await olvidarLocales(g);
    assert.deepInclude(await miEntrevista(aceptada.cuenta, aceptada.id), {
      situacion: "realizada",
      direccion: null,
      local: null,
      distrito: null,
      direccionPorRevisar: false,
    });
  });

  it("RF-TAL-16: en un local olvidado no se propone ni se acepta una cita; por llamada, sí", async () => {
    const { g, propuesta, llamada } = await conCitas();
    await olvidarLocales(g);
    assert.strictEqual(
      await enNegocio(db, g, () =>
        codigoDeError(
          db,
          "select empleo.proponer_entrevista(gen_random_uuid(), $1, $2::date, '11:00', 'en_local')",
          [propuesta.id, enDias(2)],
        ),
      ),
      "CV197",
    );
    const otra = await enNegocio(db, g, () => proponer(db, propuesta.id, enDias(2), "11:00"));
    await enPersona(db, propuesta.cuenta, () => aceptar(db, otra));
    // Una propuesta en ese local que no debería existir, puesta a mano, tampoco se acepta.
    await db.query("update empleo.entrevista set situacion = 'realizada' where id = $1", [
      llamada.entrevista,
    ]);
    const colada = (
      await db.query<{ id: string; version: number }>(
        `insert into empleo.entrevista (id, postulacion_id, cuenta_id, inicia_en, modalidad, situacion, propuesta_en, establecimiento_id)
           values (gen_random_uuid(), $1, $2, now() + interval '2 days', 'en_local', 'propuesta', now(), $3) returning id, version`,
        [llamada.id, llamada.cuenta, g.local],
      )
    ).rows[0];
    assert.strictEqual(
      await enPersona(db, llamada.cuenta, () =>
        codigoDeError(db, "select empleo.aceptar_entrevista(gen_random_uuid(), $1, $2)", [
          colada?.id,
          colada?.version,
        ]),
      ),
      "CV197",
    );
  });

  it("RF-TAL-09, RF-TAL-16: borrada la dirección, Mis postulaciones no pide responder una cita en ese local, sea o no la primera; una por llamada, sí", async () => {
    // empleo.mis_postulaciones promete pedir la respuesta solo si aceptar la
    // dejaría. No mira el local olvidado (CV197) porque aquí se cancelan todas.
    const { g, aviso, propuesta: primera } = await conCitas();
    // La segunda no pasa por la regla de la primera (CV171): solo la frena el local.
    const segunda = await enMeInteresa(g, aviso);
    const hecha = await enNegocio(db, g, () => proponer(db, segunda.id));
    await enPersona(db, segunda.cuenta, () => aceptar(db, hecha));
    await db.query(
      "update empleo.entrevista set inicia_en = now() - interval '1 hour', propuesta_en = now() - interval '2 days' where id = $1",
      [hecha],
    );
    await enNegocio(db, g, () =>
      proponer(db, segunda.id, enDias(1), "10:00", undefined, "en_local"),
    );
    const porLlamada = await enMeInteresa(g, aviso);
    const llamada = await enNegocio(db, g, () => proponer(db, porLlamada.id));
    const enLaLista = (c: { cuenta: string; id: string }) =>
      enPersona(
        db,
        c.cuenta,
        async () =>
          (
            await db.query(
              "select entrevista_situacion, lo_primero from empleo.mis_postulaciones(null, 50) where id = $1",
              [c.id],
            )
          ).rows[0],
      );
    const PIDE = { entrevista_situacion: "propuesta", lo_primero: "responder_entrevista" };
    for (const c of [primera, segunda, porLlamada]) {
      assert.deepStrictEqual(await enLaLista(c), PIDE, "control: antes la pide");
    }
    await olvidarLocales(g);
    for (const c of [primera, segunda]) {
      assert.deepStrictEqual(await enLaLista(c), { entrevista_situacion: null, lo_primero: null });
    }
    assert.deepStrictEqual(await enLaLista(porLlamada), PIDE);
    // Y lo que pide se puede: la de llamada se acepta.
    await enPersona(db, porLlamada.cuenta, () => aceptar(db, llamada));
  });

  for (const olvidado of [false, true]) {
    it(`RF-TAL-09, RF-TAL-16: ${olvidado ? "con el local olvidado" : "sin olvidar el local"}, su postulación dice si el proceso está detenido`, async () => {
      const { g, aviso, aceptada } = await conCitas();
      const p = await enMeInteresa(g, aviso);
      await enNegocio(db, g, () => proponer(db, p.id));
      if (olvidado) await olvidarLocales(g);
      const detenido = async (c: { cuenta: string; id: string }) =>
        (await miEntrevista(c.cuenta, c.id))?.procesoDetenido;
      assert.strictEqual(await detenido(p), false);
      await enNegocio(db, g, () => ruc("no_habido"));
      assert.strictEqual(await detenido(p), true);
      // Aceptada, o cancelada al olvidar el local: no hay nada que aceptar.
      assert.strictEqual(await detenido(aceptada), false);
    });
  }

  it("RF-TAL-13, RF-TAL-16: en un local olvidado, proponer responde de quien bloqueó lo mismo que de quien se retiró", async () => {
    const g = await negocioQueSeVa();
    const aviso = await avisoVisible(db, g, t);
    const sigue = await enMeInteresa(g, aviso);
    const seRetiro = await enMeInteresa(g, aviso);
    const bloqueo = await enMeInteresa(g, aviso);
    await olvidarLocales(g);
    await retirarse(db, seRetiro.cuenta, seRetiro.id);
    await bloquear(db, bloqueo.cuenta, bloqueo.id);
    const proponerle = (postulacion: string, modalidad: string) =>
      enNegocio(db, g, () =>
        codigoDeError(
          db,
          "select empleo.proponer_entrevista(gen_random_uuid(), $1, $2::date, '11:00', $3)",
          [postulacion, enDias(2), modalidad],
        ),
      );
    // De quien sigue, lo que falta es el local; de quien se fue, no se dice nada más.
    assert.strictEqual(await proponerle(sigue.id, "en_local"), "CV197");
    for (const modalidad of ["en_local", "por_llamada"]) {
      assert.strictEqual(await proponerle(seRetiro.id, modalidad), "CV064", modalidad);
      assert.strictEqual(await proponerle(bloqueo.id, modalidad), "CV064", modalidad);
    }
  });

  it("RF-TAL-16: la huella de la dirección verificada queda vacía, con su fecha, y no se verifica otra vez", async () => {
    const { g } = await conCitas();
    const huella = await huellaDeHoy(db, g);
    await olvidarLocales(g);
    const marcas = await db.query(
      `select huella_de_la_direccion as huella, olvidado_en is not null as olvidada, estado, esta_verificada,
              verificada_por is not null as dice_quien
         from control.direccion_verificada where negocio_id = $1`,
      [g.negocio],
    );
    assert.deepStrictEqual(marcas.rows, [
      {
        huella: null,
        olvidada: true,
        estado: "eliminado",
        esta_verificada: true,
        dice_quien: true,
      },
    ]);
    assert.strictEqual(
      await enEquipo(db, t, () =>
        codigoDeError(db, "select empleo.verificar_direccion_del_local($1, $2, true, $3)", [
          g.negocio,
          g.local,
          huella,
        ]),
      ),
      "CV042",
    );
  });

  it("RF-TAL-16: el caso del equipo se lee sin el nombre ni la dirección del local", async () => {
    const g = await negocioQueSeVa();
    const aviso = await avisoGuardado(g, g.local, true);
    const [caso] = await casosDe(aviso);
    await olvidarLocales(g);
    const r = await enEquipo(db, t, () =>
      db.query<{
        c: { situacion: string; distrito: unknown; direccionDelLocal: Record<string, unknown> };
      }>("select empleo.leer_caso($1) as c", [caso]),
    );
    const c = r.rows[0]?.c;
    assert.strictEqual(c?.situacion, "cerrada_por_el_negocio");
    assert.isNull(c?.distrito);
    assert.deepInclude(c?.direccionDelLocal, {
      nombre: null,
      direccion: null,
      verificada: false,
    });
  });
});

describe("RF-TAL-16: el local entra en la lista para volver a olvidar", () => {
  it("RF-TAL-16: cada local queda una vez, con tipo «local» y el resumen de su id", async () => {
    const g = await negocioQueSeVa();
    const segundo = await sumarLocal(g, SEGUNDO);
    await olvidarLocales(g);
    await olvidarLocales(g);
    const r = await db.query(
      "select tipo, resumen from control.olvido where resumen = any($1) order by resumen",
      [[g.local, segundo].map(resumen)],
    );
    assert.deepStrictEqual(
      r.rows,
      [g.local, segundo]
        .map(resumen)
        .sort()
        .map((x) => ({ tipo: "local", resumen: x })),
    );
  });

  it("RF-TAL-16: el sistema, sin cuenta ni negocio abiertos, olvida el local con todo lo suyo aunque nadie lo pidiera", async () => {
    // Como lo hará volver a olvidar después de restaurar una copia (T51): en la
    // copia, la persona todavía no estaba en la lista.
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    await direccionVerificada(db, g, t);
    const p = await enMeInteresa(g, aviso);
    const e = await enNegocio(db, g, () =>
      proponer(db, p.id, enDias(1), "10:00", undefined, "en_local"),
    );
    await enPersona(db, p.cuenta, () => aceptar(db, e));
    await db.exec("begin");
    try {
      await db.exec("set local role coddvisor_puertas_identidad");
      await db.query("select identidad.olvidar_local_de($1, $2)", [g.negocio, g.local]);
      await db.exec("commit");
    } catch (error) {
      await db.exec("rollback");
      throw error;
    }
    assert.deepStrictEqual(await locales(g), [VACIO]);
    assert.strictEqual((await situacionDe(aviso))?.aviso, "cerrado");
    assert.deepInclude(await miEntrevista(p.cuenta, p.id), {
      situacion: "cancelada",
      canceladaPor: "negocio",
    });
    const sellos = await db.query("select actualizado_por from empleo.aviso where id = $1", [
      aviso,
    ]);
    assert.deepStrictEqual(sellos.rows, [{ actualizado_por: null }]);
  });
});

describe("RF-TAL-16, RF-TAL-31: el enlace de un aviso de un local olvidado", () => {
  it("RF-TAL-31: las palabras de todo aviso del negocio quedan vacías, también las de uno ya cerrado, y su código sigue", async () => {
    const g = await negocioQueSeVa();
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso);
    await enNegocio(db, g, () =>
      db.query("select empleo.cerrar_aviso(gen_random_uuid(), $1, 'termino', 'publicado')", [
        aviso,
      ]),
    );
    const otro = await negocioNuevo(db);
    const ajeno = await avisoVisible(db, otro, t);
    const enlace = async (a: string) =>
      (
        await db.query<{ codigo: string; palabras: string }>(
          "select codigo, palabras from empleo.direccion_de_aviso where id = $1",
          [a],
        )
      ).rows[0];
    const [antes, delAjeno] = [await enlace(aviso), await enlace(ajeno)];
    assert.match(antes?.palabras ?? "", /distrito/);
    await olvidarLocales(g);
    assert.deepStrictEqual(await enlace(aviso), { codigo: antes?.codigo as string, palabras: "" });
    assert.deepStrictEqual(await enlace(ajeno), delAjeno);
    // Quien postuló sigue viendo el distrito en su postulación.
    const suya = await enPersona(db, cuenta, () =>
      db.query<{ id: string; distrito: string }>(
        "select id, distrito from empleo.mis_postulaciones(null, 50)",
      ),
    );
    assert.deepStrictEqual(suya.rows, [{ id, distrito: "Distrito" }]);
  });

  it("RF-TAL-31: ninguna puerta cambia las palabras: solo el dueño de la función del local olvidado, y solo esa columna", async () => {
    const r = await db.query(
      `select r.rolname as rol, c.columna from (values ('codigo'), ('palabras'), ('estado')) c(columna)
         join pg_catalog.pg_roles r on r.rolname like 'coddvisor%'
        where pg_catalog.has_column_privilege(r.rolname, 'empleo.direccion_de_aviso', c.columna, 'UPDATE')
        order by 1, 2`,
    );
    assert.deepStrictEqual(r.rows, [{ rol: "coddvisor_puertas_empleo", columna: "palabras" }]);
  });
});

describe("RF-TAL-32: un negocio sin locales suma uno para volver a publicar", () => {
  const publicar = (g: Negocio, aviso: string, desde: string) =>
    enNegocio(db, g, () => codigoDeError(db, PUBLICAR, [crypto.randomUUID(), aviso, desde]));

  it("RF-TAL-32: publicar, renovar y volver de la pausa del RUC con su local olvidado responden CV198, no cualquier error", async () => {
    const g = await negocioQueSeVa();
    // Uno que nunca se publicó y uno publicado y pausado por el RUC: los dos quedan cerrados.
    const nuevo = await avisoGuardado(g);
    const publicado = await avisoVisible(db, g, t);
    await olvidarLocales(g);
    await enNegocio(db, g, () => ruc("activo_y_habido"));
    assert.strictEqual(await publicar(g, nuevo, "cerrado"), "CV198", "publicar");
    assert.strictEqual(await publicar(g, publicado, "cerrado"), "CV198", "renovar");
    // Un aviso pausado en un local olvidado no existe: el olvido lo cierra. Puesto a mano, no vuelve.
    await db.query("update empleo.aviso set situacion = 'pausado' where id = $1", [publicado]);
    await db.query("update empleo.aviso_publicado set situacion = 'pausado' where id = $1", [
      publicado,
    ]);
    assert.strictEqual(await publicar(g, publicado, "pausado"), "CV198", "volver de la pausa");
    assert.strictEqual((await situacionDe(publicado))?.publico, "pausado");
  });

  it("RF-TAL-32: guardar un aviso en un local olvidado se rechaza; con el local nuevo se guarda y se publica", async () => {
    const g = await negocioQueSeVa();
    const aviso = await avisoGuardado(g);
    await olvidarLocales(g);
    const guardar = (local: string) =>
      enNegocio(db, g, () =>
        codigoDeError(
          db,
          `select empleo.guardar_aviso(gen_random_uuid(), $1, $2, 'cocina', 'Ayudante de cocina', 'Tareas', false, $3::jsonb,
             (select version from empleo.aviso where id = $1))`,
          [aviso, local, OPCIONES],
        ),
      );
    assert.strictEqual(await guardar(g.local), "CV043");
    const nuevo = await sumarLocal(g, SEGUNDO);
    assert.isNull(await guardar(nuevo));
    assert.isNull(await publicar(g, aviso, "borrador"));
    assert.strictEqual((await situacionDe(aviso))?.aviso, "en_revision");
  });
});

describe("RF-TAL-16: lo que cierra borrar la dirección, dicho antes", () => {
  const uso = async (g: Negocio, local = g.local) =>
    (await enNegocio(db, g, () => db.query("select * from empleo.uso_del_local($1)", [local])))
      .rows[0];

  it("RF-TAL-16: cuenta los avisos abiertos, las citas en el local que no pasaron y quienes siguen en curso", async () => {
    const g = await negocioNuevo(db);
    assert.deepStrictEqual(await uso(g), {
      esta_revisado: false,
      avisos_abiertos: 0,
      citas_pendientes: 0,
      postulantes_en_curso: 0,
    });
    const aviso = await avisoVisible(db, g, t);
    await avisoGuardado(g); // Un borrador no está abierto.
    await direccionVerificada(db, g, t);
    await postularComo(db, await personaConPerfil(db), aviso);
    const enLocal = await enMeInteresa(g, aviso);
    const llamada = await enMeInteresa(g, aviso);
    const cita = await enNegocio(db, g, async () => {
      await proponer(db, llamada.id);
      return proponer(db, enLocal.id, enDias(1), "10:00", undefined, "en_local");
    });
    const abierto = {
      esta_revisado: true,
      avisos_abiertos: 1,
      citas_pendientes: 1,
      postulantes_en_curso: 3,
    };
    assert.deepStrictEqual(await uso(g), abierto);
    // Una cita que ya pasó no cuenta.
    await db.query(
      "update empleo.entrevista set inicia_en = now() - interval '1 hour' where id = $1",
      [cita],
    );
    assert.deepStrictEqual(await uso(g), { ...abierto, citas_pendientes: 0 });
    // Un local más, sin nada: cada uno dice lo suyo.
    assert.deepInclude(await uso(g, await sumarLocal(g, SEGUNDO)), { avisos_abiertos: 0 });
  });

  it("RF-TAL-13, RF-TAL-17: no cuenta a quien bloqueó al negocio ni lo que el equipo retiró, ni sus citas", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    await direccionVerificada(db, g, t);
    const personas = [await enMeInteresa(g, aviso), await enMeInteresa(g, aviso)];
    for (const p of personas)
      await enNegocio(db, g, () => proponer(db, p.id, enDias(1), "10:00", undefined, "en_local"));
    assert.deepInclude(await uso(g), { citas_pendientes: 2, postulantes_en_curso: 2 });
    const [quienBloquea] = personas;
    assert.isDefined(quienBloquea);
    await bloquear(db, quienBloquea.cuenta, quienBloquea.id);
    assert.deepInclude(await uso(g), { citas_pendientes: 1, postulantes_en_curso: 1 });
    await retirarAviso(db, t, aviso);
    assert.deepInclude(await uso(g), {
      avisos_abiertos: 0,
      citas_pendientes: 0,
      postulantes_en_curso: 0,
    });
  });

  it("RF-TAL-16: el local de otro negocio, el olvidado y quien no administra no lo leen", async () => {
    const g = await negocioQueSeVa();
    const otro = await negocioNuevo(db);
    const leerUso = (local: string, cuenta = g.cuenta) =>
      enNegocio(
        db,
        g,
        () => codigoDeError(db, "select * from empleo.uso_del_local($1)", [local]),
        cuenta,
      );
    assert.strictEqual(await leerUso(otro.local), "CV043");
    assert.strictEqual(await leerUso(g.local, await integrante(db, g, "encargado")), "CV044");
    await db.query(
      "update identidad.membresia set situacion = 'de_baja' where tenant_id = $1 and cuenta_id <> $2",
      [g.negocio, g.cuenta],
    );
    await olvidarLocales(g);
    assert.strictEqual(await leerUso(g.local), "CV043");
  });
});
