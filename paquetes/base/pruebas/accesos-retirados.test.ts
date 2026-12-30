// R21 de Talento, solicitud 4 (RF-TAL-16, decisión 25): una copia restaurada
// devuelve también el acceso que se quitó después de tomarla: a quien se dio de
// baja, a quien dejó el equipo de Coddvisor, al negocio que ya no debía leer una
// postulación, citar o escribir. Cada vez que algo quita un acceso, la base lo
// anota en control.acceso_retirado, para volver a quitarlo.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import { conPlan, invitarConEnlace, sesionConSegundoPaso } from "./salida.ts";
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
  equipo,
  integrante,
  type Negocio,
  negocioNuevo,
  personaConPerfil,
  postulacionCon,
  postularComo,
  proponer,
  reportado,
  responder,
  resumen,
  retirarAviso,
  retirarse,
  rucConsultado,
  sembrarTalento,
  volverAPublicar,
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

/** Lo anotado de una fila, en el orden en que se anotó: «tipo cómo quedó», y el día si no es el de hoy en UTC. */
const anotado = async (fila: string): Promise<string[]> =>
  (
    await db.query<{ v: string }>(
      `select tipo || ' ' || como_quedo ||
              case when fecha_de_retiro = (creado_en at time zone 'UTC')::date then '' else ' ' || fecha_de_retiro end as v
         from control.acceso_retirado where resumen = $1 order by creado_en, como_quedo desc`,
      [resumen(fila)],
    )
  ).rows.map((f) => f.v);
/** Cuántas entradas hay en total. */
const cuantas = async () =>
  (await db.query<{ n: number }>("select count(*)::int as n from control.acceso_retirado")).rows[0]
    ?.n as number;

const membresiaDe = async (g: Negocio, cuenta: string) =>
  (
    await db.query<{ id: string; version: number }>(
      "select id, version from identidad.membresia where tenant_id = $1 and cuenta_id = $2",
      [g.negocio, cuenta],
    )
  ).rows[0] as { id: string; version: number };
/** El dueño cambia la situación de otra persona por su puerta. Devuelve la membresía. */
async function pasarA(g: Negocio, sesion: string, cuenta: string, hacia: string): Promise<string> {
  const m = await membresiaDe(g, cuenta);
  await enNegocio(db, g, () =>
    db.query("select identidad.cambiar_situacion(gen_random_uuid(), $1, $2, $3, $4)", [
      sesion,
      m.id,
      m.version,
      hacia,
    ]),
  );
  return m.id;
}

