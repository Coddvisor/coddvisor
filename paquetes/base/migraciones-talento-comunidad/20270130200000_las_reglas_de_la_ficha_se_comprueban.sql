-- Comprobar las tres reglas de la ficha en los avisos (RF-TAL-54; R46 de Talento).
-- 20270130130000 las puso sin recorrer la tabla; aquí se recorre sin trabar a quien
-- publica o postula (BD-15).
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table empleo.aviso_publicado validate constraint aviso_publicado_giro_fkey;
alter table empleo.aviso_publicado validate constraint aviso_publicado_tamano_fkey;
alter table empleo.aviso_publicado validate constraint aviso_publicado_frase_con_su_nombre;
