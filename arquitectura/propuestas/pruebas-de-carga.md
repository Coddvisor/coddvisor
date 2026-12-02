# Propuesta: pruebas de carga con k6

Estado: **aprobada**. Se unió en Coddvisor/coddvisor#206 el 2-dic-2026, con
las decisiones 1 a 3 de «Lo que hay que decidir» como se recomendaban. El
código vino después, en su propia solicitud: está en
[sistema/herramientas/carga/](../../sistema/herramientas/carga/LEEME.md) y en el
flujo «Prueba de carga», con su línea en
[dependencias.md](../../sistema/dependencias.md). Falta la decisión 4: hasta
tomarla, en el proyecto real corre solo la comparación. No es una contratación.

Los datos de k6 se revisaron el 2 de diciembre de 2026 en su repositorio de
GitHub: versiones, licencia y código. Los límites del sistema salen del
repositorio, y cada uno dice en qué archivo está.

## En corto

- **k6 es un programa libre de Grafana Labs.** Manda muchos pedidos a la vez a
  una dirección y mide cuánto tarda cada uno. Se corre en una computadora o en
  GitHub Actions. Nada viaja al negocio del cliente.
- **Sirve para lo que la base en memoria no puede probar**: muchos pedidos a la
  vez detrás del repartidor de conexiones de Supabase, y cuánto tarda de verdad
  cada pedido. Son los puntos 5 y 7 de «Lo que falta probar en el proyecto
  real», que se prueban antes de abrir el registro.
- **No reemplaza nada de lo que hay.** Las reglas y la lógica siguen en
  `npm run verificar`. La velocidad en el teléfono (EX-20) se mide en el
  teléfono.
- **Costo: 0 USD.** Se usa la versión libre, no el servicio de pago de Grafana.
- **Se respetan los frenos del Worker.** La prueba pasa por
  `app.coddvisor.com`, como una persona, desde varias máquinas a la vez. Nadie
  recibe el secreto del Worker.
- **Había cuatro cosas que decidir**, al final. Ya se decidió que se suma k6,
  que se corre en `coddvisor-sistema` y que se corre a mano. Falta cómo nacen
  las cuentas de prueba.

## El problema

[sistema/supabase/LEEME.md](../../sistema/supabase/LEEME.md) lista lo que falta
probar en el proyecto real antes de abrir el registro. Dos de esos puntos son
de carga:

- **Punto 5, los tiempos.** Cuánto suma cada pedido por mandar sus órdenes a la
  base de a una. Cuántas conexiones abre cada copia de la función
  (`conexionesALaBasePorCopia`, hoy 4) frente al tope del repartidor y de la
  base. Y si alcanzan los topes de espera: 10 segundos por una conexión y 20
  por una orden (`aplicaciones/servicio/configuracion.ts`).
- **Punto 7, las órdenes encadenadas.** Muchos pedidos a la vez desde varias
  copias, comprobando que ninguna orden se cuelga y que cada pedido recibe sus
  propias filas.

La base en memoria atiende una orden a la vez: no puede mostrar ninguno de los
dos. Hoy el repositorio no tiene ninguna herramienta que mande carga ni que
mida tiempos bajo carga.

Después viene la ventanilla (entrega 4). Una caja que vuelve a tener internet
sube sus ventas en lotes de hasta 100 sobres, y
[donde-corre-el-sistema.md](donde-corre-el-sistema.md) pide comprobar que un
lote lleno cabe en los límites de la función. Muchas cajas que vuelven a la vez
son una prueba de carga.

Y el principio 10: una meta de velocidad que nadie mide sola se rompe en seis
meses.

## Qué propone

**1. Sumar k6 2.4.0 como el programa de las pruebas de carga.**

- Es un solo programa, sin instalador. Se baja de la página de versiones de k6
  en GitHub (`k6-v2.4.0-linux-amd64.tar.gz`) y se compara con su huella
  SHA-256, escrita en el flujo. Si no coincide, no corre.
- No entra en `package.json` ni en npm. Va en la tabla «Lo que usa GitHub
  Actions y no está en npm» de `dependencias.md`, como `psql` y Deno.
