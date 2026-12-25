-- El portero firma qué partes del panel del equipo abre (RF-TAL-25; R50 de
-- Talento, T1, T6 y T7).
--
-- Hasta hoy el portero abría a la persona del equipo entera o no la abría, y
-- cada puerta preguntaba si su rol tiene la parte. Ahora firma además qué partes
-- quedaron abiertas en esta transacción, y cada puerta pide las dos cosas: que
-- el rol tenga la parte y que esté abierta. Con el código de la app se abren
-- todas, como siempre. Sin el código, solo las que diga
-- identidad.partes_de_la_entrada, que aquí no devuelve ninguna: este archivo
-- ordena y no cambia quién entra. La base de Talento escribe su versión en su
-- carpeta (plan de R50, decisión 5); la del ERP pide el código siempre.
--
-- Falla cerrado: sin firma, con una cambiada a mano, de otra transacción o de
-- otra persona, no hay ninguna parte abierta. Una función que firme a la persona
-- del equipo sin firmar sus partes no abre nada.
--
-- Errores propios: ninguno (usa CV035).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- La firma de las partes, igual a la del sistema (nucleo.firmar_equipo_de)
-- ---------------------------------------------------------------------------
-- «*» son todas: no es el nombre de ninguna parte, que solo lleva letras y «_».
create function nucleo.firmar_partes_del_equipo(p_cuenta uuid, p_todas boolean, p_partes text[]) returns void
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_texto text := coalesce(p_cuenta::text, '') || '|equipo_partes|'
    || case when p_todas then '*' else coalesce(pg_catalog.array_to_string(p_partes, ','), '') end
    || '|' || nucleo.marca_de_transaccion();
begin
  perform pg_catalog.set_config('coddvisor.equipo_partes', v_texto || '|' || nucleo.firma_del_contexto(v_texto), true);
end
$$;
comment on function nucleo.firmar_partes_del_equipo(uuid, boolean, text[]) is 'Fija qué partes del panel abrió el portero a la persona del equipo, firmadas con ella y con la transacción: todas («*») o solo las de la lista. Solo la llama portero.abrir_equipo_de; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('nucleo.firmar_partes_del_equipo(uuid, boolean, text[])');

create function nucleo.partes_abiertas_del_equipo() returns text[]
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_valor text := pg_catalog.current_setting('coddvisor.equipo_partes', true);
  v_partes text[];
begin
  if v_valor is null or v_valor = '' then
    return '{}';
  end if;
  v_partes := pg_catalog.string_to_array(v_valor, '|');
  if pg_catalog.array_length(v_partes, 1) <> 5 or v_partes[2] <> 'equipo_partes'
     or v_partes[4] is distinct from nucleo.marca_de_transaccion()
     or nucleo.firma_del_contexto(pg_catalog.array_to_string(v_partes[1:4], '|')) is distinct from v_partes[5] then
    return '{}';
  end if;
  -- Las partes valen solo para la persona del equipo que abrió el portero.
  if v_partes[1] = '' or v_partes[1]::uuid is distinct from nucleo.equipo_actual() then
    return '{}';
  end if;
  return pg_catalog.string_to_array(v_partes[3], ',');
end
$$;
comment on function nucleo.partes_abiertas_del_equipo() is 'Las partes del panel que el portero abrió a la persona del equipo en esta transacción: «*» si dio su código, o solo las de su entrada. Sin persona abierta, sin firma o con la firma rota, ninguna: falla cerrado. La usa identidad.equipo_puede, que pide además que el rol tenga la parte.';
select nucleo.preparar_puerta('nucleo.partes_abiertas_del_equipo()');
grant execute on function nucleo.partes_abiertas_del_equipo() to coddvisor_puertas_identidad;

-- ---------------------------------------------------------------------------
-- Qué abre una entrada sin el código: aquí, nada
-- ---------------------------------------------------------------------------
create function identidad.partes_de_la_entrada(p_cuenta uuid, p_sesion uuid, p_sistema text) returns text[]
  language sql security definer
  set search_path = pg_catalog, pg_temp
as $$
  select '{}'::text[]
$$;
comment on function identidad.partes_de_la_entrada(uuid, uuid, text) is 'Qué partes del panel del equipo abre esa sesión sin el código de la app. En esta base, ninguna: el código se pide siempre.';
select nucleo.preparar_puerta('identidad.partes_de_la_entrada(uuid, uuid, text)');
grant execute on function identidad.partes_de_la_entrada(uuid, uuid, text) to coddvisor_puertas_nucleo;

