# Los errores de la base se traducen en un solo lugar: plan

Autor: FA
Fecha: 2026-12-20
Aprobó: FA, 2026-12-20

## Lo que se construye

Hoy los tres módulos traducen a 503 los mismos cinco códigos de la base: 40P01 y 40001 (dos pedidos se cruzaron), 55P03 (un candado que no esperó), 57014 (la base cortó la consulta) y QUEUE_TIMEOUT (el pedido esperó demasiado una conexión libre). Están en `modulos/empleo/servidor/problema.ts:165-176`, `modulos/tesoreria/servidor/problema.ts:59-68` y `modulos/identidad/servidor/rutas-de-integrantes.ts:105-116`. Lo que no traduce un módulo llega a `onError` (el último lugar donde el servidor atrapa un fallo), que da 500 (`aplicaciones/servidor/src/app.ts:125-129`, `sistema.ts:201-205`). Leer la sesión queda fuera de los traductores: `lectorDeSesion` (`modulos/identidad/servidor/rutas.ts:64-70`) llama a Better Auth sin atrapar, y Better Auth envuelve el fallo de la base como causa de su propio error (APIError, en `better-auth/dist/api/routes/session.mjs:235`).

| Qué | Dónde | Cubre |
|---|---|---|
| `seRepite(error)`: dice si el fallo es uno de los cinco códigos. Recorre la cadena de causas (`.cause`) hasta 4 niveles, porque el error llega envuelto por Drizzle (la capa que arma las consultas) o por Better Auth | `modulos/identidad/servidor/fallos-de-la-base.ts` (nuevo), al lado de `resumenDelFallo` (`registro.ts:9-14`), y exportado por `servidor/publico.ts` | RNF-DIS-03 |
| `alFallar`: un solo `onError` para los dos servidores. Si `seRepite`, 503 `identidad.errores.intente_de_nuevo`; si es un error de quien pide (HTTPException 4xx, el error de Hono para eso), 400 como hoy; lo demás, 500 `algo_fallo`. Anota todo 5xx con `resumenDelFallo`. Pone `cache-control: private, no-store` (la orden de no guardar la respuesta en el camino) en toda respuesta de error, sin mirar la ruta | `aplicaciones/servidor/src/al-fallar.ts` (nuevo); lo usan `app.ts` y `sistema.ts` | RNF-DIS-03, EX-04 |
| Los traductores de los módulos sueltan los cinco códigos: devuelven `null` y el error sube a `alFallar`. Conservan lo propio, CV041 y CV055 incluidos (siguen en 503, como hoy) | los tres archivos de arriba | RNF-DIS-03 |
| `entrarAlUnico` y abrir negocio conservan lo que responden: `falloDeIdentidad(e) !== null \|\| seRepite(e)` y `falloDeIdentidad(e)?.status === 503 \|\| seRepite(e)` | `modulos/identidad/servidor/rutas.ts:277` y `:365` | RNF-DIS-03 |
| Se retira `talento.errores.intente_de_nuevo` y se cierra el «queda pendiente» | `paquetes/textos/catalogo/es-PE/talento.json:161`, `aplicaciones/servidor/src/conexion.ts:40-49` | EX-04 |
| RNF-DIS-03 suma la base: la frase y el caso de prueba, con su nota «(Cambio del 20-dic-2026: antes no nombraba la base.)». Va en esta misma solicitud del plan y, por ser ola 0, lo aprueba un administrador | `arquitectura/requerimientos/RNF-DIS.md:33-48` | RNF-DIS-03 |

Se degrada así: el paso que falló se deshace entero o ni empieza; lo que ya se había confirmado antes queda, y repetir lo vuelve a hacer sin daño. La persona lee el texto con su botón de reintentar (`aplicaciones/talento/src/estados.tsx:23-45`). Repetir es seguro porque en estos cinco códigos la base no aplicó el paso. Por eso no importa que el cliente mande un op_id nuevo (el identificador de la operación, que hace que aplicarla dos veces dé lo mismo que una) después de toda respuesta (`paquetes/cliente-web/cliente.ts:108-113`). Si la respuesta se pierde en la red, el cliente repite con el mismo op_id.

## Decisiones

