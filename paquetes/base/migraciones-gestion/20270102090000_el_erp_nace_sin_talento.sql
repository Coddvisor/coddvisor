-- contraer: la base del ERP nace sin Talento
--
-- La base del ERP (coddvisor-gestion) recibe lo ya despachado, igual que la
-- base pública, y este archivo, el primero de migraciones-gestion/, le retira
-- Talento en seguida: así lo que comparten las dos sale con el mismo texto,
-- sin escribirlo dos veces (plan «Cada migración dice para qué base es», D1;
-- arquitectura/propuestas/bases-por-producto.md, paso 7). Su contrato lo fija
-- paquetes/base/pruebas/retiro-de-talento.test.ts.
--
-- En orden, en la transacción del aplicador:
--   1. La guardia: se niega si hay una cuenta, la llave del portero o un dato
--      de Talento. Solo corre en una base recién nacida. Si por error llegara
--      a la base pública, se detiene aquí sin tocar nada. Traba cada tabla
--      antes de mirarla: una escritura a medias termina antes de que mire, y
--      ninguna nueva entra hasta que la tabla cae.
--   2. El esquema empleo, con todo lo suyo.
--   3. Las 13 tablas de control de Talento.
--   4. Sus 42 filas del registro de tablas (BD-01, D13).
--   5. El rol de las puertas de Talento y sus permisos.
--   6. nucleo.rol_de_puertas, sin empleo (BD-14, D5).
--
-- Se quedan cola, pgmq y coddvisor_trabajos: no son de Talento, y el ERP los
-- necesita para lo que corre de fondo. Las cuentas y los negocios quedan
-- vacíos, como los deja lo despachado; los planes, los roles y los permisos,
-- con sus filas de fábrica, hasta que la ficha (pasos 9 y 12) decida cómo
-- llegan de verdad.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- 1. La guardia.
-- ---------------------------------------------------------------------------
do $$
declare
  v_tabla record;
  v_hay boolean;
begin
  -- Cada tabla se traba en modo share antes de mirarla, hasta el final de la
  -- transacción: espera a una escritura que no confirmó (si confirma con un
  -- dato, la guardia lo ve) y no deja entrar otra entre la mirada y el DROP.
  -- Si la espera pasa del lock_timeout, el retiro también se niega.
  lock table control.cuenta, control.llave_del_portero in share mode;
  if exists (select 1 from control.cuenta) then
    raise exception 'El retiro de Talento solo corre en una base del ERP recién nacida, y esta tiene cuentas (control.cuenta)'
      using errcode = 'CV191';
  end if;
  if exists (select 1 from control.llave_del_portero) then
    raise exception 'El retiro de Talento solo corre en una base del ERP recién nacida, y esta tiene la llave del portero (control.llave_del_portero)'
      using errcode = 'CV191';
  end if;
  -- Un catálogo trae sus filas de fábrica; cualquier otra tabla de Talento
  -- con filas es un dato de alguien.
  for v_tabla in
    select t.esquema, t.tabla
      from nucleo.tabla_registrada t
     where t.clase <> 'catalogo'
       and (t.esquema = 'empleo'
            or (t.esquema = 'control' and t.tabla in (
              'aviso_publicado_de', 'cancelacion_del_negocio', 'direccion_verificada',
              'intento_de_revisar_ruc', 'lectura_del_equipo', 'olvido', 'postulacion_vista',
              'reporte_contado_de_cuenta', 'reporte_de_aviso', 'reportes_del_dia',
              'revision_del_equipo', 'verificacion_negocio', 'visita_por_hora')))
     order by t.esquema, t.tabla
  loop
    execute pg_catalog.format('lock table %I.%I in share mode', v_tabla.esquema, v_tabla.tabla);
    execute pg_catalog.format('select exists (select 1 from %I.%I)', v_tabla.esquema, v_tabla.tabla)
      into v_hay;
    if v_hay then
      raise exception 'El retiro de Talento solo corre en una base del ERP recién nacida, y %.% tiene filas',
        v_tabla.esquema, v_tabla.tabla
        using errcode = 'CV191';
    end if;
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- 2. El esquema empleo, con sus tablas, sus funciones y sus tipos. Quien migra
-- es su dueño: lo retira entero, también las puertas que son del rol de
-- Talento. Ninguna función de afuera depende de algo suyo.
-- ---------------------------------------------------------------------------
drop schema empleo cascade;

