# La línea base del toque

R12, tarea T83, EX-20. Es la primera medición de `medir.ts` sobre la web de
hoy. Sirve para comparar: lo que cambie la web después se mide con las mismas
condiciones y se pone al lado de estas cifras. No es la medición de cierre de la
ronda ni la de un teléfono de verdad.

## Cuándo y cómo se tomó

- **Fecha:** 2026-12-22, hora de Lima, de 12:06 a 12:10. Salió de la rama
  `claude/r12-t83-medir`, sobre `main` en el commit `130d2ec5`.
- **Equipo:** Apple M4, 10 núcleos, 16 GiB, macOS (Darwin 27.2.0). Una
  computadora, no un teléfono.
- **Navegador:** `chrome-headless-shell` 159.0.8154.6, con pantalla táctil. Es
  el de la caché de Playwright (compilación 1255). Playwright 1.66 pide la
  1259 y no estaba instalada; no se bajó nada. Se usó con `TALENTO_NAVEGADOR`.
- **Pantalla:** 360 px de ancho, escala 1.
- **Freno de CPU:** 4 veces, solo mientras se mide el toque. Comprobado: un
  mismo cálculo pasó de 42 ms a 142 ms con el freno.
- **Red:** 1,6 Mbps de ida y de vuelta y 150 ms de ida y vuelta, solo mientras
  se mide el toque.
- **Caché del navegador:** vaciada antes de cada vuelta. Cada vuelta pide los
  datos por primera vez, como quien llega por primera vez.
- **Servidor:** el de la prueba de punta a punta, en la misma máquina, sobre
  PGlite, con datos inventados (`example.com`). No hay red de verdad entre el
  navegador y el servidor: todo el retraso de la red es el que se le pone.
- **Vueltas:** 30 por toque, más una de calentamiento que no cuenta. La página
  se recarga entre una vuelta y otra.
- **Carga de la máquina** (promedio de un minuto): 7,22 al empezar y 3,07 al
  terminar. Había otras sesiones de trabajo corriendo a la vez.
- **Meta:** 200 ms o menos, la mediana y el 95 %.

## Qué se midió

Seis toques, cada uno con dos tiempos contados desde que el dedo toca la
pantalla:

- **El resultado a la vista:** cuándo está pintado lo que la persona esperaba.
  Incluye ir a buscar los datos al servidor.
- **El siguiente cuadro:** cuándo la pantalla pudo pintar lo primero que cambió.

| Toque              | Qué se toca                                           | Qué se espera ver                |
| ------------------ | ----------------------------------------------------- | -------------------------------- |
| Abrir un aviso     | La tarjeta del aviso, en la lista pública, sin cuenta | La página del aviso              |
| «Quiero postular»  | El botón del pie del aviso, con el perfil completo    | La tarjeta para elegir la opción |
| Abrir un menú      | El botón de la última pestaña de la barra de abajo    | La lista del menú abierta        |
| Cambiar de pestaña | «Mis postulaciones», desde Avisos                     | La página de Mis postulaciones   |
| Abrir una ficha    | «Abrir», en Postulantes, de una postulación ya leída  | La ficha de quien postuló        |
| Enviar un mensaje  | «Enviar», en la conversación de una postulación       | El mensaje en la conversación    |

## Resultado

### Con el resultado a la vista

| Toque              | Medidas | Mediana | 95 %   | ¿Cumple 200 ms? |
| ------------------ | ------- | ------- | ------ | --------------- |
| Abrir un aviso     | 30      | 216 ms  | 225 ms | No              |
| «Quiero postular»  | 30      | 206 ms  | 217 ms | No              |
| Abrir un menú      | 30      | 49 ms   | 51 ms  | Sí              |
| Cambiar de pestaña | 30      | 217 ms  | 222 ms | No              |
| Abrir una ficha    | 30      | 395 ms  | 400 ms | No              |
| Enviar un mensaje  | 30      | 371 ms  | 383 ms | No              |

### El siguiente cuadro después del toque

| Toque              | Medidas | Mediana | 95 %  | ¿Cumple 200 ms? |
| ------------------ | ------- | ------- | ----- | --------------- |
| Abrir un aviso     | 30      | 30 ms   | 32 ms | Sí              |
| «Quiero postular»  | 30      | 34 ms   | 36 ms | Sí              |
| Abrir un menú      | 30      | 34 ms   | 36 ms | Sí              |
| Cambiar de pestaña | 30      | 31 ms   | 33 ms | Sí              |
| Abrir una ficha    | 30      | 30 ms   | 32 ms | Sí              |
| Enviar un mensaje  | 30      | 40 ms   | 43 ms | Sí              |

### Los pedidos a la API que hizo cada toque

De la última vuelta, desde el toque hasta que se ve el resultado.

- Abrir un aviso: GET /api/talento/publico/avisos/ayudante-de-cocina-y-de-san-juan-de-lurigancho-2q6u6b
- «Quiero postular»: GET /api/talento/perfil
- Abrir un menú: ninguno
- Cambiar de pestaña: GET /api/talento/mis-postulaciones
- Abrir una ficha: POST /api/talento/negocio/postulaciones/:id/leer, GET /api/talento/publico/catalogos, GET /api/talento/avisos/:id, GET /api/talento/negocio/postulaciones/:id/seguimiento
- Enviar un mensaje: POST /api/talento/mis-postulaciones/:id/mensajes, GET /api/talento/mis-postulaciones/:id/mensajes

### Las medidas, vuelta por vuelta (ms)

