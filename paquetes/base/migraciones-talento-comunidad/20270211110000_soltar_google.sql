-- Acertar un código saca al Google que no asegura ese correo (RF-TAL-55,
-- RF-TAL-01; R47 de Talento, T42, decisión 12).
--
-- Quien tuvo un buzón hace años y lo usó en Google seguiría entrando a la cuenta
-- de su dueña de hoy. Cuando alguien acierta un código, y así prueba que el buzón
-- es suyo, ese Google deja de ser de la cuenta y se cierran las sesiones que abrió.
-- Con Gmail no cambia nada: ahí Google responde por el correo. El de una
-- organización se suelta también, porque la base no guarda quién lo aseguraba, y
-- se suma solo la próxima vez que entra.
--
-- Error propio: CV381, quiso nacer una sesión de un Google que ya se soltó.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.es_correo_de_gmail(p_correo text) returns boolean
  language sql immutable
  set search_path = pg_catalog, pg_temp
as $$
  select pg_catalog.right(pg_catalog.lower(p_correo), 10) = '@gmail.com'
$$;
comment on function identidad.es_correo_de_gmail(text) is 'Si el correo es de Gmail: los reparte Google, así que Google responde siempre por ellos (RF-TAL-55). No varía por negocio ni por país. La usan soltar_google y el servidor, al volver de Google.';
revoke execute on function identidad.es_correo_de_gmail(text) from public;
grant execute on function identidad.es_correo_de_gmail(text) to coddvisor_puertas_identidad, coddvisor_autenticacion;

create function identidad.soltar_google(p_cuenta uuid) returns boolean
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  if p_cuenta is null then
    raise exception 'Soltar un Google pide la cuenta' using errcode = '22004';
  end if;
  update control.proveedor_cuenta p set estado = 'eliminado'
    from control.cuenta c
   where c.id = p_cuenta and not identidad.es_correo_de_gmail(c.correo)
     and p.cuenta_id = c.id and p.proveedor = 'google' and p.estado <> 'eliminado';
  if not found then
    return false;
  end if;
  -- La que no dijo cómo nació se cierra también: no se sabe de quién es.
  update control.sesion set estado = 'eliminado'
   where cuenta_id = p_cuenta and estado <> 'eliminado' and coalesce(entro_con, 'google') = 'google';
  return true;
end
$$;
comment on function identidad.soltar_google(uuid) is 'Saca de la cuenta el Google que no asegura su correo y cierra las sesiones que nacieron con él; las de un código siguen (RF-TAL-55). Dice si soltó alguno. Con un correo de Gmail, o sin Google, no cambia nada. La fila queda eliminada, no se borra, y ese Google se puede volver a sumar. La llama Better Auth al entrar con un código, en la misma transacción; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.soltar_google(uuid)');
grant execute on function identidad.soltar_google(uuid) to coddvisor_autenticacion;

-- Quien volvía de Google mientras se soltaba ya había encontrado la cuenta: sin
-- esto, su sesión nacería después y quedaría abierta.
create function identidad.sesion_de_un_google_que_sigue() returns trigger
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  -- En fila con soltarlo: o esta sesión ya se confirmó y soltarlo la cierra, o
  -- espera, y abajo se ve soltado.
  perform 1 from control.proveedor_cuenta p
    where p.cuenta_id = new.cuenta_id and p.proveedor = 'google' for share;
  if found and not exists (select 1 from control.proveedor_cuenta p
                            where p.cuenta_id = new.cuenta_id and p.proveedor = 'google' and p.estado <> 'eliminado') then
    raise exception 'Ese Google ya no es de la cuenta' using errcode = 'CV381';
  end if;
  return new;
end
$$;
comment on function identidad.sesion_de_un_google_que_sigue() is 'Frena una sesión que nace con Google, o sin decir cómo, en una cuenta a la que ya se le soltó y no tiene otro (CV381) (RF-TAL-55). Una cuenta que nunca tuvo Google no se mira.';
select nucleo.preparar_puerta('identidad.sesion_de_un_google_que_sigue()');
create trigger de_un_google_que_sigue before insert on control.sesion
  for each row when (coalesce(new.entro_con, 'google') = 'google')
  execute function identidad.sesion_de_un_google_que_sigue();

-- reemplaza: identidad.sumar_google (20270119150000_sumar_google.sql). Misma firma. Mira solo los Google que siguen, para que uno
-- soltado se pueda volver a sumar; lo demás no cambia.
create or replace function identidad.sumar_google(p_cuenta uuid, p_id_en_proveedor text, p_alcance text) returns boolean
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_de uuid;
  v_vivo boolean;
begin
  if p_cuenta is null or pg_catalog.btrim(coalesce(p_id_en_proveedor, '')) = '' then
    raise exception 'Sumar un Google pide la cuenta y su identificador' using errcode = '22004';
  end if;
  -- En fila con otro Google que llega a la misma cuenta, y con olvidarla.
  perform 1 from control.cuenta c
    where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa'
    for no key update;
  if not found then
    return false;
  end if;
  select p.cuenta_id, p.estado = 'activo' into v_de, v_vivo from control.proveedor_cuenta p
    where p.proveedor = 'google' and p.id_en_proveedor = p_id_en_proveedor and p.estado <> 'eliminado';
  if found then
    return v_de = p_cuenta and v_vivo;
  end if;
  if exists (select 1 from control.proveedor_cuenta p
             where p.cuenta_id = p_cuenta and p.proveedor = 'google' and p.estado <> 'eliminado') then
    return false;
  end if;
  insert into control.proveedor_cuenta (id, cuenta_id, proveedor, id_en_proveedor, alcance)
    values (nucleo.uuid_nuevo(), p_cuenta, 'google', p_id_en_proveedor, p_alcance);
  return true;
exception when unique_violation then
  -- Ese Google se anotó en otra cuenta mientras tanto.
  return false;
end
$$;
comment on function identidad.sumar_google(uuid, text, text) is 'Anota el identificador de Google en la cuenta activa que no tiene ninguno, y dice si quedó con él (RF-TAL-01, RF-TAL-55). Uno soltado no cuenta: se puede volver a sumar. Repetirlo con el mismo responde lo mismo. Falso, sin cambiar nada: si la cuenta ya tiene otro Google, si ese Google es de otra cuenta, o si la cuenta no existe, está suspendida u olvidada. La llama Better Auth, solo cuando Google asegura de quién es el correo; la aplicación no la ejecuta.';
