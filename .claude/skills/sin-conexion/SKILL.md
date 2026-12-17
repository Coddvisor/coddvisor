---
name: sin-conexion
description: Diseña qué baja al teléfono y cómo sube lo que se hace sin internet en la app de Coddvisor, con PowerSync y SQLite. Se usa al agregar datos que la caja necesita sin red, al escribir un Sync Stream, al tocar la cola de subida, los conflictos, los tipos que llegan al teléfono o la versión de la configuración. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Sin conexión

La caja vende sin internet (principio 9). Todo lo que necesita está en el
SQLite del teléfono, y lo que hace sin red sube después sin perderse ni
duplicarse.

## Qué baja

- **Por negocio:** lo que la caja usa (productos, precios, stock del local,
  clientes frecuentes, series), filtrado por el negocio del token.
- **Configuración:** la configuración efectiva del negocio y la sede, roles y
  permisos, derechos del plan, definiciones de campos propios, textos y tema.
  Con prioridad alta.
- **Global:** país, monedas, catálogos. En pocos buckets: el tope por conexión
  es de 1,000 buckets, contando los globales.

## Los streams

- Sync Streams es lo vigente; las Sync Rules son lo antiguo.
- El filtro por negocio sale del token, nunca de un parámetro que manda el
  teléfono. El rol de PowerSync se salta la seguridad por fila: **este filtro es
  el único aislamiento en el teléfono**, y se prueba como una política.
- El token de Better Auth (plugin `jwt`) lleva solo `sub` y el negocio activo
  (`definePayload`), con `audience` de PowerSync y `kid`, y dura 60 minutos o
  menos. Al cambiar de negocio, token nuevo.
- Con `auto_subscribe` y prioridades de 0 a 3: primero lo que deja vender.

## Lo que sube

1. La pantalla escribe en SQLite dentro de una transacción local, con un `id`
   UUIDv7 y un `op_id`.
2. La operación lleva la fecha del hecho y la versión de la configuración con
   que se hizo.
3. PowerSync la sube a la ruta del módulo (skill `ruta-de-api`).
4. El servidor:
   - la acepta si la versión de la configuración estaba vigente a la hora del
     hecho, y la marca para revisión si ya cambió;
   - la rechaza solo si viola una regla legal o usa un permiso retirado;
   - nunca responde con un error que se repite: una operación trabada frena toda
     la cola.
5. Si se rechaza, el teléfono la revierte y lo dice en palabras.

Mientras haya escrituras en cola, el teléfono no avanza su punto de control. Al
volver la red, primero sube lo suyo y después recibe lo nuevo.

## Tipos en el teléfono

- `numeric` llega como texto: se lee con `dineroDesdeBase` del núcleo, nunca
  con `Number()`.
- `jsonb` llega como texto: `json_extract` en las consultas.
- Las fechas, como texto ISO.
- Una tabla nueva tiene un nombre único en todo el sistema.

## Copias (BD-19)

El teléfono escribe el original; la base pone la copia al subir y rechaza la
amarrada que no cuadre.

## Cambios de esquema

- Columnas nuevas, nulas y sin valor por defecto; el valor, con `coalesce` en el
  stream.
- No se renombran columnas ni tablas que ya están en teléfonos.

## Pruebas que no faltan

- 72 horas sin red, vendiendo: ni una venta perdida ni duplicada.
- Cierre brusco de la app a mitad de una venta.
- La misma operación subida dos veces.
- La configuración cambia mientras el teléfono está sin red.
- Un teléfono del negocio A no recibe ninguna fila del negocio B.

## Skill de terceros

La skill `powersync`, si está instalada, da la sintaxis vigente de streams y
del SDK. Mandan las reglas de aquí.
