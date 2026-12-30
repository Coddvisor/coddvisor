-- Mi gente: la pregunta y el permiso (RF-TAL-64, RF-TAL-10; R57 de Talento, T1). Plan:
-- arquitectura/talento/rondas/r57-mi-gente, decisiones 1, 2, 3, 4 y 10.
--
-- Un negocio guarda a quien le respondió «Para la próxima» solo si esa persona lo
-- acepta. La pregunta y el permiso son la misma fila: mientras se pregunta no tiene
-- nombre, y al salir o vencer lo pierde. El texto que se acepta tiene su propio
-- catálogo: sumarlo al consentimiento de postular haría que todos postularan
-- aceptando este (rige el número más alto).
--
-- Aquí solo nace la tabla. Cómo se sale va en las que siguen, y cómo se entra, en la
-- solicitud siguiente: todavía ninguna puerta escribe aquí.
-- Errores propios: ninguno nuevo. Lo que no cambia responde CV001.
--
-- contraer: no quita nada. Las dos políticas de la puerta del negocio, leer y
-- cambiar, solo se escriben en una migración, y nucleo.preparar_tabla no las pone:
-- son de una tabla nueva, empleo.mi_gente, y solo para coddvisor_puertas_empleo.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- El texto del permiso, con su versión
-- ---------------------------------------------------------------------------
create table empleo.permiso_de_mi_gente (
  numero integer not null,
  clave_de_texto text not null,
  vigente_desde timestamptz not null,
  creado_en timestamptz not null default now(),
  constraint permiso_de_mi_gente_pkey primary key (numero),
  constraint permiso_de_mi_gente_numero_valido check (numero >= 1),
  constraint permiso_de_mi_gente_clave_presente check (btrim(clave_de_texto) <> '')
);
comment on table empleo.permiso_de_mi_gente is 'Cada versión del texto que acepta la persona para que un negocio la guarde en Mi gente (RF-TAL-64). Rige la de número más alto ya vigente. El texto de una versión no se edita: uno nuevo es otra versión.';
comment on column empleo.permiso_de_mi_gente.numero is 'El número de la versión, desde 1.';
comment on column empleo.permiso_de_mi_gente.clave_de_texto is 'La clave del texto en el catálogo de textos.';
comment on column empleo.permiso_de_mi_gente.vigente_desde is 'Desde cuándo se pide.';
comment on column empleo.permiso_de_mi_gente.creado_en is 'Cuándo entró al catálogo.';
select nucleo.preparar_tabla('empleo.permiso_de_mi_gente', 'catalogo');
select nucleo.prohibir_borrado('empleo.permiso_de_mi_gente');
-- Lo único que cambia de una versión es su estado: lo que alguien aceptó sigue diciendo lo mismo.
create trigger inmutable before update on empleo.permiso_de_mi_gente for each row
  when ((old.numero, old.clave_de_texto, old.vigente_desde, old.creado_en)
        is distinct from (new.numero, new.clave_de_texto, new.vigente_desde, new.creado_en))
  execute function nucleo.rechazar_cambio_en_libro();
alter table empleo.permiso_de_mi_gente enable always trigger inmutable;
-- Provisional hasta que lo revise el abogado, antes de abrir al público.
insert into empleo.permiso_de_mi_gente (numero, clave_de_texto, vigente_desde) values
  (1, 'talento.permiso_de_mi_gente.v1', '2026-12-30');

