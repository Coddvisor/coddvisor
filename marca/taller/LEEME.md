# Taller Coddvisor

Las hojas de trabajo para dibujar los íconos, los personajes y las
ilustraciones de la app. Son la etapa 1 de la ruta de diseño: se abren en
Figma y se dibuja encima.

**Quien sigue este trabajo empieza por `RELEVO.md`:** dice cómo está cada pieza,
qué falta decidir y qué ya se descartó.

| Hoja | Para qué |
|---|---|
| `01-marca.svg` | Los colores, las letras, los radios y los tiempos de movimiento que ya existen. Todo lo nuevo sale de aquí |
| `02-grilla-de-iconos.svg` | La grilla de la barra: 24 ampliada, con su área viva de 20, las cuatro guías, un ejemplo encima, los 20 íconos a 24 y 20 px y la grilla chica para copiar |
| `03-tablero-de-iconos.svg` | Las casillas de los primeros 20 íconos (la caja y la barra de abajo) y las filas para probarlos a 16, 20, 24 y 28, en claro y en oscuro |
| `04-hoja-de-modelo.svg` | El gato ilustrado desde cuatro lados, con las líneas guía de orejas, ojos, cabeza y suelo |
| `05-hoja-de-expresiones.svg` | Las seis caras que pide la app: atento, contento, pensando, preocupado sin asustar, dormido y celebrando |
| `06-vitrina.svg` | Los marcos de las doce escenas de la vitrina, cada una en claro y en oscuro |
| `07-grilla-de-accesos.svg` | La grilla de los accesos del inicio: el cuadrado de 48, el dibujo al 56 %, un ejemplo encima y los 20 sobre la franja, en claro y en oscuro |
| `iconos/` | El juego de íconos, un SVG por ícono, con su fuente (`fuente.mjs`) y los tonos de los accesos (`paleta.json`) |
| `iconos.md` | Las reglas de las dos familias de íconos: la barra y los accesos |
| `gato/` | El gato ilustrado, para calcar: el gato del ícono, entero (`mascota.svg`), con sus reglas de luz y sus seis caras (`caras.svg`), elegido el 23-dic-2026 (C31, confirmado por la fundadora ese día), y los tres caminos anteriores, que quedan como registro (`bocetos.svg`) |
| `exploracion-luz/` | La exploración del 17-dic-2026: cómo se verían la cara y los íconos de la app, de Talento y de la web con las reglas de luz del gato. De ahí salió el logo nuevo (C29) |
| `logo/` | La fuente del logo: pone la cabeza del gato en los archivos de `marca/logo/` y saca todas sus imágenes, también las de los íconos de las apps |
| `luz.mjs` | Las herramientas de luz: con ellas el gato entero, los íconos y el logo dibujan sombras que decrecen. Sus reglas están en `gato/LEEME.md` |
| `icono-app/` | La fuente y los tonos del ícono de la app, aprobado (C26), y lo que dijeron diez personas. Los dibujos están en `marca/logo/app/` |
| `icono-talento/` | La fuente y los tonos del ícono de la app de Talento, aprobado (C27): el mismo gato con un maletín, con la hoja de los cuatro caminos que se compararon. Los dibujos están en `marca/logo/app/` |
| `arranque-talento/` | La pantalla de arranque de Talento: la imagen quieta, la animación de Rive y la vista previa de los tres movimientos que se compararon |

## Cómo se llevan a Figma

1. Cree un archivo nuevo en Figma con el nombre «Taller Coddvisor».
2. Cree siete páginas: Marca, Grilla, Accesos, Íconos, Personaje, Expresiones y Vitrina.
3. En cada página, arrastre su hoja desde esta carpeta. Figma la abre como
   capas que se pueden editar.
4. Bloquee las guías (clic derecho y «Lock») para dibujar encima sin moverlas.
5. Si Figma no tiene Space Grotesk o Geist, las cambia por otra letra. Las dos
   están en Google Fonts y Figma las ofrece; si no aparecen, instálelas desde
   `marca/fuentes/` (Space Grotesk) o desde Google Fonts (Geist).

Los colores de `01-marca.svg` se pueden copiar con el cuentagotas. Más
adelante se pasan a variables de Figma con sus modos claro y oscuro.

## Reglas al dibujar

- El gato del logo no se estira, no se gira ni se recolorea. El gato de los
  personajes es una versión ilustrada aparte, con su propia hoja.
- Los íconos siguen `iconos.md`: la barra en toda la app y los accesos en el
  inicio. El juego entra entero cuando esté completo, en lugar de Lucide, y
  nunca se mezclan los dos.
- Las ilustraciones van sin texto dentro, en vector, y se revisan en claro y
  en oscuro.
- Lo que se dibuja es propio: nada copiado ni parecido a lo de otra empresa.

Las reglas completas están en la brújula, sección 10
(`arquitectura/brujula/10-estetica-e-identidad.md`).

## Cómo se cambian las hojas

Las hojas salen de `generar.mjs`. Para cambiar una, se corrige el script y se
vuelve a generar desde la raíz del repositorio:

```bash
node marca/taller/generar.mjs marca/taller
```

El script lee los colores de `marca/colores.css` y los de los íconos de
`iconos/paleta.json`: si cambian allá, basta con volver a generar las hojas y
los íconos.