- Salió el 12-nov-2026: cumple la regla de los siete días. Es de la línea 2,
  la actual desde el 11-may-2026. La línea 1 todavía recibe arreglos (1.8.3,
  del 13-nov-2026), pero lo nuevo sale en la 2.
- Por omisión, k6 le manda a Grafana un informe de uso anónimo con un número de
  instalación (`internal/cmd/report.go` de k6). Se apaga con
  `K6_NO_USAGE_REPORT=true` en cada corrida.
- Su licencia es AGPL-3.0. Coddvisor solo lo corre, sin cambiarlo ni
  repartirlo: la licencia no le pide nada a su código.

**2. Las pruebas viven en `sistema/herramientas/carga/`.**

- Los guiones van en JavaScript. k6 tiene su propio motor y sus propios
  módulos (`k6/http`): no corre en Node y no puede importar los módulos del
  sistema. Quedan fuera de la revisión de tipos, porque sus tipos serían otra
  librería (`@types/k6`).
- Las metas son datos, en un archivo aparte, y no números dentro del guion. Una
  meta dice, por ejemplo, «el 95 % de los pedidos responde en menos de tantos
  milisegundos». No se fijan ahora: salen de la primera medición y entran con
  su propia solicitud.
- Una prueba de `npm run verificar` revisa que el flujo baje k6 con su huella y
  con el informe de uso apagado.

**3. Lo que se prueba primero.**

| Escenario | Qué hace | Para qué |
|---|---|---|
| La base de comparación | Pide `/api/negocios` sin sesión: el servicio responde 401 antes de tocar la base | Mide el viaje: la red, el Worker y la función |
| Negocios a la vez | Varias cuentas de prueba, cada una en su propio negocio, piden `/api/negocio` y `/api/negocios` a un ritmo fijo. Cada respuesta se revisa: tiene que ser de su negocio y de ningún otro | Los puntos 5 y 7, y de paso el 1 (el portero con varias sesiones de verdad). La diferencia con la base de comparación es lo que cuesta la base |
| Buscar el techo | Sube el ritmo poco a poco hasta que aparecen errores o esperas, y anota dónde | Saber cuánto aguanta hoy, sin suponerlo |

Mientras corre, se mira en el panel de Supabase cuántas conexiones usa el
repartidor y cuántas copias de la función hay.

Si el techo está más arriba de lo que dejan los frenos, eso también es una
respuesta: el sistema aguanta al menos eso.

Las cuentas de prueba no entran solas: entrar con contraseña pide la prueba de
que es una persona, y la prueba de carga no se la salta. Antes de correr, una
persona entra con cada cuenta y copia su sesión en un secreto de GitHub. La
sesión ya trae lo que pida el portero: un paso para un dueño sin app de
códigos, o los dos si escribió su código. La prueba la reusa toda la corrida y,
al terminar, la persona toca «Salir», que deja sin valor la copia. Así la prueba
tampoco gasta los cupos de Supabase Auth, que son de todas las personas juntas:
150 pedidos de `/token` cada 5 minutos, y 15 códigos del segundo paso por
minuto.

**Por qué k6 y no un guion propio.** k6 manda pedidos a un ritmo fijo aunque el
servidor se demore. Un guion simple espera cada respuesta antes de mandar la
siguiente: cuando el servidor se pone lento, el guion también baja el ritmo, y
la demora no se ve. k6, además, da los percentiles (el pedido más lento de cada
cien) y corta la corrida si no se cumple una meta.

**4. Cómo se corre.**

- Con un flujo de GitHub Actions, «Prueba de carga», que se arranca a mano
  desde la pestaña Actions: arrancarla es la decisión de correrla. Corre en el
  entorno `base-real`, como los despliegues, y en la misma fila que las
  migraciones.
- Pasa por `app.coddvisor.com`, como una persona. El freno del Worker deja 600
  pedidos por minuto a cada IP en `/api`, o sea 10 por segundo (`FRENOS` en
  `aplicaciones/repartidor/configuracion.ts`). Para mandar más, el flujo corre
  la prueba en varias máquinas a la vez, cada una con su IP. Con seis máquinas
  llegan unos 60 pedidos por segundo.
