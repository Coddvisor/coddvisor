# Talento: que se publique aunque sigan llegando uniones

Estado: **aprobada por FA el 30-dic-2026: camino C, con versiones intermedias en una
racha.** Es del 29-dic-2026. El plan está en
[talento-publica-lo-mas-nuevo-en-verde](../../funciones/2026-12-30-talento-publica-lo-mas-nuevo-en-verde/plan.md);
desde el 31-dic-2026 el flujo ya lo hace así, y lo de abajo cuenta cómo era. Cambia la parte de Talento
de [publicar-al-unir.md](../../propuestas/publicar-al-unir.md).

## En corto

- **Hoy, en una racha de uniones, Talento no se publica.** Cada unión que lo
  toca cancela la publicación anterior, que todavía esperaba las pruebas de su
  versión.
- **El 29-dic pasó toda la tarde.** Entre las 14:54 y las 17:30 (hora de Lima)
  se cancelaron 12 publicaciones seguidas y no salió ninguna. En línea seguía
  la versión de las 19:40 del día anterior.
- **Recomendación: camino C.** Cada vez que terminan las pruebas de una versión
  de `main`, se publica la más nueva que esté en verde. Ninguna unión cancela a
  otra.
- **Lo que se gana está en los días malos.** Con las uniones de esta semana, la
  demora típica queda casi igual, en unos 25 minutos. Pero hoy uno de cada diez
  cambios espera al menos 3 horas, y con C esperaría poco más de una.
- **Lo que se paga:** en una racha, Talento va un rato detrás de `main`. Puede
  salir una versión intermedia que la unión siguiente ya corregía.
- **Costo: S/ 0.** Una solicitud con el plan y otra con el código.

## Cómo está hoy

Es como un ascensor que vuelve a esperar cada vez que llega alguien más. Con
poca gente sube bien. Con gente que no para de llegar, no sube nunca.

El flujo «Desplegar Talento real» tiene dos reglas que lo causan. Cada una
tiene su razón:

| Regla | Por qué se escribió | Qué pasa en una racha |
|---|---|---|
| Espera a que «Cimientos del monorepo» de **su misma versión** termine en verde | El 22-dic se publicaron dos versiones con `main` en rojo | La espera dura lo que tarden los cimientos: 17 minutos lo típico, 76 lo peor de la semana |
| Se cancela si llega a `main` **otro cambio** de lo que publica: la espera más nueva cancela la anterior, y al final `sigue-vigente.mjs` lo mira otra vez | No poner una versión vieja encima de una nueva, y no ocupar varias máquinas esperando | Si las uniones llegan más seguido de lo que tardan los cimientos, ninguna espera termina |

La primera regla sigue valiendo entera. La segunda acierta en no ir hacia atrás,
pero mira lo que hay en `main`, y lo que importa es lo que está **publicado**.
Una versión más vieja que `main` puede ser más nueva que la que está en línea.

**Lanzarla a mano tampoco ayuda.** Una corrida nueva cancela la que esperaba y
empieza de cero. Volver a correr una vieja es peor: cancela la espera de la más
nueva y, aunque llegue al final, se cancelaría ella misma, porque ya no es lo
último de `main`. Esa tarde, hasta las 17:30, se lanzó dos veces una nueva y dos
veces se volvió a correr una vieja.

## Lo que se midió

Se tomaron las corridas reales de `main` del 22-dic a las 19:00 al 29-dic a las
17:30 (hora de Lima). Fueron 161 uniones, y 88 tocaron lo que publica Talento.
Con esas mismas horas se calculó qué habría publicado cada camino.

La demora va desde que se une un cambio hasta que está en línea.

| Camino | Publicaciones | Demora típica | Uno de cada diez esperó al menos | La mayor demora | Sin salir al cierre |
|---|---|---|---|---|---|
| Lo que pasó de verdad | 27 | 27 min | 180 min | 215 min | 12 |
| A. Como hoy, calculado | 34 | 26 min | 181 min | 215 min | 12 |
| B. En fila, sin cancelar | 49 | 24 min | 101 min | 155 min | 9 |
| **C. Lo más nuevo en verde** | **64** | **24 min** | **73 min** | **114 min** | **7** |

Cómo leerla:

