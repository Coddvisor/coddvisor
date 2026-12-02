-- espera: BD-18
-- Una tabla que usa estado para su ciclo de vida. nucleo.preparar_tabla la deja
-- como está y la regla la atrapa: ese ciclo se llama situacion.
create table prueba.pedido (
  tenant_id uuid not null references nucleo.tenant (id),
  id uuid not null,
  estado text not null check (estado in ('pendiente', 'pagado', 'anulado')),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  primary key (tenant_id, id)
);
comment on table prueba.pedido is 'Tabla que usa estado para otra cosa.';
comment on column prueba.pedido.tenant_id is 'Cliente al que pertenece.';
comment on column prueba.pedido.id is 'Identificador del pedido.';
comment on column prueba.pedido.estado is 'pendiente, pagado o anulado.';
comment on column prueba.pedido.creado_en is 'Cuándo se creó.';
comment on column prueba.pedido.creado_por is 'Quién lo creó.';
comment on column prueba.pedido.actualizado_en is 'Última modificación.';
comment on column prueba.pedido.actualizado_por is 'Quién lo modificó.';
comment on column prueba.pedido.version is 'Sube en cada modificación.';
select nucleo.preparar_tabla('prueba.pedido', 'negocio');