- Un pedido frenado (429) se cuenta aparte: dice que el freno funciona, no que
  el sistema falla.
- El resumen de cada máquina queda como artefacto de la corrida, con
  `actions/upload-artifact`, la misma acción que ya se usa.

**Gasto.** Cada pedido cuenta para los 2 millones de llamadas al mes que trae
el plan Pro. Con los ritmos de `escenarios.json`, «negocios» manda unos 14 400
pedidos y «techo», unos 12 000: cada corrida gasta menos del 1 % del mes. La base también trabaja durante la
prueba; con el registro apagado, no hay nadie a quien molestar.

## Qué no trae

- **Grafana Cloud k6.** Es el servicio de pago: corre desde varios países, São
  Paulo incluido, y con muchas IP. Se contrata, así que no entra sin que
  lo pida un administrador del repositorio. Hoy no hace falta.
- **Pruebas del navegador.** k6 puede abrir un navegador en la máquina, pero la
  meta de velocidad es en un Android de gama baja (EX-20): se mide en el
  teléfono.
- **Los otros puntos de la lista.** La limpieza de la sesión (2), el cifrado
  (3), el usuario de la entrada (4) y postgres.js en Deno (6) no son de carga:
  se prueban con un pedido cada uno.
- **La prueba de la ventanilla.** Se escribe con la entrega 4. Cien cajas que
  vuelven salen por cien IP; la prueba, por pocas. El freno de la ventanilla y
  su prueba se diseñan juntos.

## La decisión

**DECIDÍ:** proponer k6 2.4.0, libre, bajado con su huella, corrido a mano
desde GitHub Actions y siempre por el Worker, con las metas como datos.

**DESCARTÉ:**
- **Un guion de Node con `fetch`.** Alcanza para una sola corrida, pero esconde
  la demora (ver arriba). Los percentiles y las metas habría que escribirlos y
  probarlos a mano.
- **Artillery, Locust, JMeter y Gatling.** Artillery entra por npm con muchos
  paquetes. Locust pide Python; JMeter y Gatling, Java. Es un programa más que
  instalar para lo mismo.
- **La acción `grafana/setup-k6-action`** (v1.3.0, del 9-nov-2026). Es una
  pieza de afuera más, para lo que hacen una descarga y su huella.
- **Llamar a la función directo, con el secreto del Worker**, para saltarse el
  freno. Hoy nadie ve ese secreto: lo genera el flujo del repartidor y solo lo
  guardan Supabase y Cloudflare (`herramientas/repartidor/LEEME.md`). La prueba
  sería la primera en tenerlo.
- **Subir el freno del Worker para la prueba.** Es un número del código: habría
  que desplegar el Worker dos veces, y si la segunda vez falla, el freno queda
  alto.
- **Correr la prueba en cada solicitud de revisión.** Cargaría el proyecto real
  con cada cambio y gastaría llamadas sin necesidad.

**SE ROMPE SI:**
- se abre el registro y la prueba sigue apuntando a `coddvisor-sistema`. Con
  clientes adentro no se carga la base real: hace falta un proyecto aparte, que
  se contrata;
- dos máquinas de GitHub salen por la misma IP. Se nota, porque sus pedidos
  salen frenados (429) y no fallidos;
- las protecciones de Cloudflare toman la prueba por un ataque y la desafían
  (por confirmar);
- Supabase cambia los límites o el precio de las Edge Functions;
- k6 3 quita algo que usen los guiones. Ya anunció que quitará dos salidas de
  resultados (InfluxDB y Prometheus), que esta propuesta no usa.

## Qué se comprobó

