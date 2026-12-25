-- Sumarle su Google a una cuenta que nació con un código (RF-TAL-01, RF-TAL-55;
-- R47 de Talento, T5, decisión 4).
--
-- La llama el servidor, con el rol de Better Auth, solo cuando Google asegura de
-- quién es ese correo. Eso lo sabe el servidor y no la base. La base cuida lo
-- demás: que la cuenta no tenga ya un Google y que ese Google no sea de otra.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.sumar_google(p_cuenta uuid, p_id_en_proveedor text, p_alcance text) returns boolean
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
    where p.proveedor = 'google' and p.id_en_proveedor = p_id_en_proveedor;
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
comment on function identidad.sumar_google(uuid, text, text) is 'Anota el identificador de Google en la cuenta activa que no tiene ninguno, y dice si quedó con él (RF-TAL-01, RF-TAL-55). Repetirlo con el mismo responde lo mismo. Falso, sin cambiar nada: si la cuenta ya tiene otro Google, si ese Google es de otra cuenta, o si la cuenta no existe, está suspendida u olvidada. La llama Better Auth, solo cuando Google asegura de quién es el correo; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.sumar_google(uuid, text, text)');
grant execute on function identidad.sumar_google(uuid, text, text) to coddvisor_autenticacion;
