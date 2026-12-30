// nucleo.preparar_tabla: la única puerta para que una tabla exista. Registra su
// clase y le pone aislamiento, permisos, sellos, candados, dinero y estado.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import {
  baseMigrada,
  codigoDeError,
  comoRol,
  comoSuperusuario,
  DOS,
  enTransaccion,
  monedasDePrueba,
  tablaDeCobros,
  UNO,
} from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const registradas = async () =>
  (
    await db.query<{ t: string }>(
      "select esquema || '.' || tabla as t from nucleo.tabla_registrada order by 1",
    )
  ).rows.map((f) => f.t);

describe("HAB-05 (BD-01): el registro de tablas", () => {
  it("nace con las tablas del núcleo, las de identidad, configuracion y empleo (ola 5, hasta R6 de Talento) las de tesorería y las del padrón, ni una más", async () => {
    assert.deepStrictEqual(await registradas(), [
      "configuracion.derecho",
      "configuracion.modulo",
      "configuracion.modulo_de_fabrica",
      "configuracion.modulo_del_negocio",
      "configuracion.plan",
      "configuracion.plan_del_negocio",
      "control.acceso_retirado",
      "control.alta_de_negocio",
      "control.alta_permitida",
      "control.anotacion_del_equipo",
      "control.aviso_publicado_de",
      "control.cambio_de_ficha",
      "control.cambio_del_equipo",
      "control.cancelacion_del_negocio",
      "control.codigo_de_entrada",
      "control.correccion_del_identificador",
      "control.cuenta",
      "control.direccion_verificada",
      "control.entrada_por_dia",
      "control.entrada_sin_codigo",
      "control.envio_de_correo",
      "control.equipo_coddvisor",
      "control.intento_de_revisar_ruc",
      "control.invitacion_al_equipo",
      "control.lectura_del_equipo",
      "control.llave_del_portero",
      "control.membresia_de_cuenta",
      "control.mensaje_a_coddvisor",
      "control.migracion_aplicada",
      "control.nombre_del_equipo",
      "control.olvido",
      "control.operacion_del_equipo",
      "control.padron_bloque",
      "control.padron_carga",
      "control.parte_del_rol_del_equipo",
      "control.pedido_de_acceso",
      "control.postulacion_vista",
      "control.proveedor_cuenta",
      "control.prueba_de_quien_es",
      "control.reporte_contado_de_cuenta",
      "control.reporte_de_aviso",
      "control.reportes_del_dia",
      "control.revision_del_equipo",
      "control.rol_del_equipo",
      "control.secreto_del_portero",
      "control.segundo_paso",
      "control.segundo_paso_dado",
      "control.sesion",
      "control.sistema_del_equipo",
      "control.sistema_del_negocio",
      "control.verificacion",
      "control.verificacion_negocio",
      "control.version_del_caso",
      "control.visita_por_hora",
      "empleo.asunto_de_mensaje",
      "empleo.aviso",
      "empleo.aviso_opcion",
      "empleo.aviso_publicado",
      "empleo.aviso_version",
      "empleo.bloqueo",
      "empleo.celular_visto",
      "empleo.consentimiento_version",
      "empleo.direccion_de_aviso",
      "empleo.entrevista",
      "empleo.equipo_de_visita",
      "empleo.ficha_del_negocio",
      "empleo.giro_del_negocio",
      "empleo.llamado",
      "empleo.mensaje",
      "empleo.mi_gente",
      "empleo.motivo_de_la_ficha",
      "empleo.motivo_de_reporte",
      "empleo.motivo_de_respuesta",
      "empleo.motivo_del_equipo",
      "empleo.novedades_vistas",
      "empleo.oficio",
      "empleo.opcion_de_perfil",
      "empleo.opcion_publicada",
      "empleo.operacion",
      "empleo.operacion_de_persona",
      "empleo.origen_de_visita",
      "empleo.patron_de_robot",
      "empleo.perfil_postulante",
      "empleo.permiso_de_mi_gente",
      "empleo.politica",
      "empleo.postulacion",
      "empleo.postulacion_evento",
      "empleo.publicacion_usada",
      "empleo.requisito",
      "empleo.requisito_de_oficio",
      "empleo.silencio",
      "empleo.tamano_del_negocio",
      "empleo.terminos_aceptados",
      "empleo.terminos_aceptados_por_negocio",
      "empleo.terminos_version",
      "empleo.tipo_de_pagina",
      "empleo.transicion",
      "empleo.unidad_de_pago",
      "identidad.asignacion",
      "identidad.invitacion",
      "identidad.membresia",
      "identidad.operacion",
      "identidad.permiso",
      "identidad.permiso_de_rol",
      "identidad.regla",
      "identidad.rol",
      "identidad.rol_que_se_da",
      "identidad.sesion_de_rol",
      "identidad.sesion_del_negocio",
      "identidad.sin_uso_permitido",
      "nucleo.division_territorial",
      "nucleo.empresa",
      "nucleo.establecimiento",
      "nucleo.moneda",
      "nucleo.parametro_legal",
      "nucleo.tabla_registrada",
      "nucleo.tenant",
      "tesoreria.cambio_de_medios",
      "tesoreria.medio_de_cobro",
      "tesoreria.medio_de_fabrica",
      "tesoreria.operacion",
      "tesoreria.uso_de_medio",
      "tesoreria.version_de_medios",
    ]);
  });

  it("solo se anexa, ni siquiera el superusuario ni la réplica lo cambian", async () => {
    await enTransaccion(db, async () => {
      assert.strictEqual(
        await codigoDeError(db, "update nucleo.tabla_registrada set clase = 'raiz'"),
        "CV002",
      );
      assert.strictEqual(await codigoDeError(db, "delete from nucleo.tabla_registrada"), "CV002");
      assert.strictEqual(await codigoDeError(db, "truncate nucleo.tabla_registrada"), "CV002");
      await db.exec("set local session_replication_role = replica");
      assert.strictEqual(await codigoDeError(db, "delete from nucleo.tabla_registrada"), "CV002");
    });
  });

  it("frena una tabla en public, una ya registrada y una clase desconocida, sin dejar nada a medias", async () => {
    await enTransaccion(db, async () => {
      const antes = await registradas();
      await db.exec(
        "create table public.suelta (id uuid primary key); create schema prueba; create table prueba.rara (id uuid primary key);",
      );
      assert.strictEqual(
        await codigoDeError(db, "select nucleo.preparar_tabla('public.suelta', 'catalogo')"),
        "CV026",
      );
      assert.strictEqual(
        await codigoDeError(db, "select nucleo.preparar_tabla('nucleo.moneda', 'catalogo')"),
        "CV003",
      );
      assert.strictEqual(
        await codigoDeError(db, "select nucleo.preparar_tabla('prueba.rara', 'otra')"),
        "23514",
      );
      assert.deepStrictEqual(await registradas(), antes);
    });
  });

  it("la aplicación no la ejecuta ni lee el registro", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.strictEqual(
        await codigoDeError(db, "select nucleo.preparar_tabla('nucleo.moneda', 'catalogo')"),
        "42501",
      );
      assert.strictEqual(await codigoDeError(db, "select * from nucleo.tabla_registrada"), "42501");
    });
  });
});

