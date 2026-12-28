-- Lo que el servidor y la vigía leen de los códigos para entrar (RF-TAL-55; R47 de
-- Talento, T16, T18 y T25).
--
-- identidad.regla no la lee Better Auth, y el servidor necesita cuatro de sus números:
-- las cifras, para calcular el código; los minutos, para decirlos en el correo y en la
-- pantalla; los segundos entre un código y otro; y los intentos, para decir por qué uno
-- dejó de servir. La vigía cuenta los códigos sin
-- leer la tabla: recibe solo cuentas, nunca una huella.
-- Errores propios: ninguno. Usa CV041.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.numeros_del_codigo() returns jsonb
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
  select pg_catalog.jsonb_build_object(
    'cifras', identidad.regla_de('identidad.cifras_del_codigo'),
    'minutos', identidad.regla_de('identidad.minutos_del_codigo'),
    'segundosEntreCodigos', identidad.regla_de('identidad.segundos_entre_codigos'),
    'intentos', identidad.regla_de('identidad.intentos_del_codigo'))
$$;
comment on function identidad.numeros_del_codigo() is 'Los números de los códigos para entrar que el servidor usa y la persona lee (RF-TAL-55): cuántas cifras tiene, cuántos minutos vale, cuántos segundos se esperan para pedir otro y cuántas veces se puede escribir mal. Una regla que falta es CV041. La llama Better Auth; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.numeros_del_codigo()');
grant execute on function identidad.numeros_del_codigo() to coddvisor_autenticacion;

create function identidad.contar_codigos(p_horas integer) returns jsonb
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_dias integer := identidad.regla_de('identidad.dias_para_vaciar_un_codigo');
begin
  -- Pasado su plazo la fila está vacía y ya no dice si se acertó.
  if p_horas is null or p_horas < 1 or p_horas > v_dias * 24 then
    raise exception 'Las horas van de 1 a las que dura un código sin vaciar' using errcode = '22023';
  end if;
  return (
    select pg_catalog.jsonb_build_object(
      'pedidos', count(*),
      'salieron', count(*) filter (where c.envio = 'salio'),
      'acertados', count(*) filter (where c.situacion in ('acertado', 'usado')),
      'vencidos', count(*) filter (where c.situacion = 'pendiente' and c.vence_en <= v_ahora))
      from control.codigo_de_entrada c
     where c.vaciado_en is null and c.pedido_en > v_ahora - pg_catalog.make_interval(hours => p_horas));
end
$$;
comment on function identidad.contar_codigos(integer) is 'Cuántos códigos para entrar se pidieron en las últimas p_horas, cuántos salieron, cuántos se acertaron y cuántos vencieron sin acertar (RF-TAL-55). Solo cuentas: nunca de quién. Los de una persona olvidada no se cuentan. La llama la vigía, con el rol de los trabajos; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.contar_codigos(integer)');
grant execute on function identidad.contar_codigos(integer) to coddvisor_trabajos;
