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
-- postulación o ninguna, y no cambia de postulación. Un bloqueo hecho desde
-- una postulación dice el negocio y la cuenta de esa postulación, o la base
-- lo rechaza. Un paso de la línea de tiempo nombra una entrevista de su
-- misma postulación.
--
-- Dos errores nuevos: abrir la puerta de un negocio sin negocio firmado
-- (CV098) y empezar una puerta de la persona con algo escrito en la puerta
-- (CV099); ninguno llega a la persona. Cambiar el negocio de una fila es
-- CV001, como cambiar su id; una fila hija que ya existe con otra cuenta que
-- su postulación frena la migración entera (23514).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- Traba de una vez, antes de cambiar nada, cada tabla que la migración va a
-- tocar. Si una está ocupada, la migración se deshace al segundo y se
-- reintenta (decisión 10 del plan); si las consigue todas, nadie queda a
-- mitad de camino con ella: quien postula o escribe mientras tanto espera a
-- que termine, en vez de morir en un bloqueo mutuo cuando la migración pide
-- otra tabla después del relleno.
lock table control.aviso_publicado_de, empleo.perfil_postulante, empleo.silencio,
           empleo.operacion_de_persona, empleo.postulacion, empleo.mensaje, empleo.entrevista,
           empleo.postulacion_evento, empleo.celular_visto, empleo.bloqueo
  in access exclusive mode;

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
-- La lee trabada para compartir: si otra transacción la está vaciando, la
-- fila espera a que termine y copia lo que quedó, aunque la puerta que
-- inserta no la haya trabado antes.
create function empleo.poner_lo_de_su_postulacion()
returns trigger language plpgsql set search_path = '' as $$
begin
  select p.negocio_id, p.cuenta_id into new.negocio_id, new.cuenta_id
    from empleo.postulacion p
   where p.id = new.postulacion_id
     for share;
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

-- Un bloqueo hecho desde una postulación es de la persona de esa
-- postulación: con otra cuenta, la base lo rechaza (23514); su negocio lo ata
-- una clave, más abajo. A diferencia de las filas hijas, la base no corrige
-- lo que manda quien inserta: a quién bloquea es lo que decidió la persona,
-- no un dato que se copia. Sin postulación (cuando se vacía), no hay nada
-- que comparar.
create function empleo.revisar_bloqueo_de_su_postulacion()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_cuenta uuid;
begin
  if new.postulacion_id is null then
    return new;
  end if;
  select p.cuenta_id into v_cuenta from empleo.postulacion p where p.id = new.postulacion_id for share;
  if not found or new.cuenta_id is distinct from v_cuenta then
    raise exception 'Un bloqueo hecho desde una postulación es de la persona de esa postulación'
      using errcode = '23514';
  end if;
  return new;
end
$$;
comment on function empleo.revisar_bloqueo_de_su_postulacion() is
  'Rechaza (23514) un bloqueo nuevo hecho desde una postulación con otra cuenta que la de esa postulación, o desde una postulación que quien inserta no ve.';
revoke all on function empleo.revisar_bloqueo_de_su_postulacion() from public;
create trigger cuenta_de_su_postulacion before insert on empleo.bloqueo
  for each row execute function empleo.revisar_bloqueo_de_su_postulacion();

-- Lo que ya existe cumple la regla de la cuenta, o la migración no se aplica:
-- una fila hija con otra cuenta que su postulación se revisa antes, a la
-- vista, nunca se corrige aquí a escondidas.
do $$
declare
  v_tabla text;
  v_cuantas bigint;
begin
  foreach v_tabla in array array['mensaje', 'entrevista', 'postulacion_evento', 'celular_visto', 'bloqueo'] loop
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
-- Un bloqueo hecho desde una postulación es del negocio de esa postulación.
-- Sin postulación, la clave no mira nada (match simple).
alter table empleo.bloqueo
  add constraint bloqueo_negocio_de_la_postulacion_fkey foreign key (postulacion_id, negocio_id)
    references empleo.postulacion (id, negocio_id) on delete restrict;
-- Un paso de la línea de tiempo nombra una entrevista de su misma postulación.
alter table empleo.entrevista
  add constraint entrevista_y_su_postulacion unique (id, postulacion_id);
alter table empleo.postulacion_evento
  add constraint postulacion_evento_entrevista_de_la_postulacion_fkey foreign key (entrevista_id, postulacion_id)
    references empleo.entrevista (id, postulacion_id) on delete restrict;

-- El negocio de una fila no cambia, como su id (CV001). Va después del
-- relleno, que sí lo cambia. También en bloqueo, que ya lo guardaba: la puerta
-- del negocio bloqueado lo lee por ese dato. Una fila hija tampoco cambia de
-- postulación: llevaría la cuenta de una persona a la postulación de otra. Un
-- bloqueo solo deja su postulación al vaciarse ella.
-- reemplaza: el disparador identidad de las seis tablas, que puso
-- nucleo.preparar_tabla (20261209090000_clase_persona.sql), suma negocio_id y,
-- en las cinco que cuelgan de una postulación, postulacion_id.
create or replace trigger identidad before update of id, cuenta_id, negocio_id on empleo.postulacion
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id)
  execute function nucleo.rechazar_cambio_de_identidad();
