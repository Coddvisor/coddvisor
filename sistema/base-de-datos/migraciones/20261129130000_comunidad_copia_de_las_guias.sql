-- La comunidad, etapa 2: cuándo corre la copia de las guías, y qué trae entero.
--
-- Sigue la sección 10 de arquitectura/propuestas/comunidad-etapa-2.md: «el
-- servicio la corre como mucho una vez por hora, cuando alguien pide una
-- página». El servicio corre en varias copias que nacen y mueren solas: si cada
-- una recordara en su memoria cuándo copió, cada copia nueva copiaría de nuevo,
-- y casi siempre la lista entera. Por eso la fundadora decidió el 29-nov-2026
-- que eso lo guarde la base, en una fila por país.
--
-- Qué trae:
--   * comunidad.copia_de_las_guias (reservada): de cada país, cuándo se tomó la
--     última copia, cuándo terminó entera, y desde qué marca del sitio basta con
--     lo liviano (el id, la marca y el «A mí también me pasa» de cada pregunta).
--   * comunidad.tomar_la_copia_de_guias: la puerta con que una copia del
--     servicio pregunta si le toca copiar. A una sola le dice que sí cada vez
--     que pasa el tiempo del ajuste; a las demás, que no.
--   * comunidad.terminar_la_copia_de_guias: la puerta con que esa copia avisa
--     que leyó la lista entera. Desde ahí, lo que no cambió viaja liviano.
--   * comunidad.tambien_de_guia: la puerta con que la copia pone al día el «A mí
--     también me pasa» de una pregunta que viajó liviana.
--   * Dos ajustes de cada país: copia_de_guias_cada_minutos (60) y
--     copia_de_guias_margen_minutos (10).
--
-- Desde qué marca basta lo liviano. Lo dice la base, no el servicio:
--   la marca más nueva que vio la copia, menos lo que tardó la copia (de que se
--   tomó a que terminó) y el margen del ajuste.
-- Así una pregunta que el equipo cambió mientras la copia leía otra página
-- viaja entera la vez siguiente: su marca es más nueva que el momento en que
-- empezó la copia, y ese momento es más nuevo que el corte. Si la marca de
-- alguna pregunta falló al copiarse, el corte queda antes de ella: viaja entera
-- otra vez hasta que se copie. Una copia que no termina no mueve nada.
--
-- Estados que la tabla hace imposibles:
--   * terminada sin haberse tomado nunca (después de terminar, la que toma la
--     siguiente deja la toma más nueva que el término: eso sí cabe);
--   * un corte sin una copia terminada, o un corte posterior a la toma de la copia
--     (la toma solo sube, así que eso vale siempre).
--
-- Códigos de error nuevos: ninguno. Lo que no tiene forma es CV332 (carga_invalida).
--
-- Solo agrega. No toca ninguna fila de lo que ya existe.

-- ---------------------------------------------------------------------------
-- Para entregar funciones de la comunidad
-- ---------------------------------------------------------------------------
grant coddvisor_comunidad to current_user with set true, inherit false;
grant create on schema comunidad to coddvisor_comunidad;

-- ---------------------------------------------------------------------------
-- La fila de cada país
-- ---------------------------------------------------------------------------
create table comunidad.copia_de_las_guias (
  pais_codigo text not null,
  tomada_en timestamptz,
  terminada_en timestamptz,
  liviano_hasta_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  primary key (pais_codigo),
  constraint copia_de_las_guias_terminada_si_se_tomo check (terminada_en is null or tomada_en is not null),
  -- El corte nunca pasa de cuándo se tomó la copia: lo que cambió mientras se leía tiene que viajar entero.
  constraint copia_de_las_guias_corte_de_una_terminada check (liviano_hasta_en is null or (terminada_en is not null and liviano_hasta_en <= tomada_en))
);

