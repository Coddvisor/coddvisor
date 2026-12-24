// RF-TAL-16: lo olvidado no vuelve con un reintento. Quien es o fue integrante
// de un negocio conserva su cuenta activa al olvidarse (identidad.olvidar_cuenta),
// así que CV058 no la frena. Si después de olvidar llegaba otra vez un pedido de
// antes, con su mismo op_id, la base ya no lo reconocía y lo hacía de nuevo: el
// perfil volvía a nacer con su nombre, su celular y su fecha de nacimiento. Lo
// encontró la revisión adversaria de R21.
//
// Lo olvidado conserva el op_id sin su cuenta: con él,
// empleo.operacion_de_persona_hecha reconoce el pedido de antes y responde
// CV051, como todo lo que ya se vació (empleo.retirar_postulacion). Un pedido
// nuevo, con otro op_id, sigue funcionando.
//
// Olvidar tenía el mismo hueco al revés: no guardaba su op_id, y el mismo pedido
// repetido más tarde borraba el perfil que la persona guardó después. Tampoco
// puede responder que la olvidó con ese perfil guardado: es CV051.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba } from "./apoyo.ts";
import {
  avisoVisible,
  consentimiento,
  type Equipo,
  enDias,
  enNegocio,
  enPersona,
  equipo,
  leer,
  type Negocio,
  negocioNuevo,
  opcionDe,
  PERFIL_COMPLETO,
  proponer,
  responder,
  sembrarTalento,
} from "./talento.ts";
import { paisNuevo, sembrarVersion } from "./terminos-apoyo.ts";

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

/** Un pedido de la persona tal como llega: la puerta y lo que lleva, con su op_id primero. */
interface Pedido {
  sql: string;
  datos: unknown[];
}

const elPerfil = (version: number | null = null, op: string = crypto.randomUUID()): Pedido => ({
  sql: "select empleo.guardar_perfil($1, $2::jsonb, $3) as r",
  datos: [op, JSON.stringify(PERFIL_COMPLETO), version],
});

async function laPostulacion(aviso: string): Promise<Pedido> {
  const { opcion, version } = await opcionDe(db, aviso);
  return {
    sql: "select empleo.postular($1, $2, $3, $4) as r",
    datos: [crypto.randomUUID(), opcion, version, await consentimiento(db)],
  };
}

/** Manda el pedido como la persona, en su propia transacción, y devuelve lo que respondió. */
const mandar = <T = string>(cuenta: string, p: Pedido): Promise<T> =>
  enPersona(db, cuenta, async () => (await db.query<{ r: T }>(p.sql, p.datos)).rows[0]?.r as T);

/** El código con que la base rechaza el pedido, o null si lo hizo. */
const rechazo = (cuenta: string, p: Pedido) =>
  enPersona(db, cuenta, () => codigoDeError(db, p.sql, p.datos));

const olvidar = (cuenta: string, op: string = crypto.randomUUID()) =>
  mandar<boolean>(cuenta, { sql: "select empleo.olvidar_persona($1) as r", datos: [op] });

/** Cuántas filas llevan su cuenta en cada tabla de la clase persona; solo las que tienen alguna. */
async function conSuCuenta(cuenta: string): Promise<Record<string, number>> {
  const tablas = (
    await db.query<{ t: string }>(
      "select format('%I.%I', esquema, tabla) as t from nucleo.tabla_registrada where clase = 'persona' order by 1",
    )
  ).rows.map((f) => f.t);
  assert.isNotEmpty(tablas);
  const quedan: Record<string, number> = {};
  for (const tabla of tablas) {
    const r = await db.query<{ n: number }>(
      `select count(*)::int as n from ${tabla} where cuenta_id = $1`,
      [cuenta],
    );
    if (r.rows[0]?.n) quedan[tabla] = r.rows[0].n;
  }
  return quedan;
}

/** Una dueña con su negocio: olvidarla deja su cuenta activa. */
async function duenaOlvidada(antes: (cuenta: string) => Promise<void>): Promise<string> {
  const { cuenta } = await negocioNuevo(db);
  await antes(cuenta);
  assert.isFalse(await olvidar(cuenta), "control: la cuenta de una integrante sigue");
  assert.deepStrictEqual(await conSuCuenta(cuenta), {}, "control: olvidar vació lo suyo");
  return cuenta;
}

