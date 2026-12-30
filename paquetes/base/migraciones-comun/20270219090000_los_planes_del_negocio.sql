-- R55 de Talento, T1 (RF-TAL-62, RF-PLA-02). Plan:
-- arquitectura/talento/rondas/r55-planes, decisión 1.
--
-- La página «Planes» muestra qué plan tiene el negocio y qué trae cada uno. Lo
-- da una función de configuracion, para que empleo no lea sus tablas. Solo lee,
-- con los permisos y la seguridad por fila de quien la llama. Es de los planes,
-- así que llega a las dos bases, como configuracion.plan_vigente (BD-15, regla 6).
--
-- Errores que usa: CV090, sin un negocio abierto por el portero, y CV041, sin un
-- plan de fábrica, como configuracion.derecho_del_negocio.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function configuracion.planes_del_negocio(p_claves text[])
  returns table (codigo text, clave_de_texto text, es_el_suyo boolean, vigente_hasta timestamptz, derechos jsonb)
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_suyo text;
  v_de_fabrica text;
  v_desde timestamptz;
  v_hasta timestamptz;
begin
  if v_tenant is null then
    raise exception 'Los planes se leen con un negocio abierto por el portero' using errcode = 'CV090';
  end if;
  select p.plan_codigo, p.vigente_desde into v_suyo, v_desde from configuracion.plan_del_negocio p
    where p.tenant_id = v_tenant and p.estado = 'activo'
      and p.vigente_desde <= pg_catalog.now() and (p.vigente_hasta is null or pg_catalog.now() < p.vigente_hasta)
    order by p.vigente_desde desc limit 1;
  select p.codigo into v_de_fabrica from configuracion.plan p where p.es_de_fabrica and p.estado = 'activo';
  v_suyo := coalesce(v_suyo, v_de_fabrica);
  if v_suyo is null then
    raise exception 'No hay un plan de fábrica activo' using errcode = 'CV041';
  end if;
  -- Al de fábrica se vuelve solo: no vence, aunque su tramo tenga fin.
  if v_suyo is distinct from v_de_fabrica then
    -- Hasta el primer fin que no sigue con el mismo plan: pagar otro mes antes
    -- de que venza deja dos tramos seguidos. Si el que sigue no tiene fin,
    -- ninguno queda, y tampoco hay fecha.
    select pg_catalog.min(p.vigente_hasta) into v_hasta from configuracion.plan_del_negocio p
      where p.tenant_id = v_tenant and p.estado = 'activo' and p.plan_codigo = v_suyo
        and p.vigente_desde >= v_desde
        and not exists (select 1 from configuracion.plan_del_negocio s
                        where s.tenant_id = v_tenant and s.estado = 'activo' and s.plan_codigo = v_suyo
                          and s.vigente_desde = p.vigente_hasta);
  end if;
  return query
    select p.codigo, p.clave_de_texto, p.codigo = v_suyo,
           case when p.codigo = v_suyo then nullif(v_hasta, 'infinity') end,
           coalesce(pg_catalog.jsonb_object_agg(d.clave, d.valor) filter (where d.clave is not null), '{}')
      from configuracion.plan p
      left join configuracion.derecho d on d.plan_codigo = p.codigo and d.estado = 'activo' and d.clave = any (p_claves)
     where p.codigo = v_suyo or (p.estado = 'activo' and d.clave is not null)
     group by p.codigo, p.clave_de_texto
     order by p.codigo;
end
$$;
comment on function configuracion.planes_del_negocio(text[]) is 'Los planes que tienen alguno de los derechos pedidos, con cuánto trae cada uno, y cuál es el del negocio abierto (RF-TAL-62, RF-PLA-02). Salen los activos y, siempre, el suyo, aunque ya no se ofrezca o no tenga ninguno. La fecha de fin va solo en el suyo, sin incluirla: la del último tramo seguido del mismo plan; vacía si no vence o si es el de fábrica, al que se vuelve solo. Otro módulo lo pide aquí, sin leer las tablas. No revisa el permiso de quien pregunta: eso lo hace la ruta. Sin un negocio abierto, CV090; sin un plan de fábrica activo, CV041.';
revoke all on function configuracion.planes_del_negocio(text[]) from public;
grant execute on function configuracion.planes_del_negocio(text[]) to coddvisor_app;