comment on table comunidad.copia_de_las_guias is 'De cada país: cuándo se tomó y cuándo terminó entera la última copia de las preguntas de las guías, y desde qué marca del sitio basta con lo liviano. Así corre una sola copia por vez entre todas las copias del servicio. La escriben solo las puertas de la copia.';
comment on column comunidad.copia_de_las_guias.pais_codigo is 'País de la comunidad que copia.';
comment on column comunidad.copia_de_las_guias.tomada_en is 'Cuándo una copia del servicio tomó la copia por última vez, al milisegundo. Hasta que pase el ajuste copia_de_guias_cada_minutos, ninguna otra la toma. Es también la seña con que la termina.';
comment on column comunidad.copia_de_las_guias.terminada_en is 'Cuándo terminó entera la última copia que llegó al final de la lista. Vacío si ninguna terminó todavía.';
comment on column comunidad.copia_de_las_guias.liviano_hasta_en is 'Hasta qué marca del sitio ya se copió todo: lo que cambió después viaja entero; lo demás, liviano. Vacío: todo viaja entero.';
comment on column comunidad.copia_de_las_guias.creado_en is 'Cuándo se tomó por primera vez. Lo pone la base.';
comment on column comunidad.copia_de_las_guias.creado_por is 'Vacío: la escriben las puertas de la comunidad.';
comment on column comunidad.copia_de_las_guias.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.copia_de_las_guias.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.copia_de_las_guias.version is 'Sube en cada modificación.';

select nucleo.preparar_tabla('comunidad.copia_de_las_guias', 'control');
create trigger sello before insert or update on comunidad.copia_de_las_guias
  for each row execute function nucleo.sellar_fila();

insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values
  -- Cada cuánto, como mucho, se copian las preguntas de las guías (sección 10).
  ('PE', 'copia_de_guias_cada_minutos', '2026-11-29 00:00:00-05', 60),
  -- Cuánto antes del corte se vuelve a traer entero. No cubre la diferencia entre los relojes
  -- de la base y del sitio (esa se anula en la cuenta): cubre lo que tarda el sitio entre poner
  -- la marca y confirmar el cambio, y un salto de reloj. En cero cuenta como si faltara.
  ('PE', 'copia_de_guias_margen_minutos', '2026-11-29 00:00:00-05', 10);

-- Un milisegundo del sitio como instante, o nada.
create function comunidad.instante_de_ms(p_ms bigint) returns timestamptz
  language sql immutable
  set search_path = pg_catalog, pg_temp
  as $$
  -- Sin pasar por un número con decimales: así la seña vuelve exacta, al milisegundo.
  select timestamptz 'epoch' + p_ms * interval '1 millisecond'
$$;

comment on function comunidad.instante_de_ms(bigint) is 'Un instante dado en milisegundos desde 1970, como los manda el servicio. Vacío si viene vacío.';

-- Un instante en milisegundos, hacia abajo: así un corte nunca queda después de lo que dice.
create function comunidad.ms_de_instante(p_en timestamptz) returns bigint
  language sql immutable
  set search_path = pg_catalog, pg_temp
  as $$
  select floor(extract(epoch from p_en) * 1000)::bigint
$$;

comment on function comunidad.ms_de_instante(timestamptz) is 'Un instante en milisegundos desde 1970, redondeado hacia abajo. Vacío si viene vacío.';

-- ---------------------------------------------------------------------------
-- a. Tomar la copia
-- ---------------------------------------------------------------------------
-- Si le toca a quien pregunta, devuelve una fila: la seña con que la termina y
-- desde qué marca basta lo liviano (vacío: todo entero). Si no le toca, porque
-- otra la tomó hace menos que el ajuste, o porque al país le falta el ajuste,
-- no devuelve nada. Dos que preguntan a la vez se ponen en fila en la fila del
-- país: a la segunda ya no le toca. Firma «comunidad_tomar_la_copia_de_guias»:
-- el país.
create function comunidad.tomar_la_copia_de_guias(p_pais text, p_vence bigint, p_numero integer, p_firma bytea)
  returns table (tomada_ms bigint, liviano_hasta_ms bigint)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cada integer;
  v_ahora timestamptz := date_trunc('milliseconds', now());
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_tomar_la_copia_de_guias',
    array[convert_to(p_pais, 'UTF8')], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not exists (select 1 from comunidad.guia g where g.pais_codigo = p_pais) then
    raise exception 'guia_desconocida' using errcode = 'CV330';
  end if;
  -- Sin su ajuste, la copia no se hace (requisito 12).
  v_cada := comunidad.ajuste_vigente(p_pais, 'copia_de_guias_cada_minutos');
  if v_cada is null or v_cada = 0 then
    return;
  end if;

  insert into comunidad.copia_de_las_guias (pais_codigo) values (p_pais) on conflict (pais_codigo) do nothing;
  return query
  update comunidad.copia_de_las_guias c
     set tomada_en = v_ahora
   where c.pais_codigo = p_pais
     and (c.tomada_en is null or c.tomada_en <= v_ahora - make_interval(mins => v_cada))
  returning comunidad.ms_de_instante(c.tomada_en), comunidad.ms_de_instante(c.liviano_hasta_en);