| Qué | Dónde | Resultado |
|---|---|---|
| Las versiones de k6 | Su página de versiones en GitHub, el 2-dic-2026 | 2.4.0 del 12-nov-2026 y 1.8.3 del 13-nov-2026. La 2.0.0 salió el 11-may-2026 |
| La huella de cada descarga | La misma página | Cada versión publica su lista de huellas (`k6-v2.4.0-checksums.txt`). La de `k6-v2.4.0-linux-amd64.tar.gz` coincide con la que muestra GitHub para el archivo, y es la que fija el flujo |
| La licencia | El repositorio de k6 | AGPL-3.0 |
| El informe de uso | `internal/cmd/report.go` y `internal/cmd/config.go` de la 2.4.0 | Se manda por omisión, con un número de instalación. Se apaga con `K6_NO_USAGE_REPORT` |
| Que no abre un puerto | Las notas de la 2.0.0 | Su servidor propio ya no arranca solo |
| Los frenos, los topes y los cupos | `aplicaciones/repartidor/configuracion.ts`, `aplicaciones/servicio/configuracion.ts` y `supabase/LEEME.md` | Los que se citan arriba |
| Lo que usan los guiones | `internal/cmd/root.go`, `internal/cmd/config.go`, `internal/js/summary.go` e `internal/js/modules/k6/execution/execution.go` de la 2.4.0 | Existen `--quiet`, `--no-color` y `--no-usage-report`. El resumen final llega con la forma de siempre si no se pide el nuevo. `startTime` va en milisegundos |
| Los guiones con k6 2.4.0 | El modo de prueba local (`npm run probar:entrar`), con dos cuentas de ejemplo dueñas de su negocio, el 2-dic-2026 | Los tres escenarios salen en verde. Con las sesiones cruzadas a propósito, cuentan 21 respuestas con el negocio de otra cuenta y salen en rojo. Con un destino mal escrito, no mandan nada |
| Que `/api/negocios` sin sesión no toca la base | `aplicaciones/servicio/rutas/rutas.ts` | Responde 401 «sin_sesion» antes de leer nada. Se eligió en vez de `/api/entrar/captcha`, que tampoco toca la base pero va por el freno corto de entrar: 30 pedidos por minuto por IP (`CAMINOS_DE_ENTRAR` y `FRENOS.entrar`) |

## Lo que no se comprobó

- **No se corrió k6 contra el proyecto real**, solo contra el modo de prueba
  local, que no tiene el Worker ni el repartidor de conexiones. El flujo
  tampoco corrió: corre solo desde `main`.
- Cómo nacen las cuentas y los negocios de prueba con el registro apagado (abajo,
  punto 4). Hasta decidirlo, en el proyecto real corre solo la comparación.
- Si las máquinas de GitHub salen siempre por IP distintas.
- Si Cloudflare desafía el tránsito que sale de GitHub.
- Dónde están las máquinas de GitHub: por lo general, en Estados Unidos. Por
  eso los tiempos se leen contra la base de comparación y no solos: así se
  descuenta lo que suma el viaje hasta São Paulo.

## Lo que hay que decidir

Mi recomendación va primero. Las tres primeras se aprobaron como se
recomendaban al unir la #206, el 2-dic-2026. Falta la cuarta.

1. **¿Se suma k6 2.4.0 como el programa de las pruebas de carga?** Recomiendo
   que sí, como dice esta propuesta.
2. **¿Dónde se corre antes de abrir el registro: en `coddvisor-sistema` con el
   registro apagado, o en un proyecto aparte?** Recomiendo `coddvisor-sistema`:
   no cuesta nada y prueba el mismo repartidor, la misma región y la misma base
   que usarán los clientes. Un proyecto aparte se contrata. Es la misma
   decisión que ya espera en `herramientas/desplegar/LEEME.md`.
3. **¿Cada cuánto se corre?** Recomiendo que a mano: una vez antes de abrir el
   registro, y otra antes de cada entrega que cambie cómo se habla con la base,
   empezando por la ventanilla. Cuando haya clientes y un proyecto aparte, se
   puede pensar en que corra sola.
4. **¿Cómo nacen las cuentas y los negocios de prueba con el registro
   apagado?** Hoy una cuenta nace solo con Google y «Abra su negocio», y con el
   registro apagado eso es la excepción única de la cuenta del fundador
   (decisión 10 de `identidad-y-membresia.md`, y `sistema/supabase/LEEME.md`).
   Recomiendo extender esa excepción a dos cuentas de Google del equipo, con
   los mismos pasos, cada una con un negocio que se llame de prueba y no se use
   para nada más. Cambia la decisión 10, así que va en su propia solicitud.
   Como nada se borra, quedan en la base y se archivan cuando ya no hagan falta.