/** Un negocio con su aviso, y Me interesa para esa postulación. */
async function meInteresa(g: Negocio, id: string): Promise<void> {
  await enNegocio(db, g, async () => {
    await leer(db, [id]);
    await responder(db, id, "me_interesa");
  });
}

const versionDe = async (entrevista: string) =>
  (
    await db.query<{ v: number }>("select version as v from empleo.entrevista where id = $1", [
      entrevista,
    ])
  ).rows[0]?.v;

describe("RF-TAL-16: un pedido de antes de olvidar, repetido después", () => {
  it("RF-TAL-16: guardar el perfil otra vez con el mismo op_id no lo trae de vuelta", async () => {
    const pedido = elPerfil();
    const cuenta = await duenaOlvidada(async (c) => {
      await mandar(c, pedido);
    });
    assert.strictEqual(await rechazo(cuenta, pedido), "CV051");
    assert.deepStrictEqual(await conSuCuenta(cuenta), {}, "volvió algo suyo");
  });

  it("RF-TAL-16: postular otra vez con el mismo op_id no trae de vuelta la postulación, tampoco con un perfil nuevo", async () => {
    const aviso = await avisoVisible(db, await negocioNuevo(db), t);
    const pedido = await laPostulacion(aviso);
    const cuenta = await duenaOlvidada(async (c) => {
      await mandar(c, elPerfil());
      await mandar(c, pedido);
    });
    assert.strictEqual(await rechazo(cuenta, pedido), "CV051");
    assert.deepStrictEqual(await conSuCuenta(cuenta), {}, "volvió algo suyo");
    // Con un perfil nuevo ya nada más lo frenaría: es el op_id lo que se reconoce.
    await mandar(cuenta, elPerfil());
    assert.strictEqual(await rechazo(cuenta, pedido), "CV051");
    assert.deepStrictEqual(await conSuCuenta(cuenta), {
      "empleo.operacion_de_persona": 1,
      "empleo.perfil_postulante": 1,
    });
  });

  it("RF-TAL-16: ninguna puerta de la persona vuelve a hacer un pedido de antes", async () => {
    // Tres postulaciones: una para la conversación y retirarla, otra para
    // cancelar su entrevista y otra para bloquear.
    const negocios = [await negocioNuevo(db), await negocioNuevo(db), await negocioNuevo(db)];
    const [g1, g2, g3] = negocios as [Negocio, Negocio, Negocio];
    const hechos: Pedido[] = [];
    const cuenta = await duenaOlvidada(async (c) => {
      const hacer = async (p: Pedido) => {
        hechos.push(p);
        return mandar(c, p);
      };
      await hacer(elPerfil());
      const postulada = async (g: Negocio) =>
        hacer(await laPostulacion(await avisoVisible(db, g, t)));
      const [p1, p2, p3] = [await postulada(g1), await postulada(g2), await postulada(g3)];
      const citada = async (g: Negocio, id: string, dia: number) => {
        await meInteresa(g, id);
        return enNegocio(db, g, () => proponer(db, id, enDias(dia)));
      };
      const e1 = await citada(g1, p1, 1);
      const e2 = await citada(g2, p2, 2);
      const op = () => crypto.randomUUID();
      await hacer({
        sql: "select empleo.aceptar_entrevista($1, $2, $3) as r",
        datos: [op(), e1, await versionDe(e1)],
      });
      await hacer({
        sql: "select empleo.escribir_mi_mensaje($1, $2, 'Ahí estaré') as r",
        datos: [op(), p1],
      });
      await hacer({
        sql: "select empleo.silenciar_conversacion($1, $2, true) as r",
        datos: [op(), p1],
      });
      await hacer({
        sql: "select empleo.retirar_postulacion($1, $2, 'me_interesa') as r",
        datos: [op(), p1],
      });
      await hacer({
        sql: "select empleo.cancelar_mi_entrevista($1, $2, $3) as r",
        datos: [op(), e2, await versionDe(e2)],
      });
      await hacer({ sql: "select empleo.bloquear_negocio($1, $2) as r", datos: [op(), p3] });
      const pais = paisNuevo();
      await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-30 days" });
      await hacer({
        sql: "select empleo.aceptar_terminos_de_persona($1, $2, 1) as r",
        datos: [op(), pais],
      });
    });
    // Los tipos que anotó: si una puerta nueva anota otro, esta prueba la suma.
    const tipos = await db.query<{ tipo: string }>(
      "select distinct tipo from empleo.operacion_de_persona where op_id = any($1::uuid[]) order by 1",
      [hechos.map((p) => p.datos[0])],
    );
    assert.deepStrictEqual(
      tipos.rows.map((f) => f.tipo),
      [
        "aceptar_entrevista",
        "aceptar_terminos",
        "bloquear_negocio",
        "cancelar_entrevista",
        "escribir_mensaje",
        "guardar_perfil",
        "postular",
        "retirar_postulacion",
        "silenciar_conversacion",
      ],
    );
    for (const p of hechos) assert.strictEqual(await rechazo(cuenta, p), "CV051", p.sql);
    assert.deepStrictEqual(await conSuCuenta(cuenta), {}, "volvió algo suyo");
  });

  it("RF-TAL-16, RF-TAL-20: la postulación que vació el trabajo de cada noche tampoco vuelve con su reintento", async () => {
    const aviso = await avisoVisible(db, await negocioNuevo(db), t);
    const pedido = await laPostulacion(aviso);
    const cuenta = await cuentaDePrueba(db);
    await mandar(cuenta, elPerfil());
    await mandar(cuenta, pedido);
    const fechas = async (publicado: string, vence: string) =>
      db.query(
        `update empleo.aviso_publicado set publicado_en = now() + $2::interval, vence_en = now() + $3::interval where id = $1`,
        [aviso, publicado, vence],
      );
    await fechas("-900 days", "-800 days");
    await db.exec("begin; set local role coddvisor_trabajos");
    await db.query("select empleo.trabajo_anonimizar_vencidos(500, null)");
    await db.exec("commit");
    // El aviso vuelve a estar a la vista: solo el op_id la frena.
    await fechas("-1 day", "10 days");
    const suyas = async () => (await conSuCuenta(cuenta))["empleo.postulacion"] ?? 0;
    assert.strictEqual(await suyas(), 0, "control: el trabajo la vació");
    assert.strictEqual(await rechazo(cuenta, pedido), "CV051");
    assert.strictEqual(await suyas(), 0);
  });

  it("RF-TAL-16: el op_id de antes no vale tampoco para otro pedido ni después de olvidar dos veces", async () => {
    const pedido = elPerfil();
    const cuenta = await duenaOlvidada(async (c) => {
      await mandar(c, pedido);
    });
    const deOtroTipo = await laPostulacion(await avisoVisible(db, await negocioNuevo(db), t));
    deOtroTipo.datos[0] = pedido.datos[0];
    assert.strictEqual(await rechazo(cuenta, deOtroTipo), "CV051");
    await olvidar(cuenta);
    assert.strictEqual(await rechazo(cuenta, pedido), "CV051");
    assert.deepStrictEqual(await conSuCuenta(cuenta), {});
  });

  it("RF-TAL-16: toda puerta que anota una operación de la persona busca antes su op_id", async () => {
    // La regla vale para la puerta que venga: la que anota sin buscar antes
    // volvería a hacer lo olvidado. Olvidar es la única que anota y busca por su
    // cuenta: repetirla sin nada nuevo la olvida igual (abajo).
    const puertas = await db.query<{ puerta: string; busca: number; anota: number }>(
      `select n.nspname || '.' || p.proname as puerta,
              strpos(p.prosrc, 'empleo.operacion_de_persona_hecha(') as busca,
              strpos(p.prosrc, 'empleo.anotar_operacion_de_persona(') as anota
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where p.prosrc ~ '\\manotar_operacion_de_persona\\M'
           or (p.prosrc ~ 'insert into empleo\\.operacion_de_persona\\M'
               and p.proname not in ('anotar_operacion_de_persona', 'olvidar_persona'))
        order by 1`,
    );
    assert.isAtLeast(puertas.rows.length, 9);
    for (const p of puertas.rows)
      assert.isTrue(
        p.busca > 0 && p.busca < p.anota,
        `${p.puerta} anota sin buscar antes su op_id`,
      );
  });
});

