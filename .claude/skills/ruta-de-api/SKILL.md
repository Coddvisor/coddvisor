---
name: ruta-de-api
description: Escribe o cambia una ruta del servidor de Coddvisor con Hono y @hono/zod-openapi, con permiso, negocio activo, transacción, idempotencia y errores en palabras del dueño. Se usa al agregar una operación que escribe o lee datos, al recibir lo que sube el teléfono, o al tocar la autenticación, los permisos o los errores del servidor. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Ruta de la API

Una ruta es la puerta de un módulo hacia la web y la app. Se define **una
vez** con Zod: de ahí salen la validación, el documento OpenAPI y el cliente
tipado. Nada de generar código.

## La definición

```ts
const registrarVenta = createRoute({
  method: 'post',
  path: '/ventas',
  request: { body: { content: { 'application/json': { schema: VentaNueva } } } },
  responses: {
    200: { content: { 'application/json': { schema: VentaRegistrada } }, description: 'Venta registrada' },
    409: { content: { 'application/json': { schema: Problema } }, description: 'Ya registrada' },
  },
})
```

Los esquemas (`VentaNueva`, `VentaRegistrada`) viven en `contratos/` del módulo
y los usan también la web y la app. La documentación la sirve Scalar.

## Lo que hace el manejador, en orden

1. **Quién es.** La sesión de Better Auth. Sin sesión, 401.
2. **En qué negocio.** El negocio activo de la sesión, nunca uno que llegue en
   el cuerpo del pedido.
3. **Puede hacerlo.** `exigirPermiso('ventas.registrar')`. Lo grave pide el
   segundo paso.
4. **Una transacción**, que empieza con
   `select set_config('app.tenant_id', $1, true)`.
5. **¿Ya se hizo?** Toda escritura trae su `op_id`. Si ya existe para ese
   negocio, se responde lo mismo que la primera vez (principio 7).
6. **Las reglas** del `dominio` del módulo, con la fecha del hecho.
7. **Escribe todo junto:** el documento, los libros, las proyecciones y el
   evento en la bandeja de salida (principio 6).
8. **Commit y respuesta** con el esquema del contrato.

## Errores

- La respuesta de error lleva una clave del catálogo de textos y los datos
  para llenarla. La pantalla arma la frase: qué pasó y qué hacer (EX-04).
- Nunca el detalle interno, la pila ni el SQL.
- Lo que sube el teléfono sin red se acepta o se rechaza **para siempre**. Un
  error que se repite traba toda su cola (skill `sin-conexion`).

## SQL

- Con Drizzle o con la plantilla `sql` y sus parámetros. Nunca `sql.raw` con un
  dato, ni texto pegado.
- Toda lista va por cursor y con límite.
- Con el repartidor de Supabase en modo transacción: `prepare: false`.

## El cliente

- Web: `hc<AppType>` de Hono con TanStack Query.
- App: escribe en su SQLite; PowerSync sube la operación a esta misma ruta.

## Pruebas, antes del código

- Respuesta tipada y rechazo 400 con un cuerpo inválido.
- Sin permiso, 403. Con el negocio de otro, no ve nada.
- La misma operación dos veces: un solo registro.
- Concurrencia de dos cobros sobre la misma deuda: con Testcontainers, no con PGlite.

## Skill de terceros

La skill `hono`, si está instalada, da el detalle de la librería. Mandan las
reglas de aquí.
