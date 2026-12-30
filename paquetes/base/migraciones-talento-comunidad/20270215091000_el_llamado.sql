-- Llamar a mi gente: a quién se invitó a qué aviso (RF-TAL-64; R57 de Talento, T2).
-- Plan: arquitectura/talento/rondas/r57-mi-gente, decisión 5.
--
-- El llamado guarda solo si la persona dijo que esta vez no. Si postuló y si el
-- aviso terminó se leen de donde ya están: copiados, se contradirían.
-- Errores propios: ninguno nuevo.
--
-- contraer: no quita nada. Las dos políticas de la puerta del negocio, leer y
-- cambiar, solo se escriben en una migración, y nucleo.preparar_tabla no las pone:
-- son de una tabla nueva, empleo.llamado, y solo para coddvisor_puertas_empleo.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create table empleo.llamado (
  id uuid not null,
  cuenta_id uuid,
  negocio_id uuid not null,
  mi_gente_id uuid,
  aviso_publicado_id uuid not null,
  situacion text not null default 'pendiente',
  llamada_en timestamptz not null,
  respondida_en timestamptz,
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null,
  version integer not null,
  constraint llamado_pkey primary key (id),
  constraint llamado_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint llamado_negocio_fkey foreign key (negocio_id) references nucleo.tenant (id) on delete restrict,
  constraint llamado_mi_gente_fkey foreign key (mi_gente_id, negocio_id) references empleo.mi_gente (id, negocio_id) on delete restrict,
  constraint llamado_aviso_fkey foreign key (aviso_publicado_id) references empleo.aviso_publicado (id) on delete restrict,
  -- El aviso es de ese negocio.
  constraint llamado_dueno_del_aviso_fkey foreign key (aviso_publicado_id, negocio_id)
    references control.aviso_publicado_de (aviso_publicado_id, negocio_id) on delete restrict,
  constraint llamado_situacion_valida check (situacion in ('pendiente', 'esta_vez_no', 'fuera', 'olvidada')),
  constraint llamado_respuesta check ((respondida_en is not null) = (situacion = 'esta_vez_no')),
  constraint llamado_olvido check ((olvidado_en is not null) = (situacion = 'olvidada')
                                   and (cuenta_id is null) = (situacion = 'olvidada')
                                   -- Por su lugar en la lista se llegaría a quién era.
                                   and (mi_gente_id is null) = (situacion = 'olvidada'))
);
comment on table empleo.llamado is 'A qué aviso invitó un negocio a alguien de Mi gente (RF-TAL-64). Una vez por persona y aviso. Si postuló y si el aviso terminó no se guardan aquí: se leen de la postulación y del aviso.';
comment on column empleo.llamado.id is 'UUIDv7.';
comment on column empleo.llamado.cuenta_id is 'La cuenta de la persona. La pone la base desde Mi gente. Vacía al olvidarla.';
comment on column empleo.llamado.negocio_id is 'El negocio que llama. Lo pone la base desde Mi gente y no cambia.';
comment on column empleo.llamado.mi_gente_id is 'Su lugar en Mi gente cuando la llamaron. Vacío al olvidarla: por él se llegaría a su cuenta, si sigue en la lista.';
comment on column empleo.llamado.aviso_publicado_id is 'El aviso al que la invitan.';
comment on column empleo.llamado.situacion is 'pendiente, esta_vez_no (lo dijo ella), fuera (dejó de estar en Mi gente) u olvidada.';
comment on column empleo.llamado.llamada_en is 'Cuándo la invitaron.';
comment on column empleo.llamado.respondida_en is 'Cuándo dijo que esta vez no.';
comment on column empleo.llamado.olvidado_en is 'Cuándo quedó sin su cuenta.';
comment on column empleo.llamado.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.llamado.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.llamado.version is 'Sube en cada cambio. La pone la base.';

select nucleo.preparar_tabla('empleo.llamado', 'persona');
alter table empleo.llamado add constraint llamado_estado_y_situacion
  check (estado = case when situacion in ('pendiente', 'esta_vez_no') then 'activo' else 'eliminado' end);
create unique index llamado_una_vez_por_aviso on empleo.llamado (cuenta_id, aviso_publicado_id);
create index llamado_de_mi_gente on empleo.llamado (mi_gente_id, llamada_en desc);
create index llamado_del_negocio on empleo.llamado (negocio_id);
create index llamado_aviso on empleo.llamado (aviso_publicado_id);

create function empleo.poner_lo_de_mi_gente() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  -- for share: si otra transacción la está sacando, espera y ve cómo quedó.
  select g.negocio_id, g.cuenta_id into new.negocio_id, new.cuenta_id
    from empleo.mi_gente g
   where g.id = new.mi_gente_id and g.situacion = 'guardada' and g.vence_en > pg_catalog.now()
     for share;
  if not found then
    raise exception 'Solo se llama a quien está en Mi gente' using errcode = '23514';
  end if;
  return new;
end
$$;
comment on function empleo.poner_lo_de_mi_gente() is 'El disparador que pone en empleo.llamado el negocio y la cuenta de quien está en Mi gente (RF-TAL-64). Si ya no está o su permiso venció, aunque el trabajo de la noche no haya pasado, 23514: no queda un llamado a quien salió a la vez.';
revoke all on function empleo.poner_lo_de_mi_gente() from public;
create trigger negocio before insert on empleo.llamado
  for each row execute function empleo.poner_lo_de_mi_gente();
alter table empleo.llamado enable always trigger negocio;
-- reemplaza: el disparador identidad que acaba de poner nucleo.preparar_tabla suma
-- el negocio, a quién y a qué aviso.
create or replace trigger identidad before update of id, cuenta_id, negocio_id, mi_gente_id, aviso_publicado_id on empleo.llamado
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id
                     or (new.mi_gente_id is not null and old.mi_gente_id is distinct from new.mi_gente_id)
                     or old.aviso_publicado_id is distinct from new.aviso_publicado_id)
  execute function nucleo.rechazar_cambio_de_identidad();
create trigger solo_avanza before update on empleo.llamado
  for each row when ((old.situacion = 'esta_vez_no' and new.situacion = 'pendiente')
                     or (old.situacion = 'fuera' and new.situacion not in ('fuera', 'olvidada'))
                     or old.situacion = 'olvidada')
  execute function nucleo.rechazar_cambio_de_identidad();
alter table empleo.llamado enable always trigger solo_avanza;

create policy puerta_del_negocio_lee on empleo.llamado for select to coddvisor_puertas_empleo
  using (negocio_id = (select nucleo.negocio_de_la_puerta()));
create policy puerta_del_negocio_cambia on empleo.llamado for update to coddvisor_puertas_empleo
  using (negocio_id = (select nucleo.negocio_de_la_puerta()))
  with check (negocio_id = (select nucleo.negocio_de_la_puerta()));
-- Invitar todavía no: el permiso de agregar llega con su puerta.
grant select, update on table empleo.llamado to coddvisor_puertas_empleo;
