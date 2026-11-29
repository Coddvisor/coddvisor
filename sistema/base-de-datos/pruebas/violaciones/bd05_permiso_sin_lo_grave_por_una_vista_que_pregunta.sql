-- espera: BD-05
-- Una vista que pregunta el permiso con identidad.actor_tiene_permiso: una
-- puerta que la leyera no nombraría la función, y se saltaría lo grave igual.
-- La vista consulta con los permisos de quien la usa, como pide BD-04: lo único
-- que falta es esto.
create view prueba.puede_administrar with (security_invoker = true) as
  select identidad.actor_tiene_permiso('identidad.administrar', null, null) as puede;