create or replace trigger identidad before update of id, cuenta_id, negocio_id, postulacion_id on empleo.mensaje
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id
                     or old.postulacion_id is distinct from new.postulacion_id)
  execute function nucleo.rechazar_cambio_de_identidad();
create or replace trigger identidad before update of id, cuenta_id, negocio_id, postulacion_id on empleo.entrevista
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id
                     or old.postulacion_id is distinct from new.postulacion_id)
  execute function nucleo.rechazar_cambio_de_identidad();
create or replace trigger identidad before update of id, cuenta_id, negocio_id, postulacion_id on empleo.postulacion_evento
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id
                     or old.postulacion_id is distinct from new.postulacion_id)
  execute function nucleo.rechazar_cambio_de_identidad();
create or replace trigger identidad before update of id, cuenta_id, negocio_id, postulacion_id on empleo.celular_visto
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id
                     or old.postulacion_id is distinct from new.postulacion_id)
  execute function nucleo.rechazar_cambio_de_identidad();
create or replace trigger identidad before update of id, cuenta_id, negocio_id, postulacion_id on empleo.bloqueo
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id
                     or (new.postulacion_id is not null and old.postulacion_id is distinct from new.postulacion_id))
  execute function nucleo.rechazar_cambio_de_identidad();

-- ---------------------------------------------------------------------------
-- 2. La puerta firmada lleva su clase y su negocio. El texto es
--    nombre|del_negocio|<negocio>|<marca>|<firma> o nombre|sin_negocio||<marca>|<firma>.
--    La firma de la puerta del negocio cubre también el contexto firmado con
--    que se abrió: si se firma otro, la puerta deja de valer, y leerla cuesta
--    una sola firma, como antes de R11. El de antes, de cuatro partes, deja de
--    valer: falla cerrado.
-- ---------------------------------------------------------------------------

