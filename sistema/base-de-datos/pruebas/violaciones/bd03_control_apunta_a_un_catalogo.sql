-- espera: BD-03
-- Una tabla de control apunta a un catálogo. Por lo mismo que con lo común: la
-- aplicación lee los catálogos y vería en la fila trabada cuándo escribió el
-- plano de control.
alter table control.cupo_usado add column moneda_codigo text references nucleo.moneda (codigo);
comment on column control.cupo_usado.moneda_codigo is 'Moneda a la que apunta por error.';
