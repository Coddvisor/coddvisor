# Talento publica lo más nuevo en verde: el plan

Autor: FA
Fecha: 2026-12-30
Aprobó: FA, 2026-12-30

Especificación: `especificacion.md`. Lo medido y los riesgos largos:
`../../talento/propuestas/talento-publicar-en-una-racha.md`.

## Lo que se construye

No hay módulos, tablas, rutas, pantallas ni ajustes. Es el flujo que publica
Talento y su herramienta.

| Qué | Dónde | Cumple |
|---|---|---|
| **El arranque.** Al terminar «Cimientos del monorepo» en `main` (`workflow_run`, `completed`) o a mano. Deja de arrancar con cada unión | `.github/workflows/desplegar-talento-real.yml` | RNF-PRO-01, RNF-SEG-02 |
| **La fila.** Una corrida a la vez, entera, y ninguna cancela a otra | El mismo flujo | RNF-PRO-01 |
| **El ensayo.** Un flujo aparte, sin las llaves ni el entorno `talento`, con el mismo arranque, la misma fila y la misma herramienta. Dice qué publicaría y no publica. Se retira al final | `.github/workflows/ensayar-la-publicacion-de-talento.yml` (nuevo) | RNF-PRO-01, RNF-SEG-02 |
| **La herramienta que elige.** Dice qué versión se publica, o que no hay nada que publicar y por qué | `sistema/herramientas/desplegar/elegir-version.mjs` (nueva) | RNF-PRO-01, RNF-PRO-05 |
| **La lista de lo que publica Talento.** Sale del arranque del flujo, que ya no filtra por rutas | `sistema/herramientas/desplegar/rutas-de-talento.mjs` (nueva) | RNF-PRO-05 |
| **La anotación.** Un trabajo aparte guarda la versión antes de publicar, y otro dice al final si salió bien | El mismo flujo, trabajos `anotar` y `cerrar` | RNF-PRO-01 |
| **Los avisos de las fallas.** Los que dicen «vuelva a correr este flujo» pasan a decir «Run workflow, rama main» | El mismo flujo | RNF-PRO-01 |
| **La espera de los cimientos se va.** `--en-verde` no lo usa nadie más | `sistema/herramientas/desplegar/esperar-al-flujo.mjs` | RNF-PRO-01 |
| **Las pruebas** del flujo y de las herramientas | `herramientas/desplegar-talento-real.test.ts` y `sistema/herramientas/desplegar/pruebas/` | Todos |
| **Los documentos** que dicen cuándo se publica | Los de la tarea que los pone al día | RNF-PRO-01 |

**Los trabajos del flujo, en orden:**

| Trabajo | Qué hace | Permisos | ¿Ve las llaves? |
|---|---|---|---|
| `elegir` | Corre `elegir-version.mjs`. Si no hay nada que publicar, termina bien ahí. Si hay, espera a las migraciones, como hoy (`esperar-al-flujo.mjs migraciones-talento.yml --todas`), y en el paso siguiente elige otra vez. Deja `publicar` y `version` | Leer el código, las corridas y la anotación | No |
| `anotar` | Guarda la versión elegida. Una sola orden, sin bajar el código | Escribir la anotación | No |
| `desplegar` | Baja la versión elegida y la publica con los pasos de hoy | Leer el código | Sí, entorno `talento` |
| `cerrar` | Anota si salió bien o falló, también cuando `desplegar` falla. Sin bajar el código | Escribir la anotación | No |

Los tres últimos corren solo si `publicar` es `true`. Los cuatro exigen que la rama
sea `main`: a mano se puede elegir otra, y ahí no hacen nada. `anotar` y `desplegar`
empiezan con un paso que falla si la corrida es una repetición (decisión 8).

Hoy 17 pasos de `desplegar` llevan `if: steps.vigente.outputs.publicar == 'true'`. Esa
revisión se va, así que se van también las 17 condiciones, y la única queda en el
trabajo. Si se quedara una, su paso se saltaría y el trabajo terminaría en verde sin
haber publicado.