1. Dónde vive la lista.
   - Se decidió: `seRepite` en `modulos/identidad/servidor`, donde ya viven `resumenDelFallo` y la espera por un candado, e identidad ya conoce estos códigos. `aplicaciones/servidor` ya importa de ahí (`app.ts:7-14`). `entrarAlUnico` la llama sin puerto nuevo.
   - Se descartó: (a) en `aplicaciones/servidor`, al lado de `conexion.ts`: identidad no puede importarla de ahí, y obliga a sumar `seRepite` al puerto de la base (`portero.ts:31-33`) y a la base de pruebas; (b) un traductor por módulo, como hoy: ya se desviaron (empleo no traduce CV055); (c) `paquetes/base`: arrastra las migraciones al arranque; (d) un paquete nuevo: un paquete y sus dependencias para una función; (e) `paquetes/nucleo`: son reglas puras que bajan a la caja sin internet.
   - Se rompe si: empleo o tesorería necesitan preguntar `seRepite`. No pueden importar `identidad/servidor` (`.dependency-cruiser.cjs:28-33`). Entonces se mueve a un paquete propio (d).

2. La red es `alFallar` y los módulos sueltan lo común.
   - Se decidió: el módulo devuelve `null` ante uno de los cinco códigos y lo deja subir. Un módulo que necesite un texto propio para uno de ellos lo traduce él, antes de la red.
   - Se descartó: dejar los bloques en los módulos y sumar la red. Quedarían dos lugares que dicen lo mismo, y el próximo cambio se haría en uno solo.
   - Se rompe si: una ruta atrapa todo error (`catch {}`) antes de que suba. Las visitas lo hacen a propósito (`modulos/empleo/servidor/rutas.ts:754`); una ruta nueva que lo haga por descuido respondería 200 con la base caída. Lo revisa `/revision-adversaria`.

3. Una sola clave para el 503: `identidad.errores.intente_de_nuevo`.
   - Se decidió: es neutra y no afirma nada falso. Cabe también después de un paso ya confirmado, como publicar un aviso (paso 3 confirmado, paso 4 cortado: `modulos/empleo/servidor/rutas.ts:901-923`).
   - Se descartó: la de Talento. Dice «no se guardó nada», falso en ese caso, y habla de un cruce, no de una base lenta.
   - Se rompe si: un paso posterior a otro ya guardado necesita decir que algo se guardó (la fundadora eligió un solo texto el 20-dic-2026, Aclaraciones de la especificación). Entonces el traductor del módulo da el segundo texto donde sabe en qué paso estaba.

4. La base caída del todo queda fuera.
   - Se decidió: no sumar los errores de abrir conexión (CONNECT_TIMEOUT, ECONNREFUSED, 53300 «la base no acepta más»). En el servidor real, postgres.js (el conductor que habla con la base) abre por las conexiones de Deno (`aplicaciones/servidor/src/edge/enchufes-de-deno.ts:94-96`), y no se comprobó qué error llega ahí.
   - Se descartó: sumarlos con una prueba en Node, que no recorre ese camino.
   - Se rompe si: la base se cae en hora pico. La persona lee «algo falló», pero la línea del registro lo deja ver para la función propia.

5. Ni reintentar en el servidor, ni subir el tope, ni `Retry-After` (la cabecera que dice cuántos segundos esperar).
   - Se descartó reintentar dentro del pedido: con la base saturada duplica la carga y la persona espera 16 segundos en vez de 8. Subir el tope retiene más tiempo una de las 2 conexiones de fábrica. `Retry-After` no lo lee nadie en `aplicaciones/` ni en `paquetes/`.
   - Se rompe si: los 503 por tope se vuelven frecuentes en horas normales. Es señal de consultas lentas; lo muestra el registro.

6. Se anota todo 5xx en `alFallar`, con `resumenDelFallo` (nombre y código de cada causa, nunca el mensaje).
   - Se descartó traducir sin anotar: la base lenta pasaría de un 500 ruidoso a un 503 invisible.
   - Se rompe si: un error trae datos personales en su nombre o su código. Lo comprueba P4.

## Pruebas

Pruebas primero: cada tarea empieza por la suya, que falla.