-- ---------------------------------------------------------------------------
-- 3. Las 13 tablas de control de Talento: solo las usaba el rol de sus
-- puertas, por tabla o, en visita_por_hora, por columna. Las claves que las
-- unían a empleo, y el disparador de sellos de visita_por_hora (que llama a
-- empleo.sellar_visita), ya cayeron con el esquema.
-- ---------------------------------------------------------------------------
drop table control.lectura_del_equipo;
drop table control.reporte_de_aviso;
drop table control.reportes_del_dia;
drop table control.revision_del_equipo;
drop table control.aviso_publicado_de;
drop table control.cancelacion_del_negocio;
drop table control.direccion_verificada;
drop table control.intento_de_revisar_ruc;
drop table control.olvido;
drop table control.postulacion_vista;
drop table control.reporte_contado_de_cuenta;
drop table control.verificacion_negocio;
drop table control.visita_por_hora;

-- ---------------------------------------------------------------------------
-- 4. El registro de tablas dice la verdad (BD-01, D13): una migración que
-- contrae y retira una tabla retira también su fila, y solo la de las tablas
-- que ella misma retira. El registro solo se anexa: se apaga su candado, se
-- borra y se vuelve a encender siempre, en esta misma transacción, con la
-- forma de la excepción de olvido de BD-10. «No está registrada» y «toda
-- tabla registrada existe», del verificador, cuidan que no se borre de más
-- ni quede una fila colgada.
-- ---------------------------------------------------------------------------
alter table nucleo.tabla_registrada disable trigger inmutable;
delete from nucleo.tabla_registrada
 where esquema = 'empleo'
    or (esquema = 'control' and tabla in (
      'aviso_publicado_de', 'cancelacion_del_negocio', 'direccion_verificada',
      'intento_de_revisar_ruc', 'lectura_del_equipo', 'olvido', 'postulacion_vista',
      'reporte_contado_de_cuenta', 'reporte_de_aviso', 'reportes_del_dia',
      'revision_del_equipo', 'verificacion_negocio', 'visita_por_hora'));
alter table nucleo.tabla_registrada enable always trigger inmutable;

-- ---------------------------------------------------------------------------
-- 5. El rol de las puertas de Talento: sus permisos en nucleo, identidad,
-- configuracion y control, y el rol mismo. Ya no es dueño de nada.
-- ---------------------------------------------------------------------------
drop owned by coddvisor_puertas_empleo;
drop role coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- 6. La lista de qué rol cuida las puertas de cada área (BD-14, D5). Cada base
-- tiene la suya: esta es la del ERP, sin empleo. La deriva entre las dos fotos
-- exige que coincidan en los esquemas que comparten.
-- ---------------------------------------------------------------------------
-- reemplaza: nucleo.rol_de_puertas (20261221090000_tesoreria_medios.sql) sin empleo, porque la base del ERP no tiene Talento; lo demás es igual.
create or replace function nucleo.rol_de_puertas(p_esquema name)
returns name
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
  select case p_esquema
    when 'nucleo' then 'coddvisor_puertas_nucleo'
    when 'portero' then 'coddvisor_puertas_nucleo'
    when 'identidad' then 'coddvisor_puertas_identidad'
    when 'configuracion' then 'coddvisor_puertas_configuracion'
    when 'tesoreria' then 'coddvisor_puertas_tesoreria'
  end::name
$$;
