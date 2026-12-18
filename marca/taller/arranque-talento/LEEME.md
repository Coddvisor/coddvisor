# La pantalla de arranque de Coddvisor Talento

Estado: **propuesta**, del 15-dic-2026. Es lo que se ve al tocar el ícono de
Talento, mientras la app abre: el ícono de Talento (el gato con su maletín) y,
debajo, el nombre entero en texto, «Coddvisor Talento». La persona que lleva la
app eligió el movimiento «Listo para salir» entre tres (`vista-previa.html` y
`tira-de-cuadros.png`).

Es hermana del arranque de la app del negocio, que otra sesión armó en Rive el
12-dic-2026 y que todavía no está en `main` (rama
`claude/app-mobile-logo-change-4af637`, carpeta `marca/taller/arranque/`). Sigue
su sistema: el mismo lienzo, la misma curva, la misma espera, la misma salida y
la misma señal. Así las dos pantallas parecen hechas por la misma mano.

**Aprobada** por la fundadora el 15-dic-2026, con los dos íconos (C26 y C27) y
el permiso para que el arranque se mueva: la tercera excepción de EX-17 (C28 de
la brújula). Si el ícono de Talento o el de la app cambian, esta pantalla cambia
con ellos.

**Pendiente desde el 17-dic-2026:** los dos íconos llevan ahora la luz del gato
(C30) y esta pantalla no. Dibuja el ícono plano con sus propias piezas, que se
mueven una por una. Falta decidir si lleva la luz. Dos cosas a mirar antes: no
se comprobó que la app dibuje esos difuminados, y EX-17 pide pantallas sin
desenfoques. En la rama del arranque de la app del negocio, su ícono cambió («la
boleta entera»): si se une así, este gato se rehace desde el mismo archivo.

## Por qué así

- **El nombre en texto, no la firma con la palabra.** Android muestra esta imagen
  a 288 dp. Para que «coddvisor», la línea y «Talento» entren juntos en su
  círculo, la palabra tendría que medir unos 13 dp de alto, y su mínimo es 24 px
  (la guía de marca, «Tamaños mínimos»). Para ese caso la marca ya tiene la
  salida: el gato y el nombre entero en texto, «Coddvisor Talento»
  (`marca/LEEME.md`, regla 4). El gato va en el ícono. El nombre va en Space
  Grotesk 500, a 60 del lienzo: unos 17 dp en el teléfono, por encima de los 13
  que pide EX-17. `fuente.mjs` comprueba las dos cosas cada vez que se corre: que
  entra en el círculo y que no baja de 13 dp.
- **Cabe en el círculo de Android.** Desde Android 12, el teléfono muestra la
  imagen dentro de un círculo de dos tercios de su ancho. Todo el dibujo cabe.
- **La baldosa va en claro también de noche,** como en el arranque de la app del
  negocio: la del ícono oscuro se pierde sobre el fondo oscuro.
- **El primer cuadro es la imagen quieta.** El teléfono muestra una imagen fija
  mientras la app abre. La animación empieza exactamente en esa imagen, y el paso
  no se nota.
- **Un solo gesto que cuenta algo.** El gato levanta su maletín: «me voy a
  trabajar». El maletín toma impulso antes de subir y, al bajar, se pasa y se
  acomoda, como un objeto de verdad. Es lo que hacen los animadores para que un
  movimiento corto se sienta vivo. A 288 dp, una unidad del ícono mide casi 1 dp,
  así que el impulso y el rebote miden 1,8 y 1: menos que eso no se ve.
- **La salida no congela el gesto.** La salida corre en una capa aparte de la
  máquina de estados. Si la app está lista a mitad del gesto, el maletín sigue su
  camino mientras todo se desvanece, en vez de quedarse quieto en el aire.

## La animación: «Listo para salir»

Dura un segundo. Los tiempos y las medidas viven en `CAMINOS.listo`, dentro de
`fuente.mjs`, y de ahí salen la vista previa y lo que se armó en Rive. Las
medidas van en el lienzo de 100 del ícono.

| Momento | Qué pasa |
|---|---|
| 0 a 120 ms | Quieto: es la imagen del teléfono |
| 120 a 340 ms | El gato gira 2 grados y sus ojos bajan hacia el maletín |
| 220 a 300 ms | El maletín toma impulso: baja 1,8 |
| 300 a 470 ms | El maletín sube 4 y se inclina 3 grados |
| 560 a 720 ms | El maletín baja, se pasa 1 y gira 1,5 grados al otro lado |
| 560 a 700 ms | El cierre hace clic: se achica al 70 % y vuelve |
| 620 a 800 ms | Todo vuelve a su lugar; el gato vuelve a mirarla |
| 800 a 1000 ms | Parpadea: cierra en 80 ms y abre en 120 |