- Abrir un aviso
  - resultado a la vista: 215 223 218 220 216 216 219 210 218 227 217 215 214 214 220 220 216 223 215 212 218 215 212 216 225 225 217 222 215 214
  - siguiente cuadro: 32 28 31 31 30 32 30 31 32 31 30 30 30 30 30 31 31 32 31 29 30 30 31 30 29 30 30 29 30 31
- «Quiero postular»
  - resultado a la vista: 197 206 203 205 203 204 206 217 214 206 208 204 216 204 209 207 202 206 206 206 205 203 215 224 205 206 207 202 206 204
  - siguiente cuadro: 35 35 32 33 32 35 34 34 34 35 35 34 34 35 34 32 35 35 36 36 36 34 35 35 34 34 34 32 32 34
- Abrir un menú
  - resultado a la vista: 50 47 46 48 49 49 51 50 47 49 49 49 46 51 50 50 49 47 48 50 49 50 48 49 50 50 50 48 49 47
  - siguiente cuadro: 35 32 32 34 33 33 36 34 33 35 34 34 33 35 35 35 33 35 32 34 34 34 36 34 35 36 35 34 35 33
- Cambiar de pestaña
  - resultado a la vista: 216 218 211 221 212 217 209 219 217 217 220 217 211 217 213 214 211 209 218 211 219 220 218 211 219 220 222 217 219 223
  - siguiente cuadro: 31 31 33 33 31 30 31 29 32 31 32 32 31 32 30 31 29 31 31 32 32 30 31 31 31 31 34 30 29 29
- Abrir una ficha
  - resultado a la vista: 395 399 389 399 395 395 400 386 401 395 396 397 395 389 386 397 397 392 396 400 390 388 398 387 395 396 395 389 395 395
  - siguiente cuadro: 31 32 32 28 31 28 30 29 30 30 32 30 30 29 29 32 30 30 31 29 31 29 30 31 30 29 29 29 30 29
- Enviar un mensaje
  - resultado a la vista: 360 364 369 360 373 368 367 366 370 377 376 369 361 373 378 369 377 379 380 381 374 378 370 366 380 369 370 383 389 379
  - siguiente cuadro: 35 39 37 38 37 38 40 38 43 40 39 40 36 42 39 37 41 40 44 42 40 39 40 42 43 43 41 42 40 43

## Cómo se lee

- **El siguiente cuadro cumple en los seis toques**, con mucho margen: la
  pantalla responde en unos 30 a 40 ms. El trabajo de la web con la CPU frenada
  cuatro veces no es lo que tarda.
- **Con el resultado a la vista, solo cumple abrir un menú** (49 ms): no pide
  nada al servidor.
- **Los otros cinco tardan en múltiplos de los 150 ms de la red.** Abrir un
  aviso, «Quiero postular» y cambiar de pestaña hacen un pedido y esperan su
  respuesta: de 206 a 217 ms. Abrir una ficha y enviar un mensaje esperan dos
  viajes uno tras otro: 395 y 371 ms. En la ficha se lee y se piden los
  catálogos, y recién con eso se piden el aviso y el seguimiento. Al enviar, se
  escribe el mensaje y recién después se trae la conversación. Esto sale de los
  pedidos de arriba y del código de cada pantalla, no de una medición que
  separe los viajes.
- **Con la caché del navegador sin vaciar, abrir un aviso tarda 58 ms:** un
  aviso público ya pedido no vuelve al servidor. Salió de una corrida anterior
  de esta misma sesión, con las mismas condiciones salvo la caché. Es lo que
  vería quien vuelve a un aviso que ya abrió, no quien lo abre por primera vez.
- **Los números son muy parejos** (el 95 % queda a 10 ms de la mediana en casi
  todos). Lo que se midió es sobre todo la red que se le puso. No hay una
  medida de cuánto más lento es un A16 o un A07 que esta máquina con el freno.

## Lo que esta medición no dice

- **Qué pasa en un Galaxy A16 o un A07.** La decisión 13 del plan lo dice: un
  freno de CPU en una computadora no es un teléfono. Solo una medición en uno de
  verdad lo confirma, y aquí no se hizo.
- **Qué pasa con una red de verdad.** Una red móvil pierde paquetes y cambia de
  velocidad; esta no.
- **La carga de la página.** Se carga sin freno, y el freno se enciende un
  momento antes del toque. Cuánto tarda la web en abrirse por primera vez en el
  teléfono se mira con el peso del JavaScript (`peso.e2e.ts`), no aquí.
- **Una sola persona, un solo negocio, un solo aviso.** El tiempo de abrir una
  ficha con cien postulantes o un aviso con veinte opciones no está medido.
- **Las pantallas de R12 que faltan.** Postulantes lado a lado, Su equipo y las
  demás cambian después de esta línea base. Lo que cambie en lo que estos seis
  toques abren se vuelve a medir.

## Cómo repetirla

Con la web construida y desde la raíz del repositorio:

```
pnpm --dir aplicaciones/talento construir
pnpm --dir aplicaciones/talento medir
```

Pide `--veces N` para otro número de vueltas y `--toques clave,clave` para medir
solo algunos (`abrir-aviso`, `quiero-postular`, `abrir-menu`,
`cambiar-pestana`, `abrir-ficha`, `enviar-mensaje`). Imprime las condiciones, las
tablas, los pedidos de cada toque y las medidas de cada vuelta. Si el Chromium
de Playwright no está instalado, `TALENTO_NAVEGADOR` da la ruta de otro.
