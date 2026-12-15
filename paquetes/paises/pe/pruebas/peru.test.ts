// RF-TAL-03, RF-TAL-04 y RF-CAJ-01: lo del Perú como datos. El RUC con su dígito, los RUC
// de prueba de la consulta falsa, y el mínimo con su conversión por unidad,
// sembrados en la base con su norma y su fecha. Y los medios de cobro con que
// nace un negocio del plan Básico.
import { baseMigrada } from "@coddvisor/base/pruebas";
import { describe, expect, it } from "vitest";
import {
  CLASES_DEL_RUC,
  consultaFalsaDelRuc,
  digitoDelRuc,
  esDePersonaNatural,
  esRucDePrueba,
  esRucValido,
  PARAMETROS,
  RUC_DE_PRUEBA,
  rucDePrueba,
  sembrarPeru,
} from "../publico.ts";

describe("RF-TAL-04: el RUC del Perú", () => {
  it("RF-TAL-04: un RUC vale con once números, un prefijo de la SUNAT y su dígito", () => {
    for (const ruc of Object.values(RUC_DE_PRUEBA)) expect(esRucValido(ruc), ruc).toBe(true);
    expect(esRucValido("20123456787")).toBe(false);
    expect(esRucValido("30123456786")).toBe(false);
    expect(esRucValido("2012345678")).toBe(false);
    expect(esDePersonaNatural(RUC_DE_PRUEBA.personaNatural)).toBe(true);
    expect(esDePersonaNatural(RUC_DE_PRUEBA.activo)).toBe(false);
  });

  it("RF-TAL-04: la consulta falsa responde por cada RUC de prueba, y puede caerse", async () => {
    const c = consultaFalsaDelRuc();
    expect(await c.consultar(RUC_DE_PRUEBA.activo)).toEqual({
      situacion: "activo_y_habido",
      personaNatural: false,
    });
    expect((await c.consultar(RUC_DE_PRUEBA.noHabido))?.situacion).toBe("no_habido");
    expect((await c.consultar(RUC_DE_PRUEBA.deBaja))?.situacion).toBe("de_baja");
    expect(await c.consultar(RUC_DE_PRUEBA.personaNatural)).toEqual({
      situacion: "activo_y_habido",
      personaNatural: true,
    });
    c.caida(true);
    expect(await c.consultar(RUC_DE_PRUEBA.activo)).toBeNull();
  });
});

describe("RF-TAL-14: qué RUC es de persona jurídica es un dato, cerrado por defecto", () => {
  const conPrefijo = (prefijo: string) => {
    const diez = `${prefijo}12345678`;
    return `${diez}${digitoDelRuc(diez)}`;
  };

  it("RF-TAL-14: el catálogo dice la clase de cada prefijo con su fuente, y solo uno es de persona jurídica", () => {
    for (const c of CLASES_DEL_RUC) {
      expect(c.prefijo, c.prefijo).toMatch(/^\d{2}$/);
      expect(c.fuente.trim(), c.prefijo).not.toBe("");
    }
    expect(
      CLASES_DEL_RUC.filter((c) => c.clase === "persona_juridica").map((c) => c.prefijo),
    ).toEqual(["20"]);
  });

  it("RF-TAL-14: solo el prefijo de persona jurídica cuenta como no natural; 10, 15, 16, 17 y cualquier otro, como persona natural", () => {
    expect(esDePersonaNatural(conPrefijo("20"))).toBe(false);
    for (const prefijo of ["10", "15", "16", "17", "30", "99"])
      expect(esDePersonaNatural(conPrefijo(prefijo)), prefijo).toBe(true);
  });

  it("RF-TAL-14: un RUC vale solo con un prefijo del catálogo", () => {
    for (const c of CLASES_DEL_RUC)
      expect(esRucValido(conPrefijo(c.prefijo)), c.prefijo).toBe(true);
    expect(esRucValido(conPrefijo("30"))).toBe(false);
  });
});

