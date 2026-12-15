# La pantalla de arranque de Coddvisor Talento

Estado: **propuesta**, del 15-dic-2026. Es lo que se ve al tocar el ícono de
Talento, mientras la app abre: el ícono de Talento (el gato con su maletín) y,
debajo, la firma del producto: «coddvisor», una línea fina y «Talento». La
persona que lleva la app eligió el movimiento «Listo para salir» entre tres
(`vista-previa.html` y `tira-de-cuadros.png`).

Es hermana del arranque de la app del negocio, que otra sesión armó en Rive el
12-dic-2026 y que todavía no está en `main` (rama
`claude/app-mobile-logo-change-4af637`, carpeta `marca/taller/arranque/`). Sigue
su sistema: el mismo lienzo, la misma curva, la misma espera, la misma salida y
la misma señal. Así las dos pantallas parecen hechas por la misma mano.

Depende de tres decisiones de la fundadora:

- **El ícono de Talento (C27).** La pantalla repite el de `../icono-talento/`.
  Si cambia, esta pantalla cambia con él.
- **El ícono de la app (C26).** El gato sale de `../icono-app/`. En la rama del
  arranque de la app del negocio ese ícono cambió («la boleta entera»): si se
  une así, este gato se rehace desde el mismo archivo.
- **La animación.** EX-17 no deja que esta pantalla se mueva sola. Necesita la
  misma excepción que pidió el arranque de la app del negocio, con las mismas
  condiciones (abajo). La imagen quieta no necesita nada.

## Por qué así

- **La firma del producto, no el logo suelto.** La marca dice que un producto
  firma con el logotipo, una línea fina y su nombre en Space Grotesk, en el color
  del texto (`marca/LEEME.md`, regla 4). Aquí el gato va en el ícono y la palabra
  «coddvisor» sale de su archivo oficial, sin tocarla. Las medidas de la línea y
  del nombre son las de la guía («La firma de un producto»).
- **Cabe en el círculo de Android.** Desde Android 12, el teléfono muestra la
  imagen dentro de un círculo de dos tercios de su ancho. Todo el dibujo cabe
  en ese círculo, con aire.
- **La baldosa va en claro también de noche,** como en el arranque de la app del
  negocio: la del ícono oscuro se pierde sobre el fondo oscuro.
- **El primer cuadro es la imagen quieta.** El teléfono muestra una imagen fija
  mientras la app abre. La animación empieza exactamente en esa imagen, y el paso
  no se nota.
- **Un solo gesto que cuenta algo.** El gato levanta su maletín: «me voy a
  trabajar». El maletín toma impulso antes de subir y, al bajar, se pasa apenas y
  se acomoda, como un objeto de verdad. Es lo que hacen los animadores para que
  un movimiento corto se sienta vivo sin ser largo.

## La animación: «Listo para salir»

Dura un segundo. Los tiempos y las medidas viven en `CAMINOS.listo`, dentro de
`fuente.mjs`, y de ahí salen la vista previa y lo que se armó en Rive. Las
medidas van en el lienzo de 100 del ícono.

| Momento | Qué pasa |
|---|---|
| 0 a 120 ms | Quieto: es la imagen del teléfono |
| 120 a 340 ms | El gato gira 2 grados y sus ojos bajan hacia el maletín |
| 220 a 300 ms | El maletín toma impulso: baja 0,8 |
| 300 a 470 ms | El maletín sube 4 y se inclina 3 grados |
| 560 a 720 ms | El maletín baja, se pasa 0,5 y gira 0,6 al otro lado |
| 560 a 700 ms | El cierre hace clic: se achica al 70 % y vuelve |
| 620 a 800 ms | Todo vuelve a su lugar; el gato vuelve a mirarla |
| 800 a 1000 ms | Parpadea: cierra en 80 ms y abre en 120 |

En Rive, cada cuadro clave cae en el cuadro más cercano a 60 por segundo
(120 ms es el cuadro 7, 117 ms). La diferencia no se ve.

Las condiciones, las mismas del arranque de la app del negocio y de la escena de
la bienvenida (EX-17):

- **Nunca demora la app.** Si la app está lista antes, la animación se corta con
  la salida, donde vaya.
- **Si la app tarda,** el gato espera quieto y parpadea cada 3,2 segundos. Nada
  más se repite.
- **La salida** desvanece todo en 200 ms.
- **Con «reducir movimiento»,** la app no carga Rive: queda la imagen quieta y,
  al terminar de abrir, se desvanece como cualquier otra.
- **Solo mueve** con posición, giro, escala y opacidad. Sin desenfoques ni
  destellos.
- **Si el archivo de Rive no carga,** la app sigue con la imagen quieta.

## Los archivos