describe("RF-TAL-16: quitar el acceso de un integrante queda anotado", () => {
  it("RF-TAL-16: dar de baja deja su rol archivado y la baja; suspender, la suspensión", async () => {
    const g = await negocioNuevo(db);
    await conPlan(db, g);
    const sesion = await sesionConSegundoPaso(db, g.cuenta);
    const deBaja = await integrante(db, g, "vendedor");
    const suspendida = await integrante(db, g, "encargado");
    assert.deepStrictEqual(await anotado(await pasarA(g, sesion, deBaja, "de_baja")), [
      "membresia sin_rol",
      "membresia de_baja",
    ]);
    const m = await pasarA(g, sesion, suspendida, "suspendida");
    assert.deepStrictEqual(await anotado(m), ["membresia suspendida"]);
    // Reactivar da acceso: no anota nada, y no borra lo anotado.
    await pasarA(g, sesion, suspendida, "activa");
    assert.deepStrictEqual(await anotado(m), ["membresia suspendida"]);
  });

  it("RF-TAL-16: cambiar de rol deja la membresía sin el rol de antes", async () => {
    const g = await negocioNuevo(db);
    const sesion = await sesionConSegundoPaso(db, g.cuenta);
    const m = await membresiaDe(g, await integrante(db, g, "encargado"));
    await enNegocio(db, g, () =>
      db.query("select identidad.cambiar_rol(gen_random_uuid(), $1, $2, $3, 'vendedor', $4)", [
        sesion,
        m.id,
        m.version,
        g.local,
      ]),
    );
    assert.deepStrictEqual(await anotado(m.id), ["membresia sin_rol"]);
  });

  it("RF-TAL-16: por cualquier camino, no solo por su puerta", async () => {
    const g = await negocioNuevo(db);
    const m = await membresiaDe(g, await integrante(db, g, "vendedor"));
    await db.query("update identidad.membresia set situacion = 'suspendida' where id = $1", [m.id]);
    await db.query("update identidad.membresia set situacion = 'de_baja' where id = $1", [m.id]);
    assert.deepStrictEqual(await anotado(m.id), ["membresia suspendida", "membresia de_baja"]);
    // Una fila que deja de estar activa tampoco da acceso.
    const otra = await membresiaDe(g, await integrante(db, g, "vendedor"));
    await db.query("update identidad.membresia set estado = 'eliminado' where id = $1", [otra.id]);
    assert.deepStrictEqual(await anotado(otra.id), ["membresia de_baja"]);
    // Y lo que cambia después no quita nada más.
    await db.query("update identidad.membresia set situacion = 'de_baja' where id = $1", [otra.id]);
    assert.deepStrictEqual(await anotado(otra.id), ["membresia de_baja"]);
  });

  it("RF-TAL-16: volver a invitarla no borra lo anotado, y otra baja el mismo día deja otra entrada", async () => {
    const g = await negocioNuevo(db);
    await conPlan(db, g);
    const correo = `vuelve-${crypto.randomUUID()}@example.com`;
    const cuenta = await cuentaDePrueba(db, correo);
    const entrar = async () => {
      const inv = await invitarConEnlace(db, g, correo);
      await enPersona(db, cuenta, () =>
        db.query("select identidad.aceptar_invitacion($1, $2)", [g.negocio, resumen(inv.token)]),
      );
    };
    const antes = await cuantas();
    await entrar();
    assert.strictEqual(await cuantas(), antes, "invitar o aceptar anotó algo");
    const sesion = await sesionConSegundoPaso(db, g.cuenta);
    const m = await pasarA(g, sesion, cuenta, "de_baja");
    await entrar();
    assert.strictEqual((await membresiaDe(g, cuenta)).id, m, "volvió con otra membresía");
    assert.deepStrictEqual(await anotado(m), ["membresia sin_rol", "membresia de_baja"]);
    await pasarA(g, sesion, cuenta, "de_baja");
    assert.deepStrictEqual(await anotado(m), [
      "membresia sin_rol",
      "membresia de_baja",
      "membresia sin_rol",
      "membresia de_baja",
    ]);
  });

  it("RF-TAL-16: si la misma transacción ya anotó esa entrada, no la anota otra vez", async () => {
    const g = await negocioNuevo(db);
    const m = await membresiaDe(g, await integrante(db, g, "vendedor"));
    const id = (await db.query<{ id: string }>("select nucleo.uuid_nuevo() as id")).rows[0]?.id;
    await db.exec("begin");
    await db.query(
      "insert into control.acceso_retirado (id, tipo, resumen, como_quedo, fecha_de_retiro) values ($1, 'membresia', $2, 'suspendida', '2026-12-01')",
      [id, resumen(m.id)],
    );
    await db.query("update identidad.membresia set situacion = 'suspendida' where id = $1", [m.id]);
    // Otra forma de quedar es otra entrada.
    await db.query("update identidad.membresia set situacion = 'de_baja' where id = $1", [m.id]);
    await db.exec("commit");
    assert.sameMembers(await anotado(m.id), [
      "membresia suspendida 2026-12-01",
      "membresia de_baja",
    ]);
  });
});

