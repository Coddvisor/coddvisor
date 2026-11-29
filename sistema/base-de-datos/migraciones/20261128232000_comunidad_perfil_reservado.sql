-- La comunidad, etapa 2: lo privado del perfil y los conteos de su descripción, a lo reservado.
-- contraer: las columnas de comunidad.perfil que dicen quién es la persona (la cuenta, el nombre, el rol, el negocio, el país, las normas y las horas) pasan a comunidad.perfil_reservado, y los conteos de comunidad.conteo_descripcion a comunidad.conteo_reservado. La migración exige que no haya ningún perfil ni ningún conteo (en la base real no hay ninguno: «Entrar a la comunidad» llega después) y falla si los hay, y reemplaza en ella misma cada puerta que los leía (decisión g, comunidad-etapa-2.md, sección 21)
-- contraer: comunidad.perfil_vivo cambia de tipo de fila, y comunidad.mover_conteo y comunidad.descripcion_de cambian de parámetros: se sueltan las de antes. Ningún programa las usa después de esta migración: el módulo de la comunidad llama a la descripción firmada desde esta misma solicitud
-- reemplaza: crear, cambiar, archivar y olvidar un perfil, publicar, publicar sin firma, responder, marcar, elegir, retirar, revisar la elección, el caso de lo sin firma (caso_de y escalon_del_caso) y rehacer los conteos leen y escriben lo reservado en vez de comunidad.perfil y comunidad.conteo_descripcion; crear y cambiar un perfil, además, comprueban sus códigos (antes lo hacían las claves foráneas). Lo demás de cada una queda igual
--
-- Por qué (decisión g de la sección 21 de comunidad-etapa-2.md, que encontró la
-- segunda revisión de la #117). Desde la etapa 1, la aplicación lee
-- comunidad.perfil entero (la cuenta, el nombre, el negocio y sus horas) y
-- comunidad.conteo_descripcion. Lo que protege el mínimo de perfiles era solo
-- una prueba que lee las consultas del módulo. Y peor: cada puerta que crea,
-- cambia, archiva u olvida un perfil escribe la fila del perfil y las filas de
-- sus conteos en la misma transacción. Por xmin y por las horas, la aplicación
-- puede unirlas: ve la descripción entera de ese perfil, también la que el
-- mínimo de 10 tenía que esconder, y qué perfiles olvidados eran de la misma
-- persona.
--
-- Qué hace:
--   * comunidad.perfil_reservado (control): lo de la persona, como estaba en
--     comunidad.perfil, con sus reglas, sus índices y sus candados (que lo
--     pasado no vuelva y que la identidad de una fila no cambie). Sin clave
--     foránea a los catálogos ni a comunidad.perfil (BD-03): los códigos los
--     comprueba la tabla con un disparador, y la fila común la escribe la misma
--     puerta, en la misma transacción.
--   * comunidad.perfil (común) queda con su id y su sello, para que lo publicado
--     siga citando a su perfil con clave foránea. Nace con el perfil y no se
--     actualiza nunca: no hay xmin ni hora que una un perfil con otro.
--   * comunidad.conteo_reservado (control): los conteos, como estaban, con todas
--     las combinaciones de cada país sembradas desde el comienzo: ninguna puerta
--     inserta una fila, así los contadores de Postgres (pg_stat_user_tables, que
--     lee cualquiera) no dicen si una combinación ya existía. Una tabla
--     registrada no cambia de clase ni se borra (BD-01): comunidad.conteo_descripcion
--     queda vacía y nadie la escribe.
--   * comunidad.perfil_de_la_cuenta: puerta firmada con la cuenta, para que el
--     servicio lea el perfil vivo de esa persona («Mi perfil» y la versión que
--     firma al cambiarlo), que ya no puede leer de la tabla.
--   * comunidad.descripcion_de: puerta security definer, firmada como caso_de
--     (propósito comunidad_descripcion_de, con la lista de perfiles). Devuelve
--     lo mismo de antes. La aplicación ya no lee nada de un perfil fuera de ella.
--
-- Códigos de error nuevos (clase CV). El texto que ve la persona lo pone la aplicación.
--   CV329  codigo_desconocido  el país, el rol, el rubro, la región o el tamaño del perfil no existen

grant coddvisor_comunidad to current_user with set true, inherit false;
grant create on schema comunidad to coddvisor_comunidad;

-- ---------------------------------------------------------------------------
-- a. Lo reservado del perfil
-- ---------------------------------------------------------------------------
create table comunidad.perfil_reservado (
  id uuid primary key,
  cuenta_id uuid references control.cuenta (id),
  nombre_visible text,
  rol_codigo text,
  rubro_codigo text,
  pais_codigo text not null,
  region_codigo text,
  tamano_codigo text,
  normas_version integer check (normas_version > 0),
  descripcion_cambiada_en timestamptz,
  archivado_en timestamptz,
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  -- Solo el perfil olvidado pierde su cuenta y su nombre.
  constraint perfil_reservado_con_cuenta check ((olvidado_en is null) = (cuenta_id is not null)),
  constraint perfil_reservado_con_nombre check ((olvidado_en is null) = (nombre_visible is not null)),
  -- Olvidar es dejar la comunidad y vaciar todo lo de la persona.
  constraint perfil_reservado_olvidado_vacio check (
    olvidado_en is null
    or (archivado_en is not null and olvidado_en >= archivado_en
        and rol_codigo is null and rubro_codigo is null and region_codigo is null and tamano_codigo is null
        and normas_version is null and descripcion_cambiada_en is null)),
  -- El nombre de pila: letras, espacios, apóstrofos y guiones, hasta 30, como en la etapa 1.
  constraint perfil_reservado_nombre_valido check (
    nombre_visible is null
    or (char_length(nombre_visible) between 1 and 30
        and nombre_visible ~ '^[A-Za-zÀ-ÖØ-öø-ɏ]+([ ''-][A-Za-zÀ-ÖØ-öø-ɏ]+)*$'))
);

-- Un perfil vivo por cuenta, y todos los de una cuenta para olvidarlos juntos.
create unique index perfil_reservado_vivo_de_la_cuenta on comunidad.perfil_reservado (cuenta_id) where archivado_en is null;
create index perfil_reservado_de_la_cuenta on comunidad.perfil_reservado (cuenta_id);

-- Los datos de la persona no dejan rastro en los resúmenes de la base (BD-17).
alter table comunidad.perfil_reservado alter column nombre_visible set statistics 0;
alter table comunidad.perfil_reservado alter column rol_codigo set statistics 0;
alter table comunidad.perfil_reservado alter column rubro_codigo set statistics 0;
alter table comunidad.perfil_reservado alter column region_codigo set statistics 0;
alter table comunidad.perfil_reservado alter column tamano_codigo set statistics 0;

comment on table comunidad.perfil_reservado is 'Lo reservado de cada perfil: de qué cuenta es, cómo se presenta y su negocio descrito. Un perfil vivo por cuenta. La aplicación no lo lee: ve solo lo que muestra comunidad.descripcion_de. Lo escriben solo las puertas de la comunidad, junto con la fila común del mismo id.';
comment on column comunidad.perfil_reservado.id is 'El id del perfil: el mismo de su fila en comunidad.perfil, que la escribe la misma puerta en la misma transacción.';
comment on column comunidad.perfil_reservado.cuenta_id is 'La cuenta de Coddvisor de la persona. Vacía solo cuando pidió olvidar sus datos: ahí ya no se puede unir el perfil con ella.';
comment on column comunidad.perfil_reservado.nombre_visible is '[personal] El nombre que eligió, normalmente su nombre de pila. Letras, espacios, apóstrofos y guiones, hasta 30. Vacío si pidió olvidar sus datos.';
comment on column comunidad.perfil_reservado.rol_codigo is '[personal] Cómo se presenta ante su negocio (comunidad.rol: dueña, administra...). Opcional. No se cuenta para achicar la descripción.';
comment on column comunidad.perfil_reservado.rubro_codigo is '[personal] A qué se dedica su negocio (comunidad.rubro). Opcional.';
comment on column comunidad.perfil_reservado.pais_codigo is 'País de su negocio (nucleo.pais): de él salen las regiones, los escalones y los ajustes.';
comment on column comunidad.perfil_reservado.region_codigo is '[personal] La región de su negocio, de su mismo país (comunidad.region). Opcional. Nunca provincia ni distrito.';
comment on column comunidad.perfil_reservado.tamano_codigo is '[personal] Cuántas personas trabajan en su negocio, en rango (comunidad.tamano). Opcional. Los rangos grandes se guardan y no se publican.';
comment on column comunidad.perfil_reservado.normas_version is 'Qué versión de las normas de convivencia aceptó. Vacía hasta la etapa 4, que trae la puerta que la escribe.';
comment on column comunidad.perfil_reservado.descripcion_cambiada_en is 'Cuándo cambió por última vez su rubro, su región, su tamaño o su país. Vacío si nunca los cambió después de crear el perfil. Limita cada cuánto se pueden cambiar.';
comment on column comunidad.perfil_reservado.archivado_en is 'Cuándo dejó la comunidad. Vacío mientras está. No vuelve: si regresa, nace otro perfil.';
comment on column comunidad.perfil_reservado.olvidado_en is 'Cuándo pidió borrar sus datos (Ley 29733): desde ahí el nombre, la descripción y la cuenta quedan vacíos. La fila queda, para que nada que la cite falle.';
comment on column comunidad.perfil_reservado.creado_en is 'Cuándo se creó. Lo pone la base.';
comment on column comunidad.perfil_reservado.creado_por is 'Vacío: lo escriben las puertas de la comunidad, que no abren ningún negocio. Quién es lo dice cuenta_id.';
comment on column comunidad.perfil_reservado.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.perfil_reservado.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.perfil_reservado.version is 'Sube en cada modificación. El servicio firma la que vio: si cambió, vuelve a leer.';

select nucleo.preparar_tabla('comunidad.perfil_reservado', 'control');
-- La clase control no pone sellos: los pone la tabla, como las de lo reservado de la #117.
create trigger sello before insert or update on comunidad.perfil_reservado
  for each row execute function nucleo.sellar_fila();

-- Lo que ya pasó no se deshace, como en la etapa 1: un perfil archivado u
-- olvidado no vuelve, y no pasa de una cuenta a otra.
create trigger no_vuelve before update on comunidad.perfil_reservado
  for each row execute function comunidad.rechazar_vuelta_del_perfil();

-- La identidad de una fila no cambia, como en toda tabla que se edita: sin esto,
-- una puerta con un error podría pasar lo de una persona al perfil de otra.
create trigger identidad before update of id on comunidad.perfil_reservado
  for each row execute function nucleo.rechazar_cambio_de_identidad();

-- Los códigos de un perfil existen: el país, el rol, el rubro, la región de ese
-- país y el tamaño. Antes lo comprobaban las claves foráneas de comunidad.perfil;
-- lo reservado no cita catálogos (BD-03), así que lo comprueba la tabla misma, y
-- no cada puerta.
create function comunidad.revisar_codigos_del_perfil() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if not exists (select 1 from nucleo.pais x where x.codigo = new.pais_codigo)
     or (new.rol_codigo is not null and not exists (select 1 from comunidad.rol x where x.codigo = new.rol_codigo))
     or (new.rubro_codigo is not null and not exists (select 1 from comunidad.rubro x where x.codigo = new.rubro_codigo))
     or (new.region_codigo is not null
         and not exists (select 1 from comunidad.region x where x.pais_codigo = new.pais_codigo and x.codigo = new.region_codigo))
     or (new.tamano_codigo is not null and not exists (select 1 from comunidad.tamano x where x.codigo = new.tamano_codigo)) then
    raise exception 'codigo_desconocido' using errcode = 'CV329';
  end if;
  return new;
end
$$;

comment on function comunidad.revisar_codigos_del_perfil() is 'Falla con codigo_desconocido (CV329) si el país, el rol, el rubro, la región de ese país o el tamaño de lo reservado de un perfil no existen. Lo opcional vacío pasa.';

create trigger codigos_del_perfil before insert or update on comunidad.perfil_reservado
  for each row execute function comunidad.revisar_codigos_del_perfil();

-- ---------------------------------------------------------------------------
-- b. Lo reservado de los conteos
-- ---------------------------------------------------------------------------
-- Una fila por país, escalón y combinación, como en la etapa 1. La escriben las
-- puertas que crean, cambian, archivan u olvidan un perfil, en la misma
-- transacción, y comunidad.reconstruir_conteo la rehace desde los perfiles.
create table comunidad.conteo_reservado (
  id uuid primary key,
  pais_codigo text not null,
  escalon_codigo text not null,
  rubro_codigo text,
  rubro_amplio_codigo text,
  region_codigo text,
  tamano_codigo text,
  perfiles integer not null check (perfiles >= 0),
  esta_abierta boolean not null,
  cerrada_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint conteo_reservado_un_rubro check (not (rubro_codigo is not null and rubro_amplio_codigo is not null))
);

comment on table comunidad.conteo_reservado is 'Cuántos perfiles vivos comparten cada combinación de cada escalón, por país, y si la combinación está a la vista. Es una proyección: la escriben las puertas en la misma transacción que el perfil, y se puede reconstruir desde lo reservado del perfil. La aplicación no la lee: por las horas y por xmin, uniría cada perfil con su descripción entera.';
comment on column comunidad.conteo_reservado.id is 'Identificador de la combinación (UUID versión 8), sacado del SHA-256 de sus códigos (comunidad.id_de_conteo): la misma combinación siempre da el mismo id, así dos puertas a la vez suman en la misma fila.';
comment on column comunidad.conteo_reservado.pais_codigo is 'País de los perfiles que se cuentan.';
comment on column comunidad.conteo_reservado.escalon_codigo is 'Escalón al que pertenece la combinación (comunidad.escalon, de ese país).';
comment on column comunidad.conteo_reservado.rubro_codigo is 'El rubro de la combinación, si el escalón lo muestra. Vacío si no lo muestra o si los perfiles no lo dijeron.';
comment on column comunidad.conteo_reservado.rubro_amplio_codigo is 'El rubro amplio de la combinación, si el escalón lo muestra.';
comment on column comunidad.conteo_reservado.region_codigo is 'La región de la combinación, si el escalón la muestra.';
comment on column comunidad.conteo_reservado.tamano_codigo is 'El tamaño de la combinación, si el escalón lo muestra.';
comment on column comunidad.conteo_reservado.perfiles is 'Cuántos perfiles vivos tienen esta combinación. Nunca baja de cero.';
comment on column comunidad.conteo_reservado.esta_abierta is 'Si la combinación está a la vista: llegó al mínimo y, si se cerró alguna vez, al mínimo más el margen.';
comment on column comunidad.conteo_reservado.cerrada_en is 'La última vez que dejó de estar a la vista. Vacío si nunca se cerró.';
comment on column comunidad.conteo_reservado.creado_en is 'Cuándo se contó por primera vez esta combinación. Lo pone la base.';
comment on column comunidad.conteo_reservado.creado_por is 'Vacío: la escriben las puertas de la comunidad.';
comment on column comunidad.conteo_reservado.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.conteo_reservado.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.conteo_reservado.version is 'Sube en cada modificación.';

select nucleo.preparar_tabla('comunidad.conteo_reservado', 'control');
create trigger sello before insert or update on comunidad.conteo_reservado
  for each row execute function nucleo.sellar_fila();
create trigger identidad before update of id on comunidad.conteo_reservado
  for each row execute function nucleo.rechazar_cambio_de_identidad();

-- ---------------------------------------------------------------------------
-- c. Sin perfiles todavía; y lo que la aplicación ya no lee
-- ---------------------------------------------------------------------------
-- En la base real no hay ningún perfil ni ningún conteo: «Entrar a la
-- comunidad», que los crea, llega después. La migración lo exige en vez de
-- copiar. Copiar dejaría en la fila común la versión, la hora y el xmin de su
-- último cambio (dos perfiles olvidados juntos quedarían unidos), y una puerta de
-- antes a mitad de camino podría dejar un perfil sin lo reservado. Las dos tablas
-- se traban primero, así ninguna puerta escribe mientras se revisa. Si un día
-- hubiera perfiles, hace falta otra migración, pensada para copiarlos.
do $$
begin
  -- Dentro del bloque: el migrador corre cada archivo en su transacción, y el
  -- candado dura hasta que termine; fuera de una transacción, Postgres no lo acepta.
  lock table comunidad.perfil, comunidad.conteo_descripcion in access exclusive mode;
  if exists (select 1 from comunidad.perfil) or exists (select 1 from comunidad.conteo_descripcion) then
    raise exception 'Ya hay perfiles o conteos de la comunidad, y esta migración se pensó para una base sin ninguno: hace falta otra que los copie.';
  end if;
end
$$;

revoke insert, update on table comunidad.conteo_descripcion from coddvisor_comunidad;
comment on table comunidad.conteo_descripcion is 'Vacía: desde la decisión g de la etapa 2, los conteos viven en comunidad.conteo_reservado, que la aplicación no lee. Queda porque una tabla registrada no se borra (BD-01). Nadie la escribe.';

-- La fila común del perfil queda con su id y su sello: lo publicado la cita con
-- clave foránea, y no dice nada de la persona.
drop trigger no_vuelve on comunidad.perfil;
alter table comunidad.perfil
  drop column cuenta_id,
  drop column nombre_visible,
  drop column rol_codigo,
  drop column rubro_codigo,
  drop column pais_codigo,
  drop column region_codigo,
  drop column tamano_codigo,
  drop column normas_version,
  drop column descripcion_cambiada_en,
  drop column archivado_en,
  drop column olvidado_en;
revoke update on table comunidad.perfil from coddvisor_comunidad;
comment on table comunidad.perfil is 'Cada perfil de la comunidad, sin nada de quién es: su id y cuándo nació. Lo publicado lo cita con clave foránea. Nace junto con su fila de comunidad.perfil_reservado, en la misma puerta, y no se actualiza nunca. Cómo se presenta lo dice comunidad.descripcion_de.';
comment on column comunidad.perfil.creado_en is 'Cuándo se creó el perfil. Lo pone la base.';
comment on column comunidad.perfil.actualizado_en is 'Igual a creado_en: la fila no se actualiza nunca. Lo pone la base.';
comment on column comunidad.perfil.version is 'Siempre 1: la fila no se actualiza nunca.';

grant select, insert, update on table comunidad.perfil_reservado to coddvisor_comunidad;
grant select, insert, update on table comunidad.conteo_reservado to coddvisor_comunidad;
-- Para comprobar los códigos del perfil, que antes comprobaban las claves foráneas.
grant select on table comunidad.rol to coddvisor_comunidad;
grant select on table nucleo.pais to coddvisor_comunidad;

-- ---------------------------------------------------------------------------
-- d. Piezas nuevas, de quien migra
-- ---------------------------------------------------------------------------
-- El perfil vivo de una cuenta, ahora de lo reservado.
drop function comunidad.perfil_vivo(uuid);
create function comunidad.perfil_vivo(p_cuenta uuid) returns comunidad.perfil_reservado
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v comunidad.perfil_reservado;
begin
  select * into v from comunidad.perfil_reservado p where p.cuenta_id = p_cuenta and p.archivado_en is null;
  if not found then
    raise exception 'sin_perfil' using errcode = 'CV310';
  end if;
  return v;
end
$$;

comment on function comunidad.perfil_vivo(uuid) is 'El perfil vivo de una cuenta, leído de lo reservado sin trabarlo, o el error sin_perfil (CV310).';

-- El escalón del caso de lo sin firma, y rehacer los conteos: leen lo reservado.
create or replace function comunidad.escalon_del_caso(p_pais text, p_rubro text, p_region text, p_tamano text) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
  with fijo as (
    select e.codigo
    from comunidad.escalon e
    where e.pais_codigo = p_pais and e.archivado_en is null
      and e.orden >= comunidad.ajuste_vigente(p_pais, 'sin_firma_orden_del_caso')
      and (p_rubro is not null or not (e.incluye_rubro or e.incluye_rubro_amplio))
      and (p_region is not null or not e.incluye_region)
      and (p_tamano is not null or not e.incluye_tamano)
      and (p_rubro is not null or p_region is not null or p_tamano is not null)
    order by e.orden, e.codigo
    limit 1
  )
  select f.codigo
  from fijo f
  join comunidad.combinaciones(p_pais, p_rubro, p_region, p_tamano) c on c.escalon_codigo = f.codigo
  join comunidad.conteo_reservado n on n.id = c.conteo_id
  where comunidad.queda_abierta(n.perfiles,
          comunidad.ajuste_vigente(p_pais, 'descripcion_minimo'),
          comunidad.ajuste_vigente(p_pais, 'descripcion_margen'),
          n.esta_abierta, n.cerrada_en)
$$;

create or replace function comunidad.reconstruir_conteo() returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
begin
  lock table comunidad.conteo_reservado in share row exclusive mode;
  -- Primero lo que falte sembrar: así lo que rehace solo actualiza.
  perform comunidad.sembrar_conteos(e.pais_codigo)
  from (select distinct x.pais_codigo from comunidad.escalon x where x.archivado_en is null) e;
  with cuenta as (
    select c.conteo_id, p.pais_codigo, c.escalon_codigo, c.rubro_codigo, c.rubro_amplio_codigo,
           c.region_codigo, c.tamano_codigo, count(*)::integer as perfiles
    from comunidad.perfil_reservado p
    cross join lateral comunidad.combinaciones(p.pais_codigo, p.rubro_codigo, p.region_codigo, p.tamano_codigo) c
    where p.archivado_en is null
    group by c.conteo_id, p.pais_codigo, c.escalon_codigo, c.rubro_codigo, c.rubro_amplio_codigo, c.region_codigo, c.tamano_codigo
  ),
  puestas as (
    insert into comunidad.conteo_reservado as n
      (id, pais_codigo, escalon_codigo, rubro_codigo, rubro_amplio_codigo, region_codigo, tamano_codigo, perfiles, esta_abierta)
    select c.conteo_id, c.pais_codigo, c.escalon_codigo, c.rubro_codigo, c.rubro_amplio_codigo, c.region_codigo, c.tamano_codigo, c.perfiles,
           comunidad.queda_abierta(c.perfiles, comunidad.ajuste_vigente(c.pais_codigo, 'descripcion_minimo'),
             comunidad.ajuste_vigente(c.pais_codigo, 'descripcion_margen'), false, null)
    from cuenta c
    order by c.conteo_id
    on conflict (id) do update
      set perfiles = excluded.perfiles,
          esta_abierta = comunidad.queda_abierta(excluded.perfiles, comunidad.ajuste_vigente(n.pais_codigo, 'descripcion_minimo'),
            comunidad.ajuste_vigente(n.pais_codigo, 'descripcion_margen'), n.esta_abierta, n.cerrada_en),
          cerrada_en = case
            when n.esta_abierta and not comunidad.queda_abierta(excluded.perfiles, comunidad.ajuste_vigente(n.pais_codigo, 'descripcion_minimo'),
              comunidad.ajuste_vigente(n.pais_codigo, 'descripcion_margen'), n.esta_abierta, n.cerrada_en)
            then now() else n.cerrada_en end
      where n.perfiles is distinct from excluded.perfiles
    returning n.id
  )
  update comunidad.conteo_reservado n
     set perfiles = 0, esta_abierta = false,
         cerrada_en = case when n.esta_abierta then now() else n.cerrada_en end
   where n.perfiles <> 0 and not exists (select 1 from cuenta c where c.conteo_id = n.id);
end
$$;

comment on function comunidad.reconstruir_conteo() is 'Rehace la proyección comunidad.conteo_reservado desde lo reservado de los perfiles vivos, guardando la memoria de cada combinación. La corre quien migra.';

-- Mover los conteos de un perfil que cambió, como en la etapa 1, con lo
-- reservado. La de antes recibía el tipo de fila de comunidad.perfil.
create function comunidad.mover_conteo(p_antes comunidad.perfil_reservado, p_despues comunidad.perfil_reservado) returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v record;
  v_minimo integer;
  v_margen integer;
begin
  for v in
    select d.conteo_id, d.pais_codigo, d.escalon_codigo, d.rubro_codigo, d.rubro_amplio_codigo,
           d.region_codigo, d.tamano_codigo, sum(d.cambio)::integer as cambio
    from (
      select (p_antes).pais_codigo, c.conteo_id, c.escalon_codigo, c.rubro_codigo, c.rubro_amplio_codigo, c.region_codigo, c.tamano_codigo, -1 as cambio
      from comunidad.combinaciones((p_antes).pais_codigo, (p_antes).rubro_codigo, (p_antes).region_codigo, (p_antes).tamano_codigo) c
      where (p_antes).id is not null and (p_antes).archivado_en is null
      union all
      select (p_despues).pais_codigo, c.conteo_id, c.escalon_codigo, c.rubro_codigo, c.rubro_amplio_codigo, c.region_codigo, c.tamano_codigo, 1
      from comunidad.combinaciones((p_despues).pais_codigo, (p_despues).rubro_codigo, (p_despues).region_codigo, (p_despues).tamano_codigo) c
      where (p_despues).id is not null and (p_despues).archivado_en is null
    ) as d (pais_codigo, conteo_id, escalon_codigo, rubro_codigo, rubro_amplio_codigo, region_codigo, tamano_codigo, cambio)
    group by d.conteo_id, d.pais_codigo, d.escalon_codigo, d.rubro_codigo, d.rubro_amplio_codigo, d.region_codigo, d.tamano_codigo
    having sum(d.cambio) <> 0
    order by d.conteo_id
  loop
    v_minimo := comunidad.ajuste_vigente(v.pais_codigo, 'descripcion_minimo');
    v_margen := comunidad.ajuste_vigente(v.pais_codigo, 'descripcion_margen');
    if v.cambio > 0 then
      if v_minimo is null or v_margen is null then
        raise exception 'ajuste_faltante' using errcode = 'CV306';
      end if;
      insert into comunidad.conteo_reservado as n
        (id, pais_codigo, escalon_codigo, rubro_codigo, rubro_amplio_codigo, region_codigo, tamano_codigo, perfiles, esta_abierta)
      values (v.conteo_id, v.pais_codigo, v.escalon_codigo, v.rubro_codigo, v.rubro_amplio_codigo, v.region_codigo, v.tamano_codigo,
              v.cambio, comunidad.queda_abierta(v.cambio, v_minimo, v_margen, false, null))
      on conflict (id) do update
        set perfiles = n.perfiles + excluded.perfiles,
            esta_abierta = comunidad.queda_abierta(n.perfiles + excluded.perfiles, v_minimo, v_margen, n.esta_abierta, n.cerrada_en),
            cerrada_en = case
              when n.esta_abierta and not comunidad.queda_abierta(n.perfiles + excluded.perfiles, v_minimo, v_margen, n.esta_abierta, n.cerrada_en)
              then now() else n.cerrada_en end;
    else
      update comunidad.conteo_reservado n
         set perfiles = greatest(n.perfiles + v.cambio, 0),
             esta_abierta = n.esta_abierta and comunidad.queda_abierta(greatest(n.perfiles + v.cambio, 0), v_minimo, v_margen, n.esta_abierta, n.cerrada_en),
             cerrada_en = case
               when n.esta_abierta and not comunidad.queda_abierta(greatest(n.perfiles + v.cambio, 0), v_minimo, v_margen, n.esta_abierta, n.cerrada_en)
               then now() else n.cerrada_en end
       where n.id = v.conteo_id;
    end if;
  end loop;
end
$$;

comment on function comunidad.mover_conteo(comunidad.perfil_reservado, comunidad.perfil_reservado) is 'Mueve la proyección de un perfil que cambió: resta lo de antes y suma lo de después en cada escalón, en lo reservado. Subir pide los ajustes del país; bajar nunca falla y solo cierra.';

-- ---------------------------------------------------------------------------
-- e. La descripción de cada perfil, ahora una puerta firmada
-- ---------------------------------------------------------------------------
-- Lo mismo que devolvía, leído de lo reservado con los permisos de su dueño. La
-- firma es la del servicio, con la lista de perfiles en su orden, como caso_de:
-- quien tenga solo el rol de la aplicación no puede preguntar por cualquier id.
drop function comunidad.descripcion_de(uuid[]);
create function comunidad.descripcion_de(p_perfiles uuid[], p_vence bigint, p_numero integer, p_firma bytea)
  returns table (perfil_id uuid, esta_en_la_comunidad boolean, nombre_visible text, rol_codigo text,
                 rubro_codigo text, rubro_amplio_codigo text, region_codigo text, tamano_codigo text)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  -- Los perfiles de una página de la comunidad. El servicio pide como mucho esto.
  c_tope constant integer := 100;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_descripcion_de',
    coalesce((select array_agg(uuid_send(u.id) order by u.orden) from unnest(p_perfiles) with ordinality as u (id, orden)), array[]::bytea[]),
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if coalesce(cardinality(p_perfiles), 0) > c_tope then
    raise exception 'demasiados_perfiles' using errcode = 'CV308';
  end if;
  return query
    select p.id,
           p.archivado_en is null,
           case when p.archivado_en is null then p.nombre_visible end,
           case when p.archivado_en is null then p.rol_codigo end,
           e.rubro_codigo, e.rubro_amplio_codigo, e.region_codigo,
           case when t.es_visible then e.tamano_codigo end
    from comunidad.perfil_reservado p
    left join lateral (
      select c.rubro_codigo, c.rubro_amplio_codigo, c.region_codigo, c.tamano_codigo
      from comunidad.combinaciones(p.pais_codigo, p.rubro_codigo, p.region_codigo, p.tamano_codigo) c
      join comunidad.conteo_reservado n on n.id = c.conteo_id
      where p.archivado_en is null
        and comunidad.queda_abierta(n.perfiles,
              comunidad.ajuste_vigente(p.pais_codigo, 'descripcion_minimo'),
              comunidad.ajuste_vigente(p.pais_codigo, 'descripcion_margen'),
              n.esta_abierta, n.cerrada_en)
      order by c.orden, c.escalon_codigo
      limit 1
    ) e on true
    left join comunidad.tamano t on t.codigo = e.tamano_codigo
    where p.id = any (p_perfiles);
end
$$;

-- Todas las combinaciones de un país, en cada escalón vivo, con cero perfiles:
-- cada rubro (con su rubro amplio), cada región del país y cada tamaño, y también
-- sin cada uno, porque cada parte de la descripción es opcional. Así ninguna
-- puerta inserta una fila de conteo: solo actualiza. La corre quien migra al
-- crear esta tabla, y otra vez cada migración que sume un rubro, una región, un
-- tamaño o un escalón (si no, la primera vez que alguien tenga esa combinación,
-- la puerta la inserta, y los contadores de Postgres dirían que era nueva).
create function comunidad.sembrar_conteos(p_pais text) returns integer
  language sql volatile
  set search_path = pg_catalog, pg_temp
  as $$
  with rubros as (select r.codigo from comunidad.rubro r union all select null),
       regiones as (select g.codigo from comunidad.region g where g.pais_codigo = p_pais union all select null),
       tamanos as (select t.codigo from comunidad.tamano t union all select null),
       todas as (
         select distinct c.conteo_id, c.escalon_codigo, c.rubro_codigo, c.rubro_amplio_codigo, c.region_codigo, c.tamano_codigo
         from rubros r cross join regiones g cross join tamanos t
         cross join lateral comunidad.combinaciones(p_pais, r.codigo, g.codigo, t.codigo) c
       ),
       puestas as (
         insert into comunidad.conteo_reservado as n
           (id, pais_codigo, escalon_codigo, rubro_codigo, rubro_amplio_codigo, region_codigo, tamano_codigo, perfiles, esta_abierta)
         select x.conteo_id, p_pais, x.escalon_codigo, x.rubro_codigo, x.rubro_amplio_codigo, x.region_codigo, x.tamano_codigo, 0, false
         from todas x
         order by x.conteo_id
         on conflict (id) do nothing
         returning n.id
       )
  select count(*)::integer from puestas
$$;

comment on function comunidad.sembrar_conteos(text) is 'Siembra con cero perfiles todas las combinaciones de un país en cada escalón vivo, también sin cada parte de la descripción, para que ninguna puerta inserte un conteo. Devuelve cuántas sembró. La corre quien migra, otra vez al sumar un rubro, una región, un tamaño o un escalón.';

select comunidad.sembrar_conteos(e.pais_codigo)
from (select distinct x.pais_codigo from comunidad.escalon x where x.archivado_en is null order by x.pais_codigo) e;

-- El perfil vivo de la cuenta firmada, para el servicio: «Mi perfil», si ya
-- tiene uno, y la versión que firma al cambiarlo. Es lo de la propia persona: la
-- firma lleva su cuenta, como la de cambiar su perfil. Una cuenta sin perfil vivo
-- no devuelve fila.
create function comunidad.perfil_de_la_cuenta(p_cuenta uuid, p_vence bigint, p_numero integer, p_firma bytea)
  returns table (perfil_id uuid, nombre_visible text, rol_codigo text, rubro_codigo text, region_codigo text,
                 tamano_codigo text, pais_codigo text, version integer, descripcion_cambiada_en timestamptz)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform portero.exigir_firma_de_comunidad('comunidad_perfil_de_la_cuenta', array[uuid_send(p_cuenta)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  return query
    select p.id, p.nombre_visible, p.rol_codigo, p.rubro_codigo, p.region_codigo, p.tamano_codigo, p.pais_codigo, p.version,
           p.descripcion_cambiada_en
    from comunidad.perfil_reservado p
    where p.cuenta_id = p_cuenta and p.archivado_en is null;
end
$$;

comment on function comunidad.perfil_de_la_cuenta(uuid, bigint, integer, bytea) is 'Puerta: el perfil vivo de la cuenta firmada (su id, su nombre, su rol, su negocio, su país, su versión y cuándo cambió su descripción), para «Mi perfil» y para firmar un cambio. Sin perfil vivo, ninguna fila.';

comment on function comunidad.descripcion_de(uuid[], bigint, integer, bytea) is 'Puerta: cómo se presenta cada perfil de una lista: nombre, rol y la parte de su descripción que comparten al menos el mínimo de perfiles, con el escalón que rige ahora. Lee lo reservado con los permisos de su dueño, con la firma del servicio. Tope de perfiles por llamada.';


-- ---------------------------------------------------------------------------
-- f. Lo que es del rol de la comunidad, reemplazado actuando como él
-- ---------------------------------------------------------------------------
-- Las puertas son del rol de la comunidad: solo él puede reemplazarlas. Quien
-- migra actúa como él y después vuelve a ser quien era, como en la #117.
select set_config('coddvisor.quien_migra', current_user, false);
set role coddvisor_comunidad;

drop function comunidad.mover_conteo(comunidad.perfil, comunidad.perfil);

-- Crear un perfil: la fila común y lo reservado, juntas; los códigos, comprobados.
create or replace function comunidad.crear_perfil(p_perfil uuid, p_cuenta uuid, p_nombre text, p_rol_codigo text, p_rubro_codigo text, p_region_codigo text, p_tamano_codigo text, p_pais_codigo text, p_vence bigint, p_numero integer, p_firma bytea) returns uuid
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_id uuid;
  v_nuevo comunidad.perfil_reservado;
  v_participante comunidad.participante;
  v_dias integer;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_crear_perfil',
    array[uuid_send(p_perfil), uuid_send(p_cuenta), convert_to(p_nombre, 'UTF8'),
          coalesce(convert_to(p_rol_codigo, 'UTF8'), ''::bytea), coalesce(convert_to(p_rubro_codigo, 'UTF8'), ''::bytea),
          coalesce(convert_to(p_region_codigo, 'UTF8'), ''::bytea), coalesce(convert_to(p_tamano_codigo, 'UTF8'), ''::bytea),
          convert_to(p_pais_codigo, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  v_participante := comunidad.trabar_participante(p_cuenta);

  select p.id into v_id from comunidad.perfil_reservado p where p.cuenta_id = p_cuenta and p.archivado_en is null;
  if v_id is not null then
    return v_id;
  end if;
  if exists (select 1 from comunidad.perfil p where p.id = p_perfil) then
    raise exception 'identificador_usado' using errcode = 'CV307';
  end if;
  if v_participante.fecha_del_ultimo_olvido is not null then
    v_dias := comunidad.espera_para_volver();
    if v_dias is null then
      raise exception 'ajuste_faltante' using errcode = 'CV306';
    end if;
    if v_participante.fecha_del_ultimo_olvido + v_dias > (now() at time zone 'UTC')::date then
      raise exception 'olvido_reciente' using errcode = 'CV325';
    end if;
  end if;

  begin
    -- La fila común (lo publicado la cita) y lo reservado, juntas.
    insert into comunidad.perfil (id) values (p_perfil);
    insert into comunidad.perfil_reservado (id, cuenta_id, nombre_visible, rol_codigo, rubro_codigo, region_codigo, tamano_codigo, pais_codigo)
    values (p_perfil, p_cuenta, p_nombre, p_rol_codigo, p_rubro_codigo, p_region_codigo, p_tamano_codigo, p_pais_codigo)
    returning * into v_nuevo;
  exception when unique_violation then
    -- Otra llamada usó el mismo id.
    select p.id into v_id from comunidad.perfil_reservado p where p.cuenta_id = p_cuenta and p.archivado_en is null;
    if v_id is not null then
      return v_id;
    end if;
    raise exception 'identificador_usado' using errcode = 'CV307';
  end;

  perform comunidad.mover_conteo(null, v_nuevo);
  return p_perfil;
end
$$;

-- Cambiar un perfil: lo reservado; los códigos, comprobados.
create or replace function comunidad.cambiar_perfil(p_perfil uuid, p_cuenta uuid, p_version integer, p_nombre text, p_rol_codigo text, p_rubro_codigo text, p_region_codigo text, p_tamano_codigo text, p_pais_codigo text, p_vence bigint, p_numero integer, p_firma bytea) returns integer
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_antes comunidad.perfil_reservado;
  v_despues comunidad.perfil_reservado;
  v_cambia_descripcion boolean;
  v_dias integer;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_cambiar_perfil',
    array[uuid_send(p_perfil), uuid_send(p_cuenta), int4send(p_version), convert_to(p_nombre, 'UTF8'),
          coalesce(convert_to(p_rol_codigo, 'UTF8'), ''::bytea), coalesce(convert_to(p_rubro_codigo, 'UTF8'), ''::bytea),
          coalesce(convert_to(p_region_codigo, 'UTF8'), ''::bytea), coalesce(convert_to(p_tamano_codigo, 'UTF8'), ''::bytea),
          convert_to(p_pais_codigo, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  perform comunidad.trabar_participante(p_cuenta);

  select * into v_antes from comunidad.perfil_reservado p where p.id = p_perfil for update;
  if not found or v_antes.cuenta_id is distinct from p_cuenta then
    raise exception 'perfil_ajeno' using errcode = 'CV302';
  end if;
  if v_antes.archivado_en is not null then
    raise exception 'perfil_archivado' using errcode = 'CV303';
  end if;
  if v_antes.version <> p_version then
    raise exception 'version_distinta' using errcode = 'CV304';
  end if;

  v_cambia_descripcion := (v_antes.rubro_codigo, v_antes.region_codigo, v_antes.tamano_codigo, v_antes.pais_codigo)
    is distinct from (p_rubro_codigo, p_region_codigo, p_tamano_codigo, p_pais_codigo);
  if not v_cambia_descripcion and (v_antes.nombre_visible, v_antes.rol_codigo) is not distinct from (p_nombre, p_rol_codigo) then
    return v_antes.version;
  end if;
  if v_cambia_descripcion then
    v_dias := comunidad.ajuste_vigente(v_antes.pais_codigo, 'dias_entre_cambios_de_descripcion');
    if v_dias is null then
      raise exception 'ajuste_faltante' using errcode = 'CV306';
    end if;
    if v_antes.descripcion_cambiada_en is not null and v_antes.descripcion_cambiada_en + make_interval(days => v_dias) > now() then
      raise exception 'descripcion_reciente' using errcode = 'CV305';
    end if;
  end if;

  update comunidad.perfil_reservado p
     set nombre_visible = p_nombre, rol_codigo = p_rol_codigo, rubro_codigo = p_rubro_codigo,
         region_codigo = p_region_codigo, tamano_codigo = p_tamano_codigo, pais_codigo = p_pais_codigo,
         descripcion_cambiada_en = case when v_cambia_descripcion then now() else p.descripcion_cambiada_en end
   where p.id = p_perfil
   returning * into v_despues;
  if v_cambia_descripcion then
    perform comunidad.mover_conteo(v_antes, v_despues);
  end if;
  return v_despues.version;
end
$$;

create or replace function comunidad.archivar_perfil(p_perfil uuid, p_cuenta uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_antes comunidad.perfil_reservado;
  v_despues comunidad.perfil_reservado;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_archivar_perfil',
    array[uuid_send(p_perfil), uuid_send(p_cuenta)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();

  select * into v_antes from comunidad.perfil_reservado p where p.id = p_perfil;
  if not found then
    raise exception 'perfil_ajeno' using errcode = 'CV302';
  end if;
  -- Olvidado ya dejó la comunidad, y no tiene cuenta con que compararlo.
  if v_antes.olvidado_en is not null then
    return;
  end if;
  if v_antes.cuenta_id <> p_cuenta then
    raise exception 'perfil_ajeno' using errcode = 'CV302';
  end if;

  perform comunidad.trabar_participante(p_cuenta);
  select * into v_antes from comunidad.perfil_reservado p where p.id = p_perfil for update;
  if v_antes.archivado_en is not null then
    return;
  end if;

  update comunidad.perfil_reservado p set archivado_en = now() where p.id = p_perfil returning * into v_despues;
  perform comunidad.mover_conteo(v_antes, v_despues);
end
$$;

create or replace function comunidad.olvidar_perfil(p_perfil uuid, p_cuenta uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_perfil comunidad.perfil_reservado;
  v_antes comunidad.perfil_reservado;
  v_despues comunidad.perfil_reservado;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_olvidar_perfil',
    array[uuid_send(p_perfil), uuid_send(p_cuenta)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();

  select * into v_perfil from comunidad.perfil_reservado p where p.id = p_perfil;
  if not found or (v_perfil.olvidado_en is null and v_perfil.cuenta_id <> p_cuenta) then
    raise exception 'perfil_ajeno' using errcode = 'CV302';
  end if;

  -- La fila de la persona primero, como en toda puerta que actúa por su cuenta.
  perform comunidad.trabar_participante(p_cuenta);
  if not exists (select 1 from comunidad.perfil_reservado p where p.cuenta_id = p_cuenta) then
    return;
  end if;
  update comunidad.participante pa
     set numero_de_olvidos = pa.numero_de_olvidos + 1, fecha_del_ultimo_olvido = (now() at time zone 'UTC')::date,
         marcador_id = gen_random_uuid()
   where pa.cuenta_id = p_cuenta;

  for v_antes in select * from comunidad.perfil_reservado p where p.cuenta_id = p_cuenta order by p.id for update loop
    update comunidad.perfil_reservado p
       set cuenta_id = null, nombre_visible = null, rol_codigo = null, rubro_codigo = null,
           region_codigo = null, tamano_codigo = null, normas_version = null, descripcion_cambiada_en = null,
           archivado_en = coalesce(p.archivado_en, now()), olvidado_en = now()
     where p.id = v_antes.id
     returning * into v_despues;
    perform comunidad.mover_conteo(v_antes, v_despues);
  end loop;
end
$$;

create or replace function comunidad.revisar_eleccion(p_pregunta comunidad.aporte, p_respuesta uuid, p_cuenta uuid) returns void
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_respuesta comunidad.aporte;
begin
  if p_respuesta is not null then
    select * into v_respuesta from comunidad.aporte a where a.id = p_respuesta;
    if not found or v_respuesta.raiz_id <> p_pregunta.id or v_respuesta.nivel <> 1
       or comunidad.fuera_de_circulacion(v_respuesta)
       or not comunidad.cuenta_como_respuesta(v_respuesta, p_pregunta)
       or (v_respuesta.autoria_codigo = 'perfil'
           and exists (select 1 from comunidad.perfil_reservado p where p.id = v_respuesta.perfil_id and p.cuenta_id = p_cuenta)) then
      raise exception 'respuesta_no_elegible' using errcode = 'CV317';
    end if;
  end if;
end
$$;

create or replace function comunidad.publicar(p_aporte uuid, p_cuenta uuid, p_tipo text, p_espacio text, p_segundo_espacio text, p_texto text, p_vence bigint, p_numero integer, p_firma bytea) returns uuid
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_perfil comunidad.perfil_reservado;
  v_tipo_espacio text;
  v_tipo_segundo text;
  v_previo comunidad.aporte;
  v_nuevo comunidad.aporte;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_publicar',
    array[uuid_send(p_aporte), uuid_send(p_cuenta), convert_to(p_tipo, 'UTF8'), convert_to(p_espacio, 'UTF8'),
          coalesce(convert_to(p_segundo_espacio, 'UTF8'), ''::bytea), convert_to(p_texto, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  perform comunidad.trabar_participante(p_cuenta);
  v_perfil := comunidad.perfil_vivo(p_cuenta);

  select * into v_previo from comunidad.aporte a where a.id = p_aporte;
  if found then
    if (v_previo.perfil_id, v_previo.nivel, v_previo.tipo_codigo, v_previo.espacio_codigo, v_previo.segundo_espacio_codigo)
         is distinct from (v_perfil.id, 0::smallint, p_tipo, p_espacio, p_segundo_espacio)
       or (v_previo.texto is not null and v_previo.texto <> p_texto) then
      raise exception 'identificador_usado' using errcode = 'CV319';
    end if;
    return p_aporte;
  end if;

  if not comunidad.permite_escribir(v_perfil.pais_codigo) then
    raise exception 'comunidad_cerrada' using errcode = 'CV322';
  end if;
  if p_tipo not in ('pregunta', 'corto') then
    raise exception 'texto_invalido' using errcode = 'CV312';
  end if;
  perform comunidad.exigir_texto(v_perfil.pais_codigo, p_tipo, p_texto);
  v_tipo_espacio := comunidad.tipo_de_espacio(v_perfil.pais_codigo, p_espacio);
  if p_segundo_espacio is not null then
    v_tipo_segundo := comunidad.tipo_de_espacio(v_perfil.pais_codigo, p_segundo_espacio);
    if v_tipo_espacio <> 'tema' or v_tipo_segundo <> 'rubro' then
      raise exception 'espacio_invalido' using errcode = 'CV311';
    end if;
  end if;

  insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
                                segundo_espacio_codigo, segundo_espacio_tipo_codigo, autoria_codigo, perfil_id, texto,
                                configuracion_de_busqueda, origen_codigo, publicado_en)
  values (p_aporte, p_tipo, 0, p_aporte, v_perfil.pais_codigo, p_espacio, v_tipo_espacio, p_segundo_espacio, v_tipo_segundo,
          'perfil', v_perfil.id, p_texto, comunidad.busqueda_de(v_perfil.pais_codigo), 'comunidad', now())
  returning * into v_nuevo;
  perform comunidad.al_nacer_un_aporte(v_nuevo);
  return p_aporte;
end
$$;

create or replace function comunidad.publicar_sin_firma(p_sin_firma uuid, p_cuenta uuid, p_tipo text, p_espacio text, p_huella bytea, p_caso_rubro text, p_caso_region text, p_caso_tamano text, p_texto text, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_participante comunidad.participante;
  v_perfil comunidad.perfil_reservado;
  v_previo comunidad.sin_firma;
  v_restriccion text;
begin
  perform comunidad.exigir_transaccion_propia();
  perform portero.exigir_firma_de_comunidad('comunidad_publicar_sin_firma',
    array[uuid_send(p_sin_firma), uuid_send(p_cuenta), convert_to(p_tipo, 'UTF8'), convert_to(p_espacio, 'UTF8'), p_huella,
          coalesce(convert_to(p_caso_rubro, 'UTF8'), ''::bytea), coalesce(convert_to(p_caso_region, 'UTF8'), ''::bytea),
          coalesce(convert_to(p_caso_tamano, 'UTF8'), ''::bytea), convert_to(p_texto, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  v_participante := comunidad.trabar_participante(p_cuenta);
  v_perfil := comunidad.perfil_vivo(p_cuenta);

  select * into v_previo from comunidad.sin_firma s where s.id = p_sin_firma;
  if found then
    if (v_previo.cuenta_id, v_previo.huella_de_la_llave, v_previo.tipo_codigo, v_previo.espacio_codigo,
        v_previo.caso_rubro_codigo, v_previo.caso_region_codigo, v_previo.caso_tamano_codigo)
         is distinct from (p_cuenta, p_huella, p_tipo, p_espacio, p_caso_rubro, p_caso_region, p_caso_tamano)
       or (v_previo.texto is not null and v_previo.texto <> p_texto) then
      raise exception 'identificador_usado' using errcode = 'CV319';
    end if;
    return;
  end if;

  if not comunidad.permite_escribir(v_perfil.pais_codigo) then
    raise exception 'comunidad_cerrada' using errcode = 'CV322';
  end if;
  if p_tipo not in ('pregunta', 'corto') then
    raise exception 'texto_invalido' using errcode = 'CV312';
  end if;
  perform comunidad.exigir_texto(v_perfil.pais_codigo, p_tipo, p_texto);
  if comunidad.tipo_de_espacio(v_perfil.pais_codigo, p_espacio) <> 'tema' then
    raise exception 'espacio_invalido' using errcode = 'CV311';
  end if;
  if (p_caso_rubro is not null and not exists (select 1 from comunidad.rubro r where r.codigo = p_caso_rubro))
     or (p_caso_region is not null and not exists (select 1 from comunidad.region r
                                                   where r.pais_codigo = v_perfil.pais_codigo and r.codigo = p_caso_region))
     or (p_caso_tamano is not null and not exists (select 1 from comunidad.tamano t where t.codigo = p_caso_tamano)) then
    raise exception 'caso_invalido' using errcode = 'CV321';
  end if;
  if octet_length(p_huella) <> 32 or exists (select 1 from comunidad.sin_firma s where s.huella_de_la_llave = p_huella) then
    raise exception 'llave_invalida' using errcode = 'CV315';
  end if;
  perform comunidad.exigir_lo_que_pide_salir(v_perfil.pais_codigo);

  begin
    insert into comunidad.sin_firma (id, cuenta_id, olvidos_de_la_cuenta, huella_de_la_llave, tipo_codigo, pais_codigo,
                                     espacio_codigo, caso_rubro_codigo, caso_region_codigo, caso_tamano_codigo, texto, tanda_en)
    values (p_sin_firma, p_cuenta, v_participante.numero_de_olvidos, p_huella, p_tipo, v_perfil.pais_codigo,
            p_espacio, p_caso_rubro, p_caso_region, p_caso_tamano, p_texto, comunidad.hora_de_salida(v_perfil.pais_codigo));
  exception when unique_violation then
    -- Otra llamada usó a la vez el mismo id o la misma llave.
    get stacked diagnostics v_restriccion = constraint_name;
    if v_restriccion = 'sin_firma_pkey' then
      raise exception 'identificador_usado' using errcode = 'CV319';
    end if;
    raise exception 'llave_invalida' using errcode = 'CV315';
  end;
end
$$;

create or replace function comunidad.responder(p_aporte uuid, p_cuenta uuid, p_padre uuid, p_texto text, p_vence bigint, p_numero integer, p_firma bytea) returns uuid
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_perfil comunidad.perfil_reservado;
  v_padre comunidad.aporte;
  v_raiz comunidad.aporte;
  v_previo comunidad.aporte;
  v_nueva comunidad.aporte;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_responder',
    array[uuid_send(p_aporte), uuid_send(p_cuenta), uuid_send(p_padre), convert_to(p_texto, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  perform comunidad.trabar_participante(p_cuenta);
  v_perfil := comunidad.perfil_vivo(p_cuenta);

  select * into v_previo from comunidad.aporte a where a.id = p_aporte;
  if found then
    if (v_previo.perfil_id, v_previo.padre_id) is distinct from (v_perfil.id, p_padre)
       or (v_previo.texto is not null and v_previo.texto <> p_texto) then
      raise exception 'identificador_usado' using errcode = 'CV319';
    end if;
    return p_aporte;
  end if;

  select * into v_padre from comunidad.aporte a where a.id = p_padre;
  if not found then
    raise exception 'padre_invalido' using errcode = 'CV314';
  end if;
  select * into v_raiz from comunidad.aporte a where a.id = v_padre.raiz_id for share;
  if v_padre.nivel >= 2 then
    raise exception 'padre_invalido' using errcode = 'CV314';
  end if;
  if not comunidad.permite_escribir(v_raiz.pais_codigo) then
    raise exception 'comunidad_cerrada' using errcode = 'CV322';
  end if;
  select * into v_padre from comunidad.aporte a where a.id = p_padre;
  if comunidad.fuera_de_circulacion(v_raiz) or comunidad.fuera_de_circulacion(v_padre) then
    raise exception 'fuera_de_circulacion' using errcode = 'CV313';
  end if;
  perform comunidad.exigir_texto(v_raiz.pais_codigo, 'respuesta', p_texto);

  insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, padre_id, nivel_del_padre, pais_codigo, autoria_codigo,
                                autoria_de_la_raiz_codigo, perfil_id, texto, configuracion_de_busqueda, origen_codigo, publicado_en)
  values (p_aporte, 'respuesta', v_padre.nivel + 1, v_raiz.id, p_padre, v_padre.nivel, v_raiz.pais_codigo, 'perfil',
          v_raiz.autoria_codigo, v_perfil.id, p_texto, comunidad.busqueda_de(v_raiz.pais_codigo), 'comunidad', now())
  returning * into v_nueva;
  perform comunidad.al_nacer_un_aporte(v_nueva);
  return p_aporte;
end
$$;

create or replace function comunidad.marcar(p_cuenta uuid, p_aporte uuid, p_marcada boolean, p_vence bigint, p_numero integer, p_firma bytea) returns boolean
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_participante comunidad.participante;
  v_aporte comunidad.aporte;
  v_raiz comunidad.aporte;
  v_antes boolean;
  v_cambio integer;
  v_marcas integer;
begin
  perform comunidad.exigir_transaccion_propia();
  perform portero.exigir_firma_de_comunidad('comunidad_marcar',
    array[uuid_send(p_cuenta), uuid_send(p_aporte), convert_to(case p_marcada when true then 'si' when false then 'no' end, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  v_participante := comunidad.trabar_participante(p_cuenta);
  perform comunidad.perfil_vivo(p_cuenta);

  select * into v_aporte from comunidad.aporte a where a.id = p_aporte;
  if not found then
    raise exception 'fuera_de_circulacion' using errcode = 'CV313';
  end if;
  select * into v_raiz from comunidad.aporte a where a.id = v_aporte.raiz_id for share;
  if not comunidad.permite_escribir(v_raiz.pais_codigo) then
    raise exception 'comunidad_cerrada' using errcode = 'CV322';
  end if;
  select * into v_aporte from comunidad.aporte a where a.id = p_aporte;
  if p_marcada then
    if comunidad.fuera_de_circulacion(v_raiz) or comunidad.fuera_de_circulacion(v_aporte) then
      raise exception 'fuera_de_circulacion' using errcode = 'CV313';
    end if;
    if v_aporte.autoria_codigo = 'perfil'
       and exists (select 1 from comunidad.perfil_reservado p where p.id = v_aporte.perfil_id and p.cuenta_id = p_cuenta) then
      raise exception 'marca_propia' using errcode = 'CV318';
    end if;
  end if;

  select m.esta_marcada into v_antes from comunidad.marca m
  where m.marcador_id = v_participante.marcador_id and m.aporte_id = p_aporte;
  if coalesce(v_antes, false) = p_marcada then
    return p_marcada;
  end if;
  if v_antes is null then
    insert into comunidad.marca (marcador_id, aporte_id, raiz_id, esta_marcada)
    values (v_participante.marcador_id, p_aporte, v_raiz.id, true);
  else
    update comunidad.marca m set esta_marcada = p_marcada
     where m.marcador_id = v_participante.marcador_id and m.aporte_id = p_aporte;
  end if;
  v_cambio := case when p_marcada then 1 else -1 end;

  -- Cuántas marcas vivas tiene la persona en el hilo: de 0 a 1, el hilo suma una
  -- persona; de 1 a 0, la resta.
  insert into comunidad.marca_en_hilo as e (marcador_id, raiz_id, marcas)
  values (v_participante.marcador_id, v_raiz.id, greatest(v_cambio, 0))
  on conflict (marcador_id, raiz_id) do update set marcas = greatest(e.marcas + v_cambio, 0)
  returning e.marcas into v_marcas;

  insert into comunidad.conteo_de_aporte as c (id, personas) values (p_aporte, greatest(v_cambio, 0))
  on conflict (id) do update set personas = greatest(c.personas + v_cambio, 0);

  if (v_cambio = 1 and v_marcas = 1) or (v_cambio = -1 and v_marcas = 0) then
    perform comunidad.mover_personas(v_raiz.id, v_raiz.pais_codigo, v_cambio);
  end if;
  return p_marcada;
end
$$;

create or replace function comunidad.elegir(p_cuenta uuid, p_pregunta uuid, p_respuesta uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_perfil comunidad.perfil_reservado;
  v_pregunta comunidad.aporte;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_elegir',
    array[uuid_send(p_cuenta), uuid_send(p_pregunta), coalesce(uuid_send(p_respuesta), ''::bytea)],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  perform comunidad.trabar_participante(p_cuenta);
  v_perfil := comunidad.perfil_vivo(p_cuenta);

  -- Quien preguntó es la cuenta: si dejó la comunidad y volvió con otro perfil,
  -- sigue eligiendo; si pidió que la olviden, su perfil ya no tiene cuenta.
  select * into v_pregunta from comunidad.aporte a where a.id = p_pregunta and a.nivel = 0 for share;
  if not found or v_pregunta.tipo_codigo <> 'pregunta' or v_pregunta.autoria_codigo <> 'perfil'
     or not exists (select 1 from comunidad.perfil_reservado p where p.id = v_pregunta.perfil_id and p.cuenta_id = p_cuenta) then
    raise exception 'no_es_quien_pregunto' using errcode = 'CV316';
  end if;
  if not comunidad.permite_escribir(v_pregunta.pais_codigo) then
    raise exception 'comunidad_cerrada' using errcode = 'CV322';
  end if;
  if comunidad.fuera_de_circulacion(v_pregunta) then
    raise exception 'fuera_de_circulacion' using errcode = 'CV313';
  end if;
  perform comunidad.poner_eleccion(v_pregunta, p_respuesta, p_cuenta);
end
$$;

create or replace function comunidad.retirar(p_cuenta uuid, p_aporte uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_aporte comunidad.aporte;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_retirar',
    array[uuid_send(p_cuenta), uuid_send(p_aporte)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();

  select * into v_aporte from comunidad.aporte a where a.id = p_aporte;
  if not found or v_aporte.autoria_codigo <> 'perfil'
     or not exists (select 1 from comunidad.perfil_reservado p where p.id = v_aporte.perfil_id and p.cuenta_id = p_cuenta) then
    raise exception 'aporte_ajeno' using errcode = 'CV323';
  end if;
  perform comunidad.trabar_participante(p_cuenta);
  perform comunidad.sacar_de_circulacion(p_aporte);
end
$$;

create or replace function comunidad.caso_de(p_aportes uuid[], p_vence bigint, p_numero integer, p_firma bytea)
  returns table (aporte_id uuid, rubro_codigo text, rubro_amplio_codigo text, region_codigo text, tamano_codigo text)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  -- Las publicaciones de una página de la comunidad, como en descripcion_de.
  c_tope constant integer := 100;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_caso_de',
    coalesce((select array_agg(uuid_send(u.id) order by u.orden) from unnest(p_aportes) with ordinality as u (id, orden)), array[]::bytea[]),
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if coalesce(cardinality(p_aportes), 0) > c_tope then
    raise exception 'demasiados_pedidos' using errcode = 'CV320';
  end if;

  return query
    select s.aporte_id, c.rubro_codigo, c.rubro_amplio_codigo, c.region_codigo,
           case when t.es_visible then c.tamano_codigo end
    from comunidad.sin_firma s
    join comunidad.combinaciones(s.pais_codigo, s.caso_rubro_codigo, s.caso_region_codigo, s.caso_tamano_codigo) c
      on c.escalon_codigo = s.caso_escalon_codigo
    join comunidad.conteo_reservado n on n.id = c.conteo_id
    left join comunidad.tamano t on t.codigo = c.tamano_codigo
    where s.aporte_id = any (p_aportes) and s.tipo_codigo <> 'respuesta' and s.caso_escalon_codigo is not null
      and s.retirado_en is null
      and comunidad.queda_abierta(n.perfiles,
            comunidad.ajuste_vigente(s.pais_codigo, 'descripcion_minimo'),
            comunidad.ajuste_vigente(s.pais_codigo, 'descripcion_margen'),
            n.esta_abierta, n.cerrada_en);
end
$$;

do $$
begin
  execute format('set role %I', current_setting('coddvisor.quien_migra'));
end
$$;
select set_config('coddvisor.quien_migra', '', false);

-- ---------------------------------------------------------------------------
-- g. Permisos y dueños
-- ---------------------------------------------------------------------------
revoke all on function comunidad.revisar_codigos_del_perfil() from public;
revoke all on function comunidad.sembrar_conteos(text) from public;
revoke all on function comunidad.perfil_de_la_cuenta(uuid, bigint, integer, bytea) from public;
revoke all on function comunidad.perfil_vivo(uuid) from public;
revoke all on function comunidad.mover_conteo(comunidad.perfil_reservado, comunidad.perfil_reservado) from public;
revoke all on function comunidad.descripcion_de(uuid[], bigint, integer, bytea) from public;

grant execute on function comunidad.perfil_de_la_cuenta(uuid, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.perfil_vivo(uuid) to coddvisor_comunidad;
grant execute on function comunidad.descripcion_de(uuid[], bigint, integer, bytea) to coddvisor_app;

-- Ninguno de los roles de la API de Supabase usa la comunidad. Fuera de
-- Supabase esos roles no existen. Va antes de cambiar los dueños, y solo sobre
-- lo que todavía es de quien migra, como en la #117.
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

-- Al final, y no antes: después de cambiar de dueño, quien migra ya no puede
-- tocar los permisos de la función.
alter function comunidad.mover_conteo(comunidad.perfil_reservado, comunidad.perfil_reservado) owner to coddvisor_comunidad;
alter function comunidad.descripcion_de(uuid[], bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.perfil_de_la_cuenta(uuid, bigint, integer, bytea) owner to coddvisor_comunidad;

revoke create on schema comunidad from coddvisor_comunidad;
revoke coddvisor_comunidad from current_user;