describe("RF-TAL-16: el pedido de olvidar, repetido", () => {
  it("RF-TAL-16: repetir olvidar con el mismo op_id da lo mismo; si guardó algo después, ni lo borra ni dice que la olvidó (CV051)", async () => {
    const aviso = await avisoVisible(db, await negocioNuevo(db), t);
    const { cuenta } = await negocioNuevo(db);
    await mandar(cuenta, elPerfil());
    const op = crypto.randomUUID();
    assert.isFalse(await olvidar(cuenta, op));
    assert.isFalse(await olvidar(cuenta, op), "sin nada nuevo, responde lo mismo");
    // Sigue siendo integrante: vuelve a usar Talento.
    await mandar(cuenta, elPerfil());
    await mandar(cuenta, await laPostulacion(aviso));
    const antes = await conSuCuenta(cuenta);
    const repetido = { sql: "select empleo.olvidar_persona($1) as r", datos: [op] };
    assert.strictEqual(await rechazo(cuenta, repetido), "CV051");
    assert.deepStrictEqual(await conSuCuenta(cuenta), antes, "el reintento borró lo nuevo");
    // Pedirlo de nuevo, con otro op_id, sí la olvida.
    assert.isFalse(await olvidar(cuenta));
    assert.deepStrictEqual(await conSuCuenta(cuenta), {});
  });

  it("RF-TAL-16: el op_id de olvidar queda sin la cuenta, y no vale para otro pedido", async () => {
    const { cuenta } = await negocioNuevo(db);
    const op = crypto.randomUUID();
    await olvidar(cuenta, op);
    const filas = await db.query<Record<string, unknown>>(
      `select tipo, cuenta_id, huella, resultado, estado, resultado_id = id as de_nada
         from empleo.operacion_de_persona where op_id = $1`,
      [op],
    );
    assert.deepStrictEqual(filas.rows, [
      {
        tipo: "olvidar_persona",
        cuenta_id: null,
        huella: null,
        resultado: null,
        estado: "eliminado",
        de_nada: true,
      },
    ]);
    assert.strictEqual(await rechazo(cuenta, elPerfil(null, op)), "CV051");
  });

  it("RF-TAL-16: a quien nunca se olvidó, olvidar la olvida aunque el op_id ya se haya usado", async () => {
    // Con el op_id del olvido de otra persona, o con el de un pedido suyo.
    const op = crypto.randomUUID();
    await olvidar((await negocioNuevo(db)).cuenta, op);
    const { cuenta } = await negocioNuevo(db);
    await mandar(cuenta, elPerfil());
    await olvidar(cuenta, op);
    assert.deepStrictEqual(await conSuCuenta(cuenta), {}, "respondió sin olvidarla");

    const otra = (await negocioNuevo(db)).cuenta;
    const pedido = elPerfil();
    await mandar(otra, pedido);
    await olvidar(otra, pedido.datos[0] as string);
    assert.deepStrictEqual(await conSuCuenta(otra), {}, "respondió sin olvidarla");
  });

  it("RF-TAL-16: ninguna respuesta de olvidar deja algo suyo guardado: también lo que solo reportó, y con el op_id del olvido de otra", async () => {
    const aviso = await avisoVisible(db, await negocioNuevo(db), t);
    const reportar = (c: string) =>
      mandar(c, {
        sql: "select empleo.reportar_aviso($1, $2, 'discrimina') as r",
        datos: [crypto.randomUUID(), aviso],
      });
    const { cuenta } = await negocioNuevo(db);
    const op = crypto.randomUUID();
    await olvidar(cuenta, op);
    await reportar(cuenta);
    const repetido = { sql: "select empleo.olvidar_persona($1) as r", datos: [op] };
    assert.strictEqual(await rechazo(cuenta, repetido), "CV051");

    // Y a la que solo le escribió a Coddvisor (RF-TAL-47), su mensaje sigue ahí.
    const escribe = (await negocioNuevo(db)).cuenta;
    const suOp = crypto.randomUUID();
    await olvidar(escribe, suOp);
    const asunto = await db.query<{ codigo: string }>(
      "select codigo from empleo.asunto_de_mensaje where estado = 'activo' order by codigo limit 1",
    );
    await mandar(escribe, {
      sql: "select empleo.escribir_a_coddvisor($1, 'XA', $2, 'Quisiera saber cómo cambio mi correo.') as r",
      datos: [crypto.randomUUID(), asunto.rows[0]?.codigo],
    });
    assert.strictEqual(
      await rechazo(escribe, {
        sql: "select empleo.olvidar_persona($1) as r",
        datos: [suOp],
      }),
      "CV051",
    );
    const mensajes = await db.query(
      "select 1 from control.mensaje_a_coddvisor where cuenta_id = $1",
      [escribe],
    );
    assert.lengthOf(mensajes.rows, 1, "el reintento borró su mensaje");

    // Otra que ya se olvidó una vez, guardó un perfil y manda el op_id de la primera.
    const otra = (await negocioNuevo(db)).cuenta;
    await olvidar(otra);
    await mandar(otra, elPerfil());
    assert.strictEqual(await rechazo(otra, repetido), "CV051");
  });

  it("RF-TAL-16: el pedido repetido mira toda tabla de control que olvidar vacía", async () => {
    // Las de la persona las cubre su operación, que toda puerta anota (arriba).
    // Una de control que olvidar empiece a vaciar y que aquí falte se borraría
    // con un pedido repetido.
    const cuerpo = async (f: string) =>
      (
        await db.query<{ s: string }>(
          "select p.prosrc as s from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname || '.' || p.proname = $1",
          [f],
        )
      ).rows[0]?.s ?? "";
    const vacia = [
      ...(await cuerpo("empleo.olvidar_persona_de")).matchAll(
        /update (control\.\w+)[^;]*?\bcuenta_id = null/g,
      ),
    ].map((m) => m[1] as string);
    assert.includeMembers(vacia, ["control.reporte_de_aviso", "control.mensaje_a_coddvisor"]);
    const mira = await cuerpo("empleo.olvidar_persona");
    assert.deepStrictEqual(
      vacia.filter((tabla) => !mira.includes(`from ${tabla} `)),
      [],
    );
  });

  it("RF-TAL-16: si la primera vez no pudo (CV072), el mismo pedido la olvida cuando ya puede", async () => {
    const e = await equipo(db);
    await mandar(e.cuenta, elPerfil());
    const op = crypto.randomUUID();
    const pedido = { sql: "select empleo.olvidar_persona($1) as r", datos: [op] };
    assert.strictEqual(await rechazo(e.cuenta, pedido), "CV072");
    await db.query(
      "update control.equipo_coddvisor set vigente_hasta = now() - interval '1 minute' where cuenta_id = $1",
      [e.cuenta],
    );
    assert.isTrue(await olvidar(e.cuenta, op));
    assert.deepStrictEqual(await conSuCuenta(e.cuenta), {});
  });
});

