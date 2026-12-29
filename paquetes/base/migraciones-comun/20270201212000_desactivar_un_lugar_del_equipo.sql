-- R21 de Talento, solicitud 4, T50 (RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 38.
--
-- Las puertas de identidad pueden desactivar un lugar del equipo de Coddvisor.
-- Ya podían ponerle fin (vigente_hasta), pero uno que empieza el mismo día en
-- que se cierra, o después, no puede terminar antes de empezar
-- (equipo_coddvisor_vigencia): ese se desactiva.
--
-- Va en la común porque la tabla está en las dos bases y su forma y sus
-- permisos son los mismos (regla 6 de 02). Quien lo usa,
-- identidad.cerrar_lugar_del_equipo_de, vive solo en la pública.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

grant update (estado) on control.equipo_coddvisor to coddvisor_puertas_identidad;
