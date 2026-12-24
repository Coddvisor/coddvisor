-- Una cuenta tiene un solo Google (RF-TAL-01, RF-TAL-55; R47 de Talento, T5,
-- decisión 4).
--
-- Unir cuentas ya estaba apagado en el servidor, y ninguna pantalla lo hacía.
-- Con el código al correo, una cuenta puede nacer sin Google y sumarlo después
-- (identidad.sumar_google). Que no sume un segundo lo hace cumplir la base,
-- también con dos a la vez y aunque el programa falle.
--
-- Si alguna cuenta ya tuviera dos, esta migración falla entera y no cambia nada.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create unique index proveedor_cuenta_uno_por_cuenta on control.proveedor_cuenta (cuenta_id, proveedor)
  where estado <> 'eliminado';

-- Lo escribe la puerta que suma el primer Google.
grant insert on control.proveedor_cuenta to coddvisor_puertas_identidad;