En Rive, cada cuadro clave cae en el cuadro más cercano a 60 por segundo
(120 ms es el cuadro 7, 117 ms). La diferencia no se ve.

Las condiciones, las mismas del arranque de la app del negocio y de la escena de
la bienvenida (EX-17):

- **Nunca demora la app.** Si la app está lista antes, la salida empieza en ese
  momento y el gesto termina mientras se desvanece.
- **Si la app tarda,** el gato espera quieto y parpadea cada 3,2 segundos. Nada
  más se repite.
- **La salida** desvanece todo en 200 ms.
- **Con «reducir movimiento»,** la app no carga Rive: queda la imagen quieta y,
  al terminar de abrir, se desvanece como cualquier otra. La vista previa hace lo
  mismo.
- **Solo mueve** con posición, giro, escala y opacidad. Sin desenfoques ni
  destellos.
- **Si el archivo de Rive no carga,** la app sigue con la imagen quieta.

## Los archivos

| Archivo | Para qué |
|---|---|
| `arranque-claro.svg` y `.png`, `arranque-oscuro.svg` y `.png` | La imagen del arranque, de 1024 con fondo transparente. Es también el primer cuadro de la animación, y el SVG trae las piezas con nombre para importarlo en Rive |
| `fondos.json` | El color de fondo de la pantalla en cada modo: el fondo de la marca, de `marca/colores.css` |
| `movimiento.json` | El movimiento como dato, para la app con Reanimated: tiempos, medidas, puntos de giro, curva y etapas. Sale de `fuente.mjs` |
| `coddvisor-talento-arranque.riv` | La animación exportada de Rive: 21 KB. Queda como registro; en el plan gratis muestra la pantalla de presentación de Rive |
| `vista-previa.html` | Los tres movimientos hechos con CSS, para comparar y revisar los tiempos sin Rive. No es la app. Lleva Space Grotesk dentro, para verse igual desde cualquier carpeta |
| `tira-de-cuadros.png` | Los tres movimientos cuadro por cuadro, de 0 a 1000 ms |
| `paleta.json` | Lo que no sale de la marca: el ancho de «Coddvisor Talento» (medido con Chrome) y los colores de la mesa de la vista previa. `fuente.mjs` lo lee |
| `fuente.mjs` | Escribe los SVG, `fondos.json`, `movimiento.json` y la vista previa. Toma el gato, los ojos y la luz de `../icono-app/fuente.mjs`, y el maletín de `../icono-talento/fuente.mjs` |

Para cambiarla se corrige `fuente.mjs` y se corre, desde la raíz del repositorio:

```bash
node marca/taller/arranque-talento/fuente.mjs
```

Los PNG se sacan de los SVG con la orden de Chrome de `../RELEVO.md`, «Las
herramientas». La tira se saca de la vista previa, congelando cada animación en
su momento.

## Cómo entra a la app

La app de Talento se construye sobre los mismos cimientos que la app del
negocio, «La app arranca», con Expo (`arquitectura/talento/rondas/r16-entrar-en-la-app/`,
15-dic-2026). La propuesta de Talento decía Capacitor (30-nov-2026); con R16,
esta tabla es la que vale. Va en su propia solicitud, cuando exista la app:

| Clave de `expo-splash-screen` | Valor |
|---|---|
| `image` | `arranque-claro.png` |
| `backgroundColor` | `claro` de `fondos.json` |
| `dark.image` | `arranque-oscuro.png` |
| `dark.backgroundColor` | `oscuro` de `fondos.json` |
| `imageWidth` | 288, el lienzo de Android 12 |

Para que el paso de la imagen quieta a Rive no se note, la vista de Rive va con
el mismo tamaño (288 dp de lado), centrada en la pantalla entera y sobre el mismo
fondo de `fondos.json`. Rive necesita una versión de desarrollo de la app: no
corre en Expo Go.

## En Rive

El archivo de trabajo se llama «coddvisor-talento-arranque» y está en la cuenta
de Rive de quien lleva la app. Para cambiar la animación se abre ahí. En el plan
gratis, Rive no deja bajar una copia editable: solo exporta el `.riv`, que es el
de esta carpeta. Si se pierde la cuenta, se rearma con esta receta y el SVG.

