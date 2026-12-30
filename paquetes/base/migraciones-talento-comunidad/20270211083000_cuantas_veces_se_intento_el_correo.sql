-- La lista de invitaciones al equipo dice también cuántas veces se intentó su correo
-- (RF-TAL-52; R44 de Talento, T29). Con el servicio de correo caído, el envío sigue
-- pendiente: sin este dato, la pantalla diría que va en camino cuando no salió.
-- Errores propios: ninguno (usa CV052 y 22023).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: identidad.invitaciones_al_equipo(text, integer) (20270210102000_las_listas_del_equipo.sql). Mismo cuerpo; suma correoIntentos a cada fila.
create or replace function identidad.invitaciones_al_equipo(p_cursor text, p_limite integer) returns jsonb
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_limite integer := identidad.filas_de_la_lista(p_limite, 'identidad.filas_de_las_listas_del_equipo');
  v_despues uuid;
  v_filas jsonb;
  v_ultimo uuid;
  v_hay_mas boolean;
begin
  perform identidad.revisar_quienes();
  if p_cursor is not null then
    if p_cursor !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'El cursor no es de esta lista' using errcode = '22023';
    end if;
    v_despues := p_cursor::uuid;
  end if;
  with pagina as (
    select i.id, i.nombre, i.correo, i.rol_del_equipo, i.numero_de_envio, i.vence_en
      from control.invitacion_al_equipo i
     where i.sistema = nucleo.equipo_sistema_actual() and i.situacion = 'pendiente'
       and i.vence_en > pg_catalog.clock_timestamp()
       and (v_despues is null or i.id < v_despues)
     order by i.id desc
     limit v_limite + 1
  ), estas as (
    select * from pagina order by id desc limit v_limite
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'id', t.id, 'nombre', t.nombre, 'correo', t.correo, 'rol', t.rol_del_equipo,
           'invita', identidad.nombre_que_se_muestra(c.actor_id), 'enviadaEn', c.creado_en,
           'venceEn', t.vence_en, 'envio', t.numero_de_envio, 'correoSituacion', b.situacion, 'correoIntentos', b.intentos)
           order by t.id desc), '[]'::jsonb),
         (select x.id from estas x order by x.id limit 1),
         (select count(*) > v_limite from pagina)
    into v_filas, v_ultimo, v_hay_mas
    from estas t
    -- Quién la mandó por última vez, y cuándo.
    left join lateral (select x.actor_id, x.creado_en from control.cambio_del_equipo x
                        where x.invitacion_id = t.id and x.tipo in ('invitacion_enviada', 'invitacion_reenviada')
                        order by x.creado_en desc, x.id desc limit 1) c on true
    left join control.envio_de_correo b on b.invitacion_id = t.id and b.numero_de_envio = t.numero_de_envio;
  return pg_catalog.jsonb_build_object('filas', v_filas, 'cursor', case when v_hay_mas then v_ultimo end);
end
$$;
comment on function identidad.invitaciones_al_equipo(text, integer) is 'Las invitaciones al equipo que esperan respuesta en el sistema abierto, la más nueva primero (RF-TAL-52): a quién, con qué rol, quién la mandó por última vez y cuándo, hasta cuándo vale, qué envío es y cómo va su correo (pendiente, enviado o fallido) y cuántas veces se intentó: pendiente con uno o más es que no salió y se intenta otra vez. No trae el enlace. Una cerrada o vencida no sale. Por cursor, de identidad.filas_de_las_listas_del_equipo si no se dice y hasta 100; un cursor ajeno, 22023. Solo para quien ve la parte «quienes» (CV052).';