**Qué decide `elegir-version.mjs`,** en este orden:

1. Lee las corridas de «Cimientos del monorepo» en `main` que dejó una unión
   (`event=push`) o la revisión diaria (`event=schedule`), que corre todo sin memoria.
   De cada versión cuenta la más nueva que ya terminó.
2. Se queda con las versiones cuya corrida terminó en verde y que están en la
   historia de `main`. Toma la más nueva.
3. Se niega si el archivo del flujo de esa versión no es igual al que está
   corriendo (`github.workflow_sha`, que no siempre es la punta de `main`).
4. Lee la última versión anotada. Si la elegida no viene después de ella, y no es
   esa misma, no publica.
5. Si arrancó sola: no publica una versión ya anotada, ni una en la que no cambió
   nada de la lista. Si arrancó a mano, publica.
6. Si no publica y el último intento no salió bien, lo recuerda con un aviso: qué
   versión quedó sin salir y cómo lanzarla.

Si no puede leer GitHub o git, falla en rojo y no publica.

## Decisiones

**1. La versión se anota en un registro propio de GitHub.**
- Se decidió: un «despliegue» de GitHub en un entorno que no usa nadie más,
  `talento-version`. No guarda ninguna llave. No vence, dice la versión y la hora,
  y se ve en la página del repositorio. Lo escribe un trabajo que solo tiene ese
  permiso (`deployments: write`), y se lee solo si lo escribió la propia
  automatización del repositorio.
- Al crearlo se fija `auto_merge: false` y `required_contexts: []`, y se exige la
  respuesta 201. Si no se dice, GitHub intenta mezclar `main` en una versión que va
  detrás y puede responder 202 sin crear nada: en una racha es lo normal.
- Por comprobar en el ensayo: con qué nombre firma GitHub esa anotación. El ensayo anota
  en su propio entorno, `talento-ensayo`.
- Se descartó: el registro del entorno `talento`. Lo comparten cinco flujos y, con
  el arranque nuevo, diría lo último de `main` y no lo publicado.
- Se descartó: un archivo de la corrida (*artifact*). No pide ningún permiso, pero
  vence a los 90 días.
- Se descartó: una etiqueta de git. Pide permiso para escribir en el repositorio.
- Se descartó: preguntarle a la web qué versión lleva. No sabría de una que falló
  y se quitó, y la volvería a publicar.
- Se rompe si: alguien borra el registro a mano. La corrida siguiente publica lo
  más nuevo en verde sin comparar, como la primera vez.

**2. Se anota antes de publicar.**
- Se decidió: la anotación dice «se intentó», no «salió bien». Si la comprobación
  final falla y un administrador vuelve atrás en Cloudflare, el aviso siguiente no
  deshace eso con la misma versión.
- Se descartó: anotar al final. Una versión mala saldría una y otra vez.
- Se rompe si: falla algo pasajero (la descarga de Docker del 27-dic). Esa versión
  no se repite sola: el correo de la falla dice que se lance a mano, o sale la
  siguiente.

**3. La fila es de toda la corrida, y nadie pierde su turno.**
- Se decidió: el flujo entero va en su fila, `talento-publicacion`, sin cancelar y
  con `queue: max` (hasta 100 en espera). Elegir y publicar no se separan: entre
  una cosa y otra no entra otra corrida. Esperar en la fila no ocupa una máquina.
- Se descartó: dejar en espera solo a la más nueva, que es lo que hace GitHub si no
  se le dice nada. Un aviso cualquiera reemplazaría a una publicación a mano, y la
  llave nueva no se aplicaría.
- Se rompe si: se juntan más de 100 en espera. El récord del repositorio es de 72
  uniones en un día, y una corrida sin nada que publicar dura cerca de un minuto.