| Pieza | Qué es |
|---|---|
| Tableros | `arranque-claro` y `arranque-oscuro`, de 1024 y fondo transparente. Son iguales salvo el nombre, que en el oscuro va en EEF2FF. Los dos son componentes, para que el `.riv` los traiga a los dos |
| Animaciones | `entrada`, 60 cuadros a 60 por segundo (1 s), una vez; `espera`, 3,2 s, en bucle; `salida`, 12 cuadros (200 ms), una vez; `quieto`, sin cuadros clave: es donde espera la capa de la salida |
| Máquina de estados | `arranque`, con dos capas. La primera, el gesto: empieza en `entrada` y pasa a `espera` al terminarla (tiempo de salida de 1000 ms). La segunda, la salida: empieza en `quieto` y pasa a `salida` con la señal `lista`. Como las dos capas corren a la vez, el gesto sigue mientras todo se desvanece |
| La señal `lista` | Una propiedad de tipo señal de `ViewModel1`. La app la dispara cuando terminó de abrir |
| La curva | La de fábrica del archivo es la de la marca, 0,2, 0,8, 0,2, 1 (`--ease-ui`): todos los cuadros clave la llevan |
| «Coddvisor Talento» | Texto de Rive en Space Grotesk Medium, de 60 con −0,6 de espacio, centrado, con el origen al medio y en la línea de base (512, 724). La letra va dentro del `.riv` solo con las letras que usa: con la letra entera pesaba 156 KB |
| Los puntos de giro | Rive pone el origen de cada grupo en el centro de su dibujo: el gato gira alrededor de (43,5, 45,26) y el maletín de (70,64, 75,54), en el lienzo del ícono. `fuente.mjs` usa esos mismos puntos. Por eso el brillo de los ojos no parte en 0: parte en 2,825 y −2,625, y la mirada le suma 0,6 y 0,5 |

Después de exportar, conviene buscar en el `.riv` el nombre de cada tablero: uno
que no esté marcado como componente queda fuera sin aviso. En el plan gratis, el
`.riv` trae además un tablero `Watermark` con el logo de Rive.

## Lo que se probó con el motor de Rive

El 15-dic-2026 se corrió `coddvisor-talento-arranque.riv` con el motor de Rive
para la web (`@rive-app/canvas` 2), en una página de prueba que imita el
arranque: la imagen quieta, después Rive encima y la señal `lista` cuando «la
app está lista».

- **Lo que funciona:** el archivo carga, trae los dos tableros, la máquina
  `arranque` y la señal `lista` de `ViewModel1`. Al dispararla, la salida se
  desvanece.
- **Lo que no sirve para un arranque:** el motor muestra primero la pantalla de
  presentación de Rive, un cuadro negro con su logo, en lugar del gato. Rive lo
  dice en su documentación: en el plan gratis, cada `.riv` exportado la muestra,
  y los planes de pago no. El arranque de la app del negocio tiene el mismo
  problema.

## Cómo se anima en la app: Reanimated

**Decidido el 15-dic-2026 por quien lleva la app:** el arranque se anima con
Reanimated, siempre que la calidad no baje. El archivo de Rive queda en esta
carpeta como registro y por si la prueba de calidad falla.

Por qué alcanza Reanimated: es un segundo de giros, desplazamientos y escalas
sobre piezas que ya existen en SVG. Reanimated lo corre en el hilo de la
interfaz, sin esperar a JavaScript; la app ya lo va a usar para el movimiento de
la interfaz (`../RELEVO.md`, etapa 9). No suma el motor de Rive, no tiene
pantalla de presentación y corre en Expo Go. Rive queda para el gato ilustrado y
las escenas, donde sí hace falta.

**El movimiento es un dato.** La app lee `movimiento.json`, que sale de
`fuente.mjs`: los tiempos, las medidas, los puntos de giro, la curva y las
etapas. No escribe ningún valor a mano, y la vista previa, la app y la tira salen
de la misma fuente.

**Qué tiene que cumplir para que la calidad no baje.** Se comprueba en el
teléfono de referencia antes de publicarla. Si algo no se cumple, se vuelve a
Rive con su plan de pago:

1. **El primer cuadro es la imagen quieta,** píxel por píxel: se compara una
   captura del primer cuadro con `arranque-claro.png` y `arranque-oscuro.png`.
2. **Las mismas claves y la misma curva:** cada propiedad pasa por los valores
   de `movimiento.json` en sus tiempos, con `Easing.bezier(0.2, 0.8, 0.2, 1)`.
3. **Los mismos puntos de giro:** el gato, el maletín y los ojos giran o se
   aplastan alrededor de los puntos de `puntosDeGiro`.
4. **Sin cuadros perdidos:** el segundo corre a 60 cuadros por segundo en el
   Android de referencia, medido con el monitor de rendimiento.
5. **La salida aparte:** si la app está lista a mitad del gesto, el gesto sigue
   mientras todo se desvanece.
6. **Reducir movimiento:** queda la imagen quieta y la salida se desvanece.

## Qué falta

1. Construirla con Reanimated en la app, en su propia función, y pasar las seis
   comprobaciones de calidad de arriba en el teléfono de referencia.
2. Si alguna no pasa: volver a Rive con su plan de pago, que aprueba un
   administrador, y probar de nuevo el `.riv` sin la pantalla de presentación.
