-- La puerta del negocio solo abre lo suyo (R11 de Talento, RF-TAL-10,
-- RNF-SEG-01, BD-14). Plan: arquitectura/talento/rondas/r11-la-puerta-del-negocio.
--
-- Cada fila de una postulación guarda el negocio dueño del aviso: la
-- postulación y lo que cuelga de ella (mensaje, entrevista, postulacion_evento
-- y celular_visto). bloqueo ya lo guardaba. Lo pone la base al insertar,
-- desde el padre, aunque quien inserta mande otro, y no cambia. Dos claves lo
-- atan al dueño del aviso: una fila no puede decir un negocio que no es el
-- suyo. El mismo disparador pone en cada fila que cuelga de una postulación
-- la cuenta de esa postulación: una fila hija tiene la cuenta de su
-- postulación o ninguna.
--
-- Sin errores propios nuevos: cambiar el negocio de una fila es CV001, como
-- cambiar su id; una fila hija que ya existe con otra cuenta que su
-- postulación frena la migración entera (23514).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- ---------------------------------------------------------------------------
-- 1. El negocio en la fila.
-- ---------------------------------------------------------------------------
alter table empleo.postulacion add column negocio_id uuid;
alter table empleo.mensaje add column negocio_id uuid;
alter table empleo.entrevista add column negocio_id uuid;
alter table empleo.postulacion_evento add column negocio_id uuid;
alter table empleo.celular_visto add column negocio_id uuid;

comment on column empleo.postulacion.negocio_id is
  'El negocio dueño del aviso: lo pone la base desde control.aviso_publicado_de y no cambia. La puerta de ese negocio ve la fila; la de otro, no.';
comment on column empleo.mensaje.negocio_id is
  'El negocio de la postulación: lo pone la base desde ella y no cambia.';
comment on column empleo.entrevista.negocio_id is
  'El negocio de la postulación: lo pone la base desde ella y no cambia.';
comment on column empleo.postulacion_evento.negocio_id is
  'El negocio de la postulación: lo pone la base desde ella y no cambia.';
comment on column empleo.celular_visto.negocio_id is
  'El negocio de la postulación: lo pone la base desde ella y no cambia.';

-- Los disparadores corren con el rol de quien inserta, con su seguridad por
-- fila: si su puerta no ve el padre, el negocio queda vacío y la base rechaza
-- la fila (23502). Lo que mande quien inserta no cuenta.
create function empleo.poner_el_negocio_del_aviso()
returns trigger language plpgsql set search_path = '' as $$
begin
  select d.negocio_id into new.negocio_id
    from control.aviso_publicado_de d
   where d.aviso_publicado_id = new.aviso_publicado_id;
  return new;
end
$$;
comment on function empleo.poner_el_negocio_del_aviso() is
  'Pone en una postulación nueva el negocio dueño de su aviso, aunque quien inserta mande otro.';
revoke all on function empleo.poner_el_negocio_del_aviso() from public;

-- La cuenta también: si la postulación ya se vació, la fila nace sin cuenta.
create function empleo.poner_lo_de_su_postulacion()
returns trigger language plpgsql set search_path = '' as $$
begin
  select p.negocio_id, p.cuenta_id into new.negocio_id, new.cuenta_id
    from empleo.postulacion p
   where p.id = new.postulacion_id;
  return new;
end
$$;
comment on function empleo.poner_lo_de_su_postulacion() is
  'Pone en una fila nueva que cuelga de una postulación el negocio y la cuenta de esa postulación, aunque quien inserta mande otros.';
revoke all on function empleo.poner_lo_de_su_postulacion() from public;

create trigger negocio before insert on empleo.postulacion
  for each row execute function empleo.poner_el_negocio_del_aviso();
create trigger negocio before insert on empleo.mensaje
  for each row execute function empleo.poner_lo_de_su_postulacion();
create trigger negocio before insert on empleo.entrevista
  for each row execute function empleo.poner_lo_de_su_postulacion();
create trigger negocio before insert on empleo.postulacion_evento
  for each row execute function empleo.poner_lo_de_su_postulacion();
create trigger negocio before insert on empleo.celular_visto
  for each row execute function empleo.poner_lo_de_su_postulacion();

-- Lo que ya existe cumple la regla de la cuenta, o la migración no se aplica:
-- una fila hija con otra cuenta que su postulación se revisa antes, a la
-- vista, nunca se corrige aquí a escondidas.
do $$
declare
  v_tabla text;
  v_cuantas bigint;
