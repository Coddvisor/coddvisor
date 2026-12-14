-- Cuántos entran al sistema (RF-NEG-01). Plan:
-- arquitectura/funciones/2026-12-12-entrar-con-google, «Cuántos entran»; T15 de
-- sus tareas. Solo agrega.
--
--   * control.entrada_por_dia: cuántas veces, en cada día, una entrada terminó
--     en cada resultado: entró, sin acceso, sin negocio, canceló en Google o
--     Google falló. Solo suma: no guarda de quién, ni la hora. Lleva los cinco
--     sellos (BD-09), pero los de quién quedan siempre vacíos: una regla lo
--     exige, como en control.visita_por_hora.
--   * identidad.contar_entrada(sistema, resultado): suma una. La llama la
--     entrada del sistema con el rol de Better Auth, que no la lee.
--
-- Errores propios: ninguno nuevo. Un resultado que no está en la lista lo
-- rechaza su regla (23514).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create table control.entrada_por_dia (
  sistema_codigo text not null,
  fecha_utc date not null,
  resultado text not null
    constraint entrada_por_dia_resultado_valido check (resultado in ('entro', 'sin_acceso', 'sin_negocio', 'cancelo', 'google_fallo')),
  veces integer not null constraint entrada_por_dia_veces_validas check (veces >= 1),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint entrada_por_dia_pkey primary key (sistema_codigo, fecha_utc, resultado),
  constraint entrada_por_dia_sin_quien check (creado_por is null and actualizado_por is null),
  constraint entrada_por_dia_sistema_fkey foreign key (sistema_codigo) references control.sistema_del_equipo (codigo) on delete restrict
);
comment on table control.entrada_por_dia is 'Cuántas entradas a cada sistema terminaron en cada resultado, por día (RF-NEG-01, «Cuántos entran» del plan de «Entrar con Google»). Solo suma: no tiene dónde guardar de quién, ni la hora de una entrada. La escribe identidad.contar_entrada; la aplicación no la lee. Sus sellos de quién quedan siempre vacíos: una regla lo exige.';
comment on column control.entrada_por_dia.sistema_codigo is 'El sistema al que se entró, del catálogo control.sistema_del_equipo.';
comment on column control.entrada_por_dia.fecha_utc is 'El día, en UTC.';
comment on column control.entrada_por_dia.resultado is 'Cómo terminó la entrada: entro, sin_acceso (ese Google no tiene acceso), sin_negocio (ya no trabaja en ningún negocio con el sistema), cancelo (canceló en Google) o google_fallo (Google no respondió bien).';
comment on column control.entrada_por_dia.veces is 'Cuántas entradas terminaron así ese día.';
comment on column control.entrada_por_dia.creado_en is 'El día en que se contó la primera, sin la hora. Lo pone la base.';
comment on column control.entrada_por_dia.creado_por is 'Siempre vacío: se cuenta sin cuenta, y una regla lo exige. Lo pone la base.';
comment on column control.entrada_por_dia.actualizado_en is 'El día en que se contó la última, sin la hora. Lo pone la base.';
comment on column control.entrada_por_dia.actualizado_por is 'Siempre vacío: se cuenta sin cuenta, y una regla lo exige. Lo pone la base.';
comment on column control.entrada_por_dia.version is 'Sube en cada entrada contada. La pone la base.';

select nucleo.preparar_tabla('control.entrada_por_dia', 'control');
select nucleo.prohibir_borrado('control.entrada_por_dia');

create function identidad.sellar_entrada() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.date_trunc('day', pg_catalog.now(), 'UTC');
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.version := old.version + 1;
  end if;
  new.creado_por := null;
  new.actualizado_en := pg_catalog.date_trunc('day', pg_catalog.now(), 'UTC');
  new.actualizado_por := null;
  return new;
end
$$;
comment on function identidad.sellar_entrada() is 'Los sellos de control.entrada_por_dia (BD-09), sin la hora ni quién: el instante de una entrada no se guarda.';
create trigger sello before insert or update on control.entrada_por_dia
  for each row execute function identidad.sellar_entrada();
alter table control.entrada_por_dia enable always trigger sello;

create function identidad.contar_entrada(p_sistema text, p_resultado text) returns void
  language sql volatile
  security definer
  set search_path = ''
  as $$
    insert into control.entrada_por_dia (sistema_codigo, fecha_utc, resultado, veces)
      values (p_sistema, (pg_catalog.now() at time zone 'UTC')::date, p_resultado, 1)
      on conflict (sistema_codigo, fecha_utc, resultado) do update set veces = control.entrada_por_dia.veces + 1
  $$;
comment on function identidad.contar_entrada(text, text) is 'Suma una entrada al sistema, en el día de hoy (UTC), con su resultado. No recibe ni guarda de quién. La llama la entrada del sistema con el rol de Better Auth.';
grant execute on function identidad.contar_entrada(text, text) to coddvisor_autenticacion;

grant select, insert, update (veces) on control.entrada_por_dia to coddvisor_puertas_identidad;
select nucleo.preparar_puerta('identidad.contar_entrada(text, text)');