describe("RF-TAL-16: cerrar un lugar del equipo de Coddvisor queda anotado", () => {
  const lugar = async (): Promise<string> => {
    const { cuenta } = await equipo(db);
    const { rows } = await db.query<{ id: string }>(
      "select id from control.equipo_coddvisor where cuenta_id = $1",
      [cuenta],
    );
    return rows[0]?.id as string;
  };
  const cambiar = (id: string, cambio: string) =>
    db.query(`update control.equipo_coddvisor set ${cambio} where id = $1`, [id]);

  it("RF-TAL-16: ponerle fin deja el día de ese fin, también si es futuro", async () => {
    const hoy = await lugar();
    await cambiar(hoy, "vigente_hasta = now()");
    assert.deepStrictEqual(await anotado(hoy), ["equipo cerrado"]);
    const futuro = await lugar();
    // Las 23:30 del 14 en Lima son las 04:30 del 15 en UTC.
    await cambiar(futuro, "vigente_hasta = '2099-06-14 23:30:00-05'");
    assert.deepStrictEqual(await anotado(futuro), ["equipo cerrado 2099-06-15"]);
    // Adelantarlo quita más; alargarlo o quitarle el fin no quita nada.
    await cambiar(futuro, "vigente_hasta = '2099-06-10 12:00:00Z'");
    await cambiar(futuro, "vigente_hasta = '2099-06-20 12:00:00Z'");
    await cambiar(futuro, "vigente_hasta = null");
    assert.deepStrictEqual(await anotado(futuro), [
      "equipo cerrado 2099-06-15",
      "equipo cerrado 2099-06-10",
    ]);
  });

  it("RF-TAL-16: sacarlo de activo deja el día de hoy, y tocar uno ya cerrado no deja nada", async () => {
    const id = await lugar();
    await cambiar(id, "estado = 'inactivo'");
    assert.deepStrictEqual(await anotado(id), ["equipo cerrado"]);
    await cambiar(id, "vigente_hasta = now()");
    await cambiar(id, "estado = 'eliminado'");
    assert.deepStrictEqual(await anotado(id), ["equipo cerrado"]);
    const vencido = await lugar();
    await cambiar(vencido, "vigente_hasta = now() - interval '1 minute'");
    const antes = await cuantas();
    await cambiar(vencido, "vigente_hasta = now() - interval '2 minutes'");
    await cambiar(vencido, "estado = 'inactivo'");
    assert.strictEqual(await cuantas(), antes);
  });
});