begin
  foreach v_tabla in array array['mensaje', 'entrevista', 'postulacion_evento', 'celular_visto'] loop
    execute pg_catalog.format(
      'select count(*) from empleo.%I h join empleo.postulacion p on p.id = h.postulacion_id
        where h.cuenta_id is not null and h.cuenta_id is distinct from p.cuenta_id', v_tabla)
      into v_cuantas;
    if v_cuantas > 0 then
      raise exception 'empleo.% tiene % filas con otra cuenta que su postulación', v_tabla, v_cuantas
        using errcode = '23514', hint = 'Se revisan antes de migrar: una fila hija tiene la cuenta de su postulación o ninguna.';
    end if;
  end loop;
end
$$;

-- El relleno de lo que ya existe. Quien migra se salta la seguridad por fila
-- y ve todas las filas. Pasa por el disparador de sellos: la fila cambió y su
-- versión sube.
update empleo.postulacion p
   set negocio_id = d.negocio_id
  from control.aviso_publicado_de d
 where d.aviso_publicado_id = p.aviso_publicado_id;
update empleo.mensaje h set negocio_id = p.negocio_id
  from empleo.postulacion p where p.id = h.postulacion_id;
update empleo.entrevista h set negocio_id = p.negocio_id
  from empleo.postulacion p where p.id = h.postulacion_id;
update empleo.postulacion_evento h set negocio_id = p.negocio_id
  from empleo.postulacion p where p.id = h.postulacion_id;
update empleo.celular_visto h set negocio_id = p.negocio_id
  from empleo.postulacion p where p.id = h.postulacion_id;

-- Una fila sin dueño de su aviso no se rellena y frena aquí la migración entera.
alter table empleo.postulacion alter column negocio_id set not null;
alter table empleo.mensaje alter column negocio_id set not null;
alter table empleo.entrevista alter column negocio_id set not null;
alter table empleo.postulacion_evento alter column negocio_id set not null;
alter table empleo.celular_visto alter column negocio_id set not null;

-- Las claves: la postulación dice el dueño de su aviso, y cada fila que cuelga
-- de ella dice el negocio de la postulación. Las claves simples de antes se
-- quedan.
alter table control.aviso_publicado_de
  add constraint aviso_publicado_de_y_su_negocio unique (aviso_publicado_id, negocio_id);
alter table empleo.postulacion
  add constraint postulacion_y_su_negocio unique (id, negocio_id),
  add constraint postulacion_negocio_del_aviso_fkey foreign key (aviso_publicado_id, negocio_id)
    references control.aviso_publicado_de (aviso_publicado_id, negocio_id) on delete restrict;
alter table empleo.mensaje
  add constraint mensaje_negocio_de_la_postulacion_fkey foreign key (postulacion_id, negocio_id)
    references empleo.postulacion (id, negocio_id) on delete restrict;
alter table empleo.entrevista
  add constraint entrevista_negocio_de_la_postulacion_fkey foreign key (postulacion_id, negocio_id)
    references empleo.postulacion (id, negocio_id) on delete restrict;
alter table empleo.postulacion_evento
  add constraint postulacion_evento_negocio_de_la_postulacion_fkey foreign key (postulacion_id, negocio_id)
    references empleo.postulacion (id, negocio_id) on delete restrict;
alter table empleo.celular_visto
  add constraint celular_visto_negocio_de_la_postulacion_fkey foreign key (postulacion_id, negocio_id)
    references empleo.postulacion (id, negocio_id) on delete restrict;

-- El negocio de una fila no cambia, como su id (CV001). Va después del
-- relleno, que sí lo cambia. También en bloqueo, que ya lo guardaba: la puerta
-- del negocio bloqueado lo lee por ese dato.
-- reemplaza: el disparador identidad de las seis tablas, que puso
-- nucleo.preparar_tabla (20261209090000_clase_persona.sql), suma negocio_id.
create or replace trigger identidad before update of id, cuenta_id, negocio_id on empleo.postulacion
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id)
  execute function nucleo.rechazar_cambio_de_identidad();
create or replace trigger identidad before update of id, cuenta_id, negocio_id on empleo.mensaje
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id)
  execute function nucleo.rechazar_cambio_de_identidad();
create or replace trigger identidad before update of id, cuenta_id, negocio_id on empleo.entrevista
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id)
  execute function nucleo.rechazar_cambio_de_identidad();
create or replace trigger identidad before update of id, cuenta_id, negocio_id on empleo.postulacion_evento
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id)
  execute function nucleo.rechazar_cambio_de_identidad();
create or replace trigger identidad before update of id, cuenta_id, negocio_id on empleo.celular_visto
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id)
  execute function nucleo.rechazar_cambio_de_identidad();
create or replace trigger identidad before update of id, cuenta_id, negocio_id on empleo.bloqueo
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id)
  execute function nucleo.rechazar_cambio_de_identidad();
