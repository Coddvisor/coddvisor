// Revisión de base de «Entrar con Google» (12-dic-2026): lo que encontró el
// revisor en 20261222100000_tiempos_de_sesion.sql y
// 20261222110000_entrada_por_dia.sql. Cada prueba falla hoy y dice lo que la
// base debería cumplir (RF-NEG-13, RF-NEG-01, BD-08).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion, MIGRADOR } from "./apoyo.ts";
import {
  darElSistema,
  enNegocioDelSistema,
  LLAVE_DEL_SISTEMA,
  sembrarElSistema,
  sesionDelSistema,
} from "./sistema.ts";
import {
  integrante,
  LLAVE as LLAVE_DE_TALENTO,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarElSistema(db);
}, 120_000);
afterAll(async () => {
  await db?.close();
});

const MIN = 60;
const HORA = 60 * MIN;

async function conElSistema(): Promise<Negocio> {
  const g = await negocioNuevo(db);
  await darElSistema(db, g.negocio);
  return g;
}

/** En cuántos segundos vence la sesión, desde este momento. */
const venceEn = async (sesion: string): Promise<number> =>
  (
    await db.query<{ s: number }>(
      "select extract(epoch from vence_en - clock_timestamp())::int as s from control.sesion where id = $1",
      [sesion],
    )
  ).rows[0]?.s as number;

/** Como dueña de la base: se usó por última vez hace tantos segundos y vence una hora después de ahora. */
const casiVencida = (sesion: string, usada: number) =>
  db.query(
    `update control.sesion set ultimo_uso_en = now() - make_interval(secs => $2),
            vence_en = now() + interval '1 hour' where id = $1`,
    [sesion, usada],
  );

/** Anota un uso como la aplicación, con la persona abierta por el portero de esa llave. */
async function anotarCon(llave: string, cuenta: string, sesion: string): Promise<string | null> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_persona($1, $2)", [llave, cuenta]);
    const codigo = await codigoDeError(db, "select * from identidad.anotar_uso_de_sesion($1, 0)", [
      sesion,
    ]);
    await db.exec("commit");
    return codigo;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

describe("Hallazgo 1 (medio): los disparadores diferidos toman un candado por cuenta, sin tope", () => {
  // Dar el sistema a los negocios que ya existen («Los negocios que ya existen
  // quedan sin fila, o sea sin acceso», decisión 1) es una migración probable.
  // Con 21 mil cuentas en esos negocios, acortar_por_acceso toma 21 mil
  // candados consultivos en una transacción: la tabla de candados de
  // PostgreSQL (64 por conexión de max_connections, los mismos de fábrica que
  // la base real) no alcanza y la migración entera falla al confirmar. Lo
  // mismo con un update de identidad.asignacion en lote, o con sembrar tiempos
  // para todos los negocios.
  it("RF-NEG-13: dar el sistema a 30 negocios con 21 mil integrantes, en una migración, confirma", async () => {
    const corrida = crypto.randomUUID();
    const CUENTAS = 21_000;
    const NEGOCIOS = 30;
    await db.query(
      `insert into control.alta_permitida (id, correo, vigente_desde)
         select nucleo.uuid_nuevo(), 'masiva-' || i || '-' || $1 || '@example.com', now() - interval '1 minute'
           from generate_series(1, $2::int) i`,
      [corrida, CUENTAS],
    );
    await db.query(
      `insert into control.cuenta (id, nombre, correo, tiene_correo_verificado)
         select gen_random_uuid(), 'Persona', 'masiva-' || i || '-' || $1 || '@example.com', true
           from generate_series(1, $2::int) i`,
      [corrida, CUENTAS],
    );
    const negocios: string[] = [];
    const porNegocio = CUENTAS / NEGOCIOS;
    for (let k = 0; k < NEGOCIOS; k++) {
      const g = await negocioNuevo(db);
      negocios.push(g.negocio);
      // Cada negocio suma su gente en su propia transacción: así ninguna pasa de 700 cuentas.
      await db.exec("begin");
      await db.query(
        `insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion)
           select $1, gen_random_uuid(), c.id, false, 'activa'
             from (select id, row_number() over (order by id) as n from control.cuenta
                    where correo like 'masiva-%-' || $2 || '@example.com') c
            where c.n > $3 and c.n <= $4`,
        [g.negocio, corrida, k * porNegocio, (k + 1) * porNegocio],
      );
      await db.query(
        `insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo)
           select m.tenant_id, gen_random_uuid(), m.id, 'vendedor' from identidad.membresia m
            where m.tenant_id = $1 and not m.principal`,
        [g.negocio],
      );
      await db.exec("commit");
    }
    const DAR = `insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde)
                   select gen_random_uuid(), x, 'sistema', now() from unnest($1::uuid[]) x`;
    // El testigo: sin el disparador de esta migración, lo mismo confirma (se deshace).
    await enTransaccion(db, async () => {
      await db.exec("alter table control.sistema_del_negocio disable trigger acortar_sesiones");
      await db.query(DAR, [negocios]);
      await db.exec("set constraints all immediate");
    });
    // La migración: el sistema para todos esos negocios, de una vez.
    await db.exec("begin");
    let codigo: string | null = null;
    try {
      await comoRol(db, MIGRADOR);
      await db.query(DAR, [negocios]);
      await db.exec("commit");
    } catch (e) {
      codigo = (e as { code?: string }).code ?? "otro";
      await db.exec("rollback");
    }
    // Hoy: 53200, out of shared memory (los candados de acortar_sesiones_de).
    assert.isNull(codigo, `la migración falló con ${codigo}`);
  }, 600_000);
});

