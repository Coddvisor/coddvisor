// R50 de Talento (RF-TAL-06, RF-TAL-25): el portero firma qué partes del panel
// del equipo abrió. Con el código de la app, todas; con una entrada reciente con
// Google, solo las de control.entrada_sin_codigo, mientras esa regla rija. Corre
// con PGlite y la aplicación como coddvisor_app.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion } from "./apoyo.ts";
import { darElSistema, LLAVE_DEL_SISTEMA, sembrarElSistema, sesionDelSistema } from "./sistema.ts";
import {
  type Equipo,
  enEquipo,
  enPersona,
  envejecerSesion,
  equipo,
  LLAVE,
  negocioNuevo,
  resumen,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

/** Una puerta por parte del panel, como las llama el servidor. */
const PUERTAS = {
  cifras: "select empleo.equipo_ve('cifras')",
  cola: "select * from empleo.cola_del_equipo(10)",
  quienes: "select empleo.quienes_ven_el_panel()",
  anotado: "select empleo.lo_anotado(null, 10)",
} as const;
type Puerta = keyof typeof PUERTAS;

/** Qué puertas abren con lo que haya abierto en esta transacción; las demás dan CV052. */
async function abiertas(): Promise<Puerta[]> {
  const si: Puerta[] = [];
  for (const [puerta, sql] of Object.entries(PUERTAS) as [Puerta, string][]) {
    const codigo = await codigoDeError(db, sql);
    if (codigo === null) si.push(puerta);
    else assert.equal(codigo, "CV052", puerta);
  }
  return si;
}

const FIRMA = "coddvisor.equipo_partes";
const leerFirma = async () =>
  (await db.query<{ v: string }>("select current_setting($1, true) as v", [FIRMA])).rows[0]
    ?.v as string;
const escribirFirma = (v: string) => db.query("select set_config($1, $2, true)", [FIRMA, v]);

describe("RF-TAL-25: el portero firma las partes que abre", () => {
  let administra: Equipo;
  beforeAll(async () => {
    administra = await equipo(db, "administrador");
  });

  it("RF-TAL-25: con el código, quien administra abre todas las partes de su rol", async () => {
    assert.deepEqual(await enEquipo(db, administra, abiertas), [
      "cifras",
      "cola",
      "quienes",
      "anotado",
    ]);
  });

  it("RF-TAL-25: una firma cambiada a mano no abre ninguna parte", async () => {
    await enEquipo(db, administra, async () => {
      const buena = await leerFirma();
      const partes = buena.split("|");
      assert.equal(partes[0], administra.cuenta);
      const cambiadas = {
        "sin firma": "",
        "otras partes": buena.replace("|*|", "|cola|"),
        "otra cuenta": buena.replace(administra.cuenta, crypto.randomUUID()),
        "sin su final": partes.slice(0, -1).join("|"),
        "escrita a mano": `${administra.cuenta}|equipo_partes|*|yo|firma`,
      };
      for (const [cual, valor] of Object.entries(cambiadas)) {
        assert.notEqual(valor, buena, cual);
        await escribirFirma(valor);
        assert.deepEqual(await abiertas(), [], cual);
      }
      await escribirFirma(buena);
      assert.lengthOf(await abiertas(), 4, "la firma del portero volvió a su lugar");
    });
  });

  it("RF-TAL-25: la firma de una transacción no abre nada en otra", async () => {
    const vieja = await enEquipo(db, administra, leerFirma);
    await enEquipo(db, administra, async () => {
      await escribirFirma(vieja);
      assert.deepEqual(await abiertas(), []);
    });
  });

  it("RF-TAL-25: la firma de otra persona no abre nada, aunque sea de esta transacción", async () => {
    const otra = await equipo(db, "administrador");
    await enEquipo(db, otra, async () => {
      const ajena = await leerFirma();
      await db.query("select portero.abrir_equipo($1, $2, $3)", [
        LLAVE,
        administra.cuenta,
        administra.sesion,
      ]);
      await escribirFirma(ajena);
      assert.deepEqual(await abiertas(), []);
    });
  });

  it("BD-14: la aplicación no firma partes, ni pregunta qué abre una entrada", async () => {
    await enEquipo(db, administra, async () => {
      for (const sql of [
        "select nucleo.firmar_partes_del_equipo(gen_random_uuid(), true, '{}')",
        "select nucleo.partes_abiertas_del_equipo()",
        "select identidad.partes_de_la_entrada(gen_random_uuid(), gen_random_uuid(), 'talento')",
      ])
        assert.equal(await codigoDeError(db, sql), "42501", sql);
    });
  });
});

/** Una persona del equipo sin el código, con una sesión que nació hace esas horas. */
async function sinCodigo(rol: string, horas = 0): Promise<Equipo> {
  const t = await equipo(db, rol, false);
  if (horas > 0) await envejecerSesion(db, t.sesion, horas);
  return t;
}

const REVISAR: Puerta[] = ["cifras", "cola"];

describe("RF-TAL-06: una entrada reciente con Google abre la revisión sin el código", () => {
  it("RF-TAL-06, RF-TAL-24: quien revisa ve la cola y las cifras, y nada más", async () => {
    assert.deepEqual(await enEquipo(db, await sinCodigo("revisor"), abiertas), REVISAR);
  });

  it("RF-TAL-25: quien administra, sin el código, revisa; no ve quién entra ni lo anotado, ni decide accesos", async () => {
    await enEquipo(db, await sinCodigo("administrador"), async () => {
      assert.deepEqual(await abiertas(), REVISAR);
      for (const sql of [
        "select identidad.pedir_acceso(gen_random_uuid(), gen_random_uuid(), 'sistema')",
        "select identidad.decidir_pedido(gen_random_uuid(), gen_random_uuid(), true, 'revisor')",
      ])
        assert.equal(await codigoDeError(db, sql), "CV052", sql);
    });
  });

  it("RF-TAL-24: quien solo ve las cifras no gana la cola", async () => {
    assert.deepEqual(await enEquipo(db, await sinCodigo("solo_cifras"), abiertas), ["cifras"]);
  });

  it("RF-TAL-06: vale 11 horas; a las 12 y a las 13, no", async () => {
    assert.deepEqual(await enEquipo(db, await sinCodigo("revisor", 11), abiertas), REVISAR);
    assert.deepEqual(await enEquipo(db, await sinCodigo("revisor", 12), abiertas), []);
    assert.deepEqual(await enEquipo(db, await sinCodigo("revisor", 13), abiertas), []);
  });

  it("RF-TAL-06: usar la sesión no la hace reciente, y entrar otra vez sí", async () => {
    const t = await sinCodigo("revisor", 13);
    await db.query(
      "update control.sesion set vence_en = now() + interval '30 days' where id = $1",
      [t.sesion],
    );
    assert.deepEqual(await enEquipo(db, t, abiertas), [], "renovarla no la hace reciente");
    const nueva = crypto.randomUUID();
    await db.query(
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, creado_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', now() + interval '5 days', 'google')",
      [nueva, t.cuenta, resumen(nueva)],
    );
    assert.deepEqual(await enEquipo(db, { ...t, sesion: nueva }, abiertas), REVISAR);
    // La hora la pone la base, no quien inserta: si no, valdría cinco días.
    await envejecerSesion(db, nueva, 12);
    assert.deepEqual(await enEquipo(db, { ...t, sesion: nueva }, abiertas), []);
  });

  it("RF-TAL-06: una sesión vieja con el código sigue abriendo todo", async () => {
    const t = await equipo(db, "administrador");
    await envejecerSesion(db, t.sesion, 13);
    assert.lengthOf(await enEquipo(db, t, abiertas), 4);
  });

  it("RF-TAL-06: no vale una sesión vencida, cerrada, de otra persona ni una que no existe", async () => {
    const vencida = await sinCodigo("revisor");
    await db.query("update control.sesion set vence_en = now() where id = $1", [vencida.sesion]);
    const cerrada = await sinCodigo("revisor");
    await db.query("update control.sesion set estado = 'eliminado' where id = $1", [
      cerrada.sesion,
    ]);
    const buena = await sinCodigo("revisor");
    const otra = await sinCodigo("revisor");
    for (const [cual, t] of Object.entries({
      vencida,
      cerrada,
      "de otra persona": { cuenta: buena.cuenta, sesion: otra.sesion },
      "que no existe": { cuenta: buena.cuenta, sesion: crypto.randomUUID() },
    }))
      assert.deepEqual(await enEquipo(db, t, abiertas), [], cual);
  });

  it("RF-TAL-06: no vale una sesión del otro sistema", async () => {
    await sembrarElSistema(db);
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    await db.query(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour', 'talento', 'piso')",
      [g.cuenta],
    );
    const sesion = await sesionDelSistema(db, g.cuenta);
    assert.deepEqual(await enEquipo(db, { cuenta: g.cuenta, sesion }, abiertas), []);
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_equipo_de($1, $2, $3, 'sistema')", [
        LLAVE_DEL_SISTEMA,
        g.cuenta,
        sesion,
      ]);
      assert.deepEqual(await abiertas(), []);
    });
  });

  it("RF-TAL-06: quien pierde su lugar en el equipo deja de entrar, y quien nunca lo tuvo no entra", async () => {
    const t = await sinCodigo("revisor");
    assert.deepEqual(await enEquipo(db, t, abiertas), REVISAR);
    await db.query(
      "update control.equipo_coddvisor set vigente_hasta = now() where cuenta_id = $1",
      [t.cuenta],
    );
    assert.deepEqual(await enEquipo(db, t, abiertas), []);
    const g = await negocioNuevo(db);
    const sesion = crypto.randomUUID();
    await db.query(
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', 'google')",
      [sesion, g.cuenta, resumen(sesion)],
    );
    assert.deepEqual(await enEquipo(db, { cuenta: g.cuenta, sesion }, abiertas), []);
  });

  it("RF-TAL-25: una parte nueva nace pidiendo el código", async () => {
    await db.exec(
      "insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values ('administrador', 'de_ensayo', timestamptz '2026-12-01 00:00:00+00')",
    );
    const ve = () => codigoDeError(db, "select empleo.equipo_ve('de_ensayo')");
    assert.equal(await enEquipo(db, await sinCodigo("administrador"), ve), "CV052");
    assert.isNull(await enEquipo(db, await equipo(db, "administrador"), ve));
  });

  it("RF-TAL-25: con el código, vencido o no, cada una vale lo suyo", async () => {
    const t = await equipo(db, "administrador", false);
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now())",
      [t.cuenta, t.sesion],
    );
    assert.deepEqual(await enEquipo(db, t, abiertas), REVISAR, "el código venció, la entrada no");
  });
});