-- ---------------------------------------------------------------------------
-- A quién se le preguntó y quién aceptó (clase persona)
-- ---------------------------------------------------------------------------
create table empleo.mi_gente (
  id uuid not null,
  cuenta_id uuid,
  negocio_id uuid not null,
  establecimiento_id uuid not null,
  postulacion_id uuid,
  puesto text,
  origen text not null,
  situacion text not null default 'preguntada',
  nombre text,
  permiso_numero integer,
  preguntada_en timestamptz not null,
  responder_hasta timestamptz not null,
  aceptada_en timestamptz,
  renovada_en timestamptz,
  vence_en timestamptz,
  terminada_en timestamptz,
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null,
  version integer not null,
  constraint mi_gente_pkey primary key (id),
  constraint mi_gente_y_su_negocio unique (id, negocio_id),
  constraint mi_gente_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint mi_gente_negocio_fkey foreign key (negocio_id) references nucleo.tenant (id) on delete restrict,
  constraint mi_gente_establecimiento_fkey foreign key (negocio_id, establecimiento_id)
    references nucleo.establecimiento (tenant_id, id) on delete restrict,
  constraint mi_gente_negocio_de_la_postulacion_fkey foreign key (postulacion_id, negocio_id)
    references empleo.postulacion (id, negocio_id) on delete restrict,
  constraint mi_gente_permiso_fkey foreign key (permiso_numero) references empleo.permiso_de_mi_gente (numero) on delete restrict,
  -- El puesto, mientras se pregunta o dura el permiso: es lo que la persona acepta que se guarde.
  constraint mi_gente_puesto_mientras_esta check ((puesto is not null) = (situacion in ('preguntada', 'guardada'))),
  constraint mi_gente_puesto_presente check (btrim(puesto) <> ''),
  -- R54 suma el de quien contrató.
  constraint mi_gente_origen_valido check (origen in ('para_la_proxima')),
  constraint mi_gente_situacion_valida check (situacion in ('preguntada', 'guardada', 'fuera', 'vencida', 'olvidada')),
  -- El nombre, solo con el permiso y mientras dura.
  constraint mi_gente_nombre_con_permiso check ((nombre is not null) = (situacion = 'guardada')),
  constraint mi_gente_nombre_presente check (btrim(nombre) <> ''),
  -- Aceptar dice todo a la vez: qué texto, cuándo y hasta cuándo.
  constraint mi_gente_aceptada_entera check (num_nonnulls(permiso_numero, aceptada_en, vence_en) in (0, 3)),
  constraint mi_gente_aceptada check (case situacion when 'preguntada' then aceptada_en is null
                                                     when 'guardada' then aceptada_en is not null else true end),
  constraint mi_gente_plazos check (responder_hasta > preguntada_en and vence_en > aceptada_en),
  constraint mi_gente_aceptada_a_tiempo check (aceptada_en between preguntada_en and responder_hasta),
  constraint mi_gente_renovada check (renovada_en is null or (aceptada_en is not null and renovada_en > aceptada_en and vence_en > renovada_en)),
  constraint mi_gente_terminada check ((terminada_en is not null) = (situacion in ('fuera', 'vencida', 'olvidada'))),
  constraint mi_gente_olvido check ((olvidado_en is not null) = (situacion = 'olvidada')
                                    and (cuenta_id is null) = (situacion = 'olvidada')
                                    and (situacion <> 'olvidada' or postulacion_id is null))
);
alter table empleo.mi_gente alter column nombre set statistics 0;
comment on table empleo.mi_gente is 'A quién quiere volver a llamar un negocio, con su permiso (RF-TAL-64): la pregunta y lo que la persona aceptó. Una por postulación. Salir, decir que no, retirarse, bloquear o que el negocio la quite la dejan fuera, y no se guarda cuál fue. Quien nunca aceptó se distingue porque no tiene cuándo aceptó: ninguna puerta del negocio lo entrega.';
comment on column empleo.mi_gente.id is 'UUIDv7. Es el número que ve el negocio, nunca el de la cuenta.';
comment on column empleo.mi_gente.cuenta_id is 'La cuenta de la persona. La pone la base desde su postulación. Vacía al olvidarla.';
comment on column empleo.mi_gente.negocio_id is 'El negocio que pregunta: el de la postulación. Lo pone la base y no cambia.';
comment on column empleo.mi_gente.establecimiento_id is 'El local que tenía el aviso al preguntar: la lista es suya. Lo pone la base, y no cambia aunque el aviso pase a otro.';
comment on column empleo.mi_gente.postulacion_id is 'La postulación por la que se preguntó. Vacía si se vació mientras la persona seguía en la lista, porque el permiso sigue, o al olvidarla.';
comment on column empleo.mi_gente.puesto is 'El puesto del aviso al preguntar. Lo pone la base. Se vacía al salir o vencer, como el nombre.';
comment on column empleo.mi_gente.origen is 'De dónde viene: para_la_proxima, si el negocio le respondió así.';
comment on column empleo.mi_gente.situacion is 'preguntada, guardada (aceptó), fuera (dijo que no, salió, se retiró, bloqueó, la quitaron o el equipo retiró el aviso: no se dice cuál), vencida (pasó su plazo) u olvidada. Solo avanza. Lo que venció se lee por su fecha, sin esperar al trabajo.';
comment on column empleo.mi_gente.nombre is '[personal] El nombre que envió en esa postulación. Se copia al aceptar, nunca antes, y se vacía al salir, vencer u olvidarla.';
comment on column empleo.mi_gente.permiso_numero is 'La versión del texto que aceptó (empleo.permiso_de_mi_gente).';
comment on column empleo.mi_gente.preguntada_en is 'Cuándo se le preguntó.';
comment on column empleo.mi_gente.responder_hasta is 'Hasta cuándo puede responder. Pasada esa hora ya no se acepta.';
comment on column empleo.mi_gente.aceptada_en is 'Cuándo aceptó.';
comment on column empleo.mi_gente.renovada_en is 'Cuándo lo renovó por última vez. Vacío si no renovó. El permiso dura lo que va de aquí, o de cuando aceptó, a vence_en.';
comment on column empleo.mi_gente.vence_en is 'Hasta cuándo vale el permiso. La persona lo alarga al renovar.';
comment on column empleo.mi_gente.terminada_en is 'Cuándo dejó de estar. Al olvidarla pasa a ser la hora en que se olvidó: la de antes coincidiría con la de su bloqueo.';
comment on column empleo.mi_gente.olvidado_en is 'Cuándo quedó sin su cuenta.';
comment on column empleo.mi_gente.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.mi_gente.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.mi_gente.version is 'Sube en cada cambio. La pone la base.';

