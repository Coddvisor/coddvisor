# El logo

Estado: **aprobado** por la fundadora el 17-dic-2026 (C29 de la brújula). El
logo lleva la misma cabeza que el ícono de la app, para que haya un solo gato.
Antes tenía las orejas en punta.

Aquí está la fuente. Los archivos que se usan están en `marca/logo/`.

| Archivo | Qué hace |
|---|---|
| `fuente.mjs` | Pone la cabeza del gato en los logotipos y en el gato solo, y escribe el ícono y la pestaña. También la cambia en las páginas que dibujan el logo sin pasar por un archivo |
| `imagenes.mjs` | Saca los PNG, las fotos de perfil, las vistas previas de enlace, los respaldos de la pestaña, la hoja de logos y los PNG de los íconos de las apps (`marca/logo/app/`) |

Para corregir el logo se cambia `fuente.mjs` y se corren los dos, en este orden,
desde la raíz del repositorio:

```bash
node marca/taller/logo/fuente.mjs
```

```bash
node marca/taller/logo/imagenes.mjs
```

El segundo necesita Chrome. Lo busca donde lo instala macOS, o en la variable
`CHROME`.

## Cómo es

- **La cabeza** es el trazo del ícono de la app (`../icono-app/fuente.mjs`):
  orejas de punta redonda, frente recta y base en curva. Si ese trazo cambia, el
  logo cambia con él.
- **Plana y de un color** en el logotipo, en el gato solo y en la pestaña, con
  los ojos huecos, como siempre.
- **Con luz** solo en dos piezas que se muestran como ícono: el ícono
  (`coddvisor-icono.svg`, la foto de perfil) y el ícono de inicio del iPhone
  (`favicon-180.png`). Ahí los ojos van hundidos y sin punto blanco. La cara con
  luz se dibuja en `../icono-app/fuente.mjs`, con las reglas de luz del gato
  (`../gato/LEEME.md`); `fuente.mjs` la pone sola y al centro.
- **Las letras de «coddvisor» no cambian.**

## Dónde va la cabeza

Cada archivo conserva su tamaño, su color y su lugar.

- **En el logotipo horizontal,** la cabeza se apoya en la línea de las letras y
  su frente llega al alto de las minúsculas, como antes. Conserva su borde
  izquierdo.
- **En el vertical,** lo mismo, con la cabeza al centro.
- **Sola,** ocupa el ancho de la cabeza anterior y va al centro de donde estaba.
  Como es algo más ancha que alta, queda un poco más baja.
- **En la pestaña** está dibujada a mano sobre una cuadrícula de 16, para que a
  ese tamaño los bordes salgan nítidos. Los ojos son los huecos de 4 puntos de
  antes.

## Dónde se cambió y dónde falta

Los productos piden el logo por su archivo de `marca/logo/`: el sistema, la
comunidad, Talento y las maquetas lo tomaron solos.

Se cambió, con `fuente.mjs`, en las páginas que lo dibujan sin archivo: la guía
de marca y la maqueta de la comunidad (`docs/propuestas-comunidad/`). Las hojas
del taller lo toman de aquí (`../generar.mjs`).

Se cambió también, en su propia solicitud, en los dos gatos animados, que
dibujan la cabeza a mano: el de la entrada
(`paquetes/ui-web/src/EscenaDeEntrada.tsx` y su maqueta,
`prototipos/entrar/gato.js`) y el de la página de error de Talento
(`prototipos/talento/gato-error.js`).

- **El de la entrada** la pone donde va en el gato solo (`SOLA`), con los ojos
  de los íconos de las apps. Dos pruebas la comparan con `coddvisor-isotipo.svg`
  y con el ícono de la app: si el logo o el ícono vuelven a cambiar, avisan.
- **El de la página de error** camina de perfil, y de perfil la cabeza no puede
  ir de frente: lleva una cabeza en tres cuartos, dibujada a partir de esta (la
  misma caja, las dos orejas, la frente plana y los ojos de los íconos). Es otro
  trazo; cómo se armó está en `../gato/LEEME.md`, «El gato de perfil».

**Al unirse este cambio,** las páginas del sistema y de la comunidad muestran el
logo nuevo, porque se publican con `marca/`. Conviene que el sitio cambie a la
vez, para que no se vean dos gatos.

Falta:

- **El sitio** (`Coddvisor/web`), que lleva su copia de `marca/logo/`.
- **El Modelo Canvas** (`docs/modelo-canvas/`). Su página es la copia de un
  documento publicado: primero se vuelve a publicar con el logo nuevo y después
  se trae aquí, como dice su `LEEME.md`.
- **El gato de la página de error del sitio** (`Coddvisor/web`), que es el
  mismo dibujo que el de Talento y sigue con la cabeza anterior.
- **Probarlo con personas.** No se hizo.

Se dejaron como están, porque son registro: los bocetos del gato
(`../gato/bocetos.svg`), la otra propuesta de ícono
(`prototipos/entrar/propuesta-icono/`), la página de la prueba del ícono
(`prototipos/prueba-icono/`) y las variantes de `bench/`.
