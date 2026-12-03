# Ronda de letras: Geist o las de la marca (D10, 2-dic-2026)

Pedido del fundador, textual: «Sí, ármala», a la pregunta «¿Armo la ronda a
ciegas de las letras para decidir D10?».

En la tercera ronda (`encargo-kit-marca.md`) ganó `design-taste-frontend` con
los colores de la marca, pero con sus propias letras: Geist. La marca usa Space
Grotesk «para todo: títulos, párrafos, botones y pantallas del sistema» y Space
Mono para rótulos cortos, códigos y comprobantes (`marca/identidad-de-marca.html`,
sección 5). D10 pregunta cuáles van en las pantallas del sistema. Esta ronda
responde eso y nada más.

## Las tres versiones

| Carpeta en `variantes/` | Títulos y cifras grandes | Texto, botones y campos | Códigos y comprobantes |
|---|---|---|---|
| `design-taste-frontend-marca` (la que ganó, sin cambios) | Geist | Geist | Geist Mono |
| `design-taste-frontend-letras-marca` | Space Grotesk | Space Grotesk | Space Mono |
| `design-taste-frontend-letras-mezcla` | Space Grotesk | Geist | Geist Mono |

La mezcla es una tercera salida, agregada al armar la ronda: la marca en lo que
se ve de lejos y Geist en lo que se lee de cerca.

## Qué cambia y qué no

- **Cambian solo cuatro cosas:** el enlace de Google Fonts, las tres variables
  de letra (`--font-display`, `--font-text` y `--font-mono`) y el espaciado de
  los títulos (`--display-tracking`).
- **El espaciado de los títulos va con cada letra.** El de Geist (-0.035em) está
  ajustado para Geist. Con Space Grotesk se usa -0.02em, el que la guía de marca
  da a sus títulos. Así ninguna juega con el ajuste de la otra.
- **No cambia nada más:** tamaños, pesos (400 y 500), colores, armado, textos,
  íconos, movimiento y datos quedan como en la versión que ganó.
- **Las dos versiones nuevas no se escriben a mano.** Las arma
  `armar-letras.mjs` desde la que ganó, y falla si el cambio no es exactamente
  ese.

## Lo que no cambia de `encargo.md`

Las cuatro pantallas, sus tamaños, sus datos y sus títulos; usted, español,
«S/ 1,234.50» y «02/12/26», sin «·»; contraste AA; y ninguna página menciona la
skill ni dice que es una prueba, salvo en los comentarios.

## Cómo se compara

Desde `bench/`:

```bash
node diseno/armar-letras.mjs
```

```bash
node diseno/medir.mjs --rep=3 --solo=design-taste-frontend-marca,design-taste-frontend-letras-marca,design-taste-frontend-letras-mezcla --salida=medicion-letras.json
```

```bash
node diseno/armar-comparacion.mjs --solo=design-taste-frontend-marca,design-taste-frontend-letras-marca,design-taste-frontend-letras-mezcla --salida=comparar-letras.html --medicion=medicion-letras.json --aviso=letras
```

`comparar-letras.html` se abre con el servidor del bench, como las otras.

## Cómo se lee

- **Si gana la de la marca,** D10 se cierra con Space Grotesk y Space Mono, sin
  tocar la guía de marca.
- **Si gana Geist o la mezcla,** las pantallas del sistema usarían otra letra
  que el sitio y el logo. La guía dice Space Grotesk «para todo», así que sería
  un cambio de la guía, que el fundador decide aparte. La marca se mantiene en
  otro lugar y se copia a `marca/` (`marca/LEEME.md`).
- **No es del todo a ciegas:** el fundador ya vio la versión con Geist en la
  tercera ronda. Las letras se sortean igual, pero puede reconocerla.
