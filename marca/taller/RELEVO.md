# Relevo: la parte visual de la app del teléfono

Estado al 17-dic-2026; lo del gato ilustrado, al 23-dic-2026. Es para quien sigue este trabajo desde otra sesión u otra
cuenta, sin haber visto la conversación en que se hizo. Si algo de aquí ya no
calza con el repositorio, manda el repositorio, y esta página se corrige.

## Lo que hay que leer, en orden

1. `CLAUDE.md`, en la raíz.
2. La brújula, `arquitectura/brujula/`: las secciones 1, 7, 10 y 20, y los
   cambios C24 a C31 de la 21.
3. `LEEME.md`, `iconos.md` e `icono-app/LEEME.md`, en esta carpeta.
4. `prototipos/entrar/LEEME.md`: la entrada ya tiene su gato y su propia propuesta
   de ícono.
5. `arquitectura/propuestas/la-app-del-telefono.md` y las tres funciones de la
   app en `arquitectura/funciones/` (`2026-12-11-la-app-arranca`,
   `2026-12-11-tema-y-componentes-de-la-app` y
   `2026-12-11-sincronizacion-en-la-app`).

## Quién hace qué

Una persona lleva la app y su parte visual. No se contrata diseñador por ahora
(C25). Lo que mejor ha funcionado:

- explicar sin jerga y mostrar opciones que se puedan comparar a la vista;
- recomendar una y decir qué se paga con ella;
- mirar siempre el dibujo en chico, no solo en grande.

Los íconos los propone Claude, y esa persona los corrige y aprueba. El gato
ilustrado y las escenas los dibuja ella: Claude hace bocetos para elegir y
calcar, nunca la pieza final (brújula, 10.8). Lo que toca la identidad lo aprueba
la fundadora.

## Cómo está cada pieza

| Pieza | Dónde | Estado |
|---|---|---|
| Los 20 íconos de la barra y los 20 accesos del inicio | `iconos/`, con sus reglas en `iconos.md` | Dibujados. Ninguna pantalla los usa. Falta la prueba del vistazo y las otras cuatro de `iconos.md`, que la fundadora apruebe los tonos de los accesos, y C24 |
| El logo | `marca/logo/`; su fuente, en `logo/` | Desde el 17-dic-2026 lleva la cara del ícono de la app (C29): plana en los logotipos, en el gato solo y en la pestaña; con luz en el ícono y en el ícono de inicio del iPhone. Falta cambiarlo en el sitio (`Coddvisor/web`). Los dos gatos animados, el de la entrada y el de la página de error de Talento, ya la llevan |
| El ícono de la app | `marca/logo/app/coddvisor-app-…`; su fuente, en `icono-app/` | La versión plana se probó con diez personas y la aprobó la fundadora el 15-dic-2026 (C26). En `marca/logo/app/` desde el 17-dic-2026, con la guía de marca corregida. Falta ponerlo en la app. Desde el 17-dic-2026 lleva la luz del gato, con su filo (C30) |
| El ícono de Talento | `marca/logo/app/coddvisor-talento-app-…`; su fuente, en `icono-talento/` | El mismo gato con un maletín celeste en lugar de la boleta. Aprobado por la fundadora el 15-dic-2026 (C27), sin esperar la prueba con personas, que queda para cuando se pueda. En `marca/logo/app/` desde el 17-dic-2026. Falta ponerlo en la app. Desde el 17-dic-2026 lleva la luz del gato, con su filo (C30) |
| La pantalla de arranque de Talento | `arranque-talento/` | El ícono de Talento con «Coddvisor Talento» en texto y el gato que levanta el maletín. Aprobada por la fundadora el 15-dic-2026, con la tercera excepción de EX-17 (C28). Se anima con Reanimated leyendo `movimiento.json`, siempre que pase las seis comprobaciones de su LEEME. Falta construirla en la app. Dibuja el ícono plano con sus propias piezas: desde C30 el ícono lleva luz y el arranque no; falta decidir si la lleva |
| El gato ilustrado | `gato/`, con `bocetos.svg`, `mascota.svg` y `caras.svg` | Tres caminos con seis expresiones y un cuarto, el gato del ícono, entero, con su pose principal, sus reglas de luz y, desde el 22-dic-2026, sus seis caras: atento, contento, pensando, preocupado, dormido y celebrando (`gato/LEEME.md`, «Las caras»). Quien lleva el diseño de la app aprobó las seis, una por una, ese día; celebrando, en su segunda versión. Son guía para calcar (C25). El 23-dic-2026 esa persona eligió el cuarto camino, el gato del ícono, como el gato ilustrado (C31), y la fundadora lo confirmó ese mismo día (la solicitud le mostraba el gato entero y las seis caras). Los otros tres quedan como registro |
| Las personas y las escenas de la vitrina | Los marcos vacíos de `06-vitrina.svg` | Sin empezar |
| Las animaciones | No existe nada | Sin empezar. El gato ya está elegido (C31); esperan a la hoja de modelo, al dibujo a mano y a la app |
| La prueba con personas | `prototipos/prueba-icono/` | Armada para la ronda 3: el ícono con boleta contra el oficial. El 17-dic-2026 cambiaron los dos: el oficial (C29) y el de la boleta, que ahora lleva luz (C30). La página guardada lleva dentro los dibujos de antes: antes de correrla hay que decidir qué se compara y volver a armarla |
| La app | `aplicaciones/movil` no existe | «La app arranca» tiene plan y tareas aprobados, sin ninguna marcada. «Tema y componentes» y «Sincronización» tienen solo su especificación: les faltan `/planear` y `/tareas`. Los íconos entran con «Tema y componentes» |

