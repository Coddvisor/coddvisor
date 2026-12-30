# `paquetes/`: lo que se comparte

Se escribe una vez y lo usan la app, la web y a veces el servidor.

| Carpeta           | Qué es                                                                        | Capa |
| ----------------- | ----------------------------------------------------------------------------- | ---- |
| `nucleo/`         | Reglas puras: dinero, IGV, precios, stock, y qué es un trabajo de fondo       | F1   |
| `textos/`         | El catálogo de textos, por clave                                              | F1   |
| `tokens/`         | Colores, medidas y letras en una sola fuente (DTCG, con su propio generador)  | F1   |
| `ui-recetas/`     | Las variantes de cada componente, iguales en la web y la app                  | F1   |
| `tema-negocio/`   | La paleta de cada negocio a partir de su color, validada en claro y en oscuro | F1   |
| `base/`           | El esquema de la base y sus migraciones con Drizzle                           | F2   |
| `sincronizacion/` | Lo que baja al teléfono y sube sin red, con PowerSync                         | F3   |
| `ui-movil/`       | Los componentes de la app                                                     | F4   |
| `ui-web/`         | Los componentes de la web                                                     | F5   |
| `cliente-web/`    | Lo que las webs piden al servidor: `pedir`, `operar` y el viaje a Google      | F5   |
| `correo/`         | Mandar un correo: el puerto, Resend, el apagado y uno falso para las pruebas  | F2   |
| `paises/pe/`      | Lo propio del Perú como datos: SUNAT, ubigeo, formatos                        | F1   |

Hoy existen `nucleo/`, con el Dinero exacto, y `base/`, con el núcleo de la
base (los dos cierran HAB-05); `textos/`; `tokens/`, con los colores, las
medidas y el tema de la web (el tema de la app llega con T5); y, con la web de
Coddvisor Talento (ola 5), `ui-recetas/` y `ui-web/`. `base/` y `ui-web/`
llegaron antes que su capa porque el importe exacto y Talento las necesitaban;
los demás nacen con su capa, o con un habilitador de una ola que los necesita
antes de abrirla, como los cimientos de la app (HAB-07). `textos/` tiene tres
entradas: la de la web, la de la app (`@coddvisor/textos/movil`, sin los
textos de Talento) y la de las pruebas (`@coddvisor/textos/pruebas`, con
Chile, que no llega al producto). `cliente-web/` salió de Talento con «Entrar con
Google», para que las dos webs pidan igual: cada web le pasa con qué claves de
texto se dicen sus errores y a qué entrada vuelve Google, porque un paquete no
usa un módulo ni conoce las rutas de una aplicación. `correo/` nació con «Entrar
con el correo y un código» (R47 de Talento) y lo usa todo el que manda un correo,
como las invitaciones al equipo de Coddvisor (R44): no sabe de quién es ni qué
dice. Cada uno trae su llave y su dirección. Los componentes de `ui-web/` se ven en Storybook
(`pnpm --dir paquetes/ui-web historias`), y sus pruebas en el navegador
(`pnpm --filter @coddvisor/ui-web e2e`) abren esas historias en Chromium: el
teclado, lo que mide cada cosa, «reducir movimiento» y axe, de noche y de día. Un paquete pide cada herramienta con `catalog:` (la versión está en `pnpm-workspace.yaml`)
y define sus tareas `tipos` y `pruebas` para Turborepo. Un componente o un token
va por la skill `sistema-de-diseno`.
