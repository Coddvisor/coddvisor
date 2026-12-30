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
-- Su identificador se vacía al soltarlo: ya no sirve para nada aquí, nada puede
-- reconocerlo como de la cuenta, y ese Google puede sumarse otra vez o ser de otra.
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
  update control.proveedor_cuenta p set estado = 'eliminado', id_en_proveedor = 'soltado:' || p.id::text
    from control.cuenta c
   where c.id = p_cuenta and not identidad.es_correo_de_gmail(c.correo)
     and p.cuenta_id = c.id and p.proveedor = 'google' and p.estado <> 'eliminado';
  if not found then
    return false;
  end if;
  -- Las toma por su id, como anotar_prueba: así no se traban una a la otra.
  perform 1 from control.sesion s where s.cuenta_id = p_cuenta and s.estado <> 'eliminado'
    order by s.id for no key update;
  -- La que no dijo cómo nació se cierra también: no se sabe de quién es.
  update control.sesion set estado = 'eliminado'
   where cuenta_id = p_cuenta and estado <> 'eliminado' and coalesce(entro_con, 'google') = 'google';
  return true;
end
$$;
comment on function identidad.soltar_google(uuid) is 'Saca de la cuenta el Google que no asegura su correo y cierra las sesiones que nacieron con él; las de un código siguen (RF-TAL-55). Dice si soltó alguno. Con un correo de Gmail, o sin Google, no cambia nada. La fila queda eliminada y sin su identificador, no se borra, y ese Google se puede volver a sumar. La llama Better Auth al entrar con un código, en la misma transacción; la aplicación no la ejecuta.';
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
-- Corre después de sesion_del_sistema (van por orden alfabético): los candados se
-- toman en el mismo orden que al olvidar a la persona.
create trigger solo_de_un_google_que_sigue before insert on control.sesion
  for each row when (coalesce(new.entro_con, 'google') = 'google')
  execute function identidad.sesion_de_un_google_que_sigue();
