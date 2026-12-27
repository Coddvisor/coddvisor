-- Lo que la puerta de identidad cambia de un local al olvidarlo (plan de R21 de
-- Talento, solicitud 3, fila 29; RF-TAL-16): las columnas que se vacían, su
-- estado y su fecha, y ninguna más.
--
-- nucleo.establecimiento está en las dos bases, así que sus permisos van en una
-- común, como los de nucleo.empresa (20270112100000). La puerta que los usa vive
-- solo en la base pública: la aplicación sigue sin escribir el local (BD-05).
-- También dicen lo nuevo dos comentarios de identidad.operacion, que es de las
-- dos bases.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

grant update (nombre, direccion, distrito, division_territorial, estado, olvidado_en)
  on nucleo.establecimiento to coddvisor_puertas_identidad;

comment on column identidad.operacion.tipo is 'Qué operación: invitar, cancelar_invitacion, cambiar_rol, cambiar_situacion, agregar_local, olvidar_locales, encender_modulo o cambiar_tiempo_de_sesion.';
comment on column identidad.operacion.huella is '[personal] La huella de lo pedido, firmada con el secreto de la base (identidad.huella): el mismo op_id con otros datos es CV051. La de invitar lleva el correo mientras la invitación está pendiente; al vaciarla, pasa a la huella sin el correo. La de agregar un local lleva su nombre y su dirección hasta que el local se olvida.';
