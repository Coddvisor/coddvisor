-- Olvidar lo de Mi gente (RF-TAL-16, RF-TAL-20, RF-TAL-64; R57 de Talento, T4). Plan:
-- arquitectura/talento/rondas/r57-mi-gente, decisión 1.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.olvidar_de_mi_gente(p_ids uuid[]) returns void
  language sql
  set search_path = pg_catalog, pg_temp
as $$
  update empleo.operacion_de_persona o set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where o.cuenta_id is not null
      -- Una sola lista y no un «o»: con el «o», recorre la tabla entera cada vez.
      and o.resultado_id = any (array(
            select x.id from pg_catalog.unnest(p_ids) as x(id)
            union all
            select l.id from empleo.llamado l where l.mi_gente_id = any (p_ids)));
  update empleo.llamado set cuenta_id = null, mi_gente_id = null, situacion = 'olvidada', respondida_en = null,
      olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where mi_gente_id = any (p_ids) and cuenta_id is not null;
  update empleo.mi_gente set cuenta_id = null, situacion = 'olvidada', nombre = null, puesto = null,
      postulacion_id = null, terminada_en = pg_catalog.now(), olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where id = any (p_ids) and cuenta_id is not null;
$$;
comment on function empleo.olvidar_de_mi_gente(uuid[]) is 'Vacía la cuenta, el nombre, el puesto y la postulación de las filas dadas de Mi gente, de sus llamados y de las operaciones guardadas que los nombran (RF-TAL-64, RF-TAL-20). Quien la llama tiene abierta la puerta sin negocio. La aplicación no la ejecuta.';
revoke all on function empleo.olvidar_de_mi_gente(uuid[]) from public;
grant execute on function empleo.olvidar_de_mi_gente(uuid[]) to coddvisor_puertas_empleo;

-- reemplaza: empleo.vaciar_postulacion(uuid). Mismo cuerpo; vacía además lo de Mi gente que nació de ella, salvo a quien sigue en la lista.
-- Y busca las operaciones guardadas en una sola lista: con un «o» recorría la tabla
-- entera por cada postulación (70 ms con un millón de operaciones; ahora, 1 ms).
CREATE OR REPLACE FUNCTION empleo.vaciar_postulacion(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_negocio uuid;
  v_gente uuid[];
begin
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  -- La conversación entera, también lo que escribió el negocio: no queda texto ni cuenta.
  update empleo.mensaje set texto = null, cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  update empleo.entrevista set cuenta_id = null, situacion = 'olvidada', olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where postulacion_id = p_id;
  -- Cuándo vio el negocio su celular y si silenció la conversación.
  update empleo.celular_visto set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  update empleo.silencio set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  -- Lo que el negocio guardó para repetir sus mensajes lleva la huella del
  -- texto: se vacía abriendo el negocio solo para eso, y se vuelve al
  -- contexto de quien llamó. Repetir ese op_id después da CV051.
  select d.negocio_id into v_negocio from empleo.postulacion p
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
    where p.id = p_id;
  if v_negocio is not null then
    perform nucleo.firmar_contexto(v_negocio, null);
    update empleo.operacion o set huella = null, resultado = null
      where o.tenant_id = v_negocio and o.tipo = 'escribir_mensaje'
        and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'negocio');
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  end if;
  -- El bloqueo hecho desde esta postulación pierde la postulación y sigue
  -- valiendo para la persona y el negocio (RF-TAL-13): la cuenta queda en el
  -- bloqueo, no ligada a la postulación vaciada. Olvidar a la persona entera
  -- (olvidar_persona_de) vacía antes la cuenta de sus bloqueos, que ya no
  -- ligan a nadie y conservan su postulación. Las operaciones guardadas
  -- de la persona que apuntan a la postulación, a sus mensajes o a sus
  -- entrevistas se vacían: su cuenta y la huella de lo que escribió la
  -- volvían a ligar a la postulación vaciada (revisión adversaria de R5).
  update empleo.bloqueo set postulacion_id = null where postulacion_id = p_id and cuenta_id is not null;
  -- Mi gente (RF-TAL-64): quien sigue en la lista sigue, con su nombre y su permiso,
  -- y solo pierde la postulación. A quien se le preguntaba, o ya no está, se le
  -- vacía la cuenta: volvería a decir de quién era la postulación.
  update empleo.mi_gente set postulacion_id = null where postulacion_id = p_id and situacion = 'guardada';
  v_gente := array(select g.id from empleo.mi_gente g where g.postulacion_id = p_id and g.cuenta_id is not null order by g.id for update);
  perform empleo.olvidar_de_mi_gente(v_gente);
  update empleo.operacion_de_persona o set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where o.cuenta_id is not null
      and o.resultado_id = any (array(
            select p_id
            union all
            select m.id from empleo.mensaje m where m.postulacion_id = p_id
            union all
            select e.id from empleo.entrevista e where e.postulacion_id = p_id));
  -- Vaciada u olvidada, la postulación queda eliminado, como lo que cuelga de
  -- ella: una sola forma para los dos caminos, y el aviso deja de contarla
  -- (R10, decisión 14).
  update empleo.postulacion set copia = null, celular_enviado = null, cuenta_id = null, situacion = 'olvidada',
      olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where id = p_id;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where postulacion_id = p_id;
end
$function$;

