-- La única puerta que cambia el nombre de un negocio (RF-TAL-54; R46 de Talento,
-- T4). La llama solo empleo: al guardar la ficha, si el nombre no tiene que
-- esperar, y al aprobar el que esperaba (plan de R46, decisión 2). Si otra función
-- escribe ese nombre, una prueba falla: se saltaría la espera.
-- Errores propios: ninguno. Usa CV042, CV044 y 22023.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.cambiar_nombre_del_negocio(p_nombre text) returns void
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  if v_tenant is null then
    raise exception 'Cambiar el nombre pide un negocio abierto' using errcode = 'CV042';
  end if;
  -- Con una cuenta firmada, la del negocio que guarda: administra todo el negocio.
  -- Sin cuenta, firma el sistema: es el equipo de Coddvisor, que aprueba.
  if nucleo.cuenta_actual() is not null and not identidad.tiene_permiso_en_todo('identidad.administrar') then
    raise exception 'Solo quien administra todo el negocio cambia su nombre' using errcode = 'CV044';
  end if;
  if pg_catalog.btrim(coalesce(p_nombre, '')) = '' then
    raise exception 'El nombre del negocio no puede quedar vacío' using errcode = '22023';
  end if;
  update nucleo.tenant set nombre = p_nombre where id = v_tenant and nombre is distinct from p_nombre;
end
$$;
comment on function identidad.cambiar_nombre_del_negocio(text) is 'Pone el nombre del negocio abierto (RF-TAL-54). Es la única puerta que lo cambia después de abrirlo. Con la cuenta del negocio firmada pide administrar todo el negocio (CV044); firmado sin cuenta, es el equipo que aprobó el cambio. No sabe si el nombre tiene que esperar: eso lo decide empleo, la única que la ejecuta. La aplicación no la llama.';
select nucleo.preparar_puerta('identidad.cambiar_nombre_del_negocio(text)');
grant execute on function identidad.cambiar_nombre_del_negocio(text) to coddvisor_puertas_empleo;

create function identidad.administra_el_negocio() returns boolean
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
as $$ select identidad.tiene_permiso_en_todo('identidad.administrar') $$;
comment on function identidad.administra_el_negocio() is 'Si la cuenta abierta por el portero administra hoy todo el negocio abierto, no solo un local. Sin membresía vigente, no. La usan la ficha del negocio y quien entrega su identificador tributario (RF-TAL-54, RF-TAL-04).';
select nucleo.preparar_puerta('identidad.administra_el_negocio()');
grant execute on function identidad.administra_el_negocio() to coddvisor_app, coddvisor_puertas_empleo;
