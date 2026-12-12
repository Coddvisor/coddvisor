// Prueba la regla BD-15: cómo se nombran, se sellan y se cuidan las migraciones.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { huella, leerCandado, leerMigraciones, leerTextoDelCandado, revisarArchivos, textoDelCandado } from '../verificador/migraciones.mjs';

const migracion = (nombre, contenido = 'create table nucleo.algo (id uuid);') =>
  ({ nombre, contenido, huella: huella(contenido) });
const sellar = (...migraciones) => Object.fromEntries(migraciones.map((m) => [m.nombre, m.huella]));
const detalles = (violaciones) => violaciones.map((v) => v.detalle).join('\n');

describe('archivos de migración', () => {
  test('las migraciones reales están selladas y en orden', async () => {
    assert.deepEqual(revisarArchivos(await leerMigraciones(), await leerCandado()), []);
  });

  test('acepta una migración bien nombrada y sellada', () => {
    const m = migracion('20270102030405_agrega_algo.sql');
    assert.deepEqual(revisarArchivos([m], sellar(m)), []);
  });

  test('rechaza un nombre sin fecha', () => {
    const m = migracion('agrega_algo.sql');
    assert.match(detalles(revisarArchivos([m], sellar(m))), /AAAAMMDDHHMMSS/);
  });

  test('rechaza una fecha que no existe', () => {
    const m = migracion('20270230000000_agrega_algo.sql');
    assert.match(detalles(revisarArchivos([m], sellar(m))), /no existen/);
  });

  test('rechaza dos migraciones con la misma fecha y hora', () => {
    const a = migracion('20270102030405_una.sql');
    const b = migracion('20270102030405_otra.sql');
    assert.match(detalles(revisarArchivos([b, a].sort((x, y) => x.nombre.localeCompare(y.nombre)), sellar(a, b))), /misma fecha y hora/);
  });

  test('rechaza una migración que cambió después de sellarse', () => {
    const original = migracion('20270102030405_agrega_algo.sql');
    const editada = migracion(original.nombre, 'create table nucleo.otra_cosa (id uuid);');
    assert.match(detalles(revisarArchivos([editada], sellar(original))), /cambió después de sellarse/);
  });

  test('rechaza una migración sin sellar', () => {
    assert.match(detalles(revisarArchivos([migracion('20270102030405_agrega_algo.sql')], {})), /No está en el candado/);
  });

  test('rechaza que se borre una migración sellada', () => {
    const m = migracion('20270102030405_agrega_algo.sql');
    assert.match(detalles(revisarArchivos([], sellar(m))), /no se borra/);
  });

  test('rechaza un candado que no está escrito como lo escribe npm run candado', () => {
    const a = migracion('20270102030405_primera.sql');
    const b = migracion('20270102030406_segunda.sql');
    const candado = { ...sellar(a), ...sellar(b) };
    assert.deepEqual(revisarArchivos([a, b], candado, textoDelCandado(candado)), []);
    const desordenado = `${JSON.stringify({ [b.nombre]: b.huella, [a.nombre]: a.huella }, null, 2)}\n`;
    assert.match(detalles(revisarArchivos([a, b], candado, desordenado)), /npm run candado/);
    assert.match(detalles(revisarArchivos([a, b], candado, JSON.stringify(candado))), /npm run candado/, 'en una sola línea');
    assert.deepEqual(revisarArchivos([a, b], candado), [], 'sin el texto no se compara');
  });

  test('el candado de hoy está escrito como lo escribe npm run candado', async () => {
    assert.equal(await leerTextoDelCandado(), textoDelCandado(await leerCandado()));
  });

  test('rechaza una migración nueva con fecha anterior a una ya sellada', () => {
    const sellada = migracion('20270102030405_primera.sql');
    const nueva = migracion('20260101000000_tardia.sql');
    assert.match(detalles(revisarArchivos([nueva, sellada], sellar(sellada))), /van al final/);
  });

  for (const [caso, sql] of [
    ['borra una tabla', 'drop table nucleo.algo;'],
    ['quita una columna', 'alter table nucleo.algo drop column nombre;'],
    ['renombra una columna', 'alter table nucleo.algo rename column nombre to titulo;'],
    ['cambia el tipo de una columna', 'alter table nucleo.algo alter column nombre type integer;'],
    ['vacía una tabla', 'truncate nucleo.algo;'],
    ['borra filas', "delete from nucleo.algo where nombre = 'x';"],
    ['apaga la seguridad por fila', 'alter table nucleo.algo disable row level security;'],
    ['cambia la clase de una tabla registrada', "update nucleo.tabla_registrada set clase = 'negocio' where tabla = 'membresia';"],
    ['cambia la clase de una tabla registrada con comillas', `update only "nucleo"."tabla_registrada" set clase = 'negocio';`],
    ['cambia la clase de una tabla registrada al insertar', "insert into nucleo.tabla_registrada (esquema, tabla, clase) values ('identidad', 'membresia', 'negocio') on conflict (esquema, tabla) do update set clase = excluded.clase;"],
    ['apaga los disparadores de la sesión', 'set session_replication_role = replica;'],
  ]) {
    test(`rechaza una migración que ${caso} sin declararlo`, () => {
      const m = migracion('20270102030405_cambio.sql', sql);
      assert.match(detalles(revisarArchivos([m], sellar(m))), /solo agregan/);
    });
  }

  test('acepta quitar algo cuando la migración se declara de contracción', () => {
    const m = migracion('20270102030405_quita_columna_vieja.sql',
      '-- contraer: la columna nombre_viejo ya no la lee ningún programa\nalter table nucleo.algo drop column nombre_viejo;');
    assert.deepEqual(revisarArchivos([m], sellar(m)), []);
  });

  test('rechaza reemplazar el cuerpo de una función sin declararlo', () => {
    const m = migracion('20270102030405_cambio.sql',
      "create or replace function nucleo.tenant_actual() returns uuid language sql as $ select null::uuid $;");
    assert.match(detalles(revisarArchivos([m], sellar(m))), /CREATE OR REPLACE/);
  });

  test('acepta reemplazar el cuerpo de una función cuando la migración lo declara', () => {
    const m = migracion('20270102030405_cambio.sql',
      "-- reemplaza: nucleo.algo() ahora redondea hacia abajo\ncreate or replace function nucleo.algo() returns integer language sql as $ select 1 $;");
    assert.deepEqual(revisarArchivos([m], sellar(m)), []);
  });

  test('acepta borrar de una tabla temporal de la transacción: no son datos', () => {
    const m = migracion('20270102030405_contexto.sql',
      'create function portero.f() returns void language plpgsql as $ begin\n  delete from pg_temp.contexto_activo c where c.tenant_id = null;\nend $;');
    assert.deepEqual(revisarArchivos([m], sellar(m)), []);
    const otra = migracion('20270102030405_contexto.sql', 'delete from pg_temporal.algo;');
    assert.match(detalles(revisarArchivos([otra], sellar(otra))), /solo agregan/);
  });

  // Olvidar a las personas (la ley pide suprimir sus datos personales) no es
  // contraer el esquema: la migración que lo declara puede vaciar una columna,
  // apagar un momento el candado de un libro y borrar huellas vencidas o las
  // cuentas del proveedor, y nada más (BD-15, cambio del 11-dic-2026).
  const OLVIDO = '-- olvidar: las cuentas de la entrada vieja no pasan al sistema nuevo\n';

  test('acepta lo que hace una migración de olvido', () => {
    const m = migracion('20270102030405_olvidar.sql', `${OLVIDO}
alter table control.cuenta alter column correo drop not null;
alter table configuracion.detalle_del_rubro alter texto drop not null;
alter table configuracion.detalle_del_rubro disable trigger inmutable;
update configuracion.detalle_del_rubro set texto = null;
alter table configuracion.detalle_del_rubro enable trigger inmutable;
delete from control.cupo_usado c where c.ventana_empieza_en < now();
delete from only control.alta_permitida where vence_en <= now();
do $$
begin
  if to_regclass('auth.users') is not null then
    delete from auth.audit_log_entries;
    delete from auth.users;
  end if;
end
$$;`);
    assert.deepEqual(revisarArchivos([m], sellar(m)), []);
  });

  for (const [caso, sql] of [
    ['borra filas de una tabla que no es de huellas', "delete from control.cuenta where correo is null;"],
    ['borra filas de un libro', 'delete from configuracion.detalle_del_rubro;'],
    ['borra todas las huellas, también las que corren', 'delete from control.cupo_usado;'],
    ['borra de una tabla del proveedor que no es de cuentas', 'delete from auth.schema_migrations;'],
    ['esconde un borrado detrás de uno permitido', 'delete from control.cupo_usado where ventana_empieza_en < now();delete from control.cuenta;'],
    ['esconde un borrado dentro de uno permitido', 'delete from control.cupo_usado where clave_huella in (select 1 from (delete from control.cuenta returning 1) x);'],
    ['quita el not null de una columna que no es de las que se vacían', 'alter table nucleo.empresa alter column moneda_funcional_codigo drop not null;'],
    ['apaga el candado del registro de clases', "alter table nucleo.tabla_registrada disable trigger inmutable;\nupdate nucleo.tabla_registrada set clase = 'negocio' where tabla = 'membresia';\nalter table nucleo.tabla_registrada enable trigger inmutable;"],
    ['apaga el candado del registro de migraciones', "alter table control.migracion_aplicada disable trigger inmutable;\nalter table control.migracion_aplicada enable trigger inmutable;"],
    ['apaga el candado de un libro que no se vacía', "alter table configuracion.rubro_elegido disable trigger inmutable;\nupdate configuracion.rubro_elegido set rubro_codigo = 'bodega';\nalter table configuracion.rubro_elegido enable trigger inmutable;"],
    ['borra una tabla', 'drop table control.cupo_usado;'],
    ['quita una columna', 'alter table control.cuenta drop column correo;'],
    ['quita una regla', 'alter table control.cuenta drop constraint cuenta_correo_check;'],
    ['vacía una tabla', 'truncate control.cupo_usado;'],
    ['apaga la seguridad por fila', 'alter table nucleo.tenant disable row level security;'],
    ['apaga otro disparador', 'alter table control.cuenta disable trigger revisar_cambio;\nalter table control.cuenta enable trigger revisar_cambio;'],
    ['apaga todos los disparadores', 'alter table configuracion.detalle_del_rubro disable trigger all;\nalter table configuracion.detalle_del_rubro enable trigger all;'],
    ['apaga los disparadores de la sesión', 'set session_replication_role = replica;'],
  ]) {
    test(`rechaza una migración de olvido que ${caso}`, () => {
      const m = migracion('20270102030405_olvidar.sql', `${OLVIDO}${sql}`);
      assert.match(detalles(revisarArchivos([m], sellar(m))), /migración de olvido solo agrega/);
    });
  }

  test('la marca de olvido va al empezar el archivo', () => {
    const m = migracion('20270102030405_olvidar.sql', 'delete from control.cupo_usado where ventana_empieza_en < now();\n-- olvidar: al final no vale\n');
    assert.match(detalles(revisarArchivos([m], sellar(m))), /solo agregan/);
  });

  test('rechaza una migración de olvido que apaga el candado de un libro y no lo vuelve a encender', () => {
    const sinEncender = migracion('20270102030405_olvidar.sql',
      `${OLVIDO}alter table configuracion.detalle_del_rubro disable trigger inmutable;\nupdate configuracion.detalle_del_rubro set texto = null;`);
    assert.match(detalles(revisarArchivos([sinEncender], sellar(sinEncender))), /vuelve a encender/);
    const otroLibro = migracion('20270102030405_olvidar.sql',
      `${OLVIDO}alter table configuracion.detalle_del_rubro disable trigger inmutable;\nalter table configuracion.rubro_elegido enable trigger inmutable;`);
    assert.match(detalles(revisarArchivos([otroLibro], sellar(otroLibro))), /vuelve a encender/);
    const alReves = migracion('20270102030405_olvidar.sql',
      `${OLVIDO}alter table configuracion.detalle_del_rubro enable trigger inmutable;\nalter table configuracion.detalle_del_rubro disable trigger inmutable;`);
    assert.match(detalles(revisarArchivos([alReves], sellar(alReves))), /vuelve a encender/);
  });

  test('sin la marca, lo que hace una migración de olvido se rechaza', () => {
    for (const sql of [
      'alter table control.cuenta alter column correo drop not null;',
      'delete from control.cupo_usado where ventana_empieza_en < now();',
      'alter table configuracion.detalle_del_rubro disable trigger inmutable;\nalter table configuracion.detalle_del_rubro enable trigger inmutable;',
    ]) {
      const m = migracion('20270102030405_cambio.sql', sql);
      assert.match(detalles(revisarArchivos([m], sellar(m))), /solo agregan/, sql);
    }
  });

  test('no confunde un comentario ni un disparador con una sentencia que borra', () => {
    const m = migracion('20270102030405_disparador.sql',
      '-- aquí no hay ningún drop table\ncreate trigger t before update or delete on nucleo.algo for each row execute function nucleo.f();\ncreate trigger v before truncate on nucleo.algo for each statement execute function nucleo.f();');
    assert.deepEqual(revisarArchivos([m], sellar(m)), []);
  });
});
