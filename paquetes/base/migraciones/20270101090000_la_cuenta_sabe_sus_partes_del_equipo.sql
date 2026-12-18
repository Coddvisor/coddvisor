-- La cuenta que entró puede saber qué partes del equipo de Coddvisor tiene en el
-- sistema de la llave (RF-TAL-06, RNF-SEG-01). Solo agrega una función.
--
-- El menú de Talento ofrecía «Revisión de avisos» a cualquier cuenta que
-- abriera /equipo (F1 de la revisión de privacidad de R12): la web no tenía cómo
-- saber quién puede revisar. Saber solo que es del equipo no basta: el rol de
-- solo cifras no abre la cola. La función contesta solo por la cuenta abierta y
-- solo por el sistema que firma la llave; no recibe ningún parámetro, así que no
-- sirve para preguntar por otra persona ni por otro sistema. Mira las mismas
-- vigencias que identidad.equipo_puede, pero no pide el segundo paso: dice qué
-- menú ofrecer. Las puertas del panel siguen pidiendo su acceso, su parte y su
-- segundo paso, como antes.
--
-- Errores propios: ninguno. Sin persona o sin sistema abiertos, lista vacía.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.mis_partes_del_equipo() returns text[]
  language sql stable
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
    select coalesce(pg_catalog.array_agg(distinct p.parte order by p.parte), '{}'::text[])
    from control.equipo_coddvisor e
    join control.sistema_del_equipo s on s.codigo = e.sistema
    join control.rol_del_equipo r on r.codigo = e.rol_del_equipo
    join control.parte_del_rol_del_equipo p on p.rol_codigo = r.codigo
    where e.cuenta_id = nucleo.cuenta_actual()
      and e.sistema = nucleo.sistema_firmado()
      and e.estado = 'activo'
      and e.vigente_desde <= pg_catalog.now()
      and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)
      and s.estado = 'activo'
      and r.estado = 'activo'
      and r.vigente_desde <= pg_catalog.now()
      and (r.vigente_hasta is null or pg_catalog.now() < r.vigente_hasta)
      and p.estado = 'activo'
      and p.vigente_desde <= pg_catalog.now()
      and (p.vigente_hasta is null or pg_catalog.now() < p.vigente_hasta)
  $$;
comment on function identidad.mis_partes_del_equipo() is 'Las partes del equipo de Coddvisor que la cuenta abierta tiene hoy en el sistema de la llave con que abrió el portero. Solo sirve para saber qué ofrecer: no abre nada ni reemplaza el segundo paso. Sin persona o sin sistema abiertos, lista vacía.';
select nucleo.preparar_puerta('identidad.mis_partes_del_equipo()');
grant execute on function identidad.mis_partes_del_equipo() to coddvisor_app;