**4. Primero la base, y enseguida elegir, en la misma máquina.**
- Se decidió: se elige al final de la espera de las migraciones, con lo que esté en
  verde en ese momento. Van en dos pasos seguidos del mismo trabajo. Una versión tarda
  al menos cinco minutos en quedar en verde, y sus migraciones arrancan con su unión:
  si se la elige, la espera ya las vio.
- Antes se mira, sin esperar, si hay algo que publicar. Con una migración fallida, unir
  una guía no deja un rojo que no es suyo.
- Se descartó: dos trabajos, como hoy. Entre uno y otro puede pasar un rato esperando
  una máquina, y se elegiría una versión recién verde con su migración todavía en la
  fila o fallida.
- Se descartó: elegir primero. La espera puede durar, y saldría una versión que ya
  no es la más nueva.
- Se rompe si: entra otra migración, más nueva, antes de que termine la publicación.
  La base queda más adelante que el programa. Es lo de hoy, y lo cubre el orden de
  BD-15: primero se deja de usar y después se quita.

**5. Del aviso no se toma ningún dato.**
- Se decidió: el aviso solo despierta. Cuenta si vino de una unión a `main` o de la
  corrida diaria, y de este repositorio. La versión la elige la herramienta desde la
  lista de GitHub y la historia de `main`.
- Se descartó: publicar la versión que trae el aviso. Con este arranque, el flujo
  corre siempre como `main` y con las llaves, aunque lo despierte una solicitud de
  afuera. Una rama de otro repositorio también puede llamarse `main`.
- Se rompe si: alguien usa un dato del aviso en una orden. Lo mira una prueba.

**6. El flujo y el código son de la misma versión.**
- Se decidió: solo se publica una versión cuyo archivo del flujo sea igual al que
  corre. Así también la primera corrida, que no tiene nada anotado, no puede ir
  hacia atrás: la versión más vieja con este archivo es la que lo trajo.
- Se descartó: correr siempre el flujo de `main` sobre cualquier versión. Un paso
  nuevo podría pedir un archivo que esa versión no tiene.
- Se rompe si: la unión que cambia el flujo deja `main` en rojo. No sale nada hasta
  que haya otra en verde, y la corrida lo dice.

**7. La herramienta corre con el código de `main`, no con el de la elegida.**
- Se decidió: `elegir` baja la punta de `main`, que quizás todavía no está en verde.
  Por eso no tiene llaves ni permiso de escribir nada. Lo que sí escribe, `anotar`,
  no baja código.
- Se descartó: juntar elegir y anotar. Serían menos trabajos, pero un error de una
  unión reciente podría escribir.
- Se rompe si: una unión rompe la herramienta. Falla en rojo y no se publica.

**8. Una corrida no se repite: se lanza otra.**
- Se decidió: `anotar` y `desplegar` fallan de entrada si la corrida es una repetición
  (`github.run_attempt` mayor que 1), y dicen «Run workflow, rama main». GitHub deja
  repetir solo lo que falló, y usaría la versión que se eligió aquella vez: si A falló
  y después salió B, repetir A la pondría encima.
- Se descartó: volver a elegir al repetir. Con «Re-run failed jobs», GitHub no corre
  otra vez el trabajo que elige.
- Se rompe si: alguien quita ese paso. Lo mira una prueba.

**9. Primero un ensayo que no publica.**
- Se decidió: el arranque nuevo no se puede probar hasta estar en `main`. El ensayo corre
  ahí con uniones de verdad y sin las llaves. Muestra si GitHub despierta el flujo, si hace
  la fila, con qué nombre firma, y qué versión habría salido. El flujo de hoy sigue
  publicando mientras tanto.
- Se descartó: cambiar de una vez el flujo que publica (FA, 30-dic-2026). Llega antes, pero
  una sorpresa de GitHub dejaría a Talento sin publicar hasta corregirla.
- Se rompe si: el ensayo se queda para siempre. Lo retira la última solicitud.

## Pruebas