end
$$;

comment on function comunidad.tomar_la_copia_de_guias(text, bigint, integer, bytea) is 'Puerta: le dice a una sola copia del servicio, cada vez que pasa el ajuste copia_de_guias_cada_minutos, que le toca copiar las preguntas de las guías, con su seña y desde qué marca basta lo liviano. A las demás no les devuelve nada.';

-- ---------------------------------------------------------------------------
-- b. Terminar la copia
-- ---------------------------------------------------------------------------
-- La copia que la tomó leyó la lista entera, hasta la última página. Manda su
-- seña, la marca más nueva que vio y la más vieja de las que fallaron (vacías
-- si no hubo). Si otra la tomó después, no hace nada y devuelve false: el corte
-- lo pone la más nueva. Si falta el margen del ajuste, la copia queda terminada
-- pero el corte no se mueve: la próxima trae entero lo mismo que esta. Firma
-- «comunidad_terminar_la_copia_de_guias»: el país, la seña, la marca más nueva y
-- la que falló, en milisegundos (vacías si no vienen).
create function comunidad.terminar_la_copia_de_guias(p_pais text, p_tomada_ms bigint, p_vista_ms bigint, p_fallida_ms bigint,
                                                     p_vence bigint, p_numero integer, p_firma bytea) returns boolean
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_copia comunidad.copia_de_las_guias;
  v_margen integer;
  v_ahora timestamptz := now();
  v_corte timestamptz;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_terminar_la_copia_de_guias',
    array[convert_to(p_pais, 'UTF8'), coalesce(int8send(p_tomada_ms), ''::bytea),
          coalesce(int8send(p_vista_ms), ''::bytea), coalesce(int8send(p_fallida_ms), ''::bytea)],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if p_tomada_ms is null then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;

  select * into v_copia from comunidad.copia_de_las_guias c where c.pais_codigo = p_pais for update;
  if not found or v_copia.tomada_en is distinct from comunidad.instante_de_ms(p_tomada_ms) then
    return false;
  end if;

  v_margen := nullif(comunidad.ajuste_vigente(p_pais, 'copia_de_guias_margen_minutos'), 0);
  v_corte := v_copia.liviano_hasta_en;
  if v_margen is not null and p_vista_ms is not null then
    -- Lo que tardó la copia, medido con el reloj de la base: de que se tomó a ahora.
    v_corte := comunidad.instante_de_ms(p_vista_ms) - (v_ahora - v_copia.tomada_en) - make_interval(mins => v_margen);
  end if;
  if v_corte is not null and p_fallida_ms is not null then
    -- Lo que falló vuelve a viajar entero: el corte queda un milisegundo antes de su marca.
    v_corte := least(v_corte, comunidad.instante_de_ms(p_fallida_ms - 1));
  end if;

  update comunidad.copia_de_las_guias c
     set terminada_en = v_ahora,
         -- Nunca después de la toma menos el margen: si el reloj del sitio iba adelantado, la
         -- marca más nueva puede ser del futuro. Bajar el corte siempre es seguro.
         liviano_hasta_en = least(v_corte, v_copia.tomada_en - make_interval(mins => coalesce(v_margen, 0)))
   where c.pais_codigo = p_pais;
  return true;
end
$$;

comment on function comunidad.terminar_la_copia_de_guias(text, bigint, bigint, bigint, bigint, integer, bytea) is 'Puerta: la copia que tomó la copia de las guías avisa que leyó la lista entera. Pone desde qué marca basta lo liviano: la más nueva que vio, menos lo que tardó y el margen, y antes de lo que falló. Si otra la tomó después, no hace nada.';

