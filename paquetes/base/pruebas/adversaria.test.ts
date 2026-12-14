// Lo que encontró la revisión adversaria del 6-dic-2026 en la base: cada caso
// rompía una promesa de paquetes/base y ahora queda como prueba permanente.

import { dineroDesdeBase } from "@coddvisor/nucleo";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { revisarCatalogo } from "../publico.ts";
import {
  baseMigrada,
  codigoDeError,
  comoRol,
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

const consultar = <T>(sql: string) => db.query<T>(sql).then((r) => r.rows);
const faltas = async () => (await revisarCatalogo(consultar)).join("\n");
const preparar = (tabla: string, clase: string) =>
  codigoDeError(db, "select nucleo.preparar_tabla($1::regclass, $2)", [tabla, clase]);
const SELLOS =
  "creado_en timestamptz not null, creado_por uuid, actualizado_en timestamptz not null, actualizado_por uuid, version integer not null";

describe("RNF-INT-03: lo que la base guarda, el Dinero lo puede leer", () => {
  it("un importe con más de 4 decimales no entra, aunque sean ceros", async () => {
    await enTransaccion(db, async () => {
      const largo = `10.${"0".repeat(41)}`;
      assert.isFalse(dineroDesdeBase("XAA", largo).ok);
      assert.strictEqual(await codigoDeError(db, "select $1::nucleo.importe", [largo]), "23514");
      assert.strictEqual(
        await codigoDeError(db, "select round(10::numeric, 41)::nucleo.importe"),
        "23514",
      );
    });
  });
});

describe("RNF-INT-03: un importe no se esconde dentro de otro tipo", () => {
  it("preparar_tabla rechaza un dominio, un arreglo o un tipo compuesto con un importe", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create domain prueba.precio as nucleo.importe;
        create type prueba.par as (monto nucleo.importe, nota text);
        create table prueba.a (id uuid primary key, p prueba.precio not null);
        create table prueba.b (id uuid primary key, p nucleo.importe[] not null);
        create table prueba.c (id uuid primary key, p prueba.par not null);
      `);
      for (const t of ["prueba.a", "prueba.b", "prueba.c"])
        assert.strictEqual(await preparar(t, "catalogo"), "CV027", t);
    });
  });

  it("el verificador señala un tipo armado sobre nucleo.importe", async () => {
    await enTransaccion(db, async () => {
      await db.exec("create schema prueba; create domain prueba.precio as nucleo.importe;");
      assert.include(await faltas(), "prueba.precio: es un tipo armado sobre nucleo.importe");
    });
  });
});

describe("HAB-05 (BD-07): el verificador ve todo número con decimales", () => {
  it("también en un arreglo y en un dominio sobre coma flotante", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create domain prueba.flotante as double precision;
        create table prueba.n (id uuid primary key, a numeric[], b prueba.flotante);
      `);
      const f = await faltas();
      assert.include(f, "prueba.n.a: es un número con decimales fuera de un dominio del núcleo");
      assert.include(f, "prueba.n.b: es un número con decimales fuera de un dominio del núcleo");
    });
  });
});