-- reemplaza: nucleo.abrir_puerta (20261209090000_clase_persona.sql; su dueño,
-- de 20261215090000_puertas_con_dueno.sql) abre ahora solo para el negocio
-- firmado en la transacción. Sin negocio firmado, CV098. Las puertas que la
-- llaman quedan atadas a su negocio sin cambiar sus cuerpos.
create or replace function nucleo.abrir_puerta(p_puerta text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := nucleo.tenant_actual();
  v_texto text;
begin
  if p_puerta is null or p_puerta !~ '^[a-z][a-z_]*\.[a-z][a-z_]*$' then
    raise exception 'Una puerta se nombra modulo.puerta' using errcode = '22023';
  end if;
  if v_negocio is null then
    raise exception 'La puerta % es de un negocio y no hay un negocio firmado', p_puerta using errcode = 'CV098';
  end if;
  v_texto := p_puerta || '|del_negocio|' || v_negocio::text || '|' || nucleo.marca_de_transaccion();
  -- Firmada junto con el contexto de ahora, que tenant_actual acaba de comprobar.
  perform pg_catalog.set_config('coddvisor.puerta', v_texto || '|' || nucleo.firma_del_contexto(
    v_texto || '|' || pg_catalog.current_setting('coddvisor.contexto', true)), true);
end
$$;
comment on function nucleo.abrir_puerta(text) is
  'Abre la puerta firmada del negocio firmado en la transacción, firmada junto con ese contexto: mientras está abierta y siga firmado el mismo contexto, la puerta ve en las tablas de la persona solo las filas de ese negocio. Sin negocio firmado, CV098. Solo la abren las puertas definer de los módulos, que la cierran antes de devolver. La aplicación no la ejecuta.';

create function nucleo.abrir_puerta_sin_negocio(p_puerta text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_texto text;
begin
  if p_puerta is null or p_puerta !~ '^[a-z][a-z_]*\.[a-z][a-z_]*$' then
    raise exception 'Una puerta se nombra modulo.puerta' using errcode = '22023';
  end if;
  v_texto := p_puerta || '|sin_negocio||' || nucleo.marca_de_transaccion();
  perform pg_catalog.set_config('coddvisor.puerta', v_texto || '|' || nucleo.firma_del_contexto(v_texto), true);
end
$$;
comment on function nucleo.abrir_puerta_sin_negocio(text) is
  'Abre la puerta firmada sin negocio: mientras está abierta, la puerta ve todas las filas de las tablas de la persona. Solo la abren las puertas de la lista APERTURAS_SIN_NEGOCIO del revisor (retirar, olvidar y anonimizar), que la cierran antes de devolver. No depende del contexto: vale aunque la puerta vuelva a firmar otro.';
select nucleo.preparar_puerta('nucleo.abrir_puerta_sin_negocio(text)');
grant execute on function nucleo.abrir_puerta_sin_negocio(text) to coddvisor_puertas_empleo;

-- Lee la puerta de una clase, firmada junto con p_atada (el contexto, para la
-- del negocio; nada, para la sin negocio). Mira primero lo que no cuesta: si
-- la clase no es la pedida, no calcula la marca ni la firma. Así cada consulta
-- firma una sola vez, como antes de R11.
create function nucleo.leer_puerta(p_clase text, p_atada text)
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  v_partes text[] := pg_catalog.string_to_array(pg_catalog.current_setting('coddvisor.puerta', true), '|');
begin
  if coalesce(pg_catalog.array_length(v_partes, 1), 0) <> 5 or v_partes[2] is distinct from p_clase then
    return null;
  end if;
  -- De esta conexión y de esta transacción: copiada de otra, no vale.
  if v_partes[4] is distinct from nucleo.marca_de_transaccion() then
    return null;
  end if;
  if nucleo.firma_del_contexto(pg_catalog.array_to_string(v_partes[1:4], '|') || coalesce('|' || p_atada, ''))
     is distinct from v_partes[5] then
    return null;
  end if;
  return v_partes[3];
end
$$;
comment on function nucleo.leer_puerta(text, text) is
  'El negocio que dice la puerta abierta en esta transacción, si es de esa clase (del_negocio o sin_negocio) y su marca y su firma, junto con lo que la ata (el contexto firmado, para la del negocio), cuadran: el negocio, o vacío para la puerta sin negocio. Si no, NULL: falla cerrado. Solo la usan puerta_sin_negocio y negocio_de_la_puerta.';
select nucleo.preparar_puerta('nucleo.leer_puerta(text,text)');

create function nucleo.puerta_sin_negocio()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(nucleo.leer_puerta('sin_negocio', null) = '', false)
$$;
comment on function nucleo.puerta_sin_negocio() is
  'Si una puerta de la lista sin negocio abrió la puerta firmada en esta transacción. Copiada de otra transacción, escrita a mano o de otra clase, falso. La usa la política puerta_sin_negocio de las tablas de la persona.';
select nucleo.preparar_puerta('nucleo.puerta_sin_negocio()');
grant execute on function nucleo.puerta_sin_negocio() to coddvisor_puertas_empleo;

-- Vale mientras siga firmado el contexto de la apertura: si se firma otro
-- negocio, la firma ya no cuadra y no hay negocio. No vuelve a leer el negocio
-- firmado: la firma de la puerta ya lo cubre.
create function nucleo.negocio_de_la_puerta()
returns uuid language sql stable security definer set search_path = '' as $$
  select nucleo.leer_puerta('del_negocio', coalesce(pg_catalog.current_setting('coddvisor.contexto', true), ''))::uuid
$$;
comment on function nucleo.negocio_de_la_puerta() is
  'El negocio para el que una puerta abrió la puerta firmada en esta transacción, mientras siga firmado el mismo contexto. Si no, NULL: falla cerrado. La usa la política puerta_del_negocio de las tablas de la persona.';
select nucleo.preparar_puerta('nucleo.negocio_de_la_puerta()');
grant execute on function nucleo.negocio_de_la_puerta() to coddvisor_puertas_empleo;

-- No mira la firma: solo sirve para quitar acceso, nunca para darlo. El
-- revisor la acepta solo negada, en el texto exacto de aislamiento.
create function nucleo.hay_puerta()
returns boolean language sql stable set search_path = '' as $$
  select coalesce(pg_catalog.current_setting('coddvisor.puerta', true), '') <> ''
$$;
comment on function nucleo.hay_puerta() is
  'Si hay algo escrito en la puerta de esta transacción, valga o no. Con algo escrito, lo propio de la persona no se ve: una puerta abierta y no cerrada no le deja ver nada a la aplicación, y quien usa una puerta del negocio actúa como el negocio, no como persona.';
revoke all on function nucleo.hay_puerta() from public;
grant execute on function nucleo.hay_puerta() to coddvisor_app, coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- 3. Las políticas de cada tabla de la persona, cada una para quien la usa.
--    aislamiento, para todos: lo propio se ve solo sin ninguna puerta escrita.
--    puerta_sin_negocio, para todo, y las de la puerta del negocio, una por
--    orden (puerta_del_negocio_lee, _anota y _cambia), solo para el rol de
--    las puertas de empleo: la aplicación no nombra las funciones de la puerta.
-- ---------------------------------------------------------------------------
-- contraer: la política aislamiento de las nueve tablas de la persona pierde
-- la rama de la puerta firmada (nucleo.puerta_abierta) y exige que no haya
-- ninguna puerta escrita; la puerta pasa a políticas nuevas, solo para
-- coddvisor_puertas_empleo. Una política solo se cambia en una migración: es
-- seguridad, no un dato del negocio.
do $$
declare
  v_tabla text;
  v_ordenes text[];
  v_orden text;
begin
  foreach v_tabla in array array['perfil_postulante', 'silencio', 'operacion_de_persona', 'postulacion', 'mensaje',
                                 'entrevista', 'postulacion_evento', 'celular_visto', 'bloqueo'] loop
    execute pg_catalog.format(
      'alter policy aislamiento on empleo.%I
         using (not (select nucleo.hay_puerta()) and cuenta_id = (select nucleo.cuenta_actual()))
         with check (not (select nucleo.hay_puerta()) and cuenta_id = (select nucleo.cuenta_actual()))', v_tabla);
    execute pg_catalog.format(
      'create policy puerta_sin_negocio on empleo.%I for all to coddvisor_puertas_empleo
         using ((select nucleo.puerta_sin_negocio())) with check ((select nucleo.puerta_sin_negocio()))', v_tabla);
  end loop;
  -- Las seis que usan las puertas del negocio: cada fila dice su negocio. Una
  -- política por orden, solo las que usan las diez puertas del negocio: leen
  -- las seis; anotan mensajes, entrevistas, pasos y celulares vistos;
  -- cambian postulaciones y entrevistas. Un bloqueo solo lo leen, y una
  -- postulación nunca la crean: una puerta con un error no levanta el bloqueo
  -- que puso la persona ni postula en nombre de nadie. Una orden nueva para
  -- una puerta nueva es otra migración.
  for v_tabla, v_ordenes in
    select t.tabla, t.ordenes from (values
      ('postulacion', array['select', 'update']),
      ('mensaje', array['select', 'insert']),
      ('entrevista', array['select', 'insert', 'update']),
      ('postulacion_evento', array['select', 'insert']),
      ('celular_visto', array['select', 'insert']),
      ('bloqueo', array['select'])) t(tabla, ordenes)
  loop
    foreach v_orden in array v_ordenes loop
      execute pg_catalog.format(
        'create policy %I on empleo.%I for %s to coddvisor_puertas_empleo %s',
        case v_orden when 'select' then 'puerta_del_negocio_lee' when 'insert' then 'puerta_del_negocio_anota'
                     else 'puerta_del_negocio_cambia' end,
        v_tabla, v_orden,
        case v_orden
          when 'select' then 'using (negocio_id = (select nucleo.negocio_de_la_puerta()))'
          when 'insert' then 'with check (negocio_id = (select nucleo.negocio_de_la_puerta()))'
          else 'using (negocio_id = (select nucleo.negocio_de_la_puerta()))
                with check (negocio_id = (select nucleo.negocio_de_la_puerta()))' end);
    end loop;
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- 4. Las tres aperturas sin negocio: retirar, olvidar y anonimizar. Ven filas
--    de una persona en todos los negocios, y vuelven a firmar otro contexto
--    con la puerta abierta. Cada cuerpo es el de la foto de main con
--    nucleo.abrir_puerta cambiada por nucleo.abrir_puerta_sin_negocio, y lo
--    que la revisión de R11 encontró: retirar vacía lo que la persona guardó
--    antes de abrir, y olvidar junta lo de la persona después de abrir.
--    El revisor las tiene en su lista (APERTURAS_SIN_NEGOCIO).
-- ---------------------------------------------------------------------------

-- Una puerta de la persona empieza sin nada escrito en la puerta: con algo
-- escrito, aislamiento no le deja ver lo suyo, y una puerta que lee y después
-- escribe haría su trabajo a medias. Falla entera, CV099, y nada cambia.
-- reemplaza: empleo.revisar_persona (20261209100000_empleo_postulaciones.sql) suma CV099; lo demás es igual.
create or replace function empleo.revisar_persona()
returns uuid language plpgsql stable set search_path = '' as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null then
    raise exception 'Esta puerta pide una cuenta abierta por el portero' using errcode = 'CV058';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Empleo corre en read committed' using errcode = 'CV055';
  end if;
  if nucleo.hay_puerta() then
    raise exception 'Una puerta de la persona empieza sin nada escrito en la puerta' using errcode = 'CV099';
  end if;
  return v_cuenta;
end
$$;

-- reemplaza: empleo.retirar_postulacion (20261210120000_correcciones_de_la_revision_r4.sql) abre la puerta sin negocio y vacía lo que la persona guardó antes de abrirla; lo demás es igual.
create or replace function empleo.retirar_postulacion(p_op_id uuid, p_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('id', p_id));
  v_hecha jsonb;
  v_entrevista uuid;
  v_pasada record;
  v_negocio uuid;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'retirar_postulacion', v_huella);
  if v_hecha is not null then
    return v_hecha ->> 'situacion';
  end if;
  select * into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo' for update;
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  if not exists (select 1 from empleo.transicion t
                 where t.desde = v_postulacion.situacion and t.hacia = 'retirada' and t.quien = 'persona' and t.estado = 'activo') then
    raise exception 'La postulación no se puede retirar en su situación' using errcode = 'CV065';
  end if;
  -- Una aceptada cuya hora ya pasó se hizo: queda realizada, no cancelada.
  for v_pasada in
    update empleo.entrevista set situacion = 'realizada'
      where postulacion_id = p_id and cuenta_id = v_cuenta and situacion = 'aceptada' and inicia_en <= pg_catalog.now()
      returning id, inicia_en
  loop
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_id, v_cuenta, 'entrevista_realizada', 'persona', v_pasada.inicia_en, v_pasada.id);
  end loop;
  -- La entrevista vigente se cancela por la persona: el negocio lo ve y deja de recibir su celular.
  update empleo.entrevista set situacion = 'cancelada', cancelada_por = 'persona', cancelada_en = pg_catalog.now()
    where postulacion_id = p_id and cuenta_id = v_cuenta and situacion in ('propuesta', 'aceptada')
    returning id into v_entrevista;
  if v_entrevista is not null then
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_id, v_cuenta, 'entrevista_cancelada', 'persona', pg_catalog.clock_timestamp(),
              v_entrevista);
  end if;
  -- Lo que la persona guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía. Repetir ese op_id después da CV051. Va antes de vaciar
  -- la conversación: después, sus mensajes ya no llevan su cuenta.
  update empleo.operacion_de_persona o set huella = null, resultado = null
    where o.cuenta_id = v_cuenta and o.tipo = 'escribir_mensaje'
      and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'persona');
  -- La conversación se vacía también, los dos lados: no queda texto ni cuenta
  -- (los checks de empleo.mensaje atan el texto vacío al olvido). Al vaciar la
  -- cuenta, la fila deja de ser de la persona: la puerta deja escribirla.
  perform nucleo.abrir_puerta_sin_negocio('empleo.retirar_postulacion');
  update empleo.mensaje set texto = null, cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id and olvidado_en is null;
  -- Lo que el negocio guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía también, abriendo el negocio solo para eso y sin la cuenta
  -- de la persona (como al olvidar). Repetir ese op_id después da CV051.
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  perform nucleo.firmar_contexto(v_negocio, null);
  update empleo.operacion o set huella = null, resultado = null
    where o.tenant_id = v_negocio and o.tipo = 'escribir_mensaje'
      and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'negocio');
  perform nucleo.firmar_contexto(v_tenant, v_cuenta);
  perform nucleo.cerrar_puerta();
  -- Retirar revoca el consentimiento de esa entrega: la copia se vacía.
  update empleo.postulacion set situacion = 'retirada', copia = null, celular_enviado = null
    where id = p_id and cuenta_id = v_cuenta;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), p_id, v_cuenta, 'retirada', 'persona', pg_catalog.clock_timestamp());
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'retirar_postulacion', p_id, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'retirada'));
  return 'retirada';