- «Sin salir al cierre»: cambios unidos que a las 17:30 del 29-dic no estaban en
  línea. Entran en la cuenta con lo que llevaban esperando hasta esa hora, así
  que su demora real es mayor.
- La fila A sirve para comparar con B y C, porque usa el mismo cálculo. Da más
  publicaciones que la real porque no cuenta las que fallaron por otra causa.
- Se contaron 4 minutos para publicar, una vez en verde. Con 8, el orden de los
  caminos no cambia.
- El cálculo no prueba el flujo nuevo: dice qué regla conviene. Eso se prueba al
  construirlo.

## Los caminos

**A. Dejarlo como está.** En una racha, el equipo deja de unir lo de Talento
hasta que salga una publicación. No cuesta nada, pero alguien tiene que mirar y
avisar a los demás. Con más personas uniendo, se vuelve imposible.

**B. En fila, sin cancelar.** La corrida que espera termina su espera y publica.
Mientras tanto, solo queda en la fila la más nueva. Es el cambio más chico: la
forma de hacer fila y la revisión del final. Dos cosas en contra:

- Cada corrida sigue atada a su propia versión. Si los cimientos de esa versión
  fallan o alguien los cancela, su turno se pierde. Esta semana 18 de las 161
  uniones terminaron con los cimientos cancelados, y 13 en rojo.
- Sigue ocupando una máquina solo para esperar.

**C. Lo más nuevo en verde.** El flujo deja de esperar: arranca cuando los
cimientos de `main` terminan, y elige qué publicar.

Se descartaron otros cuatro:

- **Subir el límite de la espera.** Las corridas no se pasan de tiempo: las
  cancela otra más nueva.
- **Publicar sin esperar el verde.** Vuelve el problema del 22-dic.
- **Pagar más máquinas de GitHub.** Acorta la cola, pero no quita la causa: con
  más uniones vuelve a pasar. No se cotizó.
- **Una cola de unión de GitHub** (prueba cada cambio ya mezclado antes de
  unirlo). Cuidaría que `main` no quede en rojo, pero cambia cómo une todo el
  equipo. Es otra decisión, y C funciona con ella o sin ella.

## Recomendación: camino C

Es el que mejor aguanta más uniones y más personas. B mejora lo de hoy, pero su
demora crece con cada versión que falla o se cancela.

### Cómo funcionaría

1. **Se despierta** cuando «Cimientos del monorepo» termina en `main`. También a
   mano, como hoy.
2. **Hace su fila.** Una corrida a la vez, desde que empieza hasta que termina, y
   ninguna cancela a otra. Esperar en la fila no ocupa una máquina.
3. **Espera las migraciones**, como hoy, y recién después elige.
4. **Elige** la versión más nueva de `main` con los cimientos de su unión en
   verde. Mira cómo están las cosas en ese momento, no quién la despertó.
5. **Compara** esa versión con la última que intentó publicar. Si no cambió nada
   de lo que publica Talento, termina sin publicar y lo dice.
6. **Anota y publica.** Anota la versión antes de tocar nada, y la publica con
   los mismos pasos, revisiones y secretos de hoy.

Un aviso que se pierda lo recoge el siguiente, y la corrida diaria de los
cimientos sirve de respaldo. (Está puesta para las 3:13, hora de Lima, pero GitHub la
atrasa: del 24 al 30-dic empezó entre las 9:53 y las 13:58.)

**A mano publica siempre**, aunque no haya cambios. Hoy se usa así para aplicar un
secreto nuevo, para arreglar un `/api` que responde 403 y para repetir una
publicación que falló.

### Lo que hay que cuidar