-- ---------------------------------------------------------------------------
-- El portero y la pregunta por la parte
-- ---------------------------------------------------------------------------
-- reemplaza: portero.abrir_equipo_de(text, uuid, uuid, text) (20261231120000_el_equipo_en_el_sistema_de_su_llave.sql). Misma firma; con el código abre todas las partes, como antes, y sin él abre solo las que diga identidad.partes_de_la_entrada. Si no hay ninguna, no abre nada y devuelve falso, como antes.
create or replace function portero.abrir_equipo_de(p_llave text, p_cuenta uuid, p_sesion uuid, p_sistema text) returns boolean
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_sistema_de_la_llave text := portero.sistema_de_la_llave(p_llave);
  v_con_codigo boolean;
  v_partes text[] := '{}';
begin
  perform nucleo.firmar_sistema(v_sistema_de_la_llave);
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.firmar_equipo(null);
  perform nucleo.firmar_equipo_de(null, null);
  perform nucleo.firmar_partes_del_equipo(null, false, null);
  if p_sistema is distinct from v_sistema_de_la_llave
     or not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa')
     or not identidad.es_del_equipo_en(p_cuenta, p_sistema) then
    return false;
  end if;
  v_con_codigo := exists (select 1 from control.segundo_paso_dado d
                          join control.sesion s on s.id = d.sesion_id
                          where d.cuenta_id = p_cuenta and d.sesion_id = p_sesion and d.estado = 'activo'
                            and d.vence_en > pg_catalog.now()
                            and s.cuenta_id = p_cuenta and s.estado = 'activo' and s.vence_en > pg_catalog.now());
  if not v_con_codigo then
    v_partes := coalesce(identidad.partes_de_la_entrada(p_cuenta, p_sesion, p_sistema), '{}');
    if pg_catalog.cardinality(v_partes) = 0 then
      return false;
    end if;
  end if;
  perform nucleo.firmar_contexto(null, p_cuenta);
  perform nucleo.firmar_equipo(p_cuenta);
  perform nucleo.firmar_equipo_de(p_cuenta, p_sistema);
  perform nucleo.firmar_partes_del_equipo(p_cuenta, v_con_codigo, v_partes);
  return true;
end
$$;
comment on function portero.abrir_equipo_de(text, uuid, uuid, text) is 'Abre a la persona del equipo de Coddvisor en el sistema de la llave, sin abrir ningún negocio, si el sistema pedido es ese y si hoy tiene su acceso en él. Firma qué partes del panel quedan abiertas: todas, si dio el código de su app en esta sesión y sigue vigente; si no, solo las que su entrada abre sin el código (identidad.partes_de_la_entrada). Firma el sistema con la persona, y antes el sistema de la llave: con la de un sistema que pide acceso, ninguna puerta abre después un negocio que no lo tiene (CV148). Si ninguna parte queda abierta, no abre nada y devuelve falso: la llave de un servidor no abre al equipo en otro sistema. El sistema lo pone la aplicación, nunca la solicitud.';

-- reemplaza: identidad.equipo_puede(text) (20261219090000_portero_del_equipo_con_sistema.sql). Misma firma y misma regla del rol; pide además que el portero haya abierto esa parte en esta transacción.
create or replace function identidad.equipo_puede(p_parte text) returns boolean
  language sql
  security definer
  set search_path = pg_catalog, pg_temp
as $$
    select coalesce((
      select true
      from control.equipo_coddvisor e
      join control.rol_del_equipo r on r.codigo = e.rol_del_equipo
      join control.parte_del_rol_del_equipo p on p.rol_codigo = r.codigo
      cross join (select pg_catalog.clock_timestamp() as ahora) h
      where e.cuenta_id = nucleo.equipo_actual()
        and e.sistema = nucleo.equipo_sistema_actual()
        and nucleo.partes_abiertas_del_equipo() && array['*', p_parte]
        and e.estado = 'activo'
        and e.vigente_desde <= h.ahora
        and (e.vigente_hasta is null or h.ahora < e.vigente_hasta)
        and r.estado = 'activo'
        and r.vigente_desde <= h.ahora
        and (r.vigente_hasta is null or h.ahora < r.vigente_hasta)
        and p.estado = 'activo'
        and p.parte = p_parte
        and p.vigente_desde <= h.ahora
        and (p.vigente_hasta is null or h.ahora < p.vigente_hasta)
      limit 1
    ), false)
$$;
comment on function identidad.equipo_puede(text) is 'Si la persona del equipo abierta por el portero puede usar hoy esa parte del panel (cifras, cola, mensajes, quienes o accesos): su rol, en el sistema en que se abrió y a la hora del reloj, la tiene, y el portero la abrió en esta transacción, con el código de su app o con su entrada. Sin persona, sin sistema o sin partes abiertas, falso: falla cerrado.';

create function identidad.mis_partes_sin_codigo() returns text[]
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
  select '{}'::text[]