end
$$;

-- reemplaza: empleo.olvidar_persona_de (20261211093000_empleo_nucleos_para_trabajos.sql) abre la puerta sin negocio antes de juntar lo de la persona; lo demás es igual.
create or replace function empleo.olvidar_persona_de(p_cuenta uuid, p_anotar_olvido boolean)
returns boolean language plpgsql set search_path = '' as $$
declare
  v_contexto record;
  v_ids uuid[];
  v_id uuid;
  v_olvidada boolean;
begin
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform empleo.trabar_persona(p_cuenta);
  -- Una cuenta del equipo de Coddvisor vigente (o por empezar) no se olvida:
  -- lo que revisó la nombra. Primero se cierra su rol, y no se toca nada.
  if exists (select 1 from control.equipo_coddvisor e
             where e.cuenta_id = p_cuenta and e.estado = 'activo'
               and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)) then
    raise exception 'Una cuenta del equipo de Coddvisor no se olvida mientras su rol siga vigente' using errcode = 'CV072';
  end if;
  -- Olvidar sella como el sistema: su cuenta no queda en actualizado_por de nada.
  perform nucleo.firmar_contexto(v_contexto.tenant, null);
  -- Al vaciar la cuenta, la fila deja de ser de la persona: la puerta deja
  -- escribirla. Se abre antes de juntar lo suyo: así lo ve entero, venga de
  -- donde venga la llamada, y no depende de la puerta de quien llamó.
  perform nucleo.abrir_puerta_sin_negocio('empleo.olvidar_persona');
  -- Sus postulaciones, trabadas en orden de id (el mismo de leer_postulaciones)
  -- antes de vaciarlas: una lectura, una entrevista o un mensaje del negocio a
  -- la vez espera o ya terminó.
  v_ids := array(select p.id from empleo.postulacion p where p.cuenta_id = p_cuenta order by p.id for update);
  update control.postulacion_vista set postulacion_id = null where postulacion_id = any(v_ids);
  -- A quién bloqueó.
  update empleo.bloqueo set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where cuenta_id = p_cuenta;
  -- Sus reportes quedan en su caso, sin su cuenta, y lo que solo se contó, sin su cuenta.
  update control.reporte_de_aviso set cuenta_id = null where cuenta_id = p_cuenta;
  update control.reporte_contado_de_cuenta set cuenta_id = null where cuenta_id = p_cuenta;
  foreach v_id in array v_ids loop
    perform empleo.vaciar_postulacion(v_id);
  end loop;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where cuenta_id = p_cuenta;
  update empleo.perfil_postulante set nombre = null, fecha_nacimiento = null, distrito = null, celular = null,
      presentacion = null, oficios = null, experiencia = null, cuenta_id = null, olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where cuenta_id = p_cuenta;
  update empleo.operacion_de_persona set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where cuenta_id = p_cuenta;
  perform nucleo.cerrar_puerta();
  if p_anotar_olvido then
    insert into control.olvido (id, resumen)
      values (nucleo.uuid_nuevo(), pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_cuenta::text, 'UTF8')), 'hex'))
      on conflict (resumen) do nothing;
  end if;
  v_olvidada := identidad.olvidar_cuenta(p_cuenta);
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_olvidada;
end
$$;

