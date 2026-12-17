-- La regla de las copias (BD-19): la explicación de cada columna que repite
-- otro dato dice su clase (copia amarrada, foto, copia para mostrar) o que es
-- propia. Solo cambian comentarios: ni el esquema ni los datos (RNF-PRO-05).
-- Las que todavía no cumplen están en COPIAS_PENDIENTES (copias.ts).
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

comment on column control.anotacion_del_equipo.cuenta_id is
  'A quién se refiere: la persona del equipo cuyo acceso cambió. Vacía pasados los años de identidad.anos_de_retencion_del_equipo. [foto de control.pedido_de_acceso.cuenta_id]';
comment on column control.equipo_coddvisor.cuenta_id is
  'La cuenta de la persona del equipo. [copia amarrada de control.pedido_de_acceso.cuenta_id por disparador control.equipo_coddvisor.equipo_de_pedido_coherente]';
comment on column control.equipo_coddvisor.sistema is
  'El sistema donde tiene este rol. Las filas de antes de esta migración son de Talento. Sin valor por omisión: cada alta lo dice. [copia amarrada de control.rol_del_equipo.sistema por disparador control.equipo_coddvisor.equipo_con_rol_activo]';
comment on column control.equipo_coddvisor.vigente_desde is
  'Desde cuándo vale. [propio]';
comment on column control.equipo_coddvisor.vigente_hasta is
  'Hasta cuándo vale, sin incluirlo. Vacío: sin fin. [propio]';
comment on column control.parte_del_rol_del_equipo.vigente_desde is
  'Desde cuándo el rol ve esta parte, como instante. [propio]';
comment on column control.parte_del_rol_del_equipo.vigente_hasta is
  'Hasta cuándo, sin incluir ese instante. Vacío mientras rige. [propio]';
comment on column control.pedido_de_acceso.cuenta_id is
  'La persona del equipo a quien se le pide el acceso. [propio]';
comment on column control.reporte_de_aviso.motivo_codigo is
  'El motivo, de empleo.motivo_de_reporte. [propio]';
comment on column control.reportes_del_dia.motivo_codigo is
  'El motivo, de empleo.motivo_de_reporte. [propio]';
comment on column control.rol_del_equipo.clave_de_texto is
  'La clave de su nombre en el catálogo de textos. [propio]';
comment on column control.rol_del_equipo.codigo is
  'El código estable del rol: solo_cifras, revisor o administrador. [propio]';
comment on column control.rol_del_equipo.orden is
  'En qué orden se muestran. [propio]';
comment on column control.segundo_paso_dado.vence_en is
  'Hasta cuándo vale. [propio]';
comment on column empleo.aviso_opcion.orden is
  'Su lugar en el aviso, desde 1. [propio]';
comment on column empleo.opcion_publicada.orden is
  'Su lugar en el aviso. [propio]';
comment on column empleo.perfil_postulante.nombre is
  '[personal] El nombre con que se presenta. [propio]';
comment on column empleo.postulacion.vence_en is
  'Hasta cuándo ocupa cupo sin respuesta: enviada_en más los días de la política vigente al postular. Lo vencido deja de contar al leer, sin un trabajo que pueda fallar (RF-TAL-15). [propio]';
comment on column empleo.postulacion_evento.motivo_codigo is
  'El motivo, si el paso lo lleva. [propio]';
comment on column identidad.invitacion.correo is
  '[personal] El correo invitado, en minúsculas. Solo mientras está pendiente: se vacía al aceptar, cancelar o vencer, y al olvidar a la persona. [propio]';
comment on column tesoreria.medio_de_cobro.nombre is
  'Cómo lo llama el negocio. [propio]';
comment on column empleo.bloqueo.negocio_id is
  'El negocio bloqueado: el dueño del aviso de la postulación desde la que bloqueó. [copia amarrada de empleo.postulacion.negocio_id por clave bloqueo_negocio_de_la_postulacion_fkey]';
comment on column empleo.bloqueo.cuenta_id is
  'La cuenta de quien bloqueó. Vacía al olvidarla. [copia amarrada de empleo.postulacion.cuenta_id por disparador empleo.bloqueo.cuenta_de_su_postulacion]';
comment on column empleo.bloqueo.olvidado_en is
  'Cuándo se olvidó a la persona. [propio]';
comment on column empleo.celular_visto.negocio_id is
  'El negocio de la postulación: lo pone la base desde ella y no cambia. [copia amarrada de empleo.postulacion.negocio_id por clave celular_visto_negocio_de_la_postulacion_fkey]';