describe("RF-TAL-02: un RUC de prueba distinto por negocio", () => {
  it("RF-TAL-02: cada llamada da un RUC válido y nuevo, de la clase pedida", () => {
    const vistos = new Set<string>();
    for (const familia of ["activo", "noHabido", "deBaja", "personaNatural"] as const) {
      for (let i = 0; i < 200; i++) {
        const ruc = rucDePrueba(familia);
        expect(esRucValido(ruc), ruc).toBe(true);
        expect(esDePersonaNatural(ruc), ruc).toBe(familia === "personaNatural");
        expect(vistos.has(ruc), ruc).toBe(false);
        vistos.add(ruc);
      }
    }
  });

  it("RF-TAL-02: la consulta falsa reconoce el estado por la familia del RUC", async () => {
    const c = consultaFalsaDelRuc();
    expect((await c.consultar(rucDePrueba("activo")))?.situacion).toBe("activo_y_habido");
    expect((await c.consultar(rucDePrueba("noHabido")))?.situacion).toBe("no_habido");
    expect((await c.consultar(rucDePrueba("deBaja")))?.situacion).toBe("de_baja");
    expect(await c.consultar(rucDePrueba("personaNatural"))).toEqual({
      situacion: "activo_y_habido",
      personaNatural: true,
    });
    expect(esRucDePrueba(rucDePrueba("deBaja"))).toBe(true);
    expect(esRucDePrueba(RUC_DE_PRUEBA.activo)).toBe(true);
    expect(esRucDePrueba("20100047218")).toBe(false);
    const cambiado = rucDePrueba("activo");
    c.poner(cambiado, "no_habido");
    expect((await c.consultar(cambiado))?.situacion).toBe("no_habido");
  });
});