select nucleo.preparar_tabla('empleo.mi_gente', 'persona');
alter table empleo.mi_gente add constraint mi_gente_estado_y_situacion
  check (estado = case when situacion in ('preguntada', 'guardada') then 'activo' else 'eliminado' end);

-- Se pregunta una vez por postulación, y una persona está una vez en cada lista.
create unique index mi_gente_una_por_postulacion on empleo.mi_gente (postulacion_id);
create unique index mi_gente_una_viva_por_local on empleo.mi_gente (cuenta_id, negocio_id, establecimiento_id)
  where estado = 'activo';
create index mi_gente_cuenta on empleo.mi_gente (cuenta_id);
create index mi_gente_del_local on empleo.mi_gente (negocio_id, establecimiento_id, estado, preguntada_en desc, id desc);
-- Lo que el trabajo de cada noche busca: solo lo pendiente.
create index mi_gente_por_responder on empleo.mi_gente (responder_hasta) where situacion = 'preguntada';
create index mi_gente_por_vencer on empleo.mi_gente (vence_en) where situacion = 'guardada';
create index mi_gente_por_vaciar on empleo.mi_gente (id)
  where situacion in ('fuera', 'vencida') and postulacion_id is null;

create function empleo.poner_lo_de_la_pregunta() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  -- for share: si otra transacción la está retirando, espera y ve cómo quedó.
  select p.negocio_id, p.cuenta_id into new.negocio_id, new.cuenta_id
    from empleo.postulacion p
   where p.id = new.postulacion_id
     for share;
  -- La lista es del local del aviso: si no, la vería el encargado de otro.
  select a.establecimiento_id, a.puesto into new.establecimiento_id, new.puesto
    from empleo.postulacion p join empleo.aviso a on a.tenant_id = p.negocio_id and a.id = p.aviso_publicado_id
   where p.id = new.postulacion_id;
  return new;
end
$$;
comment on function empleo.poner_lo_de_la_pregunta() is 'El disparador que pone en empleo.mi_gente lo de la postulación por la que se pregunta: el negocio, la cuenta, el local de su aviso y el puesto (RF-TAL-64). Quien pregunta no los elige.';
revoke all on function empleo.poner_lo_de_la_pregunta() from public;
create trigger negocio before insert on empleo.mi_gente
  for each row execute function empleo.poner_lo_de_la_pregunta();
alter table empleo.mi_gente enable always trigger negocio;
-- reemplaza: el disparador identidad que acaba de poner nucleo.preparar_tabla suma
-- el negocio, el local y la postulación, que solo se puede vaciar.
create or replace trigger identidad before update of id, cuenta_id, negocio_id, establecimiento_id, postulacion_id on empleo.mi_gente
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id
                     or old.establecimiento_id is distinct from new.establecimiento_id
                     or (new.postulacion_id is not null and old.postulacion_id is distinct from new.postulacion_id))
  execute function nucleo.rechazar_cambio_de_identidad();
-- Lo preguntado y lo aceptado no cambian, y quien salió no vuelve por la misma fila.
-- La postulación solo se suelta mientras sigue en la lista o al olvidarla: si no, se
-- podría volver a preguntar por ella. De una olvidada ya no cambia nada.
create trigger solo_avanza before update on empleo.mi_gente
  for each row when ((old.origen, old.preguntada_en, old.responder_hasta)
                       is distinct from (new.origen, new.preguntada_en, new.responder_hasta)
                     or (new.puesto is not null and new.puesto is distinct from old.puesto)
                     or (old.nombre is not null and new.nombre is not null and new.nombre <> old.nombre)
                     or (old.aceptada_en is not null and new.aceptada_en is distinct from old.aceptada_en)
                     or (new.postulacion_id is null and old.postulacion_id is not null and new.situacion not in ('guardada', 'olvidada'))
                     or (old.situacion = 'guardada' and new.situacion = 'preguntada')
                     or (old.situacion in ('fuera', 'vencida') and new.situacion not in (old.situacion, 'olvidada'))
                     or old.situacion = 'olvidada')
  execute function nucleo.rechazar_cambio_de_identidad();
alter table empleo.mi_gente enable always trigger solo_avanza;

-- La puerta del negocio, una política por orden: lee y cambia.
create policy puerta_del_negocio_lee on empleo.mi_gente for select to coddvisor_puertas_empleo
  using (negocio_id = (select nucleo.negocio_de_la_puerta()));
create policy puerta_del_negocio_cambia on empleo.mi_gente for update to coddvisor_puertas_empleo
  using (negocio_id = (select nucleo.negocio_de_la_puerta()))
  with check (negocio_id = (select nucleo.negocio_de_la_puerta()));
-- Preguntar todavía no: el permiso de agregar llega con su puerta.
grant select, update on table empleo.mi_gente to coddvisor_puertas_empleo;