-- reemplaza: empleo.trabajo_anonimizar_vencidos (20261212090000_integrantes.sql) abre la puerta sin negocio; lo demás es igual.
create or replace function empleo.trabajo_anonimizar_vencidos(p_lote integer, p_cursor uuid, p_perfiles boolean default true)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_fila record;
  v_cuenta uuid;
  v_postulaciones integer := 0;
  v_vistas integer := 0;
  v_perfiles integer := 0;
  v_reportes integer := 0;
  v_invitaciones integer := 0;
  v_leidas integer := 0;
  v_cursor uuid;
  v_hasta timestamptz;
  v_sin_uso_desde timestamptz;
  v_leidas_reportes integer;
  v_cuentas uuid[];
  v_espera text;
begin
  perform empleo.revisar_trabajo();
  perform empleo.revisar_lote(p_lote);
  -- Sella como el sistema; la puerta de la clase persona deja ver y vaciar lo de cualquiera.
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.abrir_puerta_sin_negocio('empleo.anonimizar_vencidos');

  -- 1. Las postulaciones de avisos que terminaron (vencieron, o se cerraron
  -- antes) hace más que el plazo de su país vigente hoy.
  -- El plazo más corto de hoy da el rango que sirve con los índices
  -- (aviso_publicado_vence y aviso_publicado_cerrado); después rige el de cada país.
  v_hasta := v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_para_anonimizar_postulacion'));
  for v_fila in
    select p.id, p.cuenta_id from empleo.aviso_publicado a
      join empleo.postulacion p on p.aviso_publicado_id = a.id and p.situacion <> 'olvidada'
      where (a.vence_en < v_hasta or (a.situacion = 'cerrado' and a.actualizado_en < v_hasta))
        and least(a.vence_en, case when a.situacion = 'cerrado' then a.actualizado_en end)
            < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
      order by p.id
      limit p_lote
  loop
    -- Primero el candado de la persona, sin esperar; después la fila, sin
    -- esperar. Si la persona hace algo ahora (postular, retirar, olvidarse),
    -- queda para la próxima vuelta y su fila no queda trabada por esta.
    if v_fila.cuenta_id is not null and not pg_catalog.pg_try_advisory_xact_lock(
         pg_catalog.hashtextextended('empleo.persona|' || v_fila.cuenta_id::text, 0)) then
      continue;
    end if;
    perform 1 from empleo.postulacion p where p.id = v_fila.id and p.situacion <> 'olvidada'
      for update skip locked;
    continue when not found;
    perform empleo.vaciar_postulacion(v_fila.id);
    v_postulaciones := v_postulaciones + 1;
  end loop;

  -- 2. Las vistas más viejas que el plazo pierden su postulación: la lectura sigue contada.
  update control.postulacion_vista v set postulacion_id = null
    where v.id in (
      select x.id from control.postulacion_vista x
        join empleo.postulacion p on p.id = x.postulacion_id
        join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
        where x.postulacion_id is not null
          and x.leido_en < v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_de_vistas'))
          and x.leido_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_de_vistas'))
        order by x.leido_en
        limit p_lote
        for update of x skip locked);
  get diagnostics v_vistas = row_count;

  -- 3. El perfil sin uso: olvido completo, por el camino de olvidar_persona
  -- (D8), salvo si es integrante activo de un negocio o del equipo de
  -- Coddvisor (RF-TAL-20). Una persona no es de un país: rige el plazo de
  -- todo país. Recorre los perfiles (no todas las cuentas) en orden de
  -- cuenta, desde el cursor. No anota control.olvido: si una copia vieja
  -- vuelve, la próxima vuelta lo vence otra vez. Con p_perfiles en falso
  -- (la corrida ya recorrió todos), no la hace.
  if p_perfiles then
    v_sin_uso_desde := v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(null, 'talento.dias_perfil_sin_uso'));
    v_cuentas := array(select f.cuenta_id from empleo.perfil_postulante f
                         where f.cuenta_id is not null and (p_cursor is null or f.cuenta_id > p_cursor)
                         order by f.cuenta_id
                         limit p_lote);
    v_leidas := coalesce(pg_catalog.cardinality(v_cuentas), 0);
    v_cursor := v_cuentas[v_leidas];
    -- Olvidar a una persona no espera a nadie: si otra operación tiene una
    -- fila suya (una lectura, una sesión, un reporte en revisión), la espera
    -- se corta enseguida y la persona queda para la próxima vuelta. Sin esto,
    -- cada persona así esperaba el lock_timeout del proceso (5 s). Solo en
    -- esta fase; al terminarla vuelve el de antes.
    v_espera := pg_catalog.current_setting('lock_timeout');
    perform pg_catalog.set_config('lock_timeout', '50ms', true);
    for v_cuenta in select u from identidad.ultima_entrada_antes_de(v_sin_uso_desde, v_cuentas) u loop
      continue when not pg_catalog.pg_try_advisory_xact_lock(
        pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0));
      -- Con su candado (el que toma también la membresía que nace): si se
      -- volvió integrante de un negocio o entró mientras corría la vuelta, ya
      -- no se olvida.
      continue when identidad.es_integrante(v_cuenta);
      continue when not exists (select 1 from identidad.ultima_entrada_antes_de(v_sin_uso_desde, array[v_cuenta]));
      -- Una cuenta del equipo de Coddvisor con su rol vigente no se olvida (CV072): se salta.
      continue when exists (select 1 from control.equipo_coddvisor e
                            where e.cuenta_id = v_cuenta and e.estado = 'activo'
                              and (e.vigente_hasta is null or v_ahora < e.vigente_hasta));
      begin
        -- Sus postulaciones, sin esperar a nadie: si otra operación tiene una
        -- (retirar un aviso, una lectura), la persona queda para la próxima vuelta.
        perform 1 from empleo.postulacion p where p.cuenta_id = v_cuenta order by p.id for update nowait;
        perform empleo.olvidar_persona_de(v_cuenta, false);
        v_perfiles := v_perfiles + 1;
      exception when lock_not_available or deadlock_detected then
        -- El punto de guardado se deshizo: nada de esta persona cambió.
        null;
      end;
      -- Olvidar cierra la puerta al terminar: se vuelve a abrir para la siguiente.
      perform nucleo.abrir_puerta_sin_negocio('empleo.anonimizar_vencidos');
    end loop;
    perform pg_catalog.set_config('lock_timeout', v_espera, true);
  end if;

  -- 4. La cuenta de quien reportó, pasado el plazo desde que su caso se resolvió.
  update control.reporte_de_aviso r set cuenta_id = null
    where r.id in (
      select x.id from control.reporte_de_aviso x
        join control.revision_del_equipo c on c.id = x.revision_id
        join empleo.aviso_publicado a on a.id = x.aviso_publicado_id
        where x.cuenta_id is not null and c.situacion <> 'pendiente' and c.resuelto_en is not null
          and c.resuelto_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_de_reportes'))
        order by x.id
        limit p_lote
        for update of x skip locked);
  get diagnostics v_reportes = row_count;
  -- Lo que solo se contó con una cuenta: pasado el día, ya no cuenta para su tope.
  update control.reporte_contado_de_cuenta k set cuenta_id = null
    where k.id in (
      select x.id from control.reporte_contado_de_cuenta x
        where x.cuenta_id is not null and x.reportado_en < v_ahora - interval '1 day'
        order by x.reportado_en
        limit p_lote
        for update of x skip locked);
  get diagnostics v_leidas_reportes = row_count;
  v_reportes := v_reportes + v_leidas_reportes;

  -- 5. Las invitaciones que vencieron sin aceptarse: identidad vacía su correo
  -- y el de su alta permitida, sin esperar a nadie (RF-TAL-20). Empleo no
  -- escribe las tablas de identidad: llama su puerta.
  v_invitaciones := identidad.vaciar_invitaciones_vencidas(p_lote);

  perform nucleo.cerrar_puerta();
  return pg_catalog.jsonb_build_object(
    'postulaciones', v_postulaciones,
    'vistas', v_vistas,
    'perfiles', v_perfiles,
    'reportes', v_reportes,
    'invitaciones', v_invitaciones,
    -- Si se leyó un lote entero de perfiles, la próxima llamada sigue desde aquí;
    -- vacío, ya se recorrieron todos.
    'cursor', case when v_leidas = p_lote then v_cursor end);
