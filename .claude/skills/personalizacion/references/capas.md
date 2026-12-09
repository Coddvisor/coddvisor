# Cada capa, en detalle

Índice: campos propios, términos, vistas guardadas, reglas, roles, derechos y
banderas, comprobantes, sin conexión.

## Campos propios

- **Tipos de campo:** se registran en el código y el negocio nunca crea uno
  nuevo. Texto, número, dinero, fecha, lista, sí o no, referencia. Cada tipo
  trae:
  - su esquema Zod;
  - su componente del sistema de diseño;
  - su formato;
  - sus operadores de filtro;
  - su forma de indexar.
- **Definición:** el negocio crea definiciones de esos tipos (etiqueta, si es
  obligatorio, opciones de la lista). Guardar los datos de pantalla en un
  `z.registry()` tipado.
- **Valor:** en la columna `campos_propios jsonb` de la tabla dueña. Se valida
  en tres lugares con los mismos casos de prueba:
  - el formulario, con Zod;
  - el servidor, con Zod;
  - la base, con `pg_jsonschema` dentro de un disparador que lee la definición
    del negocio. Un CHECK no sirve, porque no puede leer otra tabla.
- **JSON Schema:** `z.toJSONSchema()` es estable desde Zod 4.0.
  `z.fromJSONSchema()` es experimental: no se usa como base.
- **Búsqueda:**
  - GIN `jsonb_path_ops` para `@>`;
  - índice por expresión para un campo muy consultado;
  - columna generada `STORED` solo para los campos que promueve una plantilla de
    rubro (la replicación hacia PowerSync solo publica las `STORED`).
  - Un índice por cada campo de cada negocio no escala: los campos buscables son
    un derecho del plan, con tope.
- **Lo fiscal y lo que se suma** va en columnas con tipo, nunca en campos propios.
- **En el teléfono** el jsonb llega como texto y se consulta con `json_extract`.
- **Descartado:** la tabla entidad-atributo-valor (EAV). Obliga a más uniones y
  sincroniza una fila por valor.

## Términos

- i18next con recursos por capas: país, rubro y negocio. El del negocio se
  agrega encima con `addResourceBundle(lng, ns, recursos, true, true)`.
- Un término cambia de género y número («cliente», «clientas», «pacientes»): se
  guarda con todas sus formas y se usa `context`. Solo se reemplazan términos de
  una lista cerrada, nunca frases libres.

## Vistas guardadas

- El estado de TanStack Table (orden, filtros, visibilidad, columnas) se guarda
  como JSON versionado. Los filtros, como árbol de los operadores del registro
  de tipos.
- El servidor traduce el filtro a SQL con una lista blanca de columnas y
  operadores. Nunca arma SQL con texto del usuario.
- Tres alcances: plantilla del rubro, negocio y persona.

## Reglas

- Tablas de decisión: condiciones de una lista cerrada y un resultado.
- Si hace falta una expresión, json-logic-engine con un grupo de operadores
  congelado y versionado, con límites por evento. Corre igual en el navegador,
  en el servidor y en el teléfono. CEL para JavaScript (`@bufbuild/cel`) espera
  a su versión 1.0.
- El negocio nunca escribe expresiones: un editor guiado arma el JSON.
- Una regla que hace esperar a otra persona (su autorización, su aprobación o
  su PIN) nace apagada: de fábrica no se pide, y lo hecho queda anotado a
  nombre de quien lo hizo. Solo ofrece las opciones que le piden algo a
  alguien, y la que su dueño devuelve al valor de fábrica vuelve a seguir a la
  fábrica (EX-27). (Cambio del 9-dic-2026.)

## Roles

- Los permisos los define el código, con nombre y gravedad. Los roles son datos.
- Better Auth tiene «Dynamic Access Control» (organización,
  `dynamicAccessControl: { enabled: true }`, tabla `organizationRole`). Se usa
  solo si es **la única** fuente de roles. Nadie da permisos que su rol no tiene.
- `checkRolePermission` del cliente no ve los roles dinámicos: el teléfono
  recibe los roles y permisos sincronizados como datos.

## Derechos y banderas

- Derecho: plan → derecho → valor tipado, con excepciones por negocio y
  vigencia. El código pregunta `puede(negocio, 'planilla.habilitado')`, nunca por
  el nombre del plan.
- Bandera: OpenFeature como interfaz, con un proveedor propio que lee la tabla
  sincronizada. En el cliente, evaluación en bloque y en caché.

## Comprobantes

- Plantilla declarativa: bloques en JSON con campos de una lista cerrada.
- Lo legal (RUC, serie y número, totales, QR, leyendas) lo pone el paquete del
  país. El negocio toca el logo, el pie, el orden y los campos opcionales.
- pdfme genera desde plantillas JSON en Node y en el navegador: falta probarlo
  en la app.
- No se usan motores de plantillas de texto (Liquid, Handlebars) para lo que
  escribe el negocio: tuvieron fallas graves en 2026.
- La etiqueta de una prenda la arma la tienda (EX-28): qué lleva, en qué
  orden, con qué letra y de qué tamaño. Nace con diseños de fábrica que
  imprimen bien sin tocar nada. Lo que puede llevar, sus letras, sus tamaños,
  sus topes y los diseños de fábrica son datos. Lo que cambia con cada prenda
  va en un renglón y se corta: nunca saca de la etiqueta lo que lee la caja.
  (Cambio del 9-dic-2026.)

## Sin conexión

- La configuración efectiva, los roles, los derechos y las definiciones de
  campos bajan por Sync Streams con prioridad alta.
- Cada operación lleva la versión de configuración con la que se hizo. El
  servidor la acepta si esa versión estaba vigente a la hora del hecho, y la
  marca para revisión si ya cambió. Solo rechaza lo que viola una regla legal o
  usa un permiso retirado.
