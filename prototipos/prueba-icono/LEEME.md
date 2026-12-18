# Prueba del ícono con personas

Una página para pasar, en persona y desde un teléfono, la prueba del ícono de la
app a cinco personas. Cada una:

1. mira el ícono y dice qué ve, para qué cree que sirve y qué le hace sentir;
2. lo busca entre otras 19 apps inventadas, y después busca otro ícono con el que
   se compara; la página mide el tiempo;
3. elige cuál le da más tranquilidad.

Los resultados se guardan solo en ese teléfono, sin nombres, y se copian con un
botón. Las rondas 1 y 2 ya se hicieron, y lo que dijeron está en
`marca/taller/icono-app/LEEME.md`. Hoy está armada para la **ronda 3**: el ícono con
boleta contra el oficial.

**Antes de correrla, hay que volver a armarla.** El 17-dic-2026 cambiaron los
dos dibujos que compara: el oficial tomó la cara del ícono de la app (C29) y el
ícono con boleta lleva luz (C30). `index.html` todavía lleva dentro los de
antes. Primero se decide qué se compara; después se corrige `ronda.json` y se
arma de nuevo.

## Cómo se usa

Se abre `index.html`. No necesita internet ni servidor: por eso lleva dentro las
imágenes y los colores de la marca, en vez de leerlos de `marca/colores.css`. Es
una maqueta, no una pantalla del sistema. Para pasarla en un
teléfono hay que servir la carpeta en la red local o publicarla en una página
privada.

Para otra ronda, o si cambió el dibujo, se corrige `ronda.json` (el número, los dos
íconos con su nombre, las metas y lo que dio la ronda anterior) y se vuelve a armar,
desde la raíz del repositorio:

```bash
node prototipos/prueba-icono/armar.mjs
```

Cada ronda guarda sus resultados aparte, por su número.

## Para que sirva

- Las metas se escriben antes de la ronda y no se mueven después.
- Cada ronda es con personas nuevas, de preferencia con un negocio.
- No se les dice que es un gato ni para qué sirve la app.
- El que se prueba se ve primero y en grande: eso lo ayuda en la última pregunta.
- El orden en que se buscan los dos se alterna, porque el segundo siempre se
  encuentra más rápido.

Esta prueba no pregunta para qué cree la gente que sirve el ícono oficial, porque
solo se pregunta por el que se ve primero. Para saberlo hace falta una ronda que
muestre primero el oficial: en `ronda.json` se intercambian los dos.