| Riesgo | Cómo se cuida |
|---|---|
| **Ir hacia atrás.** Si alguien repite los cimientos de la versión publicada, esa versión deja de estar en verde por un rato. La más nueva en verde sería una anterior | Solo se publica una versión que venga después de la última anotada, o esa misma. Vale también a mano |
| **Publicar otra vez algo malo.** Si la comprobación final falla, la guía pide volver a la versión anterior en Cloudflare. Un aviso cualquiera podría deshacerlo | Por eso se anota antes de publicar. Una versión ya intentada no se repite sola: sale una más nueva, o la misma a mano. Volver atrás dura lo mismo que hoy |
| **Correr código de afuera con los secretos.** GitHub advierte de este tipo de arranque (`workflow_run`) cuando se baja el código de una solicitud. Además, corre siempre como `main`: la revisión de rama que hay hoy ya no protegería nada | Solo cuentan los avisos de este repositorio que vienen de una unión a `main` o de la corrida diaria, y del aviso no se toma ningún dato. Solo se baja la versión elegida, después de comprobar que está en la historia de `main`. Una prueba exige las tres cosas |
| **Los pasos y el código pueden ser de versiones distintas.** El flujo corre con las instrucciones de una versión y publica el código de otra | Solo se publica una versión cuyo archivo del flujo sea igual al que está corriendo. Si cambió, espera a que esa unión esté en verde. Pasó en 3 de las 161 uniones, y la tabla de arriba ya lo cuenta |
| **La base va más adelante que el programa.** Una migración puede quitar algo que el programa en línea todavía usa | Ya pasa hoy durante cada espera, y con C dura menos. Lo que lo evita es el orden que pide BD-15: primero se deja de usar y después se quita. No siempre se sigue: la migración `cerrar_con_motivo` reemplazó una función en la misma solicitud que cambió el programa que la llama |
| **Sale una versión intermedia con un error ya corregido** | Es lo que se paga. Esa versión pasó todas las pruebas, y la corrección sale apenas esté en verde |

## Qué cambia

| Dónde | Qué |
|---|---|
| `.github/workflows/desplegar-talento-real.yml` | Cómo arranca, su fila y cómo elige la versión. Los pasos que publican no cambian. La fila «talento-real», que comparte con las migraciones, queda como está |
| `sistema/herramientas/desplegar/` | Una herramienta nueva que elige la versión. Se lleva la lista de rutas que hoy arranca el flujo, porque el arranque nuevo no filtra por rutas. `esperar-al-flujo.mjs` pierde la opción `--en-verde`, que solo usa Talento |
| `herramientas/desplegar-talento-real.test.ts` | Las pruebas del arranque, de la espera y de la fila se cambian a la vista. Las de la lista de rutas se trasladan, no se quitan: una cuida que lo del ERP no publique Talento |
| `sistema/herramientas/desplegar/pruebas/` | Lo mismo en `talento.test.mjs`, `sigue-vigente.test.mjs` y `esperar-al-flujo.test.mjs` |
| Los documentos que dicen cuándo se publica | `publicar-al-unir.md`, `arquitectura/talento/CLAUDE.md`, la especificación y el plan de la ronda R9, `arquitectura/modulos/empleo.md` y `aplicaciones/servidor/supabase/LEEME.md` |

El servicio y el repartidor quedan fuera: no esperan a los cimientos, así que no
tienen este problema. Si un día esperan el verde, esta misma pieza les sirve.

## Mientras tanto

Para que salga una publicación en una racha:

1. No unir nada más de Talento hasta que termine la corrida que espera.
2. No lanzar otra ni volver a correr una vieja: las dos cancelan la que espera.
3. No cancelar los cimientos de esa versión: sin su verde, no se publica.

## Lo que se decide

1. **El camino:** A, B o C. Se recomienda C.
2. **Si se acepta que salgan versiones intermedias** en una racha. C y B lo
   necesitan.

Si se aprueba, sigue el plan, en su propia solicitud. El código espera a que esté
unido a `main`, y pasa por la revisión adversaria, porque toca el flujo que
usa los secretos de Talento.

El plan resuelve primero **dónde se anota la versión**. El registro que GitHub
lleva del entorno «talento» no sirve: lo comparten cinco flujos, y con el arranque
nuevo diría lo último de `main`, no lo que se publicó. Hace falta uno propio, con
el menor permiso posible.

## De dónde salen los datos

- **Las corridas:** la lista de «Cimientos del monorepo» y de «Desplegar Talento
  real» en GitHub Actions, leída el 29-dic-2026.
- **Las reglas de GitHub:** su documentación, leída ese mismo día:
  [los avisos entre flujos](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run),
  [las filas](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#concurrency)
  y [el uso seguro](https://docs.github.com/en/actions/reference/security/secure-use).