describe("HAB-05 (BD-01, BD-04, BD-05): el verificador mira el resultado, no el registro", () => {
  it("una tabla registrada a mano, sin pasar por preparar_tabla, se señala", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create table prueba.cobro (tenant_id uuid not null, id uuid not null, ${SELLOS}, primary key (tenant_id, id));
        insert into nucleo.tabla_registrada (esquema, tabla, clase) values ('prueba', 'cobro', 'negocio');
      `);
      const f = await faltas();
      assert.include(f, "prueba.cobro: no tiene la seguridad por fila forzada");
      assert.include(f, "prueba.cobro: no tiene su política de aislamiento");
    });
  });

  it("un permiso de más a la aplicación se señala, y así TRUNCATE no vacía todos los negocios", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      await db.exec("grant delete, truncate on table prueba.cobro to coddvisor_app");
      assert.include(
        await faltas(),
        "prueba.cobro: coddvisor_app tiene DELETE,INSERT,SELECT,TRUNCATE,UPDATE y su clase le da INSERT,SELECT,UPDATE",
      );
    });
  });

  it("una política que abre todo o que cambió se señala", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      await db.exec("create policy abierta on prueba.cobro for select using (true)");
      assert.include(await faltas(), "prueba.cobro: tiene políticas de más (abierta)");
    });
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      await db.exec("alter policy aislamiento on prueba.cobro using (true)");
      assert.include(
        await faltas(),
        "prueba.cobro: su política de aislamiento no es la de su clase",
      );
    });
  });

  it("un libro con su candado bajado a ORIGIN se señala", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create table prueba.mov (tenant_id uuid not null, id uuid not null, creado_en timestamptz not null, creado_por uuid, primary key (tenant_id, id));
        select nucleo.preparar_tabla('prueba.mov', 'libro');
        alter table prueba.mov enable trigger inmutable;
      `);
      assert.include(await faltas(), "prueba.mov: le falta el candado inmutable siempre encendido");
    });
  });

  it("un rol de la aplicación que hereda de uno con permisos de más se señala", async () => {
    await enTransaccion(db, async () => {
      await db.exec(
        "create role prueba_todopoderoso nologin bypassrls; grant prueba_todopoderoso to coddvisor_app;",
      );
      assert.include(
        await faltas(),
        "coddvisor_app: hereda de prueba_todopoderoso, que tiene permisos de más",
      );
    });
  });

  it("un rol de la aplicación dueño de un esquema o de una función se señala", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba authorization coddvisor_app;
        comment on schema prueba is 'x';
        create function nucleo.ajena() returns int language sql set search_path = pg_catalog, pg_temp as 'select 1';
        comment on function nucleo.ajena() is 'x';
        revoke execute on function nucleo.ajena() from public;
        alter function nucleo.ajena() owner to coddvisor_libros;
      `);
      const f = await faltas();
      assert.include(f, "coddvisor_app es dueño de prueba");
      assert.include(f, "coddvisor_libros es dueño de nucleo.ajena");
    });
  });
});

describe("HAB-05: preparar_tabla exige la forma de su clase", () => {
  it("una tabla de negocio sin sellos, sin tenant_id o con otra clave no se prepara", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create table prueba.sin_sellos (tenant_id uuid not null, id uuid not null, primary key (tenant_id, id));
        create table prueba.otra_clave (tenant_id uuid not null, id uuid not null, ${SELLOS}, primary key (id));
        create table prueba.sin_negocio (id uuid not null primary key, ${SELLOS});
      `);
      assert.strictEqual(await preparar("prueba.sin_sellos", "negocio"), "CV031");
      assert.strictEqual(await preparar("prueba.otra_clave", "negocio"), "CV030");
      assert.strictEqual(await preparar("prueba.sin_negocio", "negocio"), "CV030");
    });
  });

  it("una tabla con tenant_id no se registra como catálogo, común ni control", async () => {
    await enTransaccion(db, async () => {
      await db.exec(
        `create schema prueba; create table prueba.disfrazada (tenant_id uuid not null, id uuid primary key, ${SELLOS});`,
      );
      for (const clase of ["catalogo", "comun", "control"]) {
        assert.strictEqual(await preparar("prueba.disfrazada", clase), "CV029", clase);
      }
    });
  });

  it("una tabla particionada todavía no tiene camino, y el verificador ve sus particiones", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create table prueba.p (tenant_id uuid not null, id uuid not null, creado_en timestamptz not null, creado_por uuid, primary key (tenant_id, id)) partition by hash (tenant_id);
        create table prueba.p0 partition of prueba.p for values with (modulus 1, remainder 0);
      `);
      assert.strictEqual(await preparar("prueba.p", "libro"), "CV032");
      assert.strictEqual(await preparar("prueba.p0", "libro"), "CV032");
      assert.include(await faltas(), "prueba.p: es una tabla particionada");
    });
  });
});

describe("HAB-05 (BD-09): la identidad solo se frena si cambia", () => {
  it("reenviar la fila entera con el mismo id y negocio no falla; cambiarlos sí", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      await db.query(
        "insert into prueba.cobro (tenant_id, id, monto, moneda_codigo, moneda_decimales) values ($1, $2, 1, 'XAA', 2)",
        [UNO, DOS],
      );
      assert.strictEqual(
        await codigoDeError(db, "update prueba.cobro set id = $1, tenant_id = $2, monto = 2", [
          DOS,
          UNO,
        ]),
        null,
      );
      assert.strictEqual(
        await codigoDeError(db, "update prueba.cobro set id = gen_random_uuid()"),
        "CV001",
      );
    });
  });
});

describe("RNF-INT-03: una tabla ya preparada puede sumar un importe", () => {
  it("poner_moneda se vuelve a llamar después de agregar la columna, y el verificador lo exige", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      await db.exec("alter table prueba.cobro add column propina nucleo.importe");
      assert.include(await faltas(), "prueba.cobro.propina: es un importe sin su moneda");
      await db.exec("select nucleo.poner_moneda('prueba.cobro')");
      assert.notInclude(await faltas(), "prueba.cobro.propina: es un importe sin su moneda");
      assert.strictEqual(
        await codigoDeError(
          db,
          "insert into prueba.cobro (tenant_id, id, monto, propina, moneda_codigo, moneda_decimales) values ($1, gen_random_uuid(), 1, 0.005, 'XAA', 2)",
          [UNO],
        ),
        "23514",
      );
    });
  });
});

describe("HAB-05 (BD-03, BD-04, BD-14, BD-17): lo demás que el verificador revisa", () => {
  it("una vista sin security_invoker y una vista materializada", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create view prueba.v as select 1 as x;
        create materialized view prueba.mv as select 1 as x;
      `);
      const f = await faltas();
      assert.include(f, "prueba.v: es una vista sin security_invoker");
      assert.include(f, "prueba.mv: es una vista materializada");
    });
  });

  it("una clave foránea entre tablas de negocio sin tenant_id", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create table prueba.padre (tenant_id uuid not null, id uuid not null, ${SELLOS}, primary key (tenant_id, id), unique (id));
        create table prueba.hijo (tenant_id uuid not null, id uuid not null, padre_id uuid not null references prueba.padre (id), ${SELLOS}, primary key (tenant_id, id));
        select nucleo.preparar_tabla('prueba.padre', 'negocio');
        select nucleo.preparar_tabla('prueba.hijo', 'negocio');
      `);
      assert.include(
        await faltas(),
        "prueba.hijo: una clave hacia prueba.padre no empieza por tenant_id",
      );
    });
  });

  it("una columna [personal] con estadísticas y una función security definer con otro search_path", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create table prueba.persona (id uuid primary key, correo text);
        comment on column prueba.persona.correo is '[personal] El correo.';
        create function prueba.f() returns int language sql security definer set search_path = public as 'select 1';
      `);
      const f = await faltas();
      assert.include(f, "prueba.persona.correo: es [personal] y guarda estadísticas");
      assert.include(f, "prueba.f: no fija search_path = pg_catalog, pg_temp");
    });
  });

  it("BD-14: una función con dos firmas", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create function prueba.doble(a int) returns int language sql set search_path = pg_catalog, pg_temp as 'select a';
        create function prueba.doble(a int, b int) returns int language sql set search_path = pg_catalog, pg_temp as 'select a + b';
      `);
      assert.include(
        await faltas(),
        "prueba.doble (2 firmas): tiene más de una firma; la anterior se elimina en la misma migración",
      );
    });
  });

  it("la aplicación sigue sin poder preparar ni repetir la regla del dinero", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.strictEqual(
        await codigoDeError(db, "select nucleo.poner_moneda('nucleo.moneda')"),
        "42501",
      );
    });
  });
});

describe("BD-14: el verificador revisa los roles de puertas", () => {
  it("BD-14: una puerta cuyo dueño no es el rol de puertas de su esquema se señala, también si es el de otra área", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create function empleo.sin_dueno() returns int language sql security definer set search_path = pg_catalog, pg_temp as 'select 1';
        comment on function empleo.sin_dueno() is 'x';
        revoke execute on function empleo.sin_dueno() from public;
        create function empleo.de_otra_area() returns int language sql security definer set search_path = pg_catalog, pg_temp as 'select 1';
        comment on function empleo.de_otra_area() is 'x';
        revoke execute on function empleo.de_otra_area() from public;
        alter function empleo.de_otra_area() owner to coddvisor_puertas_identidad;
        create function control.sin_area() returns int language sql security definer set search_path = pg_catalog, pg_temp as 'select 1';
        comment on function control.sin_area() is 'x';
        revoke execute on function control.sin_area() from public;
      `);
      const f = await faltas();
      assert.include(
        f,
        "empleo.sin_dueno: es una puerta y su dueño, postgres, no es coddvisor_puertas_empleo, el rol de puertas de su esquema; se prepara con nucleo.preparar_puerta",
      );
      assert.include(
        f,
        "empleo.de_otra_area: es una puerta y su dueño, coddvisor_puertas_identidad, no es coddvisor_puertas_empleo",
      );
      assert.include(f, "control.sin_area: es una puerta en un esquema sin rol de puertas");
    });
  });

  it("BD-14: un rol de puertas que entra, se salta la seguridad por fila, crea roles, es dueño de una tabla, crea en un esquema o recibe otro rol se señala", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        alter role coddvisor_puertas_empleo login bypassrls createrole;
        create role prueba_otro nologin;
        grant prueba_otro to coddvisor_puertas_empleo;
        create schema prueba;
        comment on schema prueba is 'x';
        create table prueba.t (id uuid primary key);
        alter table prueba.t owner to coddvisor_puertas_nucleo;
        grant create on schema empleo to coddvisor_puertas_identidad;
      `);
      const f = await faltas();
      assert.include(f, "coddvisor_puertas_empleo: es un rol de puertas con permisos de más");
      assert.include(
        f,
        "coddvisor_puertas_empleo recibe el rol prueba_otro: un rol de puertas no hereda ni toma el rol de nadie",
      );
      assert.include(
        f,
        "coddvisor_puertas_nucleo es dueño de prueba.t: un rol de puertas no es dueño de tablas ni de esquemas",
      );
      assert.include(
        f,
        "coddvisor_puertas_identidad puede crear en empleo: un rol de puertas no crea objetos",
      );
    });
  });

  it("BD-14: quien no migra y llega a un rol de puertas (lo hereda, lo toma o lo administra) se señala", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        grant coddvisor_puertas_empleo to coddvisor_app;
        create role prueba_servidor login;
        grant coddvisor_app to prueba_servidor;
        grant coddvisor_puertas_nucleo to prueba_servidor;
        create role prueba_plataforma nologin;
        grant coddvisor_puertas_identidad to prueba_plataforma with admin true, inherit false, set false;
      `);
      const f = await faltas();
      const regla =
        "solo quien migra recibe un rol de puertas: quien lo hereda, lo toma o lo administra actúa como dueño de sus puertas";
      // La aplicación, y con qué entra el servidor por ella o directo.
      assert.include(f, `coddvisor_app llega a coddvisor_puertas_empleo: ${regla}`);
      assert.include(f, `prueba_servidor llega a coddvisor_puertas_empleo: ${regla}`);
      assert.include(f, `prueba_servidor llega a coddvisor_puertas_nucleo: ${regla}`);
      // Un rol de cualquier nombre (los de la plataforma), aunque solo lo
      // administre: quien lo administra se lo da a sí mismo.
      assert.include(f, `prueba_plataforma llega a coddvisor_puertas_identidad: ${regla}`);
    });
  });

  it("BD-14: un rol de puertas con un permiso fuera de leer, agregar y cambiar, o que cambia lo que solo se anexa, se señala", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        grant delete on empleo.aviso to coddvisor_puertas_empleo;
        grant truncate on control.sesion to coddvisor_puertas_identidad;
        grant references (id) on nucleo.tenant to coddvisor_puertas_nucleo;
        grant trigger on empleo.mensaje to coddvisor_puertas_empleo;
        grant maintain on empleo.aviso to coddvisor_puertas_empleo;
        grant update on empleo.aviso_version to coddvisor_puertas_empleo;
        grant update on control.olvido to coddvisor_puertas_empleo;
      `);
      const f = await faltas();
      const regla =
        "un rol de puertas sobre una tabla solo lee, agrega y cambia, y lo que solo se anexa no lo cambia";
      for (const linea of [
        "empleo.aviso: coddvisor_puertas_empleo tiene DELETE",
        "control.sesion: coddvisor_puertas_identidad tiene TRUNCATE",
        "nucleo.tenant.id: coddvisor_puertas_nucleo tiene REFERENCES",
        "empleo.mensaje: coddvisor_puertas_empleo tiene TRIGGER",
        // MAINTAIN (PostgreSQL 17) deja trabar la tabla entera.
        "empleo.aviso: coddvisor_puertas_empleo tiene MAINTAIN",
        "empleo.aviso_version: coddvisor_puertas_empleo tiene UPDATE en una tabla que solo se anexa",
        // Una tabla de control que solo se anexa, aunque no sea de clase libro.
        "control.olvido: coddvisor_puertas_empleo tiene UPDATE en una tabla que solo se anexa",
      ])
        assert.include(f, `${linea}: ${regla}`);
      // control.postulacion_vista se cambia a propósito: su disparador lleva condición.
      assert.notInclude(
        f,
        `control.postulacion_vista: coddvisor_puertas_empleo tiene UPDATE en una tabla que solo se anexa: ${regla}`,
      );
    });
  });
});

describe("BD-14: el verificador revisa la puerta del negocio (R11 de Talento)", () => {
  it("BD-14: una cuarta apertura sin negocio y un nombre de la lista que ya no abre se señalan", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create function empleo.cuarta_sin_negocio() returns void language plpgsql security definer
        set search_path = pg_catalog, pg_temp as $$
        begin
          perform nucleo.abrir_puerta_sin_negocio('empleo.cuarta_sin_negocio');
          perform nucleo.cerrar_puerta();
        end $$;
        comment on function empleo.cuarta_sin_negocio() is 'x';
        select nucleo.preparar_puerta('empleo.cuarta_sin_negocio()');
        create function empleo.quinta_sin_esquema() returns void language plpgsql
        set search_path = nucleo as $$
        begin
          perform abrir_puerta_sin_negocio('empleo.quinta_sin_esquema');
          perform cerrar_puerta();
        end $$;
        comment on function empleo.quinta_sin_esquema() is 'x';
        revoke execute on function empleo.quinta_sin_esquema() from public;
      `);
      const def = (
        await db.query<{ d: string }>(
          "select pg_get_functiondef('empleo.olvidar_persona_de(uuid, boolean)'::regprocedure) as d",
        )
      ).rows[0]?.d as string;
      const abre = "nucleo.abrir_puerta_sin_negocio('empleo.olvidar_persona')";
      assert.include(def, abre);
      await db.exec(def.replace(abre, "nucleo.abrir_puerta('empleo.olvidar_persona')"));
      const f = await faltas();
      assert.include(
        f,
        "empleo.cuarta_sin_negocio: abre la puerta sin negocio y no está en APERTURAS_SIN_NEGOCIO del verificador; una puerta del negocio abre con nucleo.abrir_puerta",
      );
      assert.include(
        f,
        "empleo.quinta_sin_esquema: abre la puerta sin negocio y no está en APERTURAS_SIN_NEGOCIO",
      );
      assert.include(
        f,
        "empleo.olvidar_persona_de: está en APERTURAS_SIN_NEGOCIO del verificador y ya no abre la puerta sin negocio; se quita de la lista",
      );
      assert.notInclude(f, "empleo.retirar_postulacion: está en APERTURAS_SIN_NEGOCIO");
    });
  });

  it("BD-14: una política de la puerta del negocio para otra orden o con otro texto, una para todo, otro nombre de política y una aislamiento cambiada se señalan", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        drop policy puerta_del_negocio_lee on empleo.mensaje;
        create policy puerta_del_negocio_lee on empleo.mensaje for all to coddvisor_puertas_empleo
          using (negocio_id = (select nucleo.negocio_de_la_puerta()))
          with check (negocio_id = (select nucleo.negocio_de_la_puerta()));
        alter policy puerta_del_negocio_cambia on empleo.entrevista
          using (negocio_id = (select nucleo.negocio_de_la_puerta()) or (select nucleo.puerta_sin_negocio()));
        create policy puerta_del_negocio on empleo.postulacion for all to coddvisor_puertas_empleo
          using (negocio_id = (select nucleo.negocio_de_la_puerta()))
          with check (negocio_id = (select nucleo.negocio_de_la_puerta()));
        create policy otra_puerta on empleo.celular_visto for select to coddvisor_puertas_empleo using (true);
        alter policy aislamiento on empleo.silencio using (cuenta_id = (select nucleo.cuenta_actual()));
        drop policy puerta_sin_negocio on empleo.bloqueo;
      `);
      const f = await faltas();
      for (const linea of [
        "empleo.mensaje (puerta_del_negocio_lee): no es una política de la puerta del negocio de la clase persona",
        "empleo.entrevista (puerta_del_negocio_cambia): no es una política de la puerta del negocio de la clase persona",
        "empleo.postulacion (puerta_del_negocio): no es una política de la puerta del negocio de la clase persona",
        "empleo.postulacion: tiene políticas de más (puerta_del_negocio)",
        "empleo.celular_visto: tiene políticas de más (otra_puerta)",
        "empleo.silencio: no tiene la seguridad por fila forzada con la política de la clase persona",
        "empleo.bloqueo: no tiene la política puerta_sin_negocio de la clase persona",
      ])
        assert.include(f, linea);
      // Las que no se tocaron, sin faltas.
      assert.notInclude(f, "empleo.postulacion_evento");
    });
  });
});

describe("BD-08: el verificador lee el nombre de cada columna", () => {
  it("BD-08: un sí o no sin su prefijo, una fecha sin fecha_ y un instante que no termina en _en ni abre o cierra un periodo son faltas", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create domain prueba.dia as date;
        create table prueba.nombres (
          id uuid primary key,
          activo boolean, es_activo boolean, requiere_firma boolean,
          dia date, fecha_cierre date, vigente_desde date, vigente_hasta date, otro_dia prueba.dia,
          cerrado timestamptz, cerrado_en timestamptz, abierto_desde timestamptz, abierto_hasta timestamptz,
          cuenta uuid, cuenta_id uuid, aprobado_por uuid,
          lado_id text, cancelada_por text
        );
      `);
      const f = (await faltas())
        .split("\n")
        .filter((l) => l.startsWith("prueba.nombres.") && l.endsWith("(BD-08)"));
      assert.deepEqual(f, [
        "prueba.nombres.activo (un sí o no empieza con es_, esta_, tiene_, permite_, requiere_, usa_ o incluye_): no dice qué guarda (BD-08)",
        "prueba.nombres.cancelada_por (lo que termina en _id o _por es un uuid): no dice qué guarda (BD-08)",
        "prueba.nombres.cerrado (un instante termina en _en, _desde o _hasta): no dice qué guarda (BD-08)",
        "prueba.nombres.cuenta (un uuid es id o termina en _id o _por): no dice qué guarda (BD-08)",
        "prueba.nombres.dia (una fecha empieza con fecha_ o termina en _desde o _hasta): no dice qué guarda (BD-08)",
        "prueba.nombres.lado_id (lo que termina en _id o _por es un uuid): no dice qué guarda (BD-08)",
        "prueba.nombres.otro_dia (una fecha empieza con fecha_ o termina en _desde o _hasta): no dice qué guarda (BD-08)",
      ]);
    });
  });

  it("BD-08: ninguna columna de la base deja de decir qué guarda", async () => {
    const f = (await faltas()).split("\n").filter((l) => l.endsWith("(BD-08)"));
    assert.deepEqual(f, []);
  });
});