| Prueba | Cubre | Dónde |
|---|---|---|
| P1 `seRepite` reconoce los cinco códigos directos, envueltos por Drizzle y envueltos por Better Auth (3 niveles). No reconoce 23505, CONNECTION_CLOSED ni un 57014 a más de 4 niveles | RNF-DIS-03 | `modulos/identidad/pruebas/fallos-de-la-base.test.ts` |
| P2 Rutas sin traductor (GET /api/cuenta en los dos servidores, una pública de Talento) con 57014 y QUEUE_TIMEOUT: 503 `intente_de_nuevo` y `no-store`, en la pública y en una privada | RNF-DIS-03, EX-04 | `aplicaciones/servidor/pruebas/base-lenta.test.ts` |
| P3 Leer la sesión falla con QUEUE_TIMEOUT dentro de un APIError: 503 en Talento y en el sistema | RNF-DIS-03 | `base-lenta.test.ts` |
| P4 Lo que no se repite sigue en 500 `algo_fallo`; el 500 y el 503 dejan una línea sin el mensaje del error | EX-04, RNF-DIS-03 | `aplicaciones/servidor/pruebas/al-fallar.test.ts` |
| P5 `entrarAlUnico` con un cruce y con CV090: la cuenta responde sin negocio. Abrir negocio con CV041 y con CV055: 503 | RNF-DIS-03 | `modulos/identidad/pruebas/fallos-de-identidad.test.ts` |
| P6 La pantalla de error con la clave del 503 muestra el texto y «Intentar otra vez», y pulsarlo vuelve a pedir | EX-04 | e2e con /api/cuenta simulada en 503, como `aplicaciones/talento/pruebas-e2e/marco-cuenta-cambiada.e2e.ts` |
| P7 Con la imagen real de Supabase: un 57014 en GET /api/cuenta sale 503; un 57014 en el paso 4 de publicar, y al repetir queda un solo aviso publicado | RNF-DIS-03 | `aplicaciones/servidor/pruebas/carreras/tope-por-consulta.test.ts` |

Cambian de clave, no se borran: `base-lenta.test.ts:65`, `carreras/guardar-a-la-vez.test.ts:27`, `carreras/tope-por-consulta.test.ts:179,252` y `modulos/empleo/pruebas/problema.test.ts:19-27` (pasa a esperar `null`).

## Riesgos

- Dos a la vez. Dos pedidos se cruzan: uno gana, el otro se deshace y lee «inténtelo otra vez». Repetir lee el estado nuevo. Igual que hoy, en más rutas.
- Rutas con más de un paso. Publicar: el paso 3 (anotar la verificación del RUC) queda; repetir vuelve a consultar el RUC y anota otra verificación. Es un costo aceptado; P7 comprueba que no queda un aviso doble. Entrar al único negocio: la entrada queda; repetir la encuentra hecha. Leer la sesión: la renovación de su vencimiento puede quedar; repetirla no hace daño.
- Con un servicio caído. La base corta o no da turno: 503, el paso no se aplicó. Se cae a mitad: 500 anotado, porque no se sabe si se confirmó. El registro de sesiones sin turno: 503 a los 10 segundos, sin acortar esa espera.
- Una persona sin ayuda. Lee qué hacer y tiene el botón (P6). En Talento, si falla leer la cuenta, arriba ve «Entrar» (`aplicaciones/talento/src/rutas/raiz.tsx:71,98`): ya pasa hoy y queda fuera de alcance.

## Qué no cambia

- Los CVxxx de cada módulo, con CV041 y CV055 en 503 (`rutas-de-integrantes.ts:105-116`, `tesoreria/servidor/problema.ts:59-68`). También `FalloEnLaTransaccion` y `falloDeModulos`.
- Lo que responden `entrarAlUnico` y abrir negocio.
- Los «datos inválidos» de cada módulo y la respuesta de «sin sesión».
- El tope de 8 segundos y la espera de 10 segundos, que siguen siendo datos.
- Lo que responde `/api/auth/*`, el cliente web y el Worker.
- Ninguna tabla ni migración.

## Skills y revisores que pide

- Skills: `ruta-de-api` (el `onError` común y el 503), `textos` (la clave única y la que se retira), `modulo` (lo que exporta identidad).
- Subagente `arquitecto` antes del código: toca tres módulos y el servidor.
- Revisores: `revisor-concurrencia` (los cruces, los pasos dobles y el op_id), `revisor-privacidad` (la línea del registro), `revisor-reglas-del-proyecto`.
- `/revision-adversaria`: cambia lo que responde toda ruta ante un fallo.
