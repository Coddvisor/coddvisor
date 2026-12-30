-- Mi gente, al restaurar una copia: un acceso más (RF-TAL-16, RF-TAL-64; R57 de
-- Talento, T6). Plan: arquitectura/talento/rondas/r57-mi-gente.
--
-- Una copia de la base devuelve también a la lista de un negocio a quien salió
-- después de tomarla. Salir se anota aquí, sin decir de quién, de qué negocio ni por
-- qué. Lo que venció no hace falta: su fecha ya lo saca.
--
-- contraer: cambia la regla que dice cómo queda cada tipo, que solo suma el nuevo:
-- todo lo que aceptaba sigue valiendo.
-- Errores propios: ninguno nuevo.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table control.acceso_retirado drop constraint acceso_retirado_como_quedo_de_su_tipo;
alter table control.acceso_retirado
  add constraint acceso_retirado_como_quedo_de_su_tipo check (case tipo
    when 'membresia' then como_quedo in ('suspendida', 'de_baja', 'sin_rol')
    when 'equipo' then como_quedo = 'cerrado'
    when 'postulacion' then como_quedo = 'retirada'
    when 'entrevista' then como_quedo in ('cancelada_por_persona', 'cancelada_por_negocio', 'cancelada_por_coddvisor')
    when 'bloqueo' then como_quedo = 'bloqueado'
    when 'aviso' then como_quedo = 'retirado'
    when 'direccion' then como_quedo = 'revocada'
    when 'mi_gente' then como_quedo = 'fuera'
    else false end);

comment on table control.acceso_retirado is 'Cada vez que algo dejó de dar acceso a los datos de quienes postulan, o de dejar que un negocio les escriba, los cite en su local o los tenga en su lista, solo por el resumen (SHA-256) del id de su fila, para volver a quitarlo después de restaurar una copia (RF-TAL-16). La misma fila puede estar varias veces: dos bajas son dos entradas. Solo se anexa.';
comment on column control.acceso_retirado.tipo is 'Qué dejó de dar acceso: membresia (de un integrante), equipo (un lugar del equipo de Coddvisor), postulacion, entrevista, bloqueo, aviso (uno que el equipo retiró), direccion (la de un local, que el equipo dejó de dar por verificada) o mi_gente (el lugar de una persona en la lista de un negocio).';
comment on column control.acceso_retirado.resumen is '[personal] SHA-256 en hexadecimal del id de la fila que se busca en la copia: la membresía, el lugar del equipo, la postulación, la entrevista, el aviso, el local o el lugar en Mi gente; en un bloqueo, cada postulación de la persona a ese negocio. Es un dato personal seudónimo: quien lee esta lista y esas tablas, o tiene una copia, calcula la huella de cada fila y sabe a quién se le quitó el acceso, quién se retiró, quién bloqueó o quién dejó de estar en una lista, y qué día. La de un aviso no lo esconde: su id es público, y quien tenga esta lista y lo haya visto publicado sabe que se retiró, aunque no por qué. La de un local lo esconde de quien no es de ese negocio ni del equipo, y es la misma que en control.olvido si después se olvida.';
comment on column control.acceso_retirado.como_quedo is 'Cómo quedó. De una membresía: suspendida, de_baja o sin_rol (se archivó un rol suyo). De un lugar del equipo: cerrado. De una postulación: retirada. De una entrevista: cancelada_por_persona, cancelada_por_negocio o cancelada_por_coddvisor. De un bloqueo: bloqueado. De un aviso: retirado, sin el motivo, que no sale de la base (decisión 26 de R21). De una dirección: revocada. De Mi gente: fuera, sin el motivo.';