## Lo primero que puede hacer usted

Sin esperar a nadie:

- preparar la guía de la hoja de modelo del gato del ícono, con sus cuatro
  vistas para calcar, sobre `04-hoja-de-modelo.svg` (el paso 4 de abajo). El
  dibujo final, a mano, es de quien lleva la app (C25);
- si lo que toca es código, empezar por la tarea T1 de «La app arranca». Antes,
  `git fetch` y `gh pr list`: puede que otra sesión ya la tenga.

## Qué sigue, en orden

1. **El gato ilustrado ya está elegido: el del ícono (C31).** Lo eligió quien
   lleva la app el 23-dic-2026 y la fundadora lo confirmó ese mismo día. Lleva
   la misma cara que el logo y que los íconos de las apps, y ya tiene sus seis
   caras (`gato/caras.svg`). Hasta
   el 22-dic-2026 esta página recomendaba el B, «El de la tienda», porque su
   boca hace que las caras se entiendan; lo que se paga por no tenerla está en
   C31. El B lleva la cabeza que el logo tenía antes del 17-dic-2026: por eso
   queda como registro. No se armó una hoja con las caras de los dos lado a
   lado. Al revisar la entrada, la fundadora ya había preferido el gato del
   logo a uno de cara redonda y con boca (`prototipos/entrar/LEEME.md`).
2. **Los íconos en la app (C24).** Primero, la prueba del vistazo con cinco adultos
   (4 de 5 aciertan) y las otras cuatro de `iconos.md`, y la aprobación de los tonos
   de los accesos. Después, cambia la skill `design-taste-frontend`, y las
   sesiones no editan `.claude/skills/`: lo hace una persona administradora. Los
   tonos de `iconos/paleta.json` pasan a `paquetes/tokens` como paleta de
   ilustración, y el juego entra entero, nunca mezclado con Lucide.
3. **El ícono en la app.** Ver abajo.
4. **La hoja de modelo del gato del ícono,** sobre `04-hoja-de-modelo.svg`. Sus
   expresiones tienen guía para calcar en `gato/caras.svg`: falta dibujarlas a
   mano (C25), sobre `05-hoja-de-expresiones.svg`. Después, el gato con la
   boleta y con el maletín, probar con personas si se reconoce como el gato del
   ícono, y animarlo.

Cada función nueva de la app pasa por las siete fases del `CLAUDE.md`. El código
espera a que su plan esté en `main`.

**Rive en el plan gratis y las pantallas de arranque.** Cada `.riv` exportado en
el plan gratis muestra la pantalla de presentación de Rive (un cuadro negro con
su logo) antes de su contenido. Se vio el 15-dic-2026 con el arranque de Talento
(`arranque-talento/LEEME.md`), y vale igual para el arranque de la app del
negocio. Para los arranques se decidió Reanimated, con el movimiento como dato.

## Cómo entra el ícono a la app