describe("RF-TAL-16: lo que un negocio deja de poder leer o escribir queda anotado", () => {
  /** Una postulación en Me interesa con una cita por llamada, aceptada si se pide. */
  async function conCita(acepta = true): Promise<Caso & { cita: string }> {
    const p = await postulacionCon(db, t);
    const cita = await enNegocio(db, p.g, () => proponer(db, p.id, enDias(1)));
    if (acepta) await enPersona(db, p.cuenta, () => aceptar(db, cita));
    return { ...p, cita };
  }

  it("RF-TAL-16: retirar una postulación, y con ella su cita", async () => {
    const p = await conCita();
    await retirarse(db, p.cuenta, p.id);
    assert.deepStrictEqual(await anotado(p.id), ["postulacion retirada"]);
    assert.deepStrictEqual(await anotado(p.cita), ["entrevista cancelada_por_persona"]);
  });

  it("RF-TAL-16: quitar de su lista una que ya terminó también le quita al negocio su copia y su celular", async () => {
    const p = await postulacionCon(db, t, null);
    await enNegocio(db, p.g, () =>
      db.query(
        "select empleo.cerrar_aviso(gen_random_uuid(), $1, 'termino', (select a.situacion from empleo.aviso a where a.id = $1))",
        [p.aviso],
      ),
    );
    assert.deepStrictEqual(await anotado(p.id), [], "cerrar el aviso no es retirar");
    await retirarse(db, p.cuenta, p.id);
    assert.deepStrictEqual(await anotado(p.id), ["postulacion retirada"]);
  });

  it("RF-TAL-16: cancelar una entrevista dice de qué lado: la persona, el negocio o el equipo", async () => {
    const persona = await conCita();
    const { rows } = await db.query<{ v: number }>(
      "select version as v from empleo.entrevista where id = $1",
      [persona.cita],
    );
    await enPersona(db, persona.cuenta, () =>
      db.query("select empleo.cancelar_mi_entrevista(gen_random_uuid(), $1, $2)", [
        persona.cita,
        rows[0]?.v,
      ]),
    );
    const negocio = await conCita(false);
    await enNegocio(db, negocio.g, () => responder(db, negocio.id, "esta_vez_no", "otra_persona"));
    const coddvisor = await conCita();
    await retirarAviso(db, t, coddvisor.aviso);
    assert.deepStrictEqual(
      [await anotado(persona.cita), await anotado(negocio.cita), await anotado(coddvisor.cita)],
      [
        ["entrevista cancelada_por_persona"],
        ["entrevista cancelada_por_negocio"],
        ["entrevista cancelada_por_coddvisor"],
      ],
    );
    // Ninguna postulación se retiró.
    for (const p of [persona, negocio, coddvisor]) assert.deepStrictEqual(await anotado(p.id), []);
  });

  it("RF-TAL-13, RF-TAL-16: bloquear al negocio lo anota con cada postulación suya a ese negocio, y con ninguna otra", async () => {
    // La copia puede no tener la postulación desde la que lo bloqueó.
    const p = await conCita(false);
    const otroAviso = await avisoVisible(db, p.g, t);
    const segunda = await postularComo(db, p.cuenta, otroAviso);
    const ajena = await postularComo(db, await personaConPerfil(db), otroAviso);
    const deOtroNegocio = await negocioNuevo(db);
    const aOtro = await postularComo(db, p.cuenta, await avisoVisible(db, deOtroNegocio, t));
    await bloquear(db, p.cuenta, segunda);
    assert.deepStrictEqual(
      [await anotado(segunda), await anotado(p.id), await anotado(ajena), await anotado(aOtro)],
      [["bloqueo bloqueado"], ["bloqueo bloqueado"], [], []],
    );
  });

  it("RF-TAL-13, RF-TAL-16: bloquear al negocio, con la postulación desde la que se bloqueó", async () => {
    const p = await conCita();
    await bloquear(db, p.cuenta, p.id);
    assert.deepStrictEqual(await anotado(p.id), ["bloqueo bloqueado"]);
    assert.deepStrictEqual(await anotado(p.cita), ["entrevista cancelada_por_persona"]);
    // Bloquearlo otra vez no hace nada.
    await bloquear(db, p.cuenta, p.id);
    assert.deepStrictEqual(await anotado(p.id), ["bloqueo bloqueado"]);
  });
});