F es `herramientas/desplegar-talento-real.test.ts`, que lee el flujo; E, la prueba
nueva de `elegir-version.mjs`, con un repositorio de git de verdad en una carpeta
temporal y GitHub de mentira.

| Código | Caso | Dónde |
|---|---|---|
| RNF-PRO-01 | La última de `main` en verde: sale esa | E |
| RNF-PRO-01 | La última se prueba todavía, falló o se canceló: sale la anterior en verde | E |
| RNF-PRO-01 | Tres uniones seguidas: sale una intermedia y después la última | E |
| RNF-PRO-01 | Se repiten las pruebas de la versión publicada: no sale una anterior, tampoco a mano | E |
| RNF-PRO-01 | Una corrida repetida: cuenta la más nueva que terminó de esa versión | E |
| RNF-PRO-01 | Las pruebas de la última unión se cancelaron y la diaria pasó: sale. La diaria falló después de una unión en verde: no sale | E |
| RNF-PRO-01 | Ningún paso de `desplegar` se salta por una condición que ya no existe: no queda ningún `steps.vigente` | F |
| RNF-PRO-01 | Una versión ya anotada no se repite sola; a mano, sí | E |
| RNF-PRO-01 | El último intento falló y después solo entró una guía: no publica, y recuerda cuál quedó sin salir | E |
| RNF-PRO-01 | Repetir una corrida, entera o solo lo fallido: ni anota ni publica | F |
| RNF-PRO-01 | La anotación no mezcla nada, no pide otras revisiones y exige que GitHub la haya creado | F |
| RNF-PRO-01 | Nada anotado todavía: sale la más nueva en verde | E |
| RNF-PRO-01 | El archivo del flujo es otro: no sale, y dice qué falta | E |
| RNF-PRO-01 | GitHub no responde, o la lista llega vacía: falla en rojo, sin publicar | E |
| RNF-PRO-01 | El flujo hace fila entero, sin cancelar y sin perder turnos; nada da por buena una espera que falló | F |
| RNF-PRO-01 | «Cimientos del monorepo» sigue corriendo en cada unión y una vez al día | F |
| RNF-PRO-05 | Lo que es solo de gestión, o una guía, no publica; lo de la base de Talento, sí. Son las pruebas de hoy, mudadas a la lista nueva | E |
| RNF-PRO-05 | Espera a toda migración de Talento justo antes de elegir por última vez, en el mismo trabajo | F |
| RNF-PRO-05 | Sin nada que publicar, no espera a las migraciones: con una fallida, termina bien | F |
| RNF-SEG-02 | Un aviso de una solicitud, o de otro repositorio con una rama `main`, no hace nada | F |
| RNF-SEG-02 | El ensayo no nombra ninguna llave, ni el entorno `talento`, ni una orden que publique | F |
| RNF-SEG-02 | A mano desde otra rama: ningún trabajo corre | F |
| RNF-SEG-02 | Una versión en verde que no está en la historia de `main` no se elige | E |
| RNF-SEG-02 | Solo `desplegar` ve las llaves; solo `anotar` y `cerrar` escriben, y no bajan código; ninguna orden usa un dato del aviso | F |
| RNF-SEG-02 | Una anotación que no escribió la automatización no cuenta | E |

**Pruebas de hoy que cambian,** a la vista y en la solicitud del flujo, porque exigen el
arranque con cada unión, la revisión de vigencia y que nada haga fila arriba:
`herramientas/desplegar-talento-real.test.ts`, y en `sistema/herramientas/desplegar/pruebas/`
`talento.test.mjs` y `sigue-vigente.test.mjs`. Las de `esperar-al-flujo.test.mjs` sobre
`--en-verde` se van con esa opción. Lo que cuidaban lo cuidan las de arriba.

Lo que ninguna prueba dice es si GitHub despierta y hace la fila como dice su
documentación. Lo muestra el ensayo, y se mira otra vez con las primeras publicaciones de
verdad.

