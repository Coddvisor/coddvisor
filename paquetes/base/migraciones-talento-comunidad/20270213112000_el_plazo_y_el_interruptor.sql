-- El plazo del borrado, el interruptor de la regla y la fecha prometida (R53 de
-- Talento, T2; RF-TAL-60 y RF-TAL-20).
--
-- La regla nace apagada: la enciende otra migración, en su propia solicitud,
-- cuando las pantallas estén publicadas y Talento esté abierto (RF-TAL-33).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- Postular y guardar el perfil leen el perfil y después la política: se piden en
-- ese orden y las dos al empezar, para no cruzarse con quien postula ahora.
lock table empleo.perfil_postulante, empleo.politica in access exclusive mode;

insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.dias_para_borrar_el_perfil', '2026-12-29', 30, 'RF-TAL-60, decidido por FA el 29-dic-2026'),
  (nucleo.uuid_nuevo(), null, 'talento.una_cuenta_por_lado', '2026-12-29', 0, 'RF-TAL-60: apagada hasta que Talento abra, decidido por FA el 29-dic-2026');
alter table empleo.politica
  add constraint politica_borrar_el_perfil_desde_uno check (clave <> 'talento.dias_para_borrar_el_perfil' or valor between 1 and 3650),
  add constraint politica_una_cuenta_por_lado_si_o_no check (clave <> 'talento.una_cuenta_por_lado' or valor in (0, 1));

alter table empleo.perfil_postulante
  add column se_borra_en timestamptz,
  add constraint perfil_postulante_olvido_de_la_fecha check (olvidado_en is null or se_borra_en is null);
comment on column empleo.perfil_postulante.se_borra_en is '[personal] Cuándo se borra este perfil, que es de la dueña de un negocio (RF-TAL-60). Se escribe al leer el aviso y no se corre si después cambia el plazo. Vacía si no lo leyó; el trabajo y guardar el perfil la quitan si algo cambió después.';
alter table empleo.perfil_postulante alter column se_borra_en set statistics 0;
create index perfil_postulante_por_borrar on empleo.perfil_postulante (se_borra_en) where se_borra_en is not null;

create function empleo.una_cuenta_por_lado() returns boolean
language sql
stable
set search_path = pg_catalog, pg_temp
as $$ select empleo.politica_de_hoy(null, 'talento.una_cuenta_por_lado') = 1 $$;
comment on function empleo.una_cuenta_por_lado() is 'Si ya rige que una cuenta sea de un solo lado (RF-TAL-60). Es el interruptor de la ronda R53: se retira cuando la regla lleve un tiempo encendida.';
revoke execute on function empleo.una_cuenta_por_lado() from public;
grant execute on function empleo.una_cuenta_por_lado() to coddvisor_puertas_empleo;
