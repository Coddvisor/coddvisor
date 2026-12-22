-- R8 de Talento, solicitud 2, T11 (RF-TAL-23). Plan:
-- arquitectura/talento/rondas/r8-cerrar-un-aviso, decisión 1.
--
-- «El aviso se cerró» es una situación guardada, más una regla de lectura.
-- Dos situaciones nuevas de la postulación: aviso_cerrado (el negocio cerró
-- el aviso porque terminó, o no volvió a publicarlo dentro del plazo para
-- corregir) y aviso_vencido (el aviso pasó su fecha de vencimiento). Las
-- escribe la base solo en dos momentos: al cerrar porque terminó, y cuando el
-- aviso vuelve a mostrarse con un plazo nuevo, sobre lo que ya se leía
-- terminado. Hasta entonces, el vencimiento y el plazo vencido no escriben
-- nada: los lee empleo.postulacion_a_la_vista con la hora, sin un trabajo que
-- pueda fallar. «Se está corrigiendo» es del aviso, no de la postulación, que
-- sigue enviada.
--
-- Esos pasos no los da la persona ni el negocio: los da el aviso. El catálogo
-- de pasos suma quien = 'aviso', y la línea de tiempo también.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

lock table empleo.transicion, empleo.postulacion, empleo.postulacion_evento in access exclusive mode;

-- ---------------------------------------------------------------------------
-- contraer: las reglas de las situaciones, de quién da el paso y de la línea
-- de tiempo se cambian por unas más anchas; toda fila que ya existe las cumple
-- y nada deja de valer.
alter table empleo.transicion drop constraint transicion_quien_valido;
alter table empleo.transicion add constraint transicion_quien_valido
  check (quien in ('persona', 'negocio', 'aviso'));
comment on column empleo.transicion.quien is 'Quién lo da: persona, negocio o aviso (el aviso terminó: lo cerró el negocio porque terminó, venció o pasó su plazo para corregir; RF-TAL-23).';

alter table empleo.postulacion drop constraint postulacion_situacion_valida;
alter table empleo.postulacion add constraint postulacion_situacion_valida
  check (situacion in ('enviada', 'me_interesa', 'para_la_proxima', 'esta_vez_no', 'retirada', 'olvidada',
                       'aviso_cerrado', 'aviso_vencido'));
comment on column empleo.postulacion.situacion is 'enviada, me_interesa, para_la_proxima, esta_vez_no, retirada, olvidada, aviso_cerrado (el negocio cerró el aviso sin responderle) o aviso_vencido (el aviso terminó su plazo sin responderle). Cambia solo por empleo.transicion. Lo que se lee hoy lo dice empleo.postulacion_a_la_vista: una enviada de un aviso vencido ya se lee aviso_vencido, sin que nada la escriba. Su ciclo de vida, aparte de estado.';

alter table empleo.postulacion_evento drop constraint postulacion_evento_hacia_valido;
alter table empleo.postulacion_evento add constraint postulacion_evento_hacia_valido
  check (hacia in ('enviada', 'me_interesa', 'para_la_proxima', 'esta_vez_no', 'retirada', 'olvidada',
                   'aviso_cerrado', 'aviso_vencido',
                   'entrevista_propuesta', 'entrevista_aceptada', 'entrevista_realizada', 'entrevista_cancelada'));
alter table empleo.postulacion_evento drop constraint postulacion_evento_quien_valido;
alter table empleo.postulacion_evento add constraint postulacion_evento_quien_valido
  check (quien in ('persona', 'negocio', 'coddvisor', 'aviso'));
comment on column empleo.postulacion_evento.quien is 'Quién dio el paso: persona, negocio, coddvisor (el equipo retiró el aviso y canceló la entrevista) o aviso (el aviso terminó: aviso_cerrado o aviso_vencido). Nunca qué integrante.';

insert into empleo.transicion (desde, hacia, quien, requiere_motivo) values
  ('enviada', 'aviso_cerrado', 'aviso', false),
  ('enviada', 'aviso_vencido', 'aviso', false);

-- ---------------------------------------------------------------------------
-- Una sola regla de lectura. La usan el cupo, lo que lee la persona, lo que
-- lee el negocio y, desde la solicitud 3, la vista del cierre y el cierre: si
-- alguien cambia la condición, cambia para todos. Recibe columnas, no ids,
-- para leerse dentro de cualquier consulta sin otra búsqueda por fila.
create function empleo.postulacion_a_la_vista(
  p_situacion text,
  p_estado text,
  p_vence_aviso timestamptz,
  p_corregir_hasta timestamptz,
  -- La hora con que se lee. Las lecturas usan la de la transacción; una
  -- puerta que decide después de esperar un candado pasa clock_timestamp(),
  -- la de después de la espera: si no, decidiría con la hora de antes y
  -- escribiría sobre lo que la persona ya leyó cerrado.
  p_ahora timestamptz default pg_catalog.now()
) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select case
      -- Lo vaciado y lo olvidado queda eliminado desde R10: no se lee ni se cuenta.
      when p_estado = 'eliminado' then null
      when p_situacion <> 'enviada' then p_situacion
      -- El negocio cerró para corregir y no volvió dentro del plazo: lo cerró.
      when p_corregir_hasta is not null and p_corregir_hasta <= p_ahora then 'aviso_cerrado'
      when p_vence_aviso <= p_ahora then 'aviso_vencido'
      else 'enviada'
    end
  $$;
comment on function empleo.postulacion_a_la_vista(text, text, timestamptz, timestamptz, timestamptz) is 'Cómo se lee hoy una postulación (RF-TAL-23), de su situación y su estado, y del vencimiento y el plazo para corregir de su aviso público: una enviada se lee aviso_cerrado si el plazo para corregir ya pasó, aviso_vencido si el aviso ya venció, y enviada si no, a la hora p_ahora (de fábrica, la de la transacción; una puerta que decide tras esperar un candado pasa clock_timestamp()); las demás situaciones se leen como están. Vacío si la postulación está eliminado (lo vaciado y lo olvidado). No escribe nada: el vencimiento no necesita un trabajo que pueda fallar.';
-- Solo la usan las puertas: ninguna ruta la llama, igual que situacion_a_la_vista.
grant execute on function empleo.postulacion_a_la_vista(text, text, timestamptz, timestamptz, timestamptz)
  to coddvisor_puertas_empleo;