describe("RF-TAL-16: reconocer el pedido olvidado no delata ni deja nada abierto", () => {
  it("RF-TAL-16: el error es el mismo que con otros datos, y no lleva el op_id", async () => {
    const error = async (cuenta: string, p: Pedido) => {
      try {
        await mandar(cuenta, p);
      } catch (e) {
        // Lo que la base escribe en su registro: el mensaje y la línea que lo levanta.
        const { code, message, where } = e as { code: string; message: string; where?: string };
        return { code, message, linea: where?.split("\n")[0] };
      }
      return null;
    };
    const vivo = elPerfil();
    const viva = await cuentaDePrueba(db);
    await mandar(viva, vivo);
    const conOtrosDatos = await error(viva, elPerfil(7, vivo.datos[0] as string));
    const pedido = elPerfil();
    const cuenta = await duenaOlvidada(async (c) => {
      await mandar(c, pedido);
    });
    const olvidado = await error(cuenta, pedido);
    assert.strictEqual(olvidado?.code, "CV051");
    assert.include(olvidado?.linea ?? "", "operacion_de_persona_hecha");
    assert.deepStrictEqual(olvidado, conOtrosDatos);
    assert.notInclude(olvidado?.message ?? "", pedido.datos[0] as string);
  });

  it("BD-14: con una puerta ya abierta no busca (CV099): al terminar se la cerraría a quien la llama", async () => {
    // Una puerta que la llama con la suya abierta: hoy ninguna lo hace.
    await db.exec(`create function empleo.prueba_con_puerta() returns void language plpgsql security definer
        set search_path = pg_catalog, pg_temp as $$
      begin
        perform nucleo.abrir_puerta_sin_negocio('empleo.prueba_con_puerta');
        perform empleo.operacion_de_persona_hecha(nucleo.cuenta_actual(), nucleo.uuid_nuevo(), 'postular', null);
        perform nucleo.cerrar_puerta();
      end $$;
      alter function empleo.prueba_con_puerta() owner to coddvisor_puertas_empleo;
      grant execute on function empleo.prueba_con_puerta() to coddvisor_app;`);
    try {
      const cuenta = await cuentaDePrueba(db);
      const pedido = { sql: "select empleo.prueba_con_puerta() as r", datos: [] };
      assert.strictEqual(await rechazo(cuenta, pedido), "CV099");
    } finally {
      await db.exec("drop function empleo.prueba_con_puerta()");
    }
  });

  it("BD-14: el comentario de nucleo.abrir_puerta_sin_negocio nombra la que reconoce el op_id", async () => {
    const r = await db.query<{ c: string }>(
      "select obj_description('nucleo.abrir_puerta_sin_negocio(text)'::regprocedure, 'pg_proc') as c",
    );
    assert.match(r.rows[0]?.c ?? "", /op_id/);
  });
});