$$;
comment on function identidad.mis_partes_sin_codigo() is 'Qué partes del panel del equipo puede abrir la cuenta abierta entrando otra vez, sin el código de la app: dice qué ofrecer y no abre nada. En esta base, ninguna.';
select nucleo.preparar_puerta('identidad.mis_partes_sin_codigo()');
grant execute on function identidad.mis_partes_sin_codigo() to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Quién ve el panel: la última vez cuenta también la entrada
-- ---------------------------------------------------------------------------
-- reemplaza: identidad.vigentes_del_equipo() (20261221120000_panel_del_equipo.sql). Misma firma; la última vez es lo más reciente entre su último código y su última entrada a ese sistema desde que tiene el rol. Así se nota una entrada que no fue de la persona, y no se dice cuándo usó el sistema antes de ser del equipo.
create or replace function identidad.vigentes_del_equipo()
  returns table (cuenta_id uuid, nombre text, rol_del_equipo text, vigente_desde timestamptz, ultima_vez timestamptz)
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
    select e.cuenta_id, c.nombre, e.rol_del_equipo, e.vigente_desde,
           greatest((select max(d.creado_en) from control.segundo_paso_dado d where d.cuenta_id = e.cuenta_id),
                    (select max(s.creado_en) from control.sesion s
                      where s.cuenta_id = e.cuenta_id and s.sistema_codigo = e.sistema
                        and s.creado_en >= e.vigente_desde))
    from control.equipo_coddvisor e
    join control.cuenta c on c.id = e.cuenta_id
    join control.rol_del_equipo r on r.codigo = e.rol_del_equipo
    cross join (select pg_catalog.clock_timestamp() as ahora) h
    where identidad.revisar_quienes()
      and e.sistema = nucleo.equipo_sistema_actual() and e.estado = 'activo'
      and e.vigente_desde <= h.ahora and (e.vigente_hasta is null or h.ahora < e.vigente_hasta)
      and r.estado = 'activo'
      and r.vigente_desde <= h.ahora and (r.vigente_hasta is null or h.ahora < r.vigente_hasta)
      and exists (select 1 from control.parte_del_rol_del_equipo p
                   where p.rol_codigo = r.codigo and p.estado = 'activo'
                     and p.vigente_desde <= h.ahora and (p.vigente_hasta is null or h.ahora < p.vigente_hasta))
$$;
comment on function identidad.vigentes_del_equipo() is 'Quién tiene, a la hora del reloj y en el sistema abierto, una fila vigente en el equipo con un rol que rige y ve al menos una parte: su cuenta, su nombre (vacío si se olvidó), su rol, desde cuándo y su última vez: lo más reciente entre su último código y su última entrada a ese sistema desde que tiene ese rol (vacía si todavía no entró). Pide una persona del equipo abierta cuyo rol ve la parte «quienes» (CV052). La llama solo empleo.quienes_ven_el_panel; la aplicación no la ejecuta.';

-- ---------------------------------------------------------------------------
-- Lo que la base decía del código, al día
-- ---------------------------------------------------------------------------
comment on function nucleo.equipo_actual() is 'La persona del equipo de Coddvisor que abrió el portero en esta transacción, con el código de su app o con una entrada que abre alguna parte. No dice qué puede: cada función pregunta su parte con identidad.equipo_puede. Sin persona abierta, NULL: falla cerrado.';
comment on table control.equipo_coddvisor is 'Las personas del equipo de Coddvisor y el sistema donde tienen su rol (decisión D4). El piso (la fundadora y un administrador del repositorio) y lo que da un pedido de acceso entre sistemas. No son de ningún negocio. Entran con el código de su app; qué partes del panel se abren sin él lo dice identidad.partes_de_la_entrada. Se llama así para no confundirla con un integrante de un negocio.';
comment on column control.equipo_coddvisor.requiere_segundo_paso is 'Siempre verdadero: a nadie del equipo se le quita el código entero. Las partes del panel que se abren solo con la entrada, y por cuánto, van aparte (identidad.partes_de_la_entrada).';
comment on table control.segundo_paso is 'La app de códigos de cada cuenta que la anotó: la pide el panel del equipo de Coddvisor, salvo las partes que se abren solo con la entrada, y lo que da acceso en un negocio (invitar, cambiar el rol, reactivar). El secreto lo cifra el servidor con su llave: con la base en la mano no se generan códigos.';
comment on table control.parte_del_rol_del_equipo is 'Qué parte del panel del equipo ve cada rol, con fecha: cifras, cola, mensajes, quienes o accesos. El código pregunta por la parte, nunca por el nombre del rol.';
comment on column control.parte_del_rol_del_equipo.parte is 'La parte del panel: cifras, cola, mensajes (abrir y marcar lo que alguien le escribió a Coddvisor), quienes o accesos.';