end
$$;

-- reemplaza: nucleo.preparar_tabla (20261209090000_clase_persona.sql) deja en
-- una tabla nueva de la persona la política aislamiento de R11 y, si su
-- esquema tiene rol de puertas, puerta_sin_negocio para ese rol. Lo demás es
-- igual. Va en la misma migración que el revisor que exige ese texto.
create or replace function nucleo.preparar_tabla(p_tabla regclass, p_clase text)
returns void language plpgsql set search_path = '' as $$
declare
  v_esquema text;
  v_nombre text;
  v_filtro text;
  v_tiene_negocio boolean;
  v_esperada text[];
  v_sellos text[];
begin
  select n.nspname, c.relname into strict v_esquema, v_nombre
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where c.oid = p_tabla;

  if v_esquema = 'public' then
    raise exception '% vive en public: cada tabla va en el esquema de su módulo', p_tabla
      using errcode = 'CV026';
  end if;
  if exists (select 1 from nucleo.tabla_registrada where esquema = v_esquema and tabla = v_nombre) then
    raise exception '%.% ya está registrada', v_esquema, v_nombre using errcode = 'CV003';
  end if;
  -- Una partición no hereda el disparador de truncate de su madre: hasta que
  -- la primera tabla particionada traiga su camino, no se prepara ninguna.
  if exists (select 1 from pg_catalog.pg_class c where c.oid = p_tabla and (c.relkind = 'p' or c.relispartition)) then
    raise exception '% es particionada: todavía no tiene camino', p_tabla using errcode = 'CV032';
  end if;

  v_tiene_negocio := exists (select 1 from pg_catalog.pg_attribute a
    where a.attrelid = p_tabla and a.attname = 'tenant_id' and not a.attisdropped);
  if v_tiene_negocio and p_clase in ('catalogo', 'comun', 'control', 'persona') then
    raise exception '% tiene tenant_id: es de un negocio, no de la clase %', p_tabla, p_clase using errcode = 'CV029';
  end if;
  -- La clave de cada clase: (tenant_id, id) en las de un negocio, (id) en la raíz y en la persona.
  v_esperada := case when p_clase in ('negocio', 'libro', 'custodia') then array['tenant_id', 'id']
                     when p_clase in ('raiz', 'persona') then array['id'] end;
  if v_esperada is not null and v_esperada is distinct from (
      select array_agg(a.attname::text order by k.n)
      from pg_catalog.pg_constraint c
      cross join lateral unnest(c.conkey) with ordinality as k(attnum, n)
      join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum
      where c.conrelid = p_tabla and c.contype = 'p') then
    raise exception 'La clave de % no es (%): es la de la clase %', p_tabla, array_to_string(v_esperada, ', '), p_clase
      using errcode = 'CV030';
  end if;
  -- Los sellos que la base va a llenar (y, en la persona, su cuenta).
  v_sellos := case when p_clase = 'libro' then array['creado_en', 'creado_por']
                   when p_clase in ('raiz', 'negocio', 'custodia', 'comun')
                     then array['creado_en', 'creado_por', 'actualizado_en', 'actualizado_por', 'version']
                   when p_clase = 'persona' then array['cuenta_id', 'creado_en', 'actualizado_en', 'version'] end;
  if v_sellos is not null and exists (
      select 1 from unnest(v_sellos) s(nombre)
      where not exists (select 1 from pg_catalog.pg_attribute a
                        where a.attrelid = p_tabla and a.attname = s.nombre and not a.attisdropped)) then
    raise exception 'A % le faltan sellos: lleva %', p_tabla, array_to_string(v_sellos, ', ') using errcode = 'CV031';
  end if;

  -- El check del registro rechaza una clase desconocida (23514). Dos llamadas a
  -- la vez chocan en la clave del registro: la segunda sale con CV003.
  begin
    insert into nucleo.tabla_registrada (esquema, tabla, clase) values (v_esquema, v_nombre, p_clase);
  exception when unique_violation then
    raise exception '%.% ya está registrada', v_esquema, v_nombre using errcode = 'CV003';
  end;
  execute format('revoke all on table %s from public', p_tabla);

  if p_clase in ('raiz', 'negocio', 'libro', 'custodia') then
    v_filtro := case when p_clase = 'raiz' then 'id' else 'tenant_id' end
      || ' = (select nucleo.tenant_actual())';
    execute format('alter table %s enable row level security', p_tabla);
    execute format('alter table %s force row level security', p_tabla);
    execute format('create policy aislamiento on %s for all using (%s) with check (%s)', p_tabla, v_filtro, v_filtro);
  elsif p_clase = 'persona' then
    -- Lo propio se ve solo sin ninguna puerta escrita. Una puerta firmada lo
    -- deja ver solo al rol de las puertas del esquema, y solo la sin negocio:
    -- una tabla nueva no guarda su negocio, así que la puerta del negocio no
    -- la ve hasta que una migración le ponga negocio_id y su política.
    v_filtro := 'not (select nucleo.hay_puerta()) and cuenta_id = (select nucleo.cuenta_actual())';
    execute format('alter table %s enable row level security', p_tabla);
    execute format('alter table %s force row level security', p_tabla);
    execute format('create policy aislamiento on %s for all using (%s) with check (%s)', p_tabla, v_filtro, v_filtro);
    if nucleo.rol_de_puertas(v_esquema) is not null then
      execute format('create policy puerta_sin_negocio on %s for all to %I using ((select nucleo.puerta_sin_negocio())) with check ((select nucleo.puerta_sin_negocio()))',
        p_tabla, nucleo.rol_de_puertas(v_esquema));
    end if;
  end if;

  case p_clase
    when 'raiz' then
      execute format('grant select on table %s to coddvisor_app, coddvisor_libros', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
      execute format('create trigger identidad before update of id on %s for each row when (old.id is distinct from new.id) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
    when 'negocio' then
      execute format('grant select, insert, update on table %s to coddvisor_app', p_tabla);
      execute format('grant select on table %s to coddvisor_libros', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
      execute format('create trigger identidad before update of tenant_id, id on %s for each row when (old.tenant_id is distinct from new.tenant_id or old.id is distinct from new.id) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
    when 'custodia' then
      execute format('grant select on table %s to coddvisor_app, coddvisor_libros', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
      execute format('create trigger identidad before update of tenant_id, id on %s for each row when (old.tenant_id is distinct from new.tenant_id or old.id is distinct from new.id) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
    when 'comun' then
      execute format('grant select on table %s to coddvisor_app', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
      execute format('create trigger identidad before update of id on %s for each row when (old.id is distinct from new.id) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
    when 'persona' then
      execute format('grant select on table %s to coddvisor_app', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila_de_persona()', p_tabla);
      execute format('create trigger identidad before update of id, cuenta_id on %s for each row when (old.id is distinct from new.id or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
      perform nucleo.prohibir_borrado(p_tabla);
    when 'libro' then
      execute format('grant select on table %s to coddvisor_app', p_tabla);
      execute format('grant select, insert on table %s to coddvisor_libros', p_tabla);
      execute format('create trigger sello before insert on %s for each row execute function nucleo.sellar_libro()', p_tabla);
      execute format('create trigger inmutable before update or delete on %s for each row execute function nucleo.rechazar_cambio_en_libro()', p_tabla);
      execute format('create trigger inmutable_al_vaciar before truncate on %s for each statement execute function nucleo.rechazar_cambio_en_libro()', p_tabla);
      execute format('alter table %s enable always trigger inmutable', p_tabla);
      execute format('alter table %s enable always trigger inmutable_al_vaciar', p_tabla);
    when 'catalogo' then
      execute format('grant select on table %s to coddvisor_app, coddvisor_libros', p_tabla);
    when 'control' then
      null; -- la aplicación no tiene nada en el plano de control
  end case;

  perform nucleo.poner_moneda(p_tabla);
  perform nucleo.poner_estado(p_tabla, p_clase);
end
$$;

-- ---------------------------------------------------------------------------
-- 5. La pregunta de antes se quita.
-- ---------------------------------------------------------------------------
-- contraer: nucleo.puerta_abierta() deja de existir. Desde esta migración
-- ninguna política ni función la nombra: aislamiento ya no la usa,
-- preparar_tabla tampoco, y la puerta se lee con puerta_sin_negocio y
-- negocio_de_la_puerta. Si algo la nombrara, el drop sin cascade frenaría
-- la migración.
drop function nucleo.puerta_abierta();
