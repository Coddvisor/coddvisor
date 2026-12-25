-- Una sola función dice si un correo puede crear su cuenta (RF-TAL-01, RF-TAL-55;
-- R47 de Talento, T6).
--
-- Con un código, quien no está invitado lo lee apenas lo acierta, antes de
-- escribir su nombre: hay que saberlo sin intentar crear la cuenta. Lo pregunta la
-- misma función que usa el disparador del alta, para que nunca digan distinto.
-- Errores propios: ninguno. Usa CV039.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.puede_nacer(p_correo text) returns boolean
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
  select exists (select 1 from control.alta_permitida a
                 where a.correo = p_correo and a.estado = 'activo'
                   and a.vigente_desde <= pg_catalog.now()
                   and (a.vigente_hasta is null or pg_catalog.now() < a.vigente_hasta))
$$;
comment on function identidad.puede_nacer(text) is 'Si ese correo, en minúsculas, puede crear hoy su cuenta: tiene un alta permitida vigente (RF-TAL-01). La usan el disparador del alta y las puertas de identidad. Ni la aplicación ni Better Auth la ejecutan: diría quién está invitado.';
select nucleo.preparar_puerta('identidad.puede_nacer(text)');

-- reemplaza: identidad.revisar_alta_de_cuenta(). Misma regla, preguntada a identidad.puede_nacer.
create or replace function identidad.revisar_alta_de_cuenta() returns trigger
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  if not identidad.puede_nacer(new.correo) then
    raise exception 'El correo no tiene un alta permitida vigente' using errcode = 'CV039';
  end if;
  return new;
end
$$;
