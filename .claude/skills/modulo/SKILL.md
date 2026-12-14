---
name: modulo
description: Crea un módulo de negocio de Coddvisor (ventas, compras, inventario, tesorería...) o cambia sus fronteras, su puerta pública o de qué módulos depende. Se usa al empezar un área nueva del negocio, al hacer que un módulo use a otro, al publicar un evento entre módulos o al decidir dónde va un archivo. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Módulo

Coddvisor es un solo sistema dividido por dentro en módulos con dueño. Las
reglas están en `arquitectura/bases/05-modulos.md`. Esta skill dice cómo se
arma un módulo en el monorepo nuevo.

## Cuándo nace uno

Cuando tiene dueño, datos propios y una puerta pública que se describe en pocas
líneas. Si dos partes cambian siempre juntas y comparten casi todas sus tablas,
son un solo módulo. **Antes del código se escribe su página**:
`arquitectura/modulos/<modulo>.md`, con qué resuelve, qué tablas tiene, qué
ofrece a los demás y de quién depende.

## La forma

Cada módulo es un paquete con cuatro entradas:

```
modulos/ventas/
  package.json          sus dependencias son la tabla de 05: nada más
  publico.ts            la puerta: lo único que otros módulos importan
  contratos/            esquemas Zod de lo que entra y sale (web, app, servidor)
  dominio/              reglas puras: sin reloj, sin red, sin base, sin librerías
  base/                 tablas de Drizzle y sus migraciones
  servidor/             rutas de Hono (skill ruta-de-api)
  registro.ts           ajustes, permisos, tipos de campo, textos, eventos y streams
```

`package.json` expone `./contratos`, `./dominio`, `./base` y `./servidor` por
separado. La app importa `contratos` y `dominio` para vender sin red; nunca
`base` ni `servidor`. Las pantallas viven en las aplicaciones (skill `pantalla`).

## Las reglas, y quién las hace cumplir

| Regla | Quién la revisa |
|---|---|
| Un módulo no toca las tablas de otro: le pide por su puerta | dependency-cruiser: nadie importa `base/` de otro módulo |
| Las dependencias son las de la tabla de 05 | pnpm con dependencias aisladas: lo no declarado no se resuelve |
| Las dependencias no hacen círculos | dependency-cruiser, regla `no-circular` |
| El núcleo no conoce módulos, países ni rubros | dependency-cruiser |
| El `dominio` es puro | Biome (`noRestrictedImports`) y el `tsconfig` sin tipos de Node ni del DOM |
| Una clave foránea a otro módulo solo apunta al núcleo | La revisión de la base |
| Lo que ve el exterior cambia con versión nueva | La prueba de contratos |

## Lo que registra cada módulo

En `registro.ts`, y nada de esto vive regado:

- **Ajustes** con su esquema, defecto y niveles (skill `personalizacion`).
- **Permisos** con nombre y gravedad. Los roles son datos.
- **Tipos de campo** que aporta, si aporta alguno.
- **Textos**: el espacio de nombres del módulo en el catálogo.
- **Eventos** que publica, con su versión.
- **Streams** de PowerSync con lo que baja al teléfono.

## Entre módulos

- **Una llamada:** por la puerta pública, dentro de la misma transacción si
  hace falta.
- **Un aviso:** el módulo anota el evento en su bandeja de salida en la misma
  transacción de la operación. La cola de la base (`cola.*`, encima de
  pgmq) lo entrega después. Quien lo recibe
  puede recibirlo dos veces: aplicarlo debe dar lo mismo.
- **La contabilidad** no llama a nadie: recibe el hecho y decide el asiento con
  reglas que son datos.

## Al terminar

- La página del módulo dice lo que hace el código.
- La tabla de dependencias de 05 está al día; la revisión la lee de ahí.
- El subagente `arquitecto` revisó las fronteras si el cambio toca dos módulos.
