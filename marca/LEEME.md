# Marca Coddvisor

Logos, colores y guía de identidad de Coddvisor.

| Qué | Dónde |
|---|---|
| Logos en SVG (para imprenta, letreros y web) | `logo/` |
| Logos en PNG con fondo transparente | `logo/png/` |
| El gato solo, para foto de perfil | `logo/whatsapp/` |
| Imagen de vista previa al compartir un enlace | `logo/redes/` |
| Todas las versiones en una sola imagen | `logo/hoja-de-logos.png` |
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

Cuatro reglas de uso:

1. El gato va con la palabra «coddvisor». Solo se usa suelto en el ícono de la aplicación,
   la foto de perfil, la pestaña del navegador, dentro del sistema y en la cabecera de un
   producto en el celular, junto al nombre del producto (regla 4). (Cambio del 7-dic-2026.)
2. La palabra no se vuelve a escribir con el teclado: siempre se usa el archivo.
3. No estirar, girar, recolorear ni ponerle sombras al logo.
4. Un producto de Coddvisor, como Talento, firma con el logotipo entero, una línea fina y su
   nombre en Space Grotesk, en el color del texto: nunca en ámbar, nunca dibujado con el trazo
   de «coddvisor» y nunca dentro de una píldora. Donde el logotipo y el nombre no entran sin
   achicarlo bajo su tamaño mínimo, como en la cabecera de un celular, van el gato y el nombre
   entero en texto, «Coddvisor Talento», y el pie de la página dice que el producto es parte de
   Coddvisor. Ahí el nombre es texto, no el logo: la regla 2 sigue igual. Las medidas están en la
   guía, «La firma de un producto». (Decidido por la fundadora el 7-dic-2026. Cambio del
   10-dic-2026: antes, en el celular decía solo «Talento»; cada página dice el nombre completo,
   RF-TAL-19.)