| Archivo | Para qué |
|---|---|
| `arranque-claro.svg` y `.png`, `arranque-oscuro.svg` y `.png` | La imagen del arranque, de 1024 con fondo transparente. Es también el primer cuadro de la animación, y el SVG trae las piezas con nombre para importarlo en Rive |
| `fondos.json` | El color de fondo de la pantalla en cada modo: el fondo de la marca, de `marca/colores.css` |
| `coddvisor-talento-arranque.riv` | La animación exportada de Rive para la app: 23 KB |
| `vista-previa.html` | Los tres movimientos hechos con CSS, para comparar y revisar los tiempos sin Rive. No es la app. Lleva Space Grotesk dentro, para verse igual desde cualquier carpeta |
| `tira-de-cuadros.png` | Los tres movimientos cuadro por cuadro, de 0 a 1000 ms |
| `paleta.json` | El ancho de «Talento» para centrar la firma, y los colores de la mesa de la vista previa |
| `fuente.mjs` | Escribe todo lo anterior, menos el `.riv` y los PNG. Toma el gato de `../icono-app/fuente.mjs` y el maletín de `../icono-talento/fuente.mjs` |

Para cambiarla se corrige `fuente.mjs` y se corre, desde la raíz del repositorio:

```bash
node marca/taller/arranque-talento/fuente.mjs
```

Los PNG se sacan de los SVG con la orden de Chrome de `../RELEVO.md`, «Las
herramientas». La tira se saca de la vista previa, congelando cada animación en
su momento.

## Cómo entra a la app

Con la misma configuración del arranque de la app del negocio, cuando exista la
app de Talento (R16 empieza con «La app abre») y en su propia solicitud:

| Clave de `expo-splash-screen` | Valor |
|---|---|
| `image` | `arranque-claro.png` |
| `backgroundColor` | `claro` de `fondos.json` |
| `dark.image` | `arranque-oscuro.png` |
| `dark.backgroundColor` | `oscuro` de `fondos.json` |
| `imageWidth` | 288, el lienzo de Android 12 |

La app de Talento se construye sobre los mismos cimientos que la app del
negocio, «La app arranca», con Expo (`arquitectura/talento/rondas/r16-entrar-en-la-app/`,
15-dic-2026). La propuesta de Talento decía Capacitor (30-nov-2026); con R16,
esta tabla es la que vale. Rive necesita una versión de desarrollo de la app:
no corre en Expo Go.

## En Rive

El archivo de trabajo se llama «coddvisor-talento-arranque» y está en la cuenta
de Rive de quien lleva la app. Para cambiar la animación se abre ahí. En el plan
gratis, Rive no deja bajar una copia editable: solo exporta el `.riv`, que es el
de esta carpeta. Si se pierde la cuenta, se rearma con esta receta y el SVG.

| Pieza | Qué es |
|---|---|
| Tableros | `arranque-claro` y `arranque-oscuro`, de 1024 y fondo transparente. En el oscuro, «coddvisor» va en blanco, la línea en 8794BC y «Talento» en EEF2FF. Los dos son componentes, para que el `.riv` los traiga a los dos |
| Animaciones | `entrada`, 60 cuadros a 60 por segundo (1 s), una vez; `espera`, 3,2 s, en bucle; `salida`, 12 cuadros (200 ms), una vez |
| Máquina de estados | `arranque`: empieza en `entrada` y pasa a `espera` al terminarla (tiempo de salida de 1000 ms). Desde `entrada` y desde `espera` va a `salida` con la señal `lista`. Son dos transiciones porque Rive no dejó arrastrar una desde «Any State»: el efecto es el mismo |
| La señal `lista` | Una propiedad de tipo señal de `ViewModel1`. La app la dispara cuando terminó de abrir |
| La curva | La de fábrica del archivo es la de la marca, 0,2, 0,8, 0,2, 1 (`--ease-ui`): todos los cuadros clave la llevan |
| «Talento» | Texto de Rive en Space Grotesk Medium, de 40,84 con −0,41 de espacio, con el origen en la línea de base. La letra va dentro del `.riv` solo con las letras que usa: con la letra entera pesaba 156 KB |
| Los puntos de giro | Rive pone el origen de cada grupo en el centro de su dibujo. El SVG ya trae esos puntos, así que la vista previa gira igual que Rive. Por eso el brillo de los ojos no parte en 0: parte en 2,83 y −2,63, y la mirada le suma 0,6 y 0,5 |

Después de exportar, conviene buscar en el `.riv` el nombre de cada tablero: uno
que no esté marcado como componente queda fuera sin aviso
(`../entrada/LEEME.md` en la rama del arranque de la app del negocio). En el
plan gratis, el `.riv` trae además un tablero `Watermark` con el logo de Rive.

## Qué falta

1. Que la fundadora apruebe C27 (y C26) y la excepción de EX-17 para esta
   pantalla.
2. Probar `coddvisor-talento-arranque.riv` con el motor de Rive: que corra, que
   la señal `lista` lo corte y que no muestre la pantalla de presentación de
   Rive. El repositorio todavía no tiene el motor.
3. Medir su costo en el teléfono de referencia antes de publicarla.
