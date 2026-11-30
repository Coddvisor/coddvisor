// El préstamo de roles de la restauración (restaurar.mjs), en un Postgres en
// memoria (PGlite). En Supabase postgres no es superusuario: crea los roles de
// Coddvisor al restaurar roles.sql, pero no puede dejarlos como dueños de sus
// funciones hasta que se los presta con «set». Al terminar los devuelve, y queda
// como antes: sin poder volverse ninguno (lo revisa el ensayo de las migraciones,
// herramientas/migrador/permisos-en-supabase.sql).

import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, test } from 'node:test';
import { consultaDeLaEstructura, estructuraDe, estructurasQueNoCoinciden, separarLosDuenos } from '../copia.mjs';
import { APAGAR_LOS_PERMISOS_POR_DEFECTO, DEVOLVER_LOS_ROLES, PRESTAR_LOS_ROLES, prestarLaCreacion } from '../restaurar.mjs';

let db;

async function membresias() {
  const { rows } = await db.query(`
    select g.rolname as rol, bool_or(m.admin_option) as administra, bool_or(m.set_option) as se_vuelve
    from pg_auth_members m
    join pg_roles g on g.oid = m.roleid
    join pg_roles u on u.oid = m.member
    where u.rolname = 'migra'
    group by g.rolname
    order by g.rolname`);
  return Object.fromEntries(rows.map((r) => [r.rol, { administra: r.administra, seVuelve: r.se_vuelve }]));
}

beforeEach(async () => {
  db = new PGlite();
  // Como postgres en Supabase: crea roles, no es superusuario.
  await db.exec(`
    create role migra createrole;
    create schema prueba authorization migra;
    set role migra;
    create role r_uno nologin;
    create role r_dos nologin;
    create role r_ya_prestado nologin;
    grant r_ya_prestado to migra with set true, inherit false;
    -- r_dos ya puede crear en el esquema: la copia se lo dio y se queda.
    grant create on schema prueba to r_dos;
    create function prueba.f() returns integer language sql as 'select 1';
    create function prueba.g() returns integer language sql as 'select 2';`);
});