describe("HAB-05 (BD-04): sin negocio activo no se ve nada", () => {
  it("una tabla de negocio falla cerrado: la aplicación no ve filas ni puede escribir", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      await db.query(
        "insert into prueba.cobro (tenant_id, id, monto, moneda_codigo, moneda_decimales) values ($1, $2, 1, 'XAA', 2)",
        [UNO, DOS],
      );
      await comoRol(db, "coddvisor_app");
      const r = await db.query<{ n: number }>("select count(*)::int as n from prueba.cobro");
      assert.strictEqual(r.rows[0]?.n, 0);
      assert.strictEqual(
        await codigoDeError(
          db,
          "insert into prueba.cobro (tenant_id, id, monto, moneda_codigo, moneda_decimales) values ($1, gen_random_uuid(), 1, 'XAA', 2)",
          [UNO],
        ),
        "42501",
      );
      await comoSuperusuario(db);
      const p = await db.query<{ rls: boolean; forzada: boolean; politicas: string[] }>(
        `select c.relrowsecurity as rls, c.relforcerowsecurity as forzada,
                array(select polname::text from pg_policy where polrelid = c.oid) as politicas
         from pg_class c where c.oid = 'prueba.cobro'::regclass`,
      );
      assert.deepStrictEqual(p.rows[0], { rls: true, forzada: true, politicas: ["aislamiento"] });
    });
  });
});

