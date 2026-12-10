// Una fila que cuelga de una postulación no cambia de postulación
// (RNF-SEG-01, RF-TAL-13): llevaría la cuenta de una persona a la postulación
// de otra del mismo negocio, donde el negocio la lee. Lo encontró la revisión
// adversaria de R11. Ahora el disparador identidad de mensaje, entrevista,
// postulacion_evento y celular_visto mira también postulacion_id (CV001).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion, MIGRADOR } from "./apoyo.ts";
import { comoNegocio, hastaLaEntrevista, postulante } from "./salida.ts";
import {
  avisoVisible,
  enNegocio,
  equipo,
  leer,
  type Negocio,
  negocioNuevo,
  postularComo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let a: Negocio;
/** Postuló a A, con entrevista aceptada, un mensaje suyo y su celular visto. */
let x: { cuenta: string; id: string; mensaje: string };
/** Otra persona que postuló a A. */
let y: { cuenta: string; id: string };

const HIJAS = ["mensaje", "entrevista", "postulacion_evento", "celular_visto"] as const;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  const t = await equipo(db);
  a = await negocioNuevo(db);
  const aviso = await avisoVisible(db, a, t);
  const px = await postulante(db);
  const hx = await hastaLaEntrevista(db, a, aviso, px);
  x = { cuenta: px.cuenta, id: hx.id, mensaje: hx.mensaje };
  await enNegocio(db, a, () =>
    db.query("select empleo.contacto_de_postulacion(gen_random_uuid(), $1)", [x.id]),
  );
  const py = await postulante(db);
  y = { cuenta: py.cuenta, id: await postularComo(db, py.cuenta, aviso) };
  await enNegocio(db, a, () => leer(db, [y.id]));

  // Una puerta de prueba como las de verdad: abre la puerta del negocio
  // firmado y cambia la postulación de un mensaje.
  await db.exec(`set role ${MIGRADOR}`);
  try {
    await db.exec(`
      create function empleo.prueba_mover_mensaje(p_mensaje uuid, p_postulacion uuid) returns integer
      language plpgsql security definer set search_path = '' as $$
      declare
        v_n integer;
      begin
        perform nucleo.abrir_puerta('empleo.prueba_mover_mensaje');
        update empleo.mensaje set postulacion_id = p_postulacion where id = p_mensaje;
        get diagnostics v_n = row_count;
        perform nucleo.cerrar_puerta();
        return v_n;
      end $$`);
    await db.query("select nucleo.preparar_puerta($1::regprocedure)", [
      "empleo.prueba_mover_mensaje(uuid,uuid)",
    ]);
  } finally {
    await db.exec("reset role");
  }
  await db.exec(
    "grant execute on function empleo.prueba_mover_mensaje(uuid,uuid) to coddvisor_app",
  );
}, 180_000);
afterAll(async () => {
  await db.close();
});

/** Una fila de X en la tabla, con su cuenta. */
async function unaDeX(tabla: string): Promise<string> {
  const f = await db.query<{ id: string }>(
    `select id from empleo.${tabla} where postulacion_id = $1 and cuenta_id = $2 order by id limit 1`,
    [x.id, x.cuenta],
  );
  assert.isNotEmpty(f.rows, `X no tiene filas con su cuenta en ${tabla}: la prueba no prueba nada`);
  return f.rows[0]?.id as string;
}

describe("RNF-SEG-01: una fila hija tiene la cuenta de su postulación o ninguna, también al cambiar de postulación", () => {
  for (const tabla of HIJAS) {
    it(`RNF-SEG-01: en empleo.${tabla}, la base no deja colgar una fila de X de la postulación de Y`, async () => {
      const de = await unaDeX(tabla);
      const r = await enTransaccion(db, async () => {
        const codigo = await codigoDeError(
          db,
          `update empleo.${tabla} set postulacion_id = $2 where id = $1`,
          [de, y.id],
        );
        const mal = await db.query<{ n: number }>(
          `select count(*)::int as n from empleo.${tabla} h join empleo.postulacion p on p.id = h.postulacion_id
            where h.cuenta_id is not null and h.cuenta_id is distinct from p.cuenta_id`,
        );
        return { codigo, mal: mal.rows[0]?.n };
      });
      assert.isNotNull(
        r.codigo,
        `la base dejó ${r.mal} fila(s) de ${tabla} con otra cuenta que su postulación`,
      );
    });
  }

  it("RNF-SEG-01: la puerta de A no puede pasar el mensaje de X a la conversación de Y, donde A lo lee", async () => {
    const mensaje = (
      await db.query<{ id: string }>(
        "select id from empleo.mensaje where postulacion_id = $1 and texto = $2",
        [x.id, x.mensaje],
      )
    ).rows[0]?.id as string;
    assert.isString(mensaje, "control: X escribió su mensaje");
    const r = await comoNegocio(db, a, async () => {
      const codigo = await codigoDeError(db, "select empleo.prueba_mover_mensaje($1, $2)", [
        mensaje,
        y.id,
      ]);
      await db.exec("reset role");
      const enY = await db.query<{ texto: string; cuenta_id: string }>(
        "select texto, cuenta_id from empleo.mensaje where postulacion_id = $1",
        [y.id],
      );
      return { codigo, enY: enY.rows };
    });
    assert.isNotNull(
      r.codigo,
      `la conversación de Y (cuenta ${y.cuenta}) quedó con ${JSON.stringify(r.enY)}: el texto y la cuenta de X`,
    );
  });
});