describe('prestar y devolver los roles al restaurar', () => {
  test('sin prestarlos, postgres no puede dejar un rol como dueño', async () => {
    await assert.rejects(db.exec('alter function prueba.f() owner to r_uno'), /must be able to SET ROLE|permission denied/);
  });

  test('se presta los roles y el permiso de crear, deja dueños, los devuelve y queda como antes', async () => {
    const antes = await membresias();
    await db.exec('begin');
    await db.exec(PRESTAR_LOS_ROLES);
    assert.equal((await membresias()).r_uno.seVuelve, true);
    await db.exec(prestarLaCreacion(['r_uno', 'r_dos'], ['prueba']));
    await db.exec('alter function prueba.f() owner to r_uno; alter function prueba.g() owner to r_dos;');
    await db.exec(DEVOLVER_LOS_ROLES);
    await db.exec('commit');
    assert.deepEqual(await membresias(), antes);
    assert.equal(antes.r_uno.seVuelve, false);
    const { rows } = await db.query(`select proname, proowner::regrole::text as dueno from pg_proc where proname in ('f', 'g') order by 1`);
    assert.deepEqual(rows.map((r) => r.dueno), ['r_uno', 'r_dos']);
    const crear = await db.query(`select has_schema_privilege('r_uno', 'prueba', 'CREATE') as uno, has_schema_privilege('r_dos', 'prueba', 'CREATE') as dos`);
    assert.deepEqual(crear.rows[0], { uno: false, dos: true });
  });

  test('sin el permiso de crear en el esquema, ni con el rol prestado se puede dejar dueño', async () => {
    await db.exec('begin');
    await db.exec(PRESTAR_LOS_ROLES);
    await assert.rejects(db.exec('alter function prueba.f() owner to r_uno'), /permission denied for schema/);
    await db.exec('rollback');
  });

  test('no devuelve uno que ya tenía prestado de antes', async () => {
    await db.exec('begin');
    await db.exec(PRESTAR_LOS_ROLES);
    await db.exec(DEVOLVER_LOS_ROLES);
    await db.exec('commit');
    assert.equal((await membresias()).r_ya_prestado.seVuelve, true);
  });

  test('si la restauración falla, nada queda prestado', async () => {
    await db.exec('begin');
    await db.exec(PRESTAR_LOS_ROLES);
    await db.exec('rollback');
    const despues = await membresias();
    assert.equal(despues.r_uno.seVuelve, false);
    assert.equal(despues.r_dos.seVuelve, false);
  });

  // Los roles son de todo el servidor, y cada prueba arma los suyos: aquí se
  // compara lo de la base.
  const sinRoles = (e) => Object.fromEntries(Object.entries(e).filter(([k]) => !k.startsWith('rol ') && !k.startsWith('miembro ')));

  // Un trozo con la forma de esquema.sql: pg_dump cambia el dueño enseguida y
  // después pone el permiso y el comentario, que solo puede poner el dueño.
  const COMO_PG_DUMP = [
    'CREATE SCHEMA IF NOT EXISTS "copiada";',
    'CREATE OR REPLACE FUNCTION "copiada"."puerta"() RETURNS integer',
    '    LANGUAGE "sql" SECURITY DEFINER',
    '    AS $$ select 1 $$;',
    'ALTER FUNCTION "copiada"."puerta"() OWNER TO "r_uno";',
    'REVOKE ALL ON FUNCTION "copiada"."puerta"() FROM PUBLIC;',
    'GRANT ALL ON FUNCTION "copiada"."puerta"() TO "r_dos";',
    'COMMENT ON FUNCTION "copiada"."puerta"() IS \'La puerta.\';',
  ].join('\n');

  async function laBaseCopiada() {
    // Como quedó en la base real: hecha por las migraciones, que crean como
    // postgres, se prestan el rol y el permiso de crear, y los devuelven.
    const original = new PGlite();
    await original.exec(`create role migra createrole; grant create on database postgres to migra; set role migra;
      create role r_uno nologin; create role r_dos nologin;
      grant r_uno to migra with set true, inherit false;
      create schema copiada;
      create function copiada.puerta() returns integer language sql security definer as $$ select 1 $$;
      revoke all on function copiada.puerta() from public;
      grant all on function copiada.puerta() to r_dos;
      comment on function copiada.puerta() is 'La puerta.';
      grant create on schema copiada to r_uno;
      alter function copiada.puerta() owner to r_uno;
      revoke create on schema copiada from r_uno;
      revoke r_uno from migra;`);
    const { rows } = await original.query(consultaDeLaEstructura(['copiada']), [], { rowMode: 'array' });
    await original.close();
    return sinRoles(estructuraDe(rows));
  }

  async function restaurada() {
    const { rows } = await db.query(consultaDeLaEstructura(['copiada']), [], { rowMode: 'array' });
    return sinRoles(estructuraDe(rows));
  }

  test('con los dueños al final, el permiso y el comentario quedan como en la base copiada', async () => {
    const { resto, duenos, roles } = separarLosDuenos(COMO_PG_DUMP);
    assert.equal(duenos, 'ALTER FUNCTION "copiada"."puerta"() OWNER TO "r_uno";\n');
    assert.deepEqual(roles, ['r_uno']);
    await db.exec('reset role; grant create on database postgres to migra; set role migra;');
    await db.exec('begin');
    await db.exec(PRESTAR_LOS_ROLES);
    await db.exec(resto);
    await db.exec(prestarLaCreacion(roles, ['copiada']));
    await db.exec(duenos);
    await db.exec(DEVOLVER_LOS_ROLES);
    await db.exec('commit');
    assert.deepEqual(estructurasQueNoCoinciden(await laBaseCopiada(), await restaurada()), []);
    const { rows } = await db.query(`select obj_description('copiada.puerta()'::regprocedure, 'pg_proc') as comentario`);
    assert.equal(rows[0].comentario, 'La puerta.');
  });

  test('sin apartarlos, el permiso no se pone y Postgres no da error: por eso se compara la forma', async () => {
    await db.exec('reset role; grant create on database postgres to migra; set role migra;');
    await db.exec('begin');
    await db.exec(PRESTAR_LOS_ROLES);
    await db.exec('create schema copiada;');
    await db.exec(prestarLaCreacion(['r_uno'], ['copiada']));
    // El cuerpo como pg_dump, sin el comentario (sin ser dueño, ese sí da error).
    await db.exec(COMO_PG_DUMP.split('\n').filter((l) => !l.startsWith('COMMENT') && !l.startsWith('CREATE SCHEMA')).join('\n'));
    await db.exec(DEVOLVER_LOS_ROLES);
    await db.exec('commit');
    assert.deepEqual(estructurasQueNoCoinciden(await laBaseCopiada(), await restaurada()), ['funcion copiada.puerta()']);
  });
  // Como en un proyecto de Supabase: lo que postgres crea en public queda abierto
  // a anon por defecto. La base copiada se lo había cerrado a una función.
  test('mientras restaura, los permisos por defecto del proyecto nuevo no abren lo que la base cerró', async () => {
    await db.exec(`reset role;
      create role anon_de_prueba nologin;
      set role migra;
      alter default privileges for role migra in schema prueba grant execute on functions to anon_de_prueba;
      alter default privileges for role migra revoke execute on functions from public;`);
    const porDefecto = async () => (await db.query(`select count(*)::int as n from pg_default_acl where defaclrole = 'migra'::regrole`)).rows[0].n;
    assert.equal(await porDefecto(), 2);
    await db.exec('begin');
    await db.exec(APAGAR_LOS_PERMISOS_POR_DEFECTO);
    assert.equal(await porDefecto(), 0);
    // Lo que escribe esquema.sql: la función, sus permisos contra los de fábrica
    // y, al final, los permisos por defecto de la base copiada.
    await db.exec(`create function prueba.cerrada() returns integer language sql as 'select 3';
      revoke all on function prueba.cerrada() from public;
      alter default privileges for role migra in schema prueba grant execute on functions to anon_de_prueba;
      alter default privileges for role migra revoke execute on functions from public;`);
    await db.exec('commit');
    const { rows } = await db.query(`select has_function_privilege('anon_de_prueba', 'prueba.cerrada()', 'execute') as anon`);
    assert.equal(rows[0].anon, false);
    assert.equal(await porDefecto(), 2);
  });
  test('sin apagarlos, la función que la base había cerrado queda abierta a anon', async () => {
    await db.exec(`reset role;
      create role anon_de_prueba nologin;
      set role migra;
      alter default privileges for role migra in schema prueba grant execute on functions to anon_de_prueba;
      create function prueba.cerrada() returns integer language sql as 'select 3';
      revoke all on function prueba.cerrada() from public;`);
    const { rows } = await db.query(`select has_function_privilege('anon_de_prueba', 'prueba.cerrada()', 'execute') as anon`);
    assert.equal(rows[0].anon, true);
  });
  // Como portero.contexto: su dueño le da permiso a postgres mismo. Al cambiar el
  // dueño al final, Postgres pasaría ese permiso al dueño nuevo y se perdería.
  test('el permiso que el dueño le da a quien restaura sobrevive al cambio de dueño', async () => {
    const original = new PGlite();
    await original.exec(`create role migra createrole; grant create on database postgres to migra; set role migra;
      create role r_uno nologin;
      grant r_uno to migra with set true, inherit false;
      create schema copiada;
      grant usage, create on schema copiada to r_uno;
      create function copiada.contexto() returns integer language sql as $$ select 1 $$;
      alter function copiada.contexto() owner to r_uno;
      set role r_uno;
      revoke all on function copiada.contexto() from public;
      grant execute on function copiada.contexto() to migra;
      set role migra;
      revoke create on schema copiada from r_uno;
      revoke r_uno from migra;`);
    const { rows: deLaBase } = await original.query(consultaDeLaEstructura(['copiada']), [], { rowMode: 'array' });
    await original.close();

    const comoPgDump = [
      'CREATE SCHEMA IF NOT EXISTS "copiada";',
      'CREATE OR REPLACE FUNCTION "copiada"."contexto"() RETURNS integer',
      '    LANGUAGE "sql"',
      '    AS $$ select 1 $$;',
      'ALTER FUNCTION "copiada"."contexto"() OWNER TO "r_uno";',
      'REVOKE ALL ON FUNCTION "copiada"."contexto"() FROM PUBLIC;',
      'GRANT ALL ON FUNCTION "copiada"."contexto"() TO "migra";',
      'GRANT USAGE ON SCHEMA "copiada" TO "r_uno";',
    ].join('\n');
    const { resto, duenos, permisos, roles } = separarLosDuenos(comoPgDump, 'migra');
    assert.equal(permisos, 'SET ROLE "r_uno";\nREVOKE ALL ON FUNCTION "copiada"."contexto"() FROM PUBLIC;\nGRANT ALL ON FUNCTION "copiada"."contexto"() TO "migra";\nRESET ROLE;\n');
    await db.exec('reset role; grant create on database postgres to migra; set role migra;');
    await db.exec('begin');
    await db.exec(PRESTAR_LOS_ROLES);
    await db.exec(resto);
    await db.exec(prestarLaCreacion(roles, ['copiada']));
    await db.exec(duenos);
    await db.exec(permisos);
    await db.exec(DEVOLVER_LOS_ROLES);
    await db.exec('commit');
    const { rows: restaurada } = await db.query(consultaDeLaEstructura(['copiada']), [], { rowMode: 'array' });
    assert.deepEqual(estructurasQueNoCoinciden(sinRoles(estructuraDe(deLaBase)), sinRoles(estructuraDe(restaurada))), []);
    const { rows } = await db.query(`select has_function_privilege('migra', 'copiada.contexto()', 'execute') as puede`);
    assert.equal(rows[0].puede, true);
  });
});