describe("RF-TAL-14, RF-TAL-16, RF-TAL-17: lo que el equipo de Coddvisor le quita a un negocio queda anotado", () => {
  const resolver = (caso: string, aprobar: boolean, motivo: string | null = null) =>
    enEquipo(db, t, () =>
      db.query("select empleo.resolver_revision($1, $2, $3)", [caso, aprobar, motivo]),
    );
  it("RF-TAL-17: retirar un aviso, cada vez que se retira, sin decir por qué", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    await retirarAviso(db, t, aviso);
    assert.deepStrictEqual(await anotado(aviso), ["aviso retirado"]);
    // Aprobar su vuelta no anota, y retirarlo otra vez, sí.
    await volverAPublicar(db, g, t, aviso);
    assert.deepStrictEqual(await anotado(aviso), ["aviso retirado"]);
    await retirarAviso(db, t, aviso);
    assert.deepStrictEqual(await anotado(aviso), ["aviso retirado", "aviso retirado"]);
  });

  it("RF-TAL-06, RF-TAL-17: aprobar, rechazar o desestimar no quita nada, ni que el negocio lo cierre", async () => {
    const g = await negocioNuevo(db);
    const rechazado = crypto.randomUUID();
    await enNegocio(db, g, async () => {
      await db.query(
        "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())",
      );
      await db.query(
        `select empleo.guardar_aviso(gen_random_uuid(), $1, $2, 'cocina', 'Ayudante', 'Tareas', false,
           '[{"sueldo":"1300.00","unidad":"mes","horasPorSemana":48,"diasPorSemana":6,"personas":1}]'::jsonb, null)`,
        [rechazado, g.local],
      );
      await db.query("select empleo.publicar_aviso(gen_random_uuid(), $1, 'borrador')", [
        rechazado,
      ]);
    });
    await resolver(
      await casoPendiente(db, rechazado, "primer_aviso"),
      false,
      "datos_que_no_cuadran",
    );
    const aviso = await avisoVisible(db, g, t);
    await resolver(await reportado(db, aviso), true);
    await enNegocio(db, g, () =>
      db.query(
        "select empleo.cerrar_aviso(gen_random_uuid(), $1, 'termino', (select a.situacion from empleo.aviso a where a.id = $1))",
        [aviso],
      ),
    );
    assert.deepStrictEqual(await anotado(rechazado), []);
    assert.deepStrictEqual(await anotado(aviso), []);
  });

  it("RF-TAL-14: dejar de dar por verificada una dirección, cada vez; verificarla, repetirlo u olvidar el local, no", async () => {
    const g = await negocioNuevo(db);
    await rucConsultado(db, g, false);
    const verificar = (si: boolean) => direccionVerificada(db, g, t, g.local, si);
    await verificar(true);
    assert.deepStrictEqual(await anotado(g.local), []);
    await verificar(false);
    await verificar(false);
    assert.deepStrictEqual(await anotado(g.local), ["direccion revocada"]);
    await verificar(true);
    assert.deepStrictEqual(await anotado(g.local), ["direccion revocada"]);
    await verificar(false);
    await verificar(true);
    const dos = ["direccion revocada", "direccion revocada"];
    assert.deepStrictEqual(await anotado(g.local), dos);
    await enPersona(db, g.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    await enNegocio(db, g, () => db.query("select identidad.olvidar_locales(gen_random_uuid())"));
    assert.deepStrictEqual(await anotado(g.local), dos);
  });

  it("RF-TAL-16: el día es el de UTC, sea cual sea la zona de quien retira o deja de verificar", async () => {
    const g = await negocioNuevo(db);
    await rucConsultado(db, g, false);
    const aviso = await avisoVisible(db, g, t);
    // Entre las dos, a cualquier hora una está en otro día que UTC.
    for (const zona of ["Pacific/Kiritimati", "Etc/GMT+12"]) {
      await direccionVerificada(db, g, t, g.local, true);
      await db.exec(`set time zone '${zona}'`);
      try {
        await retirarAviso(db, t, aviso);
        await direccionVerificada(db, g, t, g.local, false);
      } finally {
        await db.exec("reset time zone");
      }
      await volverAPublicar(db, g, t, aviso);
    }
    const { rows } = await db.query<{ tipo: string; bien: boolean }>(
      `select tipo, fecha_de_retiro = (now() at time zone 'UTC')::date as bien
         from control.acceso_retirado where resumen = any($1::text[]) order by tipo`,
      [[resumen(aviso), resumen(g.local)]],
    );
    assert.deepStrictEqual(rows, [
      { tipo: "aviso", bien: true },
      { tipo: "aviso", bien: true },
      { tipo: "direccion", bien: true },
      { tipo: "direccion", bien: true },
    ]);
  });

  it("RF-TAL-16: un retiro que nace ya resuelto también se anota", async () => {
    // Ninguna puerta lo hace: así cargaría un caso quien arregle uno a mano en una migración.
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    await db.query(
      "update empleo.aviso_publicado set situacion = 'cerrado', corregir_hasta = null where id = $1",
      [aviso],
    );
    await db.query(
      `insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada, situacion, motivo_codigo,
           resuelto_por, resuelto_en, numero_de_version_retirada)
         select nucleo.uuid_nuevo(), $1, p.id, 'reporte', 'retirada_por_el_equipo', 'discrimina', $2, now(), p.numero_de_version
           from empleo.aviso_publicado p where p.id = $3`,
      [g.negocio, t.cuenta, aviso],
    );
    assert.deepStrictEqual(await anotado(aviso), ["aviso retirado"]);
  });
});

