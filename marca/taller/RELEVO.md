# Relevo: la parte visual de la app del teléfono

Estado al 12-dic-2026. Es para quien sigue este trabajo desde otra sesión u otra
cuenta, sin haber visto la conversación en que se hizo. Si algo de aquí ya no
calza con el repositorio, manda el repositorio, y esta página se corrige.

## Lo que hay que leer, en orden

1. `CLAUDE.md`, en la raíz.
2. La brújula, `arquitectura/brujula/`: las secciones 1, 7, 10 y 20, y los
   cambios C24, C25 y C26 de la 21.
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
| El ícono de la app | `icono-app/` | Elegido y probado con diez personas. Falta que lo apruebe la fundadora (C26) |
| El ícono de Talento | `icono-talento/` | El mismo gato con un maletín celeste en lugar de la boleta, elegido el 15-dic-2026 entre cuatro caminos. A 48 puntos se parece al de la app: falta probarlo con personas junto a él y que lo apruebe la fundadora (C27, junto con C26) |
| La pantalla de arranque de Talento | `arranque-talento/` | El ícono de Talento con «Coddvisor Talento» en texto y el movimiento «Listo para salir», elegido el 15-dic-2026 entre tres. Armada en Rive (`coddvisor-talento-arranque.riv`, 21 KB), con la salida en su propia capa. Con el motor de Rive, el plan gratis muestra la pantalla de presentación de Rive en lugar del gato. Decidido el 15-dic-2026: se anima con Reanimated, leyendo `movimiento.json`, siempre que pase las seis comprobaciones de calidad de su LEEME. Falta construirla en la app, la excepción de EX-17 y que la fundadora apruebe C27 |
| El gato ilustrado | `gato/`, con `bocetos.svg` | Tres caminos con seis expresiones. **Nadie eligió todavía** |
| Las personas y las escenas de la vitrina | Los marcos vacíos de `06-vitrina.svg` | Sin empezar |
| Las animaciones | No existe nada | Sin empezar. Esperan al gato elegido y a la app |
| La prueba con personas | `prototipos/prueba-icono/` | Armada para la ronda 3: el ícono con boleta contra el oficial |
| La app | `aplicaciones/movil` no existe | «La app arranca» tiene plan y tareas aprobados, sin ninguna marcada. «Tema y componentes» y «Sincronización» tienen solo su especificación: les faltan `/planear` y `/tareas`. Los íconos entran con «Tema y componentes» |

## Lo primero que puede hacer usted

Sin esperar a nadie:

- abrir `gato/bocetos.svg` con la persona que lleva la app y pedirle que elija;
- preparar para la fundadora una hoja con las dos propuestas de ícono y el
  oficial, en grande y a 48 px, con las preguntas de C26;
- si lo que toca es código, empezar por la tarea T1 de «La app arranca». Antes,
  `git fetch` y `gh pr list`: puede que otra sesión ya la tenga.

## Qué sigue, en orden

1. **Aprobar el ícono de la app (C26).** Hay dos propuestas y queda una: la de
   `icono-app/` y la de `prototipos/entrar/propuesta-icono/icono-app.svg`. C26 dice
   qué más hay que decidir con ella.
2. **Elegir el gato ilustrado.** La recomendación es el B, «El de la tienda»:
   tiene la cabeza del logo, y la boca hace que sus seis caras se entiendan. El A,
   que es el mismo gato sin detalles, sirve para menos de 48 px. El B tiene boca y
   hocico, y el ícono de la app no: son dos usos distintos, y conviene decidir a
   la vez cuánto se parecen. Al revisar la entrada, la fundadora prefirió el gato
   del logo a uno de cara redonda y con boca (`prototipos/entrar/LEEME.md`). Las
   manchas pueden salir de una foto de Aventurero, el gato de la oficina. La foto no
   está en el repositorio: se pide a la fundadora.
3. **Los íconos en la app (C24).** Primero, la prueba del vistazo con cinco adultos
   (4 de 5 aciertan) y las otras cuatro de `iconos.md`, y la aprobación de los tonos
   de los accesos. Después, cambia la skill `design-taste-frontend`, y las
   sesiones no editan `.claude/skills/`: lo hace una persona administradora. Los
   tonos de `iconos/paleta.json` pasan a `paquetes/tokens` como paleta de
   ilustración, y el juego entra entero, nunca mezclado con Lucide.
4. **El ícono en la app.** Ver abajo.
5. **La hoja de modelo y las expresiones** del gato elegido, sobre
   `04-hoja-de-modelo.svg` y `05-hoja-de-expresiones.svg`. Después, animarlo.

Cada función nueva de la app pasa por las siete fases del `CLAUDE.md`. El código
espera a que su plan esté en `main`.

**Rive en el plan gratis y las pantallas de arranque.** Cada `.riv` exportado en
el plan gratis muestra la pantalla de presentación de Rive (un cuadro negro con
su logo) antes de su contenido. Se vio el 15-dic-2026 con el arranque de Talento
(`arranque-talento/LEEME.md`), y vale igual para el arranque de la app del
negocio. Para los arranques se decidió Reanimated, con el movimiento como dato.

## Cómo entra el ícono a la app

El plan de «La app arranca» no habla del ícono. Son dos solicitudes:
primero, aprobado C26, los archivos pasan a `marca/logo/` y se corrige la guía de
marca; después, cuando exista `aplicaciones/movil` (la tarea T25), se ponen en su
configuración. Los archivos
ya tienen el tamaño y los recortes que piden Expo y Android (revisado en su
documentación el 12-dic-2026):

| Clave de la configuración de Expo | Archivo de `icono-app/` |
|---|---|
| `icon` | `iphone-claro.png` |
| `ios.icon.light`, `ios.icon.dark`, `ios.icon.tinted` | `iphone-claro.png`, `iphone-oscuro.png`, `iphone-tenido.png` |
| `android.adaptiveIcon.foregroundImage` | `android-delante.png` |
| `android.adaptiveIcon.backgroundImage` | `android-fondo.png` |
| `android.adaptiveIcon.monochromeImage` | `android-un-color.png` |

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