/** Corre fn con la regla cerrada (y en la transacción), y lo deshace. */
const conLaReglaCerrada = <T>(fn: () => Promise<T>) =>
  enTransaccion(db, async () => {
    await db.exec("update control.entrada_sin_codigo set vigente_hasta = now()");
    return fn();
  });

describe("RF-TAL-06: la regla se cierra poniéndole fin", () => {
  it("RF-TAL-06: con la regla cerrada, una entrada recién hecha no abre nada, y el código abre todo", async () => {
    const sin = await sinCodigo("administrador");
    const con = await equipo(db, "administrador");
    await conLaReglaCerrada(async () => {
      await comoRol(db, "coddvisor_app");
      const abrir = async (t: Equipo) =>
        (
          await db.query<{ ok: boolean }>("select portero.abrir_equipo($1, $2, $3) as ok", [
            LLAVE,
            t.cuenta,
            t.sesion,
          ])
        ).rows[0]?.ok;
      assert.isFalse(await abrir(sin));
      assert.deepEqual(await abiertas(), []);
      assert.isTrue(await abrir(con));
      assert.lengthOf(await abiertas(), 4);
    });
  });

  it("RF-TAL-25, EX-04: la página sabe qué ofrecer: a cada rol lo suyo, y con la regla cerrada nada", async () => {
    const ofrece = async () =>
      (await db.query<{ p: string[] }>("select identidad.mis_partes_sin_codigo() as p")).rows[0]?.p;
    const administra = await sinCodigo("administrador", 13);
    const cifras = await sinCodigo("solo_cifras");
    const g = await negocioNuevo(db);
    assert.deepEqual(await enPersona(db, administra.cuenta, ofrece), REVISAR);
    assert.deepEqual(await enPersona(db, cifras.cuenta, ofrece), ["cifras"]);
    assert.deepEqual(await enPersona(db, g.cuenta, ofrece), []);
    await conLaReglaCerrada(async () => {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE, administra.cuenta]);
      assert.deepEqual(await ofrece(), []);
    });
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.deepEqual(await ofrece(), [], "sin nadie abierto");
    });
  });
});

