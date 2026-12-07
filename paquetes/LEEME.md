# `paquetes/`: lo que se comparte

Se escribe una vez y lo usan la app, la web y a veces el servidor.

| Carpeta           | Qué es                                                                        | Capa |
| ----------------- | ----------------------------------------------------------------------------- | ---- |
| `nucleo/`         | Reglas del negocio puras: dinero, IGV, precios, stock                         | F1   |
| `textos/`         | El catálogo de textos, por clave                                              | F1   |
| `tokens/`         | Colores, medidas y letras en una sola fuente (DTCG, con su propio generador)  | F1   |
| `ui-recetas/`     | Las variantes de cada componente, iguales en la web y la app                  | F1   |
| `tema-negocio/`   | La paleta de cada negocio a partir de su color, validada en claro y en oscuro | F1   |
| `base/`           | El esquema de la base y sus migraciones con Drizzle                           | F2   |
| `sincronizacion/` | Lo que baja al teléfono y sube sin red, con PowerSync                         | F3   |
| `ui-movil/`       | Los componentes de la app                                                     | F4   |
| `ui-web/`         | Los componentes de la web                                                     | F5   |
| `paises/pe/`      | Lo propio del Perú como datos: SUNAT, ubigeo, formatos                        | F1   |

Hoy existen `nucleo/`, con el Dinero exacto, y `base/`, con el núcleo de la
base (los dos cierran HAB-05); `textos/`; y, con la web de Coddvisor Talento
(ola 5), `tokens/`, `ui-recetas/` y `ui-web/`. `base/` y `ui-web/` llegaron
antes que su capa porque el importe exacto y Talento las necesitaban; los
demás nacen con su capa. `tokens/` genera su CSS con `generar.ts`, sin
Terrazzo: para un solo destino (Tailwind 4) bastan unas líneas que se prueban
solas. Los componentes de `ui-web/` se ven en Storybook
(`pnpm --dir paquetes/ui-web historias`). Un paquete pide cada herramienta con `catalog:` (la versión está en `pnpm-workspace.yaml`)
y define sus tareas `tipos` y `pruebas` para Turborepo. Un componente o un token
va por la skill `sistema-de-diseno`.
