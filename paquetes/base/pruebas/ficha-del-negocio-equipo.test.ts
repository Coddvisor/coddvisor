// RF-TAL-54: lo que hace el equipo con el nombre y la frase nuevos de un negocio
// (R46, T6, T9 y T10), y cómo se vacían (T11; RF-TAL-16 y RF-TAL-20).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, MIRAR_RAZONES_SOCIALES } from "./apoyo.ts";
import {
  cambiosDe,
  enElAviso,
  guardar,
  leerCambio,
  miFicha,
  resolver,
  resolverElQueEspera,
} from "./ficha.ts";
import {
  avisoVisible,
  casoPendiente,
  type Equipo,
  enEquipo,
  enNegocio,
  enPersona,
  equipo,
  equipoSinAbrir,
  type Negocio,
  negocioNuevo,
  reportado,
  rucConsultado,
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

const NOMBRE = "Panadería Trigo";
const FRASE = "Panadería de barrio con veinte años en la zona.";
const conNombre = () =>
  negocioNuevo(db, { nombre: NOMBRE, ruc: `ruc-${crypto.randomUUID()}`, direccion: "D" });
const aprobado = async (): Promise<[Negocio, string]> => {
  const g = await conNombre();
  return [g, await avisoVisible(db, g, t)];
};
const espera = async (g: Negocio) => (await miFicha(db, g)).enEspera?.id as string;
const anotado = async (cambio: string) =>
  (
    await db.query<{ cuenta_id: string; puerta: string }>(
      "select cuenta_id, puerta from control.lectura_del_equipo where cambio_de_ficha_id = $1 order by id",
      [cambio],
    )
  ).rows;

/** Un negocio de empresa con su primer aviso enviado, que espera al equipo. */
async function primerAviso(): Promise<[Negocio, string]> {
  const g = await conNombre();
  await rucConsultado(db, g, false);
  await db.exec(MIRAR_RAZONES_SOCIALES);
  const id = crypto.randomUUID();
  await enNegocio(db, g, async () => {
    await db.query(
      "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante', 'Tareas', false, $4::jsonb, null)",
      [
        crypto.randomUUID(),
        id,
        g.local,
        JSON.stringify([
          { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ]),
      ],
    );
    await db.query("select empleo.publicar_aviso($1, $2, 'borrador')", [crypto.randomUUID(), id]);
  });
  return [g, id];
}
interface CasoLeido {
  negocio: string;
  frase: string | null;
  huellaDeLaFicha: string | null;
}
const leerCaso = (caso: string) =>
  enEquipo(
    db,
    t,
    async () =>
      (await db.query<{ c: CasoLeido }>("select empleo.leer_caso($1) as c", [caso])).rows[0]
        ?.c as CasoLeido,
  );
const aprobarCaso = (caso: string, huella?: string | null) =>
  enEquipo(db, t, () =>
    huella === undefined
      ? codigoDeError(db, "select empleo.resolver_revision($1, true, null)", [caso])
      : codigoDeError(db, "select empleo.resolver_revision($1, true, null, $2)", [caso, huella]),
  );

describe("RF-TAL-54 y RF-TAL-06: el equipo lee y resuelve el cambio", () => {
  it("RF-TAL-54: sale en la cola sin decir de quién es, y al leerlo trae lo de antes y lo nuevo, con su RUC", async () => {
    const [g] = await aprobado();
    assert.isNull(await guardar(db, g, { nombre: "Panadería El Trigal" }));
    const id = await espera(g);
    const fila = (
      await enEquipo(db, t, () =>
        db.query<Record<string, unknown>>("select * from empleo.cambios_de_ficha_del_equipo(100)"),
      )
    ).rows.find((f) => f.cambio_id === id);
    assert.deepInclude(fila, { cambia_nombre: true, cambia_frase: false });
    assert.sameMembers(Object.keys(fila ?? {}), [
      "cambio_id",
      "cambia_nombre",
      "cambia_frase",
      "entro_en",
    ]);
    const c = await leerCambio(db, t, id);
    assert.deepInclude(c, {
      nombre: NOMBRE,
      nombreNuevo: "Panadería El Trigal",
      frase: null,
      fraseNueva: null,
    });
    assert.match(c.empresa?.identificadorTributario ?? "", /^ruc-/);
    assert.isString(c.empresa?.razonSocial);
    assert.deepStrictEqual(await anotado(id), [{ cuenta_id: t.cuenta, puerta: "ficha" }]);
  });

  it("RF-TAL-54: aprobar llega a todos sus avisos a la vista y a los pausados, no a los cerrados", async () => {
    const [g, uno] = await aprobado();
    const pausado = await avisoVisible(db, g, t);
    const cerrado = await avisoVisible(db, g, t);
    await db.query("update empleo.aviso_publicado set situacion = 'pausado' where id = $1", [
      pausado,
    ]);
    await enNegocio(db, g, () =>
      db.query("select empleo.cerrar_aviso($1, $2, 'termino', 'publicado')", [
        crypto.randomUUID(),
        cerrado,
      ]),
    );
    assert.isNull(await guardar(db, g, { nombre: "Panadería El Trigal", frase: FRASE }));
    const antes = await miFicha(db, g);
    const id = await resolverElQueEspera(db, g, t);
    for (const aviso of [uno, pausado])
      assert.deepInclude(await enElAviso(db, aviso), {
        nombre: "Panadería El Trigal",
        frase: FRASE,
      });
    assert.deepInclude(await enElAviso(db, cerrado), { nombre: NOMBRE, frase: null });
    const f = await miFicha(db, g);
    assert.deepInclude(f, {
      nombre: "Panadería El Trigal",
      frase: FRASE,
      enEspera: null,
      noAprobado: null,
    });
    assert.isAbove(f.version, antes.version, "la dueña que la tenía abierta lee que cambió");
    assert.deepStrictEqual(await anotado(id), [
      { cuenta_id: t.cuenta, puerta: "ficha" },
      { cuenta_id: t.cuenta, puerta: "ficha_resuelta" },
    ]);
    // Los sellos de lo del negocio no dicen quién del equipo decidió (R13).
    const { rows } = await db.query<{ quien: string | null }>(
      `select actualizado_por as quien from nucleo.tenant where id = $1
       union all select actualizado_por from empleo.ficha_del_negocio where tenant_id = $1
       union all select actualizado_por from control.cambio_de_ficha where negocio_id = $1`,
      [g.negocio],
    );
    assert.deepStrictEqual(
      rows.map((r) => r.quien),
      [null, null, null],
    );
  });

  it("RF-TAL-54: no aprobar deja lo anterior, con su motivo, hasta que el negocio guarda otra cosa", async () => {
    const [g, aviso] = await aprobado();
    assert.isNull(await guardar(db, g, { nombre: "Panadería Ajena", frase: FRASE }));
    await resolverElQueEspera(db, g, t, "nombre_de_otro_negocio");
    assert.deepInclude(await enElAviso(db, aviso), { nombre: NOMBRE, frase: null });
    const f = await miFicha(db, g);
    assert.isNull(f.enEspera);
    assert.deepStrictEqual(f.noAprobado, {
      nombre: "Panadería Ajena",
      frase: FRASE,
      motivo: "nombre_de_otro_negocio",
    });
    assert.isNull(await guardar(db, g, { nombre: "Panadería Otra" }));
    const despues = await miFicha(db, g);
    assert.isNull(despues.noAprobado);
    assert.strictEqual(despues.enEspera?.nombre, "Panadería Otra");
  });

  it("RF-TAL-54: si cambió, no se aprueba hasta volver a leerlo; y no se resuelve dos veces", async () => {
    const [g, aviso] = await aprobado();
    assert.isNull(await guardar(db, g, { nombre: "Uno" }));
    const id = await espera(g);
    const leido = await leerCambio(db, t, id);
    assert.isNull(await guardar(db, g, { nombre: "Dos" }));
    assert.strictEqual(await resolver(db, t, id, leido.version), "CV401");
    assert.strictEqual(await resolver(db, t, id, leido.version, "no_se_entiende"), "CV401");
    assert.strictEqual((await enElAviso(db, aviso)).nombre, NOMBRE);
    const otraVez = await leerCambio(db, t, id);
    assert.strictEqual(otraVez.nombreNuevo, "Dos");
    assert.isNull(await resolver(db, t, id, otraVez.version));
    assert.isNull(await resolver(db, t, id, otraVez.version), "repetirlo da lo mismo");
    const otra = await equipo(db);
    assert.strictEqual(await resolver(db, otra, id, otraVez.version), "CV054");
    assert.strictEqual(await resolver(db, t, id, otraVez.version, "no_se_entiende"), "CV054");
  });

  it("RF-TAL-54: no aprobar pide un motivo de la lista, y aprobar ninguno; uno cancelado ya no se lee", async () => {
    const [g] = await aprobado();
    assert.isNull(await guardar(db, g, { nombre: "Uno" }));
    const id = await espera(g);
    const { version } = await leerCambio(db, t, id);
    assert.strictEqual(await resolver(db, t, id, version, "porque_si"), "22023");
    assert.isNull(await guardar(db, g, { nombre: NOMBRE }));
    assert.strictEqual(await resolver(db, t, id, version), "CV054");
    assert.strictEqual(
      await enEquipo(db, t, () =>
        codigoDeError(db, "select empleo.leer_cambio_de_ficha($1)", [id]),
      ),
      "CV043",
    );
  });

  it("RF-TAL-25: sin rol o sin segundo paso, nada; y un negocio tampoco", async () => {
    const [g] = await aprobado();
    assert.isNull(await guardar(db, g, { nombre: "Uno" }));
    const id = await espera(g);
    const puertas: [string, unknown[]][] = [
      ["select * from empleo.cambios_de_ficha_del_equipo(10)", []],
      ["select empleo.leer_cambio_de_ficha($1)", [id]],
      ["select empleo.resolver_cambio_de_ficha($1, 1, true, null)", [id]],
    ];
    for (const quien of [await equipo(db, "solo_cifras"), await equipoSinAbrir(db)])
      for (const [sql, que] of puertas)
        assert.strictEqual(
          await enEquipo(db, quien, () => codigoDeError(db, sql, que)).catch(
            (e: { code: string }) => e.code,
          ),
          "CV052",
          sql,
        );
    for (const [sql, que] of puertas)
      assert.strictEqual(await enNegocio(db, g, () => codigoDeError(db, sql, que)), "CV052", sql);
    assert.isEmpty(await anotado(id));
  });
});

describe("RF-TAL-06: el primer aviso y la ficha", () => {
  it("RF-TAL-06: un primer aviso rechazado no cuenta como aprobado; cerrado o retirado, sí", async () => {
    const ya = async (g: Negocio) =>
      (await db.query<{ v: boolean }>("select empleo.equipo_ya_aprobo($1) as v", [g.negocio]))
        .rows[0]?.v;
    const [g, aviso] = await primerAviso();
    assert.isFalse(await ya(g));
    const caso = await casoPendiente(db, aviso, "primer_aviso");
    await enEquipo(db, t, () =>
      db.query("select empleo.resolver_revision($1, false, 'no_es_un_trabajo')", [caso]),
    );
    assert.isFalse(await ya(g));
    const [otro, suyo] = await aprobado();
    await enNegocio(db, otro, () =>
      db.query("select empleo.cerrar_aviso($1, $2, 'termino', 'publicado')", [
        crypto.randomUUID(),
        suyo,
      ]),
    );
    assert.isTrue(await ya(otro));
  });

  it("RF-TAL-06: con la huella vieja no se aprueba; al volver a leerlo, sí, y sale con su ficha", async () => {
    const [g, aviso] = await primerAviso();
    assert.isNull(await guardar(db, g, { frase: FRASE, giro: "panaderia" }));
    const caso = await casoPendiente(db, aviso, "primer_aviso");
    const leido = await leerCaso(caso);
    assert.strictEqual(leido.frase, FRASE);
    assert.isNull(await guardar(db, g, { nombre: "Panadería El Trigal" }));
    assert.strictEqual(await aprobarCaso(caso, leido.huellaDeLaFicha), "CV401");
    assert.strictEqual(await aprobarCaso(caso), "CV401", "sin decir qué se leyó, tampoco");
    assert.isEmpty(await cambiosDe(db, g), "no nace otro caso");
    const otraVez = await leerCaso(caso);
    assert.strictEqual(otraVez.negocio, "Panadería El Trigal");
    assert.isNull(await aprobarCaso(caso, otraVez.huellaDeLaFicha));
    assert.deepInclude(await enElAviso(db, aviso), {
      nombre: "Panadería El Trigal",
      giro: "panaderia",
      frase: FRASE,
    });
  });

  it("RF-TAL-06: sin ficha guardada se aprueba como hoy, sin huella", async () => {
    const [, aviso] = await primerAviso();
    const caso = await casoPendiente(db, aviso, "primer_aviso");
    assert.deepInclude(await leerCaso(caso), { frase: null, huellaDeLaFicha: null });
    assert.isNull(await aprobarCaso(caso));
  });

  it("RF-TAL-17: el caso de un reporte trae la frase que se ve, no la que espera", async () => {
    const [g, aviso] = await aprobado();
    assert.isNull(await guardar(db, g, { frase: FRASE }));
    const caso = await reportado(db, aviso);
    assert.isNull((await leerCaso(caso)).frase);
    await resolverElQueEspera(db, g, t);
    assert.strictEqual((await leerCaso(caso)).frase, FRASE);
  });
});

describe("RF-TAL-16 y RF-TAL-20: vaciar la ficha", () => {
  /** Todo sitio de la base que guarde ese texto, sea la columna que sea. */
  async function dondeQueda(texto: string): Promise<string[]> {
    const { rows } = await db.query<{ tabla: string }>(
      `select format('%I.%I', n.nspname, c.relname) as tabla from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where c.relkind = 'r' and n.nspname in ('empleo', 'control', 'nucleo', 'identidad', 'configuracion')`,
    );
    const donde: string[] = [];
    for (const { tabla } of rows) {
      const r = await db.query(`select 1 from ${tabla} x where strpos(x::text, $1) > 0 limit 1`, [
        texto,
      ]);
      if (r.rows.length > 0) donde.push(tabla);
    }
    return donde;
  }
  const huellas = async (g: Negocio) =>
    (
      await db.query<{ n: number }>(
        "select count(*)::int as n from empleo.operacion where tenant_id = $1 and tipo = 'guardar_ficha' and huella is not null",
        [g.negocio],
      )
    ).rows[0]?.n;
  const vuelta = async () => {
    await db.exec("begin; set local role coddvisor_trabajos");
    const r = await db.query<{ v: { fichas: number } }>(
      "select empleo.trabajo_anonimizar_vencidos(100, null, false) as v",
    );
    await db.exec("commit");
    return r.rows[0]?.v.fichas;
  };

  it("RF-TAL-16: al vaciar no queda la frase en ningún sitio, y lo que esperaba queda cancelado", async () => {
    const frase = `Una frase única ${crypto.randomUUID().replaceAll(/[0-9]/g, "x")}`;
    const nueva = `Otra frase única ${crypto.randomUUID().replaceAll(/[0-9]/g, "z")}`;
    const [g, aviso] = await aprobado();
    assert.isNull(await guardar(db, g, { frase }));
    await resolverElQueEspera(db, g, t);
    assert.isNull(await guardar(db, g, { frase: nueva, giro: "panaderia" }));
    assert.isNotEmpty(await dondeQueda(frase));
    assert.deepStrictEqual(await dondeQueda(nueva), ["control.cambio_de_ficha"]);
    await enPersona(db, g.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    await enNegocio(db, g, () => db.query("select identidad.olvidar_locales(gen_random_uuid())"));
    assert.isEmpty(await dondeQueda(frase));
    assert.isEmpty(await dondeQueda(nueva));
    assert.strictEqual(await huellas(g), 0);
    assert.isNull((await enElAviso(db, aviso)).frase);
    const f = await miFicha(db, g);
    assert.deepInclude(f, { nombre: NOMBRE, giro: "panaderia", frase: null, enEspera: null });
    assert.deepStrictEqual(
      (await cambiosDe(db, g)).map((c) => c.situacion),
      ["aprobado", "cancelado"],
    );
  });

  it("RF-TAL-20: a los 180 días el texto se va, con su huella, y la decisión queda", async () => {
    const [g] = await aprobado();
    const [otro] = await aprobado();
    for (const x of [g, otro]) {
      assert.isNull(await guardar(db, x, { nombre: "Panadería Ajena" }));
      await resolverElQueEspera(db, x, t, "nombre_de_otro_negocio");
    }
    const envejecer = (x: Negocio, dias: number) =>
      db.exec(`
        alter table control.cambio_de_ficha disable trigger solo_avanza;
        update control.cambio_de_ficha set resuelto_en = now() - interval '${dias} days' where negocio_id = '${x.negocio}';
        alter table control.cambio_de_ficha enable always trigger solo_avanza;
        alter table empleo.operacion disable trigger sello;
        update empleo.operacion set creado_en = now() - interval '${dias + 1} days' where tenant_id = '${x.negocio}' and tipo = 'guardar_ficha';
        alter table empleo.operacion enable trigger sello;`);
    await envejecer(g, 181);
    await envejecer(otro, 179);
    assert.strictEqual(await vuelta(), 1);
    const [mio] = await cambiosDe(db, g);
    assert.deepInclude(mio, { situacion: "no_aprobado", nombre: null, frase: null });
    assert.strictEqual(await huellas(g), 0);
    assert.isNull((await miFicha(db, g)).noAprobado);
    assert.deepStrictEqual(
      (await anotado(mio?.id as string)).map((l) => l.puerta),
      ["ficha", "ficha_resuelta"],
    );
    assert.deepInclude((await cambiosDe(db, otro))[0], { nombre: "Panadería Ajena" });
    assert.strictEqual(await huellas(otro), 1);
    assert.strictEqual(await vuelta(), 0, "la vuelta que sigue no lo vuelve a contar");
  });
});