describe("RF-TAL-25: lo que control.entrada_sin_codigo no deja anotar", () => {
  const anotar = (
    parte: string,
    { sistema = "talento", horas = 12, desde = "2027-06-01", hasta = null as string | null } = {},
  ) =>
    codigoDeError(
      db,
      "insert into control.entrada_sin_codigo (sistema_codigo, parte, vigente_desde, vigente_hasta, horas) values ($1, $2, $3, $4, $5)",
      [sistema, parte, desde, hasta, horas],
    );

  it("RF-TAL-25: los accesos, otro sistema, 0 y 25 horas y dos reglas abiertas no se pueden anotar", async () => {
    await enTransaccion(db, async () => {
      for (const parte of ["accesos", "quienes", "mensajes", "inventada", "*"])
        assert.equal(await anotar(parte), "23514", parte);
      assert.equal(await anotar("negocios", { sistema: "sistema" }), "23514");
      assert.equal(await anotar("negocios", { horas: 0 }), "23514");
      assert.equal(await anotar("negocios", { horas: 25 }), "23514");
      assert.equal(await anotar("negocios", { hasta: "2027-05-01" }), "23514");
      assert.equal(await anotar("cola"), "23P01", "ya hay una abierta");
      assert.isNull(await anotar("negocios"), "la de R49 sí cabe");
      assert.equal(await anotar("negocios", { desde: "2027-07-01" }), "23P01");
      assert.equal(await codigoDeError(db, "delete from control.entrada_sin_codigo"), "CV033");
    });
  });

  it("RF-TAL-25: la aplicación no la lee ni la escribe", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      for (const sql of [
        "select * from control.entrada_sin_codigo",
        "update control.entrada_sin_codigo set horas = 24",
        "insert into control.entrada_sin_codigo (sistema_codigo, parte, vigente_desde, horas) values ('talento', 'negocios', now(), 1)",
      ])
        assert.equal(await codigoDeError(db, sql), "42501", sql);
    });
  });

  it("RF-TAL-06: hoy rigen dos filas, la cola y las cifras de Talento, por 12 horas y sin fecha de fin", async () => {
    assert.deepEqual(
      (
        await db.query(
          "select sistema_codigo, parte, horas, vigente_hasta from control.entrada_sin_codigo order by parte",
        )
      ).rows,
      ["cifras", "cola"].map((parte) => ({
        sistema_codigo: "talento",
        parte,
        horas: 12,
        vigente_hasta: null,
      })),
    );
  });
});

