-- La comunidad: lo copiado de una guía no se guarda en comunidad.texto_retirado,
-- y lo impide la base.
--
-- Desde 20261129230000, la comunidad no guarda nada de lo copiado de una guía
-- que el sitio deja de publicar: el original lo guarda el sitio, y lo de aquí no
-- se podría borrar (comunidad.texto_retirado solo se anexa). Hasta hoy lo
-- cumplían las funciones (quitar_de_guia y apartar_de_guia sacan sin guardar el
-- texto) y un chequeo que corrió una sola vez, al migrar. Nada impedía que una
-- pieza nueva lo guardara: sacar_de_circulacion sobre una pregunta de guía, o la
-- etapa 4, que propone copiar a texto_retirado lo que se archiva estando oculto.
-- Lo encontró la revisión independiente del barrido de toda la base.
--
-- Qué cambia: comunidad.texto_retirado guarda solo el texto de un aporte que
-- existe y no es copiado de una guía (ni la pregunta ni la respuesta del
-- equipo). Lo rechaza venga de la puerta que venga, también de quien migra
-- (CV334). Que el aporte exista también lo exige: el id de lo copiado se conoce
-- antes de copiarlo (comunidad.id_de_lo_cargado), y una fila guardada antes que
-- él se saltaría la regla. Todas las puertas que escriben ahí leen primero el
-- aporte, así que ninguna guarda algo que no existe. Es una lectura, no una clave
-- foránea: no traba la fila común (BD-03). Si algún día hay que guardar lo
-- copiado (lo pregunta P3, pregunta 6, de comunidad-normas.md al abogado), se
-- cambia esta regla a la vista, con una migración y la aprobación de la fundadora.
--
-- Estados que no pueden existir, y la regla que los impide:
--   - el texto de lo copiado de una guía en comunidad.texto_retirado -> sin_lo_copiado_de_una_guia
--   - un texto guardado de un aporte que no existe                   -> sin_lo_copiado_de_una_guia
--
-- Códigos de error nuevos (clase CV). El texto que ve la persona lo pone la aplicación.
--   CV334  lo_copiado_no_se_guarda  el texto que se quiere guardar en comunidad.texto_retirado es de lo copiado de una guía, o de un aporte que no existe
--
-- Agrega una función y un disparador, y pone al día el comentario de la tabla.

-- Antes de nada, como 20261129230000: la regla mira lo que entra, no lo que ya
-- está. Si la base ya guardara texto copiado de una guía, se detiene.
do $$
begin
  if exists (select 1 from comunidad.texto_retirado r join comunidad.aporte a on a.id = r.aporte_id where a.origen_codigo = 'guia') then
    raise exception 'comunidad.texto_retirado ya guarda texto copiado de una guía: esa tabla no se borra. Hace falta un cambio de regla aprobado por la fundadora antes de esta migración.';
  end if;
end
$$;

-- La tabla es de quien migra: él le pone el disparador.
create function comunidad.rechazar_lo_copiado_de_una_guia() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if not exists (select 1 from comunidad.aporte a where a.id = new.aporte_id and a.origen_codigo <> 'guia') then
    raise exception 'lo_copiado_no_se_guarda' using errcode = 'CV334';
  end if;
  return new;
end
$$;

comment on function comunidad.rechazar_lo_copiado_de_una_guia() is 'Impide guardar en comunidad.texto_retirado el texto de lo copiado de una guía (la pregunta o la respuesta del equipo), o de un aporte que no existe: el original de lo copiado lo guarda el sitio, y lo de aquí no se podría borrar.';

revoke all on function comunidad.rechazar_lo_copiado_de_una_guia() from public;

create trigger sin_lo_copiado_de_una_guia before insert on comunidad.texto_retirado
  for each row execute function comunidad.rechazar_lo_copiado_de_una_guia();

comment on table comunidad.texto_retirado is 'El texto de lo que salió de circulación, guardado aparte, donde la aplicación no lo lee. Queda por si una autoridad lo pide; cuánto se guarda lo decide el abogado. Solo guarda el de un aporte que existe y no es copiado de una guía (CV334): el original de lo copiado lo guarda el sitio. Solo se anexa.';
