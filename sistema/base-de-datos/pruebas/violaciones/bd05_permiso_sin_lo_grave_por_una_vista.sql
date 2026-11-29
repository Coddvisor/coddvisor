-- espera: BD-05
-- Lo mismo, escondido en una vista: una puerta que la leyera no nombraría la
-- tabla de los permisos, y se saltaría lo grave igual. La vista consulta con los
-- permisos de quien la usa, como pide BD-04: lo único que falta es esto.
create view prueba.permisos_de_cada_rol with (security_invoker = true) as
  select p.rol_codigo, p.permiso_codigo from identidad.permiso_de_rol p;