describe("RF-TAL-16: después de olvidar, Talento sigue funcionando", () => {
  it("RF-TAL-16: la integrante olvidada guarda un perfil y postula con pedidos nuevos, y repetirlos da lo mismo", async () => {
    const aviso = await avisoVisible(db, await negocioNuevo(db), t);
    const cuenta = await duenaOlvidada(async (c) => {
      await mandar(c, elPerfil());
      await mandar(c, await laPostulacion(aviso));
    });
    const perfil = elPerfil();
    const guardado = await mandar<{ id: string; version: number }>(cuenta, perfil);
    assert.deepStrictEqual(await mandar<typeof guardado>(cuenta, perfil), guardado);
    const postulacion = await laPostulacion(aviso);
    const id = await mandar(cuenta, postulacion);
    assert.isString(id);
    assert.strictEqual(await mandar(cuenta, postulacion), id);
    assert.deepStrictEqual(await conSuCuenta(cuenta), {
      "empleo.operacion_de_persona": 2,
      "empleo.perfil_postulante": 1,
      "empleo.postulacion": 1,
      "empleo.postulacion_evento": 1,
    });
  });

  it("RF-TAL-16: la fila que queda para reconocer el pedido no lleva la cuenta, la huella ni el resultado", async () => {
    const pedido = elPerfil();
    const cuenta = await duenaOlvidada(async (c) => {
      await mandar(c, pedido);
    });
    const fila = await db.query<Record<string, unknown>>(
      "select cuenta_id, huella, resultado, estado from empleo.operacion_de_persona where op_id = $1",
      [pedido.datos[0]],
    );
    assert.deepStrictEqual(fila.rows, [
      { cuenta_id: null, huella: null, resultado: null, estado: "eliminado" },
    ]);
    // Ni ella ni nadie lo lee desde la aplicación.
    const visibles = await enPersona(db, cuenta, () =>
      db.query("select 1 from empleo.operacion_de_persona"),
    );
    assert.strictEqual(visibles.rows.length, 0);
  });

  it("RF-TAL-16: el mismo op_id vivo de otra persona no cruza: cada una hace lo suyo", async () => {
    const op = crypto.randomUUID();
    const [una, otra] = [await cuentaDePrueba(db), await cuentaDePrueba(db)];
    const a = await mandar<{ id: string }>(una, elPerfil(null, op));
    const b = await mandar<{ id: string }>(otra, elPerfil(null, op));
    assert.notStrictEqual(a.id, b.id);
  });

  it("RF-TAL-16: buscar lo olvidado no deja la puerta abierta en la transacción", async () => {
    const cuenta = await cuentaDePrueba(db);
    await enPersona(db, cuenta, async () => {
      await db.query(elPerfil().sql, elPerfil().datos);
      const r = await db.query<{ hay: boolean; suyos: number }>(
        "select nucleo.hay_puerta() as hay, (select count(*)::int from empleo.perfil_postulante) as suyos",
      );
      assert.deepStrictEqual(r.rows[0], { hay: false, suyos: 1 });
    });
  });
});