describe("HAB-05 (BD-09): la base pone los sellos", () => {
  it("lo que mande la aplicación en los sellos se pisa, y version sube en cada cambio", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      await db.query(
        `insert into prueba.cobro (tenant_id, id, monto, moneda_codigo, moneda_decimales, version, creado_en)
         values ($1, $2, 1, 'XAA', 2, 99, '2000-01-01')`,
        [UNO, DOS],
      );
      const antes = await db.query<{ version: number; viejo: boolean }>(
        "select version, creado_en < '2001-01-01' as viejo from prueba.cobro",
      );
      assert.deepStrictEqual(antes.rows[0], { version: 1, viejo: false });
      await db.exec("update prueba.cobro set monto = 2, version = 50");
      const despues = await db.query<{ version: number }>("select version from prueba.cobro");
      assert.strictEqual(despues.rows[0]?.version, 2);
    });
  });

  it("la identidad de una fila no cambia", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      await db.query(
        "insert into prueba.cobro (tenant_id, id, monto, moneda_codigo, moneda_decimales) values ($1, $2, 1, 'XAA', 2)",
        [UNO, DOS],
      );
      assert.strictEqual(
        await codigoDeError(db, "update prueba.cobro set id = gen_random_uuid()"),
        "CV001",
      );
      assert.strictEqual(
        await codigoDeError(db, "update prueba.cobro set tenant_id = gen_random_uuid()"),
        "CV001",
      );
    });
  });
});

describe("RNF-INT-02: nada se borra", () => {
  const libro = async () => {
    await db.exec(`
      create schema prueba;
      grant usage on schema prueba to coddvisor_app, coddvisor_libros;
      create table prueba.movimiento (
        tenant_id uuid not null,
        id uuid not null,
        creado_en timestamptz not null,
        creado_por uuid,
        constraint movimiento_pkey primary key (tenant_id, id)
      );
      select nucleo.preparar_tabla('prueba.movimiento', 'libro');
    `);
    await db.query("insert into prueba.movimiento (tenant_id, id) values ($1, $2)", [UNO, DOS]);
  };

  it("dado un movimiento guardado, cuando alguien intenta borrarlo o editarlo, la base no lo deja", async () => {
    await enTransaccion(db, async () => {
      await libro();
      assert.strictEqual(
        await codigoDeError(db, "update prueba.movimiento set creado_por = null"),
        "CV002",
      );
      assert.strictEqual(await codigoDeError(db, "delete from prueba.movimiento"), "CV002");
      assert.strictEqual(await codigoDeError(db, "truncate prueba.movimiento"), "CV002");
      await db.exec("set local session_replication_role = replica");
      assert.strictEqual(await codigoDeError(db, "delete from prueba.movimiento"), "CV002");
    });
  });

  it("solo el rol de los libros anexa; la aplicación solo lee", async () => {
    await enTransaccion(db, async () => {
      await libro();
      const r = await db.query<{ app: string; libros: string }>(
        `select array_to_string(array(select privilege_type from information_schema.role_table_grants
                 where table_schema = 'prueba' and table_name = 'movimiento' and grantee = 'coddvisor_app' order by 1), ',') as app,
                array_to_string(array(select privilege_type from information_schema.role_table_grants
                 where table_schema = 'prueba' and table_name = 'movimiento' and grantee = 'coddvisor_libros' order by 1), ',') as libros`,
      );
      assert.deepStrictEqual(r.rows[0], { app: "SELECT", libros: "INSERT,SELECT" });
    });
  });

  it("el estado de un libro es siempre activo", async () => {
    await enTransaccion(db, async () => {
      await libro();
      assert.strictEqual(
        await codigoDeError(
          db,
          "insert into prueba.movimiento (tenant_id, id, estado) values ($1, gen_random_uuid(), 'eliminado')",
          [UNO],
        ),
        "23514",
      );
    });
  });
});

describe("HAB-05 (BD-18): toda tabla registrada tiene su estado", () => {
  it("con el default activo y los valores de su clase", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      const r = await db.query<{
        t: string;
        clase: string;
        def: string | null;
        nulo: boolean;
        check: string | null;
      }>(
        `select tr.esquema || '.' || tr.tabla as t, tr.clase, pg_get_expr(d.adbin, d.adrelid) as def, a.attnotnull as nulo,
                (select pg_get_constraintdef(c.oid) from pg_constraint c
                  where c.conrelid = a.attrelid and c.conname = tr.tabla || '_estado_valido') as check
         from nucleo.tabla_registrada tr
         join pg_attribute a on a.attrelid = format('%I.%I', tr.esquema, tr.tabla)::regclass and a.attname = 'estado'
         left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
         order by 1`,
      );
      // Todas las registradas, la de prueba incluida.
      assert.strictEqual(r.rows.length, (await registradas()).length);
      for (const f of r.rows) {
        assert.strictEqual(f.def, "'activo'::text", f.t);
        assert.isTrue(f.nulo, f.t);
        // Un libro solo se anexa: su estado es siempre activo (CLAUDE.md, regla 4).
        if (f.clase === "libro")
          assert.strictEqual(f.check, "CHECK ((estado = 'activo'::text))", f.t);
        else {
          assert.include(f.check ?? "", "inactivo", f.t);
          assert.include(f.check ?? "", "eliminado", f.t);
        }
      }
    });
  });
});
