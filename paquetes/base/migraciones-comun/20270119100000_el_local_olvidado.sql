-- contraer: nombre y direccion de nucleo.establecimiento dejan de ser obligatorias (drop not null) y sus dos reglas de presencia se rehacen: valen igual para todo local que no se olvidó. No quita ningún dato.
--
-- El local olvidado (plan de R21 de Talento, solicitud 3, T31, fila 28 y
-- decisión 20; RF-TAL-16, RF-TAL-32). La única persona de un negocio que pide
-- que la olviden puede borrar además la dirección de sus locales, que suele ser
-- la de su casa. El local queda vacío, «eliminado» y con la fecha en que se
-- olvidó.
--
-- Es solo la forma de la tabla, igual en las dos bases: no llena ninguna fila.
-- Un valor de relleno se descartó, y un vacío sin fecha se confundiría con una
-- dirección que falta.
--
-- Errores propios: ninguno (las reglas de la tabla responden 23514).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
-- Las reglas nuevas leen la tabla una vez, con ella trabada: unos cientos de
-- locales hoy, decenas de miles con cien mil negocios, menos de un segundo.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table nucleo.establecimiento
  add column olvidado_en timestamptz,
  alter column nombre drop not null,
  alter column direccion drop not null,
  drop constraint establecimiento_nombre_presente,
  drop constraint establecimiento_lugar_presente,
  add constraint establecimiento_nombre_presente
    check (olvidado_en is not null or (nombre is not null and pg_catalog.btrim(nombre) <> '')),
  add constraint establecimiento_direccion_presente
    check (olvidado_en is not null or direccion is not null),
  add constraint establecimiento_lugar_presente
    check (olvidado_en is not null or distrito is not null or division_territorial is not null),
  add constraint establecimiento_olvido
    check (olvidado_en is null or (nombre is null and direccion is null and distrito is null
                                   and division_territorial is null and estado = 'eliminado'));

comment on column nucleo.establecimiento.olvidado_en is
  'Cuándo se olvidó el local: su única persona pidió que la olviden y borró la dirección (RF-TAL-16). Con esta fecha, el nombre, la dirección, el distrito y su código están vacíos y el local está eliminado; sin ella, ninguno falta. No se quita.';
comment on column nucleo.establecimiento.nombre is
  '[personal] El nombre con que el dueño reconoce el local. El de una microempresa suele llevar el nombre de su dueña. Lo ven la persona citada a una entrevista en el local y el equipo que revisa la dirección; lo público no lo muestra. Vacío solo en un local olvidado.';
comment on column nucleo.establecimiento.direccion is
  '[personal] La dirección exacta. Nunca sale en lo público: el local de una microempresa suele ser la casa de la persona. Vacía solo en un local olvidado.';