describe("RF-TAL-03: el sueldo mínimo como dato con fecha y norma", () => {
  it("RF-TAL-03: cada parámetro trae su norma y su fecha, y sembrar dos veces no duplica", async () => {
    for (const p of PARAMETROS) {
      expect(p.normaFuente.trim(), p.clave).not.toBe("");
      expect(p.vigenteDesde, p.clave).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    const pg = await baseMigrada();
    const ejecutar = (q: string, v: readonly unknown[]) => pg.query(q, [...v]);
    await sembrarPeru(ejecutar);
    await sembrarPeru(ejecutar);
    const { rows } = await pg.query<{ n: number }>(
      "select count(*)::int as n from nucleo.parametro_legal where pais_codigo = 'PE'",
    );
    expect(rows[0]?.n).toBe(PARAMETROS.length);
  });

  it("RF-TAL-03: la conversión por unidad del mínimo vigente es exacta: día 1/30, hora 1/240, semana 7/30", async () => {
    const pg = await baseMigrada();
    await sembrarPeru((q, v) => pg.query(q, [...v]));
    const vigente = async (clave: string) =>
      (
        await pg.query<{ valor: string }>(
          "select (nucleo.parametro_vigente('PE', $1, current_date)).valor as valor",
          [clave],
        )
      ).rows[0]?.valor;
    expect(await vigente("laboral.sueldo_minimo.mensual")).toBe("1230");
    expect(await vigente("laboral.sueldo_minimo.por_unidad.dia")).toBe("1/30");
    expect(await vigente("laboral.sueldo_minimo.por_unidad.hora")).toBe("1/240");
    expect(await vigente("laboral.sueldo_minimo.por_unidad.semana")).toBe("7/30");
    expect(await vigente("laboral.edad_minima_para_postular")).toBe("18");
    await expect(
      pg.query(
        "select nucleo.parametro_vigente('PE', 'laboral.sueldo_minimo.mensual', '2024-12-31')",
      ),
    ).rejects.toMatchObject({ code: "CV040" });
  });

  it("RF-TAL-03: el mínimo sube a S/ 1,230 el 1-oct-2026 con el DS 015-2026-TR, y antes sigue en S/ 1,130", async () => {
    const pg = await baseMigrada();
    await sembrarPeru((q, v) => pg.query(q, [...v]));
    const mensualAl = async (fecha: string) =>
      (
        await pg.query<{ valor: string; moneda: string; norma: string }>(
          `select p.valor, p.moneda_codigo as moneda, p.norma_fuente as norma
             from nucleo.parametro_vigente('PE', 'laboral.sueldo_minimo.mensual', $1::date) p`,
          [fecha],
        )
      ).rows[0];
    // Lo calculado antes del cambio sigue saliendo igual: se consulta con la fecha del hecho.
    expect(await mensualAl("2025-01-01")).toEqual({
      valor: "1130",
      moneda: "PEN",
      norma: "DS 006-2024-TR",
    });
    expect(await mensualAl("2026-09-30")).toEqual({
      valor: "1130",
      moneda: "PEN",
      norma: "DS 006-2024-TR",
    });
    expect(await mensualAl("2026-10-01")).toEqual({
      valor: "1230",
      moneda: "PEN",
      norma: "DS 015-2026-TR, art. 1",
    });
  });

  it("RF-TAL-03: desde 4 horas al día en promedio rige el mínimo completo, y ese umbral es un dato con su norma", async () => {
    const pg = await baseMigrada();
    await sembrarPeru((q, v) => pg.query(q, [...v]));
    const { rows } = await pg.query<{ tipo: string; valor: string; norma: string }>(
      `select p.tipo, p.valor, p.norma_fuente as norma
         from nucleo.parametro_vigente('PE', 'laboral.sueldo_minimo.completo_desde_horas_al_dia', '2026-10-01') p`,
    );
    expect(rows[0]?.tipo).toBe("entero");
    expect(rows[0]?.valor).toBe("4");
    expect(rows[0]?.norma).toMatch(/942-2022/);
    expect(rows[0]?.norma).toMatch(/18749-2016/);
  });

  it("RF-TAL-03: la semana paga un día de descanso, y ese día es un dato con su norma", async () => {
    const pg = await baseMigrada();
    await sembrarPeru((q, v) => pg.query(q, [...v]));
    const { rows } = await pg.query<{ tipo: string; valor: string; norma: string }>(
      `select p.tipo, p.valor, p.norma_fuente as norma
         from nucleo.parametro_vigente('PE', 'laboral.descanso_semanal.jornadas_pagadas', '2026-10-01') p`,
    );
    expect(rows[0]?.tipo).toBe("entero");
    expect(rows[0]?.valor).toBe("1");
    expect(rows[0]?.norma).toMatch(/713/);
  });

  it("RF-TAL-03: el promedio del día divide la semana entre 5 o 6 días, y los dos son datos con su norma", async () => {
    const pg = await baseMigrada();
    await sembrarPeru((q, v) => pg.query(q, [...v]));
    const { rows } = await pg.query<{ clave: string; tipo: string; valor: string; norma: string }>(
      `select c.clave, p.tipo, p.valor, p.norma_fuente as norma
         from (values ('laboral.semana_laboral.dias_minimos'), ('laboral.semana_laboral.dias_maximos')) c(clave)
         cross join lateral nucleo.parametro_vigente('PE', c.clave, '2026-10-01') p
        order by c.clave desc`,
    );
    expect(rows.map((r) => [r.clave, r.tipo, r.valor])).toEqual([
      ["laboral.semana_laboral.dias_minimos", "entero", "5"],
      ["laboral.semana_laboral.dias_maximos", "entero", "6"],
    ]);
    for (const r of rows) expect(r.norma).toMatch(/001-96-TR/);
  });
});

describe("RF-TAL-24: el día de las cifras es el del país", () => {
  it("RF-TAL-24: la zona horaria del Perú es un dato con su norma, y hoy se lee America/Lima", async () => {
    const pg = await baseMigrada();
    await sembrarPeru((q, v) => pg.query(q, [...v]));
    const { rows } = await pg.query<{ tipo: string; valor: string; norma: string }>(
      `select p.tipo, p.valor, p.norma_fuente as norma
         from nucleo.parametro_vigente('PE', 'pais.zona_horaria', current_date) p`,
    );
    expect(rows[0]?.tipo).toBe("texto");
    expect(rows[0]?.valor).toBe("America/Lima");
    expect(rows[0]?.norma).not.toBe("");
    // La zona sirve para el día de la base: la reconoce PostgreSQL.
    const dia = await pg.query("select pg_catalog.now() at time zone $1 as hoy", [rows[0]?.valor]);
    expect(dia.rows).toHaveLength(1);
  });
});

describe("RF-CAJ-01: los medios de cobro de fábrica del Perú", () => {
  it("RF-CAJ-01: el plan de fábrica trae efectivo en la caja, Yape y Plin en una cuenta, en ese orden, y sembrar dos veces no duplica", async () => {
    const pg = await baseMigrada();
    const ejecutar = (q: string, v: readonly unknown[]) => pg.query(q, [...v]);
    await sembrarPeru(ejecutar);
    await sembrarPeru(ejecutar);
    const { rows } = await pg.query(
      `select f.nombre, f.destino, f.esta_siempre, f.permite_vuelto, f.requiere_numero_de_operacion, f.por_confirmar_desde
         from tesoreria.medio_de_fabrica f
         join configuracion.plan p on p.codigo = f.plan_codigo and p.es_de_fabrica
        where f.pais_codigo = 'PE' and f.estado = 'activo' and f.vigente_desde <= now()
        order by f.orden`,
    );
    const olaSeis = { requiere_numero_de_operacion: false, por_confirmar_desde: null };
    expect(rows).toEqual([
      { nombre: "Efectivo", destino: "caja", esta_siempre: true, permite_vuelto: true, ...olaSeis },
      { nombre: "Yape", destino: "cuenta", esta_siempre: false, permite_vuelto: false, ...olaSeis },
      { nombre: "Plin", destino: "cuenta", esta_siempre: false, permite_vuelto: false, ...olaSeis },
    ]);
  });
});
