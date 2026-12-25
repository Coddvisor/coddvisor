-- contraer: control.olvido cambia sus candados por los de una tabla que solo se anexa (los mismos y uno más: tampoco se borra ni se vacía, y siguen encendidos con session_replication_role), y su tipo nace con «cuenta» para lo ya anotado y pierde ese valor en el mismo cambio. No quita ninguna fila ni ningún dato.
--
-- R21 de Talento, solicitud 3, T29 (RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 20.
--
-- La lista para volver a olvidar suma los locales: cada fila dice si lo
-- olvidado es una cuenta o un local. Lo que ya había son cuentas. Una fila
-- nueva sin tipo se rechaza: por eso el valor por omisión sale en el mismo
-- cambio.
--
-- Toma además la forma de una tabla de control que solo se anexa (BD-16),
-- como control.migracion_aplicada: su estado es siempre «activo» y sus
-- candados están siempre encendidos.
--
-- reemplaza: empleo.olvidar_persona_de(uuid, boolean), de 20270119200000 (R21).
-- Cambia una orden: anota la cuenta con su tipo. Lo demás es igual, letra por
-- letra.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table control.olvido
  add column tipo text not null default 'cuenta',
  add constraint olvido_tipo_valido check (tipo in ('cuenta', 'local')),
  add constraint olvido_siempre_activo check (estado = 'activo');
alter table control.olvido alter column tipo drop default;

drop trigger inmutable on control.olvido;
drop trigger sin_borrar on control.olvido;
drop trigger sin_vaciar on control.olvido;
create trigger inmutable before update or delete on control.olvido
  for each row execute function nucleo.rechazar_cambio_en_libro();
create trigger inmutable_al_vaciar before truncate on control.olvido
  for each statement execute function nucleo.rechazar_cambio_en_libro();
alter table control.olvido enable always trigger inmutable;
alter table control.olvido enable always trigger inmutable_al_vaciar;

comment on table control.olvido is 'Cada cuenta o local olvidado, solo por el resumen (SHA-256) de su id, para volver a olvidarlo después de restaurar una copia (RF-TAL-16). Solo se anexa.';
comment on column control.olvido.tipo is 'Qué se olvidó: cuenta (una persona) o local (la dirección de un local de su negocio).';
comment on column control.olvido.resumen is '[personal] SHA-256 en hexadecimal del id de la cuenta o del local que se olvidó. Es un dato personal seudónimo: una integrante olvidada conserva su cuenta con su nombre y su correo (identidad.olvidar_cuenta), y quien lee esta lista y control.cuenta, o tiene una copia, calcula la huella de cada cuenta y sabe quién pidió que la olviden y cuándo.';

create or replace function empleo.olvidar_persona_de(p_cuenta uuid, p_anotar_olvido boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
  -- Lo que le escribió a Coddvisor, respondido o no: sale de la cola y queda vacío (RF-TAL-47).
  update control.mensaje_a_coddvisor
     set cuenta_id = null, texto = null, vaciado_en = pg_catalog.now(), estado = 'eliminado',
         situacion = case when situacion = 'pendiente' then 'cerrado' else situacion end
   where cuenta_id = p_cuenta;
  -- Los términos que aceptó como persona. Lo que aceptó por un negocio es un
  -- libro de ese negocio, y ahí se queda.
  update empleo.terminos_aceptados set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where cuenta_id = p_cuenta;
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
    insert into control.olvido (id, tipo, resumen)
      values (nucleo.uuid_nuevo(), 'cuenta', pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_cuenta::text, 'UTF8')), 'hex'))
      on conflict (resumen) do nothing;
  end if;
  -- Sus códigos para entrar, por la huella de su correo: antes de vaciarlo, que
  -- después ya no se encuentran (RF-TAL-55).
  perform identidad.olvidar_codigos_de(p_cuenta);
  v_olvidada := identidad.olvidar_cuenta(p_cuenta);
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_olvidada;
end
$function$;
comment on function empleo.olvidar_persona_de(uuid, boolean) is 'El núcleo de olvidar a una persona (RF-TAL-16), con su candado: si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía cada postulación suya (empleo.vaciar_postulacion), las vistas de los negocios (la lectura sigue contada), sus bloqueos, la cuenta de sus reportes, lo que le escribió a Coddvisor, los términos que aceptó, su perfil, sus operaciones guardadas y sus códigos para entrar (identidad.olvidar_codigos_de), sin tocar los libros. Sella como el sistema y vuelve al contexto de quien llamó. Si se pide, anota el resumen de su cuenta en control.olvido, con tipo «cuenta». Olvida su identidad si nunca fue integrante de un negocio (identidad.olvidar_cuenta) y devuelve si quedó olvidada. La llaman empleo.olvidar_persona y el trabajo anonimizar_vencidos; la aplicación no la ejecuta.';
