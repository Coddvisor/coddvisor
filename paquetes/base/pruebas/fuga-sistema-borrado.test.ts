// Revisión adversaria de «Entrar con Google» (RF-NEG-01, CV148): con la llave
// del sistema, ninguna puerta deja abierto un negocio que no tiene el sistema.
//
// nucleo.firmar_contexto revisa el acceso solo si nucleo.sistema_firmado() no
// es NULL. El sistema firmado vive en un ajuste de la transacción
// (coddvisor.sistema) que cualquier rol puede vaciar con set_config. Vacío,
// sistema_firmado() devolvía NULL y la revisión no corría: fallaba abierta.
// Desde 20261223100000_el_sistema_en_la_firma.sql la firma del contexto cubre
// el sistema firmado, y vaciarlo o cambiarlo deja sin valor el contexto.
//
// La revisión de privacidad de esa migración halló otro camino con el mismo
// fin: portero.abrir_equipo_de revisaba la llave pero no firmaba su sistema.
// Con la llave del sistema, la persona del equipo quedaba abierta sin sistema
// firmado, y CV148 no corría. Ahora firma el sistema de la llave, como las
// otras dos aperturas del portero, y abre a la persona solo en ese sistema
// (20261230090000_el_equipo_en_el_sistema_de_su_llave.sql): con la llave del
// sistema, el panel de Talento ni se abre.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba } from "./apoyo.ts";
import { LLAVE_DEL_SISTEMA, sembrarElSistema } from "./sistema.ts";
import { enNegocio, equipo, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarElSistema(db);
}, 120_000);
afterAll(async () => {
  await db?.close();
});

const ABRIR =
  "select identidad.abrir_negocio($1, 'N', $2, 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n";

/** Con la llave del sistema, la persona abierta y, si se pide, el sistema firmado vaciado. */
async function conLaLlaveDelSistema(vaciar: boolean) {
  const cuenta = await cuentaDePrueba(db);
  await db.exec("begin");
  await db.exec("set local role coddvisor_app");
  await db.query("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, cuenta]);
  if (vaciar) await db.query("select set_config('coddvisor.sistema', '', true)");
}

describe("CV148: con la llave del sistema no queda abierto un negocio sin el sistema", () => {
  it("CV148: abrir un negocio sin el sistema falla con la llave del sistema (la regla, como está)", async () => {
    await conLaLlaveDelSistema(false);
    try {
      assert.equal(
        await codigoDeError(db, ABRIR, [crypto.randomUUID(), `ruc-${crypto.randomUUID()}`]),
        "CV148",
      );
    } finally {
      await db.exec("rollback");
    }
  });

  // La firma del contexto cubre el sistema firmado: vaciarlo o cambiarlo deja
  // sin valor el contexto, y sin la persona abierta no se abre ningún negocio
  // (CV036). Ni siquiera queda la persona.
  for (const [como, valor] of [
    ["vaciar", ""],
    ["cambiar por otro texto", "talento|sistema|x|y"],
  ] as const) {
    it(`CV148: ${como} coddvisor.sistema no apaga la revisión: no queda nada abierto`, async () => {
      await conLaLlaveDelSistema(false);
      try {
        await db.query("select set_config('coddvisor.sistema', $1, true)", [valor]);
        const codigo = await codigoDeError(db, ABRIR, [
          crypto.randomUUID(),
          `ruc-${crypto.randomUUID()}`,
        ]);
        const abierto = (
          await db.query<{ t: string | null; c: string | null }>(
            "select nucleo.tenant_actual() as t, nucleo.cuenta_actual() as c",
          )
        ).rows[0];
        assert.deepEqual(
          { codigo, negocioAbierto: abierto?.t ?? null, cuentaAbierta: abierto?.c ?? null },
          { codigo: "CV036", negocioAbierto: null, cuentaAbierta: null },
          "con la llave del sistema quedó abierto un negocio que no tiene el sistema",
        );
      } finally {
        await db.exec("rollback");
      }
    });
  }
});

describe("CV148: con la llave del sistema, la persona del equipo tampoco abre un negocio sin el sistema", () => {
  beforeAll(async () => {
    // Un rol del sistema «sistema»: con la llave del sistema, el equipo se abre solo allí.
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
        values ('de_ensayo_sistema', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'sistema');
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
        values ('de_ensayo_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
  });

  /** Abre a la persona del equipo con la llave del sistema y corre fn como la aplicación; dice si abrió. */
  async function conElEquipo<T>(
    t: { cuenta: string; sesion: string },
    sistema: string,
    fn: (abrio: boolean) => Promise<T>,
  ): Promise<T> {
    await db.exec("begin");
    try {
      await db.exec("set local role coddvisor_app");
      const abre = await db.query<{ ok: boolean }>(
        "select portero.abrir_equipo_de($1, $2, $3, $4) as ok",
        [LLAVE_DEL_SISTEMA, t.cuenta, t.sesion, sistema],
      );
      return await fn(abre.rows[0]?.ok === true);
    } finally {
      await db.exec("rollback");
    }
  }

  it("CV148: abierta en el sistema, abrir un negocio sin el sistema falla", async () => {
    const t = await equipo(db, "de_ensayo_sistema", true, "sistema");
    const r = await conElEquipo(t, "sistema", async (abrio) => {
      assert.isTrue(abrio, "el portero no abrió a la persona del equipo en el sistema");
      const codigo = await codigoDeError(db, ABRIR, [
        crypto.randomUUID(),
        `ruc-${crypto.randomUUID()}`,
      ]);
      const abierto = (await db.query<{ t: string | null }>("select nucleo.tenant_actual() as t"))
        .rows[0]?.t;
      return { codigo, negocioAbierto: abierto ?? null };
    });
    assert.deepEqual(
      r,
      { codigo: "CV148", negocioAbierto: null },
      "con la llave del sistema quedó abierto un negocio que no tiene el sistema",
    );
  });

  it("CV148: el panel de Talento no se abre con la llave del sistema, ni lee el nombre de un negocio sin el sistema", async () => {
    const nombre = `Negocio sin el sistema ${crypto.randomUUID()}`;
    const g = await negocioNuevo(db, { nombre, ruc: `ruc-${crypto.randomUUID()}`, direccion: "D" });
    await enNegocio(db, g, async () => {
      await db.query(
        "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())",
      );
    });
    const t = await equipo(db, "revisor");
    const r = await conElEquipo(t, "talento", async (abrio) => {
      const codigo = await codigoDeError(db, "select empleo.negocios_del_equipo(null, 100)");
      const filas =
        codigo === null
          ? ((
              await db.query<{ j: { filas: { id: string; nombre: string }[] } }>(
                "select empleo.negocios_del_equipo(null, 100) as j",
              )
            ).rows[0]?.j.filas ?? [])
          : [];
      return { abrio, codigo, leido: filas.find((f) => f.id === g.negocio)?.nombre ?? null };
    });
    assert.deepEqual(
      r,
      { abrio: false, codigo: "CV052", leido: null },
      "con la llave del sistema se leyó el nombre de un negocio que no tiene el sistema",
    );
  });
});