describe("RF-TAL-16, RNF-PRI-06: la tabla de los accesos retirados", () => {
  const INSERTAR =
    "insert into control.acceso_retirado (id, tipo, resumen, como_quedo, fecha_de_retiro, estado) values (nucleo.uuid_nuevo(), $1, $2, $3, '2026-12-01', $4)";
  const DE_CADA_TIPO: Readonly<Record<string, readonly string[]>> = {
    membresia: ["suspendida", "de_baja", "sin_rol"],
    equipo: ["cerrado"],
    postulacion: ["retirada"],
    entrevista: ["cancelada_por_persona", "cancelada_por_negocio", "cancelada_por_coddvisor"],
    bloqueo: ["bloqueado"],
    aviso: ["retirado"],
    direccion: ["revocada"],
    mi_gente: ["fuera"],
  };
  const guardar = (
    tipo: string | null,
    huella: string | null,
    como: string | null,
    estado = "activo",
  ) => enTransaccion(db, () => codigoDeError(db, INSERTAR, [tipo, huella, como, estado]));

  it("RF-TAL-16: cada tipo con lo suyo, y nada más", async () => {
    const formas = Object.values(DE_CADA_TIPO).flat();
    const huella = resumen("una fila");
    for (const [tipo, suyas] of Object.entries(DE_CADA_TIPO))
      for (const como of formas)
        assert.strictEqual(
          await guardar(tipo, huella, como),
          suyas.includes(como) ? null : "23514",
          `${tipo} ${como}`,
        );
    assert.strictEqual(await guardar("negocio", huella, "cerrado"), "23514");
    assert.strictEqual(await guardar("cuenta", huella, "cerrado"), "23514");
  });

  it("RF-TAL-16: una huella que no lo es, un estado que no es activo o un dato vacío se rechazan", async () => {
    const huella = resumen("una fila");
    for (const mala of ["a".repeat(63), "a".repeat(65), "Z".repeat(64), "", crypto.randomUUID()])
      assert.strictEqual(await guardar("equipo", mala, "cerrado"), "23514", mala);
    for (const estado of ["inactivo", "eliminado"])
      assert.strictEqual(await guardar("equipo", huella, "cerrado", estado), "23514", estado);
    assert.strictEqual(await guardar(null, huella, "cerrado"), "23502");
    assert.strictEqual(await guardar("equipo", null, "cerrado"), "23502");
    assert.strictEqual(await guardar("equipo", huella, null), "23502");
  });

  it("RF-TAL-16: una entrada no se cambia, no se borra y no se vacía", async () => {
    await db.query(INSERTAR, ["equipo", resumen("queda"), "cerrado", "activo"]);
    for (const orden of [
      "update control.acceso_retirado set fecha_de_retiro = '2026-12-02'",
      "delete from control.acceso_retirado",
      "truncate control.acceso_retirado",
    ])
      for (const papel of ["origin", "replica"])
        assert.strictEqual(
          await enTransaccion(db, async () => {
            // Con los disparadores apagados, como al cargar una copia, tampoco.
            await db.exec(`set local session_replication_role = ${papel}`);
            return codigoDeError(db, orden);
          }),
          "CV002",
          `${orden} (${papel})`,
        );
  });

  it("RNF-PRI-06, BD-17: la base no guarda un resumen de las huellas, y ningún rol de la aplicación lee la tabla", async () => {
    await db.exec("analyze control.acceso_retirado");
    const { rows } = await db.query(
      "select attname from pg_stats where schemaname = 'control' and tablename like 'acceso_retirado%' and attname = 'resumen'",
    );
    assert.deepStrictEqual(rows, []);
    const roles = await db.query(
      `select r.rolname from pg_roles r
        where r.rolname in ('coddvisor_app', 'coddvisor_libros', 'coddvisor_trabajos', 'coddvisor_padron', 'coddvisor_olvidos')
          and (has_table_privilege(r.oid, 'control.acceso_retirado', 'select, insert, update, delete')
               or has_any_column_privilege(r.oid, 'control.acceso_retirado', 'select, insert, update'))`,
    );
    assert.deepStrictEqual(roles.rows, []);
  });
});