describe("Hallazgo 2 (medio): el máximo del rol no rige en los negocios que ya entraron", () => {
  // sembrar_tiempos_de_sesion copia el tiempo de fábrica a cada negocio la
  // primera vez que alguien entra, y tiempos_de_sesion usa esa copia sin
  // compararla con el máximo del catálogo. Si una migración baja el máximo
  // del dueño (por seguridad), los negocios que ya entraron siguen con el de
  // antes, y uno nuevo recibe el nuevo: la copia de fábrica queda congelada
  // y no se distingue de lo que eligió el negocio.
  it("RF-NEG-13: un máximo más bajo en el catálogo rige también en un negocio que ya entró", async () => {
    const antes = await conElSistema();
    const despues = await conElSistema();
    const sembrar = (g: Negocio) =>
      enNegocioDelSistema(db, g.negocio, g.cuenta, () =>
        db.query("select identidad.sembrar_tiempos_de_sesion()"),
      );
    const maximoDelDueno = async (minutos: number) => {
      await db.exec("begin");
      await comoRol(db, MIGRADOR);
      await db.query(
        "update identidad.sesion_de_rol set minutos_sin_uso = $1 where rol_codigo = 'dueno'",
        [minutos],
      );
      await db.exec("commit");
    };
    await sembrar(antes);
    // Una migración futura: el dueño aguanta como mucho 4 horas sin uso (240 está en su lista).
    await maximoDelDueno(240);
    try {
      await sembrar(despues);
      const deAntes = await sesionDelSistema(db, antes.cuenta);
      const deDespues = await sesionDelSistema(db, despues.cuenta);
      assert.isAtMost(await venceEn(deDespues), 4 * HORA + 5, "el negocio que entra después");
      // Hoy: 12 horas, el máximo de antes.
      assert.isAtMost(await venceEn(deAntes), 4 * HORA + 5, "el negocio que ya entró");
    } finally {
      await maximoDelDueno(720);
    }
  });
});

describe("Hallazgo 3 (menor): anotar un uso no mira el sistema ni el acceso", () => {
  // Una sesión es de un solo sistema (T3, T4): Better Auth solo ve las suyas.
  // anotar_uso_de_sesion no compara el sistema de la sesión con el de la llave
  // del portero (nucleo.sistema_firmado()): con la llave de Talento alarga una
  // sesión del sistema.
  it("RF-NEG-13: con la llave de Talento no se alarga una sesión del sistema", async () => {
    const g = await conElSistema();
    const sesion = await sesionDelSistema(db, g.cuenta);
    await casiVencida(sesion, 11 * HORA);
    const codigo = await anotarCon(LLAVE_DE_TALENTO, g.cuenta, sesion);
    const vence = await venceEn(sesion);
    // Hoy: no falla y la sesión pasa de 1 a 12 horas.
    assert.isTrue(
      codigo !== null || vence <= HORA + 5,
      `se alargó desde Talento: vence en ${vence} s`,
    );
  });

  // Quien ya no trabaja en ningún negocio con el sistema no entra (CV142),
  // pero su sesión abierta sigue alargándose con cada uso, con los tiempos más
  // cortos del catálogo, hasta el tope más un día.
  it("RF-NEG-13: quien ya no trabaja en ningún negocio con el sistema no alarga su sesión", async () => {
    const g = await conElSistema();
    const vendedora = await integrante(db, g, "vendedor");
    const sesion = await sesionDelSistema(db, vendedora);
    await db.query(
      "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and cuenta_id = $2",
      [g.negocio, vendedora],
    );
    await casiVencida(sesion, 11 * HORA);
    const codigo = await anotarCon(LLAVE_DEL_SISTEMA, vendedora, sesion);
    const vence = await venceEn(sesion);
    // Hoy: no falla y la sesión pasa de 1 a 12 horas.
    assert.isTrue(
      codigo !== null || vence <= HORA + 5,
      `se alargó sin acceso: vence en ${vence} s`,
    );
  });
});

describe("Hallazgo 4 (menor): BD-08 en las columnas nuevas", () => {
  // La regla que R10 suma al revisor (decisión 11 de su plan, y el cambio del
  // 12-dic-2026 que renombra control.visita_por_hora.fecha_local a fecha_local): una
  // fecha empieza con fecha_ o termina en _desde o _hasta; un instante
  // termina en _en, _desde o _hasta; un sí o no lleva su prefijo; un uuid es
  // id o termina en _id o _por.
  it("BD-08: las columnas de las tablas nuevas dicen qué guardan", async () => {
    const r = await db.query<{ c: string }>(
      `select c.table_schema || '.' || c.table_name || '.' || c.column_name as c
         from information_schema.columns c
        where (c.table_schema, c.table_name) in (('control', 'entrada_por_dia'), ('identidad', 'sesion_del_negocio'),
                                                 ('identidad', 'sesion_de_rol'), ('identidad', 'sin_uso_permitido'))
          and ((c.data_type = 'date' and c.column_name !~ '^fecha_' and c.column_name !~ '_(desde|hasta)$')
            or (c.data_type = 'timestamp with time zone' and c.column_name !~ '_(en|desde|hasta)$')
            or (c.data_type = 'boolean' and c.column_name !~ '^(es|esta|tiene|permite|requiere|usa|incluye)_')
            or (c.data_type = 'uuid' and c.column_name <> 'id' and c.column_name !~ '_(id|por)$'))
        order by 1`,
    );
    // Hoy: control.entrada_por_dia.fecha_local, el mismo nombre que R10 cambia en control.visita_por_hora.
    assert.deepEqual(
      r.rows.map((f) => f.c),
      [],
    );
  });
});
