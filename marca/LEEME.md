# Marca Coddvisor

Logos, colores y guía de identidad de Coddvisor.

| Qué | Dónde |
|---|---|
| Logos en SVG (para imprenta, letreros y web) | `logo/` |
| Logos en PNG con fondo transparente | `logo/png/` |
| La foto de perfil: el ícono, con luz | `logo/coddvisor-icono.svg` y `logo/png/coddvisor-icono.png` |
| El gato solo y plano sobre un color, para un perfil o una portada donde el ícono no va: sobre ámbar, en blanco o en un solo color | `logo/whatsapp/` |
| Los íconos de la app del negocio y de la app de Talento, para iPhone y Android, en SVG y PNG | `logo/app/` |
| Imagen de vista previa al compartir un enlace | `logo/redes/` |
| Todas las versiones en una sola imagen | `logo/hoja-de-logos.png` |
| La fuente del logo: de dónde salen la cabeza del gato y todas las imágenes | `taller/logo/` |
| Colores | `colores.css` |
| Letras (Space Grotesk y Space Mono), con su licencia | `fuentes/` |
| Guía de marca y sistema de diseño: cómo habla, cómo se dibuja y cómo se ven las pantallas | `identidad-de-marca.html` |

Para ver la guía, descargue esta carpeta y abra `identidad-de-marca.html` en el navegador.

**La marca se mantiene aquí** desde el 2-dic-2026, cuando el sitio pasó a su propio
repositorio (`arquitectura/propuestas/sitio-en-su-repositorio.md`). Se corrige en esta
carpeta, con su solicitud de revisión como cualquier otro cambio:

- **Los colores** viven en `colores.css`. El sistema y la guía los leen de ahí; el sitio
  (`Coddvisor/web`) lleva una copia.
- **Las letras** mandan desde `fuentes/`. El sistema (`sistema/diseno/fuentes/`) y el sitio
  (`public/fuentes/` de `Coddvisor/web`) llevan copias fieles; una prueba del sistema compara
  la suya byte por byte.
- **La guía** (`identidad-de-marca.html`) se corrige aquí. Repite los tiempos, la curva y el
  filete de `sistema/diseno/medidas.css` para abrirse sola. Una prueba del sistema
  (`sistema/aplicaciones/oficina/pruebas/paginas.test.ts`) exige que la guía y `medidas.css`
  tengan los mismos nombres y valores, y que su tabla de tiempos no pase de 200 ms: si
  cambian allá, la prueba falla hasta que se cambien también en la guía.

Reglas de uso:

1. El gato va con la palabra «coddvisor». Solo se usa suelto en el ícono de la aplicación,
   la foto de perfil, la pestaña del navegador, dentro del sistema y en la cabecera de un
   producto en el celular, junto al nombre del producto (regla 4). (Cambio del 7-dic-2026.)
2. La palabra no se vuelve a escribir con el teclado: siempre se usa el archivo.
3. No estirar, girar, recolorear ni ponerle sombras al logo. El logotipo, el gato solo y la
   pestaña van planos y de un color. Una excepción a la vista: los íconos llevan luz. Son el
   ícono (`logo/coddvisor-icono.svg`, la foto de perfil), el ícono de inicio del iPhone
   (`logo/favicon-180.png`) y los íconos de la app del negocio y de Coddvisor Talento
   (`logo/app/`). Llevan un azul más claro que el cobalto, una luz suave y una sombra suave; los
   de las apps muestran además una boleta o un maletín. Se usan solo desde su archivo.
   Desde el 17-dic-2026 el logo lleva la misma cabeza que el ícono de la app, con las orejas de
   punta redonda: antes las tenía en punta. Se corrige en `taller/logo/`, `taller/icono-app/` y
   `taller/icono-talento/`, que escriben aquí. La guía lo muestra en «Usos incorrectos».
   (Los íconos de las apps los aprobó la fundadora el 15-dic-2026, C26 y C27 de la brújula. La
   cabeza nueva del logo y la luz del ícono, el 17-dic-2026, C29. La luz de los íconos de las
   apps la decidió ese día la persona que lleva la app, C30.)
4. Un producto de Coddvisor, como Talento, firma con el logotipo entero, una línea fina y su
   nombre en Space Grotesk, en el color del texto: nunca en ámbar, nunca dibujado con el trazo
   de «coddvisor» y nunca dentro de una píldora. Donde el logotipo y el nombre no entran sin
   achicarlo bajo su tamaño mínimo, como en la cabecera de un celular, van el gato y el nombre
   entero en texto, «Coddvisor Talento», y el pie de la página dice que el producto es parte de
   Coddvisor. Ahí el nombre es texto, no el logo: la regla 2 sigue igual. Las medidas están en la
   guía, «La firma de un producto». (Decidido por la fundadora el 7-dic-2026. Cambio del
   10-dic-2026: antes, en el celular decía solo «Talento»; cada página dice el nombre completo,
   RF-TAL-19.) Cómo se ve cada pantalla de Talento lo dice su maqueta navegable,
   `prototipos/talento/`; si choca con una regla de la marca, manda la regla. (Cambio del
   29-dic-2026, decisión de FA; `arquitectura/talento/CLAUDE.md`, «La maqueta que manda».)

Desde la versión 6 de la guía (12-dic-2026), la marca se ve con calma. La guía lo enseña
y una prueba del sistema (`paginas.test.ts`, «la guía de marca enseña la calma que pide»)
lo revisa en la guía misma:

5. Un título va en un solo color y a peso 500; el de una tarjeta de lectura, que es chico, a
   600. El color queda para lo que se toca y lo que avisa; el título se lee entero, de corrido,
   y una etiqueta de estado va junto al título, no dentro.
6. Nada brilla: sin sombras en reposo, sin vidrio esmerilado ni desenfoques, y sin degradados
   fuera de la franja de siete tonos. La sombra queda para lo que flota, como pide EX-17; en la
   guía, solo el menú «En esta página». Los radios son los de EX-17: 8, 12 y 20, y la píldora.
   Esto vale para las pantallas y las páginas. Los íconos de la regla 3 son dibujos de la marca y
   llevan su luz: son la excepción, y solo ellos.
7. Las secciones se separan con aire y alternan dos fondos planos (`--seccion` y
   `--seccion-alterna`), sin líneas. Un solo bloque de color fuerte por página
   (`--bloque-fuerte`); las maquetas y los dibujos que muestran la marca sobre su fondo no
   cuentan. Estos tres no son colores nuevos: son alias que eligen entre los papeles de
   `colores.css` (tarjeta, superficie, fondo, cobalto y hielo). Viven en la guía y el sitio los
   repite. Si el sistema los usa algún día, pasan a `colores.css` y a `paquetes/tokens`.