-- ---------------------------------------------------------------------------
-- c. El «A mí también me pasa» de lo que viajó liviano
-- ---------------------------------------------------------------------------
-- Solo sube: en el sitio, ese número solo crece. Si la pregunta no se copió
-- nunca, o lo copiado es más viejo que la marca que trae lo liviano, no hace
-- nada y devuelve false: quien copia la anota como fallida, para que viaje
-- entera la vez siguiente. Así un corte mal puesto se corrige solo. Lo que el
-- sitio quitó o salió de circulación no vuelve: devuelve true, no hay nada que
-- hacer. Firma «comunidad_tambien_de_guia»: la pregunta, el país, la marca en
-- milisegundos y el número.
create function comunidad.tambien_de_guia(p_pregunta uuid, p_pais text, p_cambiada_ms bigint, p_tambien integer,
                                          p_vence bigint, p_numero integer, p_firma bytea) returns boolean
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_id uuid := comunidad.id_de_lo_cargado('guia', p_pregunta::text);
  v_raiz comunidad.aporte;
  v_copia comunidad.copia_de_guia;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_tambien_de_guia',
    array[uuid_send(p_pregunta), convert_to(p_pais, 'UTF8'), int8send(p_cambiada_ms), int4send(p_tambien)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if p_tambien is null or p_tambien < 0 or p_cambiada_ms is null then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;

  -- En el mismo orden que recibir_de_guia y quitar_de_guia: primero la copia.
  select * into v_copia from comunidad.copia_de_guia c
   where c.pais_codigo = p_pais and c.pregunta_del_sitio_id = p_pregunta
   for update;
  if not found then
    return false;
  end if;
  if v_copia.quitada_en is not null then
    return true;
  end if;
  if v_copia.cambiada_en is null or comunidad.ms_de_instante(v_copia.cambiada_en) < p_cambiada_ms then
    return false;
  end if;
  select * into v_raiz from comunidad.aporte a
   where a.id = v_id and a.pais_codigo = p_pais and a.origen_codigo = 'guia'
   for update;
  if not found then
    return false;
  end if;
  if comunidad.fuera_de_circulacion(v_raiz) then
    return true;
  end if;
  update comunidad.aporte a set tambien_en_la_guia = p_tambien where a.id = v_id and a.tambien_en_la_guia < p_tambien;
  return true;
end
$$;

comment on function comunidad.tambien_de_guia(uuid, text, bigint, integer, bigint, integer, bytea) is 'Puerta: sube el «A mí también me pasa» de una pregunta de una guía que viajó liviana. Nunca lo baja. false si la pregunta no está copiada o lo copiado es más viejo que su marca: entonces tiene que viajar entera.';

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------
grant select, insert, update on table comunidad.copia_de_las_guias to coddvisor_comunidad;

revoke all on function comunidad.instante_de_ms(bigint) from public;
revoke all on function comunidad.ms_de_instante(timestamptz) from public;
revoke all on function comunidad.tomar_la_copia_de_guias(text, bigint, integer, bytea) from public;
revoke all on function comunidad.terminar_la_copia_de_guias(text, bigint, bigint, bigint, bigint, integer, bytea) from public;
revoke all on function comunidad.tambien_de_guia(uuid, text, bigint, integer, bigint, integer, bytea) from public;

grant execute on function comunidad.instante_de_ms(bigint) to coddvisor_comunidad;
grant execute on function comunidad.ms_de_instante(timestamptz) to coddvisor_comunidad;

-- Las puertas, para el servicio.
grant execute on function comunidad.tomar_la_copia_de_guias(text, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.terminar_la_copia_de_guias(text, bigint, bigint, bigint, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.tambien_de_guia(uuid, text, bigint, integer, bigint, integer, bytea) to coddvisor_app;

-- Ninguno de los roles de la API de Supabase usa la comunidad (como en la
-- migración de la etapa 2): solo sobre lo que todavía es de quien migra.
do $$
declare
  v_rol text;
  v_objeto text;
begin
  foreach v_rol in array array['anon', 'authenticated', 'service_role'] loop
    if exists (select 1 from pg_catalog.pg_roles where rolname = v_rol) then
      for v_objeto in
        select p.oid::regprocedure::text
        from pg_catalog.pg_proc p
        join pg_catalog.pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'comunidad' and p.proowner = (select r.oid from pg_catalog.pg_roles r where r.rolname = current_user)
      loop
        execute format('revoke all on function %s from %I', v_objeto, v_rol);
      end loop;
      for v_objeto in
        select format('%I.%I', n.nspname, c.relname)
        from pg_catalog.pg_class c
        join pg_catalog.pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'comunidad' and c.relkind in ('r', 'p')
      loop
        execute format('revoke all on table %s from %I', v_objeto, v_rol);
      end loop;
    end if;
  end loop;
end
$$;

-- Al final: después de cambiar de dueño, quien migra ya no toca sus permisos.
alter function comunidad.tomar_la_copia_de_guias(text, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.terminar_la_copia_de_guias(text, bigint, bigint, bigint, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.tambien_de_guia(uuid, text, bigint, integer, bigint, integer, bytea) owner to coddvisor_comunidad;

revoke create on schema comunidad from coddvisor_comunidad;
revoke coddvisor_comunidad from current_user;
