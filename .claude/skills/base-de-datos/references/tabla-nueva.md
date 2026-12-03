# Plantilla de una tabla nueva

Una tabla de negocio que se sincroniza con los teléfonos. Dos archivos: la
parte que genera Drizzle y la migración escrita a mano.

## 1. Drizzle (`modulos/ventas/base/tablas.ts`)

```ts
import { pgSchema, uuid, text, date, timestamp, integer, jsonb, primaryKey,
  foreignKey, index, unique } from 'drizzle-orm/pg-core'
import { importe } from '@coddvisor/base/dominios'   // customType sobre nucleo.importe
import { empresa } from '@coddvisor/nucleo/base'

const timestamptz = (nombre: string) => timestamp(nombre, { withTimezone: true })

export const ventas = pgSchema('ventas')

export const cotizacion = ventas.table('cotizacion', {
  tenantId: uuid('tenant_id').notNull(),
  id: uuid('id').notNull(),                  // UUIDv7, lo crea quien origina el dato
  empresaId: uuid('empresa_id').notNull(),
  total: importe('total').notNull(),
  monedaCodigo: text('moneda_codigo').notNull(),
  fechaEmision: date('fecha_emision').notNull(),
  camposPropios: jsonb('campos_propios'),
  creadoEn: timestamptz('creado_en').notNull(),
  creadoPor: uuid('creado_por'),
  actualizadoEn: timestamptz('actualizado_en').notNull(),
  actualizadoPor: uuid('actualizado_por'),
  version: integer('version').notNull(),
}, (t) => [
  primaryKey({ columns: [t.tenantId, t.id] }),
  unique('cotizacion_id_unico').on(t.id),    // se sincroniza
  foreignKey({ columns: [t.tenantId, t.empresaId],
    foreignColumns: [empresa.tenantId, empresa.id] }).onDelete('restrict'),
  index('cotizacion_empresa').on(t.tenantId, t.empresaId),
])
```

Los nombres de los ayudantes de Drizzle cambian entre la 0.45 y la 1.0: se
confirman con la versión fijada en el monorepo.

## 2. Migración a mano (`drizzle-kit generate --custom`)

```sql
set lock_timeout = '1s';
set statement_timeout = '30s';

comment on table ventas.cotizacion is 'Propuesta de precio para un cliente; se vuelve venta al aceptarse.';
comment on column ventas.cotizacion.tenant_id is 'Negocio dueño de la fila.';
comment on column ventas.cotizacion.total is 'Total con impuestos, en la moneda de moneda_codigo.';
-- un comentario por columna

select nucleo.preparar_tabla('ventas.cotizacion', 'negocio');
```

## 3. Un libro, además

`preparar_tabla` con la clase `libro` da a la aplicación solo `select` e
`insert`. Los disparadores son la segunda barrera, también para el dueño:

```sql
create trigger movimiento_de_caja_solo_anexa
  before update or delete on ventas.movimiento_de_caja
  for each row execute function nucleo.libro_solo_anexa();
create trigger movimiento_de_caja_sin_vaciar
  before truncate on ventas.movimiento_de_caja
  for each statement execute function nucleo.libro_solo_anexa();

alter table ventas.movimiento_de_caja enable always trigger movimiento_de_caja_solo_anexa;
alter table ventas.movimiento_de_caja enable always trigger movimiento_de_caja_sin_vaciar;
```

## 4. El stream de PowerSync

```yaml
streams:
  cotizaciones:
    auto_subscribe: true
    query: SELECT * FROM ventas.cotizacion WHERE tenant_id = auth.parameter('tenant_id')
```

La sintaxis exacta de Sync Streams se confirma con la skill `powersync` o su
documentación vigente. La prueba que no falta: un teléfono del negocio A no
recibe ninguna fila del negocio B.