El plan de «La app arranca» no habla del ícono. Son dos solicitudes: la
primera, que pasó los archivos a `marca/logo/app/` y corrigió la guía de marca, ya
se hizo (17-dic-2026); la segunda los pone en la configuración de
`aplicaciones/movil` cuando exista (la tarea T25). Los archivos ya tienen el
tamaño y los recortes que piden Expo y Android (revisado en su documentación el
12-dic-2026). Todos están en `marca/logo/app/`; los de Talento llevan
`coddvisor-talento-app-` en vez de `coddvisor-app-`:

| Clave de la configuración de Expo | Archivo de `marca/logo/app/` |
|---|---|
| `icon` | `coddvisor-app-iphone-claro.png` |
| `ios.icon.light`, `ios.icon.dark`, `ios.icon.tinted` | `coddvisor-app-iphone-claro.png`, `coddvisor-app-iphone-oscuro.png`, `coddvisor-app-iphone-tenido.png` |
| `android.adaptiveIcon.foregroundImage` | `coddvisor-app-android-delante.png` |
| `android.adaptiveIcon.backgroundImage` | `coddvisor-app-android-fondo.png` |
| `android.adaptiveIcon.monochromeImage` | `coddvisor-app-android-un-color.png` |

Falta la imagen de la pantalla de arranque. No se diseñó.

## Lo que ya se probó y se descartó

Para no repetirlo:

- **Íconos de línea comunes:** parecían de cualquier app.
- **Íconos con volumen, degradados fuertes y sombra:** recargados. Se pidió algo
  sutil y conocido para una dueña de 50 años.
- **Ícono de la app plano:** correcto, pero frío.
- **Ícono de la app tierno**, con boca, nariz, orejas rosadas y brillo grande en
  los ojos: infantil para cuidar la plata.
- **Ícono de la app sin pista de negocio:** 2 de 5 lo tomaron por un juego. Está en
  `icono-app/ronda-1-sin-boleta.svg`.
- **Gráfico de barras, cuaderno abierto y boleta bajo los ojos**, como pista de
  negocio: ensuciaba la cara, parecía una app de lectura y parecía una
  mascarilla.

## Lo que aprendimos de quien la va a usar

Una vendedora de ropa de más de 50 años dijo que encuentra sus
apps por el color y por un símbolo que tenga que ver con el nombre. También dijo
que le da confianza una app sencilla, que hable claro de los números de su
negocio. Es una sola persona: es una pista, no una regla. El gato todavía no
explica el nombre «Coddvisor», y por eso conviene que los dos salgan siempre
juntos dentro de la app.

## Las herramientas

- **Sacar un PNG de un SVG**, con Chrome y sin abrir ventana. Se le pasan estas
  opciones, en una sola línea: `--headless=new --hide-scrollbars
  --default-background-color=00000000 --window-size=1024,1024
  --force-device-scale-factor=1 --screenshot=<salida.png> file://<ruta.svg>`.
- **Figma:** el archivo «Taller Coddvisor» lo tiene la persona que lleva la app, con
  estas hojas y el proceso del ícono. Nada de lo que hace falta para seguir está
  solo ahí. La pared del proyecto cierra las
  herramientas del conector de Figma que escriben. Las hojas se arrastran desde
  esta carpeta, como dice `LEEME.md`.
- **Rive** para animar y **Krita** para bocetar a mano. Para llevar Rive a la app hace falta una versión de desarrollo: no
  corre en Expo Go. Su plan de pago lo aprueba un administrador.

## La ruta de aprendizaje

Son diez etapas:

1. Preparar el taller. Hecho.
2. Forma, silueta y color.
3. Figma a fondo.
4. Íconos propios. Dibujados; falta llevarlos a la app.
5. Personajes: primero el gato, después tres personas del Perú. **Aquí estamos.**
6. Las 8 a 12 escenas de la vitrina, en vector y sin texto dentro.
7. Principios de animación.
8. Animar el gato en Rive, con tres estados: esperando, celebrando y sin internet.
9. El movimiento de la interfaz, con Reanimated: 200 ms o menos.
10. Llevar cada pieza al sistema, por las fases de siempre.

**Lo que las reglas dejan animar hoy.** EX-17 limita a 200 ms lo que se mueve en las
pantallas del sistema, con una excepción para las de entrada. C17, la celebración de
un hito, ya está decidida, pero falta la solicitud que cambia EX-17. El gato
«esperando» y el de «sin internet» no tienen excepción: o van quietos, o necesitan su
propia decisión.