-- reemplaza: empleo.olvidar_persona_de(uuid, boolean). Mismo cuerpo; vacía además lo suyo en Mi gente.
CREATE OR REPLACE FUNCTION empleo.olvidar_persona_de(p_cuenta uuid, p_anotar_olvido boolean)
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
  -- En qué listas de Mi gente estuvo y a qué la invitaron (RF-TAL-64). Primero su
  -- lugar, trabado en orden de id, y después sus llamados, como al sacarla: quien la
  -- está invitando termina antes y se ve aquí, o ya no la encuentra.
  perform 1 from empleo.mi_gente g where g.cuenta_id = p_cuenta order by g.id for update;
  update empleo.llamado set cuenta_id = null, mi_gente_id = null, situacion = 'olvidada', respondida_en = null,
      olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where cuenta_id = p_cuenta;
  update empleo.mi_gente set cuenta_id = null, situacion = 'olvidada', nombre = null, puesto = null,
      postulacion_id = null, terminada_en = pg_catalog.now(), olvidado_en = pg_catalog.now(), estado = 'eliminado'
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
  -- Hasta qué novedad vio, como persona y en cada negocio (RF-TAL-63).
  update empleo.novedades_vistas
     set cuenta_id = null, negocio_id = null, visto_hasta = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
   where cuenta_id = p_cuenta;
  foreach v_id in array v_ids loop
    perform empleo.vaciar_postulacion(v_id);
  end loop;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where cuenta_id = p_cuenta;
  perform empleo.vaciar_perfil_de(p_cuenta);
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

-- reemplaza: empleo.queda_algo_de(uuid, uuid). Mismo cuerpo; mira además Mi gente y sus llamados.
CREATE OR REPLACE FUNCTION empleo.queda_algo_de(p_cuenta uuid, p_antes_de uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select exists (select 1 from empleo.perfil_postulante x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.postulacion x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.postulacion_evento x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.entrevista x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.mensaje x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.celular_visto x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.silencio x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.bloqueo x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.mi_gente x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.llamado x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.operacion_de_persona x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.terminos_aceptados x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.novedades_vistas x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from control.reporte_de_aviso x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from control.reporte_contado_de_cuenta x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from control.mensaje_a_coddvisor x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
$function$;
comment on function empleo.vaciar_postulacion(uuid) is 'Vacía una postulación: su copia, su celular y su cuenta (queda olvidada y eliminado, como lo que cuelga de ella, y el aviso deja de contarla), su línea de tiempo, su conversación entera, sus entrevistas, las veces que el negocio vio el celular, su silencio, la postulación del bloqueo hecho desde ella (el bloqueo sigue valiendo para la persona y el negocio), las operaciones guardadas de la persona que apuntan a ella, a sus mensajes o a sus entrevistas (sin cuenta, huella ni resultado) y la huella de los mensajes del negocio en sus operaciones. No toca los libros, ni las lecturas del negocio, ni los reportes o el perfil de la persona. Pide la puerta de la clase persona abierta y la postulación trabada; vuelve al contexto de quien llamó. La llaman empleo.olvidar_persona_de y el trabajo anonimizar_vencidos; la aplicación no la ejecuta. Vacía además lo de Mi gente que nació de ella; quien sigue en la lista solo pierde la postulación (RF-TAL-64).';
comment on function empleo.olvidar_persona_de(uuid, boolean) is 'El núcleo de olvidar a una persona (RF-TAL-16), con su candado: si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía cada postulación suya (empleo.vaciar_postulacion), las vistas de los negocios (la lectura sigue contada), sus bloqueos, la cuenta de sus reportes, lo que le escribió a Coddvisor, los términos que aceptó, su perfil, sus operaciones guardadas y sus códigos para entrar (identidad.olvidar_codigos_de), sin tocar los libros. Sella como el sistema y vuelve al contexto de quien llamó. Si se pide, anota el resumen de su cuenta en control.olvido, con tipo «cuenta». Olvida su identidad si nunca fue integrante de un negocio (identidad.olvidar_cuenta) y devuelve si quedó olvidada. La llaman empleo.olvidar_persona, el trabajo anonimizar_vencidos y, al restaurar una copia, empleo.volver_a_olvidar; la aplicación no la ejecuta. También vacía hasta qué novedad vio, como persona y en cada negocio (RF-TAL-63). Vacía además lo suyo en Mi gente (RF-TAL-64).';
comment on function empleo.queda_algo_de(uuid, uuid) is 'Si algo de Talento guardado antes que ese id todavía nombra a esa cuenta (RF-TAL-16): su perfil, sus postulaciones con lo que cuelga de ellas, sus bloqueos, sus operaciones, los términos que aceptó, sus reportes y lo que le escribió a Coddvisor. No mira control.cuenta: quien es integrante de un negocio la conserva al olvidarse. Lo que guardó después de olvidarse no cuenta, porque puede volver a usar Talento. Se mide por el id, un UUIDv7 que nace al guardar, y no por creado_en, que es cuando empezó la transacción: una que empezó antes de olvidarla y guardó después, con su turno, parecería anterior para siempre. Pide la puerta sin negocio abierta: sin ella no ve nada. Una tabla nueva con la cuenta de una persona se suma aquí: lo exige volver-a-olvidar.test.ts. También mira hasta qué novedad vio (RF-TAL-63). Mira también Mi gente y sus llamados (RF-TAL-64).';
