-- espera: BD-05
-- Los permisos de alta están en su lista, pero solo para leer y anexar: con
-- UPDATE, una puerta con un error alargaría el permiso de un correo.
-- (Hasta el 28-nov-2026 este caso daba UPDATE sobre control.cuenta. Desde la
-- fase 1 del segundo paso para lo grave, identidad sí la actualiza, solo para
-- anotar la app de la cuenta, y el disparador identidad.revisar_cambio_de_cuenta
-- cuida lo demás: el caso pasa a otra tabla de su lista que no se edita.)
grant update on control.alta_permitida to coddvisor_identidad;