comment on column empleo.celular_visto.cuenta_id is
  'La cuenta de quien postuló (no la de quien lo vio): así la persona lo ve. Vacía al olvidarla. [copia amarrada de empleo.postulacion.cuenta_id por disparador empleo.celular_visto.negocio]';
comment on column empleo.celular_visto.olvidado_en is
  'Cuándo se olvidó a la persona. [propio]';
comment on column empleo.entrevista.negocio_id is
  'El negocio de la postulación: lo pone la base desde ella y no cambia. [copia amarrada de empleo.postulacion.negocio_id por clave entrevista_negocio_de_la_postulacion_fkey]';
comment on column empleo.entrevista.cuenta_id is
  'La cuenta de quien postuló (no la de quien la propuso): así la persona la ve. Vacía al olvidarla. [copia amarrada de empleo.postulacion.cuenta_id por disparador empleo.entrevista.negocio]';
comment on column empleo.entrevista.olvidado_en is
  'Cuándo se olvidó a la persona. [propio]';
comment on column empleo.mensaje.negocio_id is
  'El negocio de la postulación: lo pone la base desde ella y no cambia. [copia amarrada de empleo.postulacion.negocio_id por clave mensaje_negocio_de_la_postulacion_fkey]';
comment on column empleo.mensaje.cuenta_id is
  'La cuenta de quien postuló, en todo mensaje (también en los del negocio): así la persona ve su conversación. Vacía al olvidarla. [copia amarrada de empleo.postulacion.cuenta_id por disparador empleo.mensaje.negocio]';
comment on column empleo.mensaje.olvidado_en is
  'Cuándo se olvidó a la persona. Desde entonces el texto queda vacío. [propio]';
comment on column empleo.silencio.olvidado_en is
  'Cuándo se olvidó a la persona. [propio]';
comment on column empleo.postulacion.negocio_id is
  'El negocio dueño del aviso: lo pone la base desde control.aviso_publicado_de y no cambia. La puerta de ese negocio ve la fila; la de otro, no. [copia amarrada de control.aviso_publicado_de.negocio_id por clave postulacion_negocio_del_aviso_fkey]';
comment on column empleo.postulacion.copia is
  '[personal] La copia de lo que envió: nombre, distrito, oficios, experiencia y presentación. Nunca la fecha de nacimiento. Se vacía al retirarse o al olvidarla. [foto de empleo.perfil_postulante]';
comment on column empleo.postulacion_evento.cuenta_id is
  'La cuenta de quien postuló (no la de quien dio el paso): así la persona ve su línea de tiempo. Vacía al olvidarla. [copia amarrada de empleo.postulacion.cuenta_id por disparador empleo.postulacion_evento.negocio]';
comment on column empleo.postulacion_evento.negocio_id is
  'El negocio de la postulación: lo pone la base desde ella y no cambia. [copia amarrada de empleo.postulacion.negocio_id por clave postulacion_evento_negocio_de_la_postulacion_fkey]';
comment on column empleo.postulacion_evento.postulacion_id is
  'La postulación. [copia amarrada de empleo.entrevista.postulacion_id por clave postulacion_evento_entrevista_de_la_postulacion_fkey]';
comment on column identidad.sesion_de_rol.rol_codigo is
  'El rol. [copia amarrada de identidad.sin_uso_permitido.rol_codigo por clave sesion_de_rol_sin_uso_fkey]';
comment on column identidad.sesion_del_negocio.rol_codigo is
  'El rol. [copia amarrada de identidad.sin_uso_permitido.rol_codigo por clave sesion_del_negocio_permitido_fkey]';
comment on column control.membresia_de_cuenta.estado_de_la_membresia is
  'Copia de identidad.membresia.estado. [copia amarrada de identidad.membresia.estado por disparador identidad.membresia.copia_en_el_indice]';
comment on column control.membresia_de_cuenta.situacion_de_la_membresia is
  'Copia de identidad.membresia.situacion. [copia amarrada de identidad.membresia.situacion por disparador identidad.membresia.copia_en_el_indice]';
comment on column tesoreria.cambio_de_medios.destino is
  'Dónde quedó cayendo su dinero. [foto de tesoreria.medio_de_cobro.destino]';
comment on column tesoreria.cambio_de_medios.nombre is
  'El nombre que quedó. [foto de tesoreria.medio_de_cobro.nombre]';
comment on column tesoreria.cambio_de_medios.orden is
  'El lugar que quedó. [foto de tesoreria.medio_de_cobro.orden]';
