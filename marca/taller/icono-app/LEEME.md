# El ícono de la app

Estado: **aprobado** por la fundadora el 15-dic-2026 (C26 de la brújula). Es el
ícono de la app; la otra propuesta, la de la entrada, queda como registro.

**Desde el 17-dic-2026 lleva la luz del gato** (C30). Lo decidió la persona que
lleva la app, después de la exploración de `../exploracion-luz/`. El dibujo, la
boleta y su filo son los mismos: se suman una luz y una sombra suaves en la
cabeza, algo de fondo en los ojos, la sombra de la cabeza sobre el azul y la del
papel hacia abajo. Las reglas son las del gato entero (`../gato/LEEME.md`). La
prueba con diez personas, más abajo, se hizo con la versión plana.

**Los archivos ya están en `marca/logo/app/`**, con el nombre `coddvisor-app-…`
(desde el 17-dic-2026). Aquí quedan su fuente, sus tonos y la versión que no pasó
la ronda 1. La guía de marca lo muestra como una excepción a la vista
(`marca/identidad-de-marca.html`, «Usos incorrectos», y `marca/LEEME.md`, regla
3). Desde el 17-dic-2026 el logo, la foto de perfil y la pestaña llevan esta
misma cabeza (C29; `../logo/`).

Nació inspirado en la cabeza que el logo tenía entonces, **redibujada**: las orejas son de punta
redonda, los ojos van llenos y con un punto de luz, y el ámbar lleva una luz suave
del mismo tono. El gato muestra una boleta, para que se entienda que la app es de
un negocio. No lleva boca, nariz ni bigotes. La otra propuesta
(`prototipos/entrar/propuesta-icono/icono-app.svg`) sí usa el trazado exacto del
logo.

## Para quién y qué debe decir

- **Para quién:** quien atiende un negocio chico, a veces en la calle y a pleno
  sol, y busca la app de un vistazo.
- **Qué siente:** tranquilidad, porque alguien de confianza cuida su negocio.
  Nunca debe parecer de un banco, del Estado ni un juego para niños.
- **Qué recuerda:** «Es la app del gato que cuida mi negocio».

## Los archivos

Los seis dibujos están en `marca/logo/app/`, cada uno con el nombre
`coddvisor-app-` delante (por ejemplo, `coddvisor-app-iphone-claro.png`):

| Archivo | Para qué | Cómo es |
|---|---|---|
| `iphone-claro`, `iphone-oscuro`, `iphone-tenido` | El ícono del iPhone y sus dos variantes | Cuadrado entero de 1024, sin esquinas redondas ni transparencia: el recorte lo hace el teléfono |
| `android-delante`, `android-fondo` | Las dos capas del ícono de Android | Lienzo de 108 exportado a 1024. La cara va dentro del círculo seguro de 66; la boleta sale por abajo a propósito |
| `android-un-color` | El ícono cuando la persona pide íconos del color de su fondo de pantalla | Una sola tinta; los ojos y los renglones son huecos. No lleva luz |

En esta carpeta quedan:

| Archivo | Para qué | Cómo es |
|---|---|---|
| `ronda-1-sin-boleta.svg` | La versión que no pasó la ronda 1 | Solo como registro |
| `paleta.json` | Los tonos que la marca todavía no tiene, y los grises de la luz en el ícono teñido | Los demás salen de `marca/colores.css`; la luz, de `../gato/paleta.json` |
| `fuente.mjs` | El dibujo | Escribe los seis SVG en `marca/logo/app/` |

Cada dibujo está en SVG y en PNG. Para cambiarlo se corrige `fuente.mjs` o
`paleta.json` y se corre, desde la raíz del repositorio:

```bash
node marca/taller/icono-app/fuente.mjs
```

Los PNG se sacan de los SVG con `node marca/taller/logo/imagenes.mjs`, que los
guarda junto a ellos, en `marca/logo/app/`. Saca los cinco que llevan luz. El de
un solo color no cambió: si cambia, su PNG se saca con la orden de Chrome de
`../RELEVO.md`, «Las herramientas». Como el ícono ya está aprobado, un
cambio del dibujo cambia la marca: lo aprueba la fundadora.

`fuente.mjs` conserva la versión plana, con el nombre `iphonePlano`, para las
hojas que la comparan con la de hoy. Ningún archivo de `marca/logo/` sale de
ella.

## Qué dijeron las personas

Dos rondas el 12-dic-2026, con cinco personas cada una. Son pocas: sirven para
ver los problemas grandes, no para sacar porcentajes. Las metas se fijaron antes
de cada ronda.

| Pregunta | Ronda 1, sin boleta | Ronda 2, con boleta | Meta de la ronda 2 |
|---|---|---|---|
| Ven un gato | 5 de 5 | 5 de 5 | 4 o más. Cumple |
| Piensan en plata, ventas o negocio | 1 de 5 | 4 de 5 | 3 o más. Cumple |
| Creen que es un juego o algo para niños | 2 de 5 | 0 de 5 | 1 o menos. Cumple |
| Sienten tranquilidad o confianza | 3 de 5 | 3 de 5 | Sin meta |
| Sienten desconfianza | 0 de 5 | 0 de 5 | Sin meta |
| Prefieren el ícono que se probaba | 5 de 5, contra el oficial | 3 de 5, contra el de la ronda 1; a 2 les da lo mismo | Sin meta |
| Segundos en encontrarlo, valor del medio | 1.5, contra 2.1 del oficial | 0.9, contra 0.8 del de la ronda 1 | No tardar más. No cumple por 0.1 |

**El tiempo de la ronda 2 es un empate.** Cada persona buscó los dos íconos, uno
después del otro, y el segundo se encuentra más rápido porque ya conoce la
pantalla. Tres buscaron primero el de la boleta. Con cinco personas, una décima
no dice nada. Queda escrito porque la meta decía «no tardar más».

**Lo que no se sabe:**

- Para qué creen las personas que sirve el ícono oficial. No se preguntó, así
  que no se puede decir que este explique mejor el negocio que aquel.
- Cuánto tarda en encontrarse este contra el oficial: nadie buscó los dos.
- Si las diez personas tenían un negocio. Falta anotarlo.
- Cómo se ve en el teléfono de referencia, a pleno sol. Se miró solo una
  simulación.

El que se probaba se vio primero y en grande, y eso lo ayuda un poco en la
pregunta de cuál prefieren.

## Qué falta

1. Ponerlo en la configuración de `aplicaciones/movil` cuando exista.
2. Verlo en un iPhone y en el Android de referencia.
3. La pregunta (3) de C26, el gato de la entrada, se respondió el 17-dic-2026,
   al cambiar el logo (C29): conserva su escena y toma la cabeza nueva y los
   ojos de este ícono, con su punto blanco. La (2),
   el ícono de inicio de la web en el iPhone (`favicon-180.png`), se respondió
   con C29: lleva la cara con luz, sin boleta.

Hecho el 17-dic-2026: el paso a `marca/logo/app/` y la guía de marca corregida.