## Riesgos

- **Dos uniones a la vez.** Cada una despierta su corrida, y hacen fila. La segunda
  elige otra vez: si la primera ya publicó lo mismo, termina sin hacer nada.
- **Cada corrida de una solicitud despierta el flujo.** Por eso el arranque filtra
  `branches: [main]`, y así no gastan lugares de la fila. El filtro mira solo el nombre
  de la rama; quién vino de verdad lo mira la condición de cada trabajo (decisión 5).
- **Se pierde un aviso de GitHub.** Lo recoge el siguiente. El respaldo es la corrida
  diaria de los cimientos. Está puesta para las 3:13, pero GitHub la atrasa: las siete
  últimas empezaron entre las 9:53 y las 13:58, hora de Lima.
- **GitHub no responde.** No se publica y la corrida queda en rojo. La web sigue con
  lo que tenía.
- **Sale una versión intermedia con un error ya corregido.** Es lo que FA aceptó al
  elegir C. Esa versión pasó las pruebas, y la corrección sale apenas esté en verde.
- **Otra solicitud cambia el mismo flujo.** La #859 toca este archivo y sus pruebas. Va
  primero este cambio, y ella se acomoda.
- **La unión que trae este cambio.** Las corridas viejas que esperan se cancelan
  solas, porque cambió su propio flujo. Se une en un rato tranquilo y se mira.
- **Volver atrás.** Se revierte la solicitud, y el flujo de antes vuelve entero. El
  registro `talento-version` queda sin uso y no molesta.
- **Lo que encontró la revisión adversaria (31-dic-2026).** Nadie de fuera de `main`
  llega a las llaves. Se corrigió, con su prueba, que la corrida de una solicitud o de la
  copia de otra persona contara como una migración de `main`, y que anotar el final no se
  reintentara. Queda así, con su motivo:
  - «Solo mirar», en las migraciones, termina en verde sin aplicar nada: si se lanza
    después de una migración fallida, la tapa. Ya pasaba antes. Se corrige en el flujo de
    las migraciones, en su propia solicitud, porque unir un cambio ahí corre las
    migraciones de verdad.
  - Quien puede escribir en el repositorio puede anotar, con una corrida de su rama, una
    versión que no está en `main`. Talento deja de publicarse y la corrida lo dice en rojo
    hasta que un administrador quite la anotación. No publica nada ajeno. Seguir sin ella
    podría llevar hacia atrás.
  - Si alguien cancela una corrida entre anotar y publicar, esa versión no sale sola. Cada
    corrida lo recuerda con un aviso, y se lanza a mano.
  - El aviso de una copia ajena ocupa un turno de la fila unos segundos. Haría falta juntar
    cien a la vez para perder uno, y la corrida diaria lo recogería.
- **Una persona sin ayuda.** Publicar a mano es el mismo botón de hoy. Si no hay nada
  que publicar o algo falla, el resumen dice qué pasó y qué hacer.

## Qué no cambia

- Lo que hacen los pasos que publican, sus llaves, la revisión de la región y la comprobación del
  final.
- La fila `talento-real`, que comparten la publicación, las migraciones, el padrón y la
  preparación.
- Las migraciones de Talento y cuándo corren.
- El servicio y el repartidor: siguen con `sigue-vigente.mjs`.
- Quién puede unir a `main`.

## Skills y revisores

- Skill `implementar`, y `textos` para lo que dice la corrida.
- `/revision-adversaria`, porque el flujo usa las llaves de Talento: sobre todo, si
  algo de afuera puede llegar a ellas y si dos corridas se cruzan.
- El código va en cuatro solicitudes, porque en Talento un cambio en
  `.github/workflows/` no va con otro código: la herramienta con su prueba, que todavía
  nadie usa; el ensayo; el flujo, con las pruebas que lo leen y los documentos; y al final
  se retiran el ensayo y `--en-verde`, que el flujo de hoy usa hasta ese momento.
