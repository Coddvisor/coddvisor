# Tercera ronda de design-taste-frontend: su kit con los colores de la marca (2-dic-2026)

En la segunda ronda (`encargo-kit-completo.md`), la versión de
design-taste-frontend con su kit completo quedó primera en las cuatro
pantallas, a ciegas, por encima del estilo actual. Pero usó su propia paleta,
no la de la marca. Esta ronda responde una sola pregunta: **¿gustó la skill o
gustaron sus colores?** El fundador la aprobó el 2-dic-2026.

## Qué se hace

Se parte de `variantes/design-taste-frontend-kit/` y se cambia **solo el
color**. La entrega va en `variantes/design-taste-frontend-marca/`.

- **Los colores salen de `marca/colores.css`, cada uno en su papel:**
  - fondo `--fondo`, superficie `--superficie`, tarjetas y campos `--tarjeta`;
  - texto `--tinta`, texto suave `--texto-2` y `--texto-3`, bordes `--borde`
    y `--borde-fuerte`;
  - botón principal `--boton` con su texto `--boton-texto`;
  - botón secundario `--boton-2` con su texto `--boton-2-texto`;
  - enlaces y palabras resaltadas `--enlace` y `--resalte`;
  - estados `--correcto`, `--aviso` y `--error`, con su fondo.

  Si el kit pide un token que la marca no tiene, sale de esos mismos valores.
  Ningún color nuevo.
- **El script de marca del kit se corre igual** (`start.mjs brand`, con
  fondo, tinta y acento de la marca) y en `notas.md` se anota qué propuso y en
  qué difiere de `marca/colores.css`. En la página mandan los papeles de la
  marca, no los del script.
- **No cambia nada más:** las letras, los tamaños, el radio, el armado, los
  textos, los íconos, el movimiento y los datos quedan como en la versión del
  kit. Si un color nuevo rompe el contraste, se corrige con otro papel de la
  marca, no cambiando el diseño.
- **Después se corren los controles del kit** que se corrieron en la segunda
  ronda (`consistency.mjs` y `perf.mjs`) y se anota qué dijeron.

## Lo que no cambia de `encargo.md`

- Las cuatro pantallas, sus tamaños, sus datos y sus títulos.
- Usted, español, «S/ 1,234.50» y «02/12/26», sin «·».
- Contraste AA. Táctiles de 24 px en la web, 44 px en el teléfono y 48 px la
  acción principal. Un estado nunca depende solo del color.
- En el teléfono, solo lo que React Native puede dibujar.
- Ninguna página menciona la skill ni dice que es una prueba, salvo en los
  comentarios de licencia.

## Cómo se compara

`comparar-marca.html`, a ciegas, con tres versiones: el estilo actual, la
versión del kit con su paleta y esta. Se arma con:

```bash
node diseno/armar-comparacion.mjs --solo=actual,design-taste-frontend-kit,design-taste-frontend-marca --salida=comparar-marca.html
```

Cómo se lee:

- **Si esta gana al estilo actual,** gustó la skill: su armado, sus letras y
  sus piezas.
- **Si pierde contra el estilo actual pero la del kit con su paleta sigue
  ganando,** gustó su paleta. Eso sería un cambio de marca, que el fundador
  decide aparte.