describe("RF-TAL-25: en la base del sistema de gestión el código se pide siempre", () => {
  it("RF-TAL-25: una entrada recién hecha no abre nada, y con el código sí", async () => {
    const erp = await baseMigrada("gestion");
    try {
      await erp.query("select portero.poner_llave($1)", [resumen(LLAVE)]);
      await sembrarElSistema(erp);
      await erp.exec(`
        insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
          values ('de_ensayo', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'sistema');
        insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
          select 'de_ensayo', p, timestamptz '2026-12-01 00:00:00+00' from unnest(array['cola', 'cifras']) p;`);
      const g = await negocioNuevo(erp);
      await darElSistema(erp, g.negocio);
      await erp.query(
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'de_ensayo', now() - interval '1 hour', 'sistema', 'piso')",
        [g.cuenta],
      );
      const sesion = await sesionDelSistema(erp, g.cuenta);
      const abrir = () =>
        enTransaccion(erp, async () => {
          await comoRol(erp, "coddvisor_app");
          return (
            await erp.query<{ ok: boolean }>(
              "select portero.abrir_equipo_de($1, $2, $3, 'sistema') as ok",
              [LLAVE_DEL_SISTEMA, g.cuenta, sesion],
            )
          ).rows[0]?.ok;
        });
      assert.isFalse(await abrir());
      await erp.query(
        "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
        [g.cuenta, sesion],
      );
      assert.isTrue(await abrir());
    } finally {
      await erp.close();
    }
  });
});
