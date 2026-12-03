# Notas de la variante «frontend-design»

Prueba de diseño del 2-dic-2026. Guía: skill `frontend-design`
(anthropics/skills, commit 6e83444f). Maquetas estáticas, datos de
`bench/diseno/datos.json`.

## 1. El tema, antes de dibujar

La skill pide partir del mundo del cliente. El mundo aquí es la bodega
peruana: el mostrador, el **cuaderno** donde la dueña apunta lo que vende y lo
que le fían (azul de lapicero sobre hoja rayada, la raya roja del margen, lo
que se paga se tacha) y la **cartulina fosforescente** escrita con plumón que
cuelga en la pared («Hay pan», «Se recarga»). El encargo dice que la persona
«hoy lleva un cuaderno o nada»: el sistema le habla en ese idioma visual.

Público: la dueña, de pie, una mano ocupada, Android modesto; y en la web su
contador. Trabajo principal de cada pantalla: cobrar rápido (móvil) y saber
qué hacer hoy y qué pasó con cada venta (web).

## 2. Primera pasada del plan

- Color: Papel crema `#F6F1E6`, Tinta azul `#1A2C8C`, Rojo margen `#C42B23`,
  Cartulina `#F5E93A`, Verde `#17693A`.
- Letras: Londrina Solid (rotulado a mano) en todos los títulos; Atkinson
  Hyperlegible Next para el texto; una monoespaciada para números de
  comprobante e importes, como en un ticket.
- Composición: inicio web con tres tarjetas de cifras arriba (número grande,
  etiqueta chica), cuatro tarjetas de acción con ícono en círculo de color,
  y la lista. Etiquetas de sección en versalitas («PARA HOY»). Estados de la
  tabla como píldoras de color.

## 3. Revisión contra el encargo (qué cambió y por qué)

| En la primera pasada | Por qué no | Cómo quedó |
|---|---|---|
| Papel crema `#F6F1E6` | Es el crema por defecto que la skill señala (cerca de `#F4F1EA`). Además, el cuaderno escolar peruano es bond blanco con rayas celestes, no crema. | Hoja blanca `#FFFFFF` sobre una mesa gris azulada `#EAF0F8`. |
| Tres tarjetas de cifras con número grande y etiqueta chica | Es el tratamiento por defecto y el kit de tarjetas SaaS. El encargo pide «las tres cifras en palabras». | Una sola línea de cuaderno sobre la mesa: primero la palabra, luego la cifra, separadas por rayas verticales. Sin tarjetas ni sombras. |
| Monoespaciada para números | Es otro rasgo genérico (mono para datos chicos). | Atkinson en todo. Probé sus cifras tabulares y también parecían de máquina de escribir: las quité. |
| Versalitas espaciadas en los títulos | Rasgo genérico; además, la dueña lee mejor en minúsculas. | Títulos en frase normal, solo donde nombran una parte. |
| Londrina en todos los títulos | Gasta la osadía en todas partes. | Londrina solo en dos papeles: la cartulina (acción principal) y la cifra de plata que se lee de lejos. |
| Estados en píldoras de color | El encargo pide «una sola frase con ícono y texto». La píldora la vuelve etiqueta. | Ícono más frase en el color de tinta del estado, sin fondo. La venta anulada, además, tachada como en el cuaderno. |
| Acciones con íconos en círculos de color | Decoración que se repite en cualquier tablero. | Botones sencillos con borde de tinta; solo «Vender» es cartulina. |

## 4. Plan final

### Paleta (seis colores con nombre)

| Nombre | Hex | Papel |
|---|---|---|
| Hoja | `#FFFFFF` | Donde se escribe: la venta, la lista, la tabla. |
| Mesa | `#EAF0F8` | El fondo, el mostrador sobre el que está la hoja. |
| Tinta | `#1A2C8C` | Azul de lapicero: todo el texto, bordes de botones, íconos. 11.8 a 1 sobre Hoja. |
| Renglón | `#B8CBE8` | Rayas del cuaderno entre filas. Para bordes de campos se usa una versión más fuerte, `#7085B2` (3.7 a 1 sobre Hoja, 3.2 a 1 sobre Mesa). |
| Margen | `#C42B23` | Rojo del margen: solo lo vencido y la raya del margen en «Para hoy». 5.6 a 1. |
| Cartulina | `#F5E93A` | Amarillo fosforescente: solo la acción principal, una por pantalla. Tinta encima: 9.3 a 1. |

De apoyo: Lápiz `#4B5680` (texto secundario, 7.1 a 1), Verde `#17693A`
(«Enviada a SUNAT», 6.7 a 1), Ámbar `#8A5300` («Por enviar», 6.3 a 1).

### Letras y sus papeles

- **Londrina Solid**: letra de plumón sobre cartulina. Va en el texto del
  botón principal y en la cifra de plata de cada pantalla (total, vuelto,
  las tres cifras). Nada más.
- **Atkinson Hyperlegible Next**: todo lo demás. Hecha para leerse con poca
  vista; cada letra se distingue (I, l, 1; 0, O). Trae el cero tachado de
  fábrica, y es parte de esa legibilidad.
- Escala clásica (Bringhurst): 14, 16, 18, 21, 24, 36, 48 px. Excepciones con
  nombre: 15 px para botones chicos y 28 o 32 px para la cartulina. Texto
  mínimo 14 px.

### Composición

Todo alineado a la izquierda; importes alineados a la derecha.

```
movil-caja (375)                 movil-cobrar (375)
+-----------------------------+  +-----------------------------+
| Vender        Caja 1        |  | <- Volver a la venta        |
|               v Guardado    |  | Cobrar                      |
| [o Buscar o escanear ] [|||]|  | S/ 55.30   (plumón, grande) |
| Frecuentes                  |  | (i) Sin internet. La venta..|
| [Pan  ][Leche ][Arroz ]     |  | Medio de pago               |
| [Aceite][Gaseosa][Huevos]   |  | [Efect][Yape][Plin][Tarj]   |
|=== hoja ====================|  | ¿Con cuánto le pagan?       |
| En esta venta               |  | [ S/ 60.00              ]   |
| Arroz extra 5 kg [-]1[+] 21.90| | [55.30][60.00][100.00]      |
|-----------------------------|  | Vuelto           S/ 4.70    |
| Aceite vegetal  [-]2[+] 19.00| | Comprobante [Boleta][Fact.] |
|-----------------------------|  | [DNI o RUC (opcional)    ]  |
| ==== 16 productos  Total S/ 55.30 |                         |
| [### Cobrar S/ 55.30 ###]   |  | [### Confirmar cobro ###]   |
| Inicio Vender Ventas Más    |  +-----------------------------+
+-----------------------------+

web-inicio (1280)
+--------+-----------------------------------------------------+
| logo   | [o Buscar productos, clientes o acciones ] [+Crear] |
| Inicio | Buenos días, Rosa              Miércoles 2 de dic.  |
| Ventas | [## Vender ##][Registrar un gasto][Anotar..][Reg..] |
| ...    | Cuánto tiene   | Lo que le deben | Lo que usted debe |
|        | S/ 3,482.70    | S/ 642.00       | S/ 1,930.50       |
|        | +--- hoja: Para hoy ----------+  Vendió hoy          |
|        | | S/ 980.50 | Pagar a ...  [Pagar] |  S/ 1,284.60     |
|        | | S/ 240.00 | Cobrar a ... [Rec.]  |  Por acabarse    |
| Config | |   (raya roja del margen)     |  Arroz  quedan 2  |
+--------+-----------------------------------------------------+

web-ventas (1280)
+--------+-----------------------------------------------------+
| logo   | [o Buscar ...                             ] [+Crear]|
| menú   | Ventas                      [Exportar][## Nueva ##] |
|        | S/ 8,882.70 en 263 ventas ...                       |
|        |  _Hoy_ /Esta semana\ _Por enviar_ _Fiado_  (separad.)|
|        | +-- hoja ----------------------------------------+  |
|        | | Fecha [..] Estado [..] Medio de pago [..]      |  |
|        | | [] Número  Fecha  Cliente ... Total  Estado  ...|  |
|        | |------------------------------------------------|  |
|        | | [x] B001-412 ...           55.30  (o) Por enviar|  |
|        | | 1 a 12 de 263          < Anterior 1 2 3 Sig. > |  |
|        | +------------------------------------------------+  |
|        |   [ 3 ventas elegidas  Reenviar a SUNAT  Exportar ] |
+--------+-----------------------------------------------------+
```

### Principios

1. **La pantalla es una hoja del cuaderno.** Las filas se separan con rayas
   de renglón, no con tarjetas ni sombras. La venta se escribe en la hoja; lo
   demás queda sobre la mesa.
2. **Una sola cartulina por pantalla.** El amarillo fosforescente con letra
   de plumón marca la acción principal. Si hay dos amarillos, uno sobra.
3. **La tinta dice el estado.** Azul para lo normal, rojo solo para lo
   vencido, tachado para lo anulado; siempre con ícono y palabra.
4. **Los soles mandan.** Importes a la derecha y tabulares; la cifra que
   importa es la más grande de la pantalla.
5. **Palabras del mostrador.** Usted, verbos en los botones, nada de jerga.

## 5. Lo que pidió la guía y cómo se aplicó

- **Partir del tema.** El cuaderno de la bodega y la cartulina de la pared
  deciden la paleta, las letras y la estructura (sección 1).
- **Plan en dos pasadas, revisado contra el encargo.** Secciones 2 y 3: siete
  cambios, cada uno con su razón.
- **Gastar la osadía en un solo lugar.** Un solo amarillo por pantalla (la
  acción principal) con letra de plumón. Todo lo demás es tinta y raya.
- **La estructura es información.** La raya roja del margen de «Para hoy»
  separa el importe, que es lo que ordena la lista. Los separadores del
  cuaderno son los filtros guardados. La línea de suma cierra la hoja de la
  venta. El tachado marca la venta anulada.
- **Evitar los rasgos genéricos.** Nada de crema, tarjetas con sombra
  repetida, versalitas, monoespaciada, punto medio ni flechas en los botones. No hay
  números 01/02/03: nada de esto es una secuencia.
- **Movimiento solo como respuesta.** Únicamente el hundido al tocar un
  botón; se apaga con `prefers-reduced-motion`.
- **Mirarse al espejo y quitar un accesorio.** Saqué los íconos de tipo en
  «Para hoy»: repetían lo que ya dice el verbo y ensuciaban la hoja.
- **Revisar con capturas.** Capturas en 375 y 360 (móvil), 1024, 1280 y 1440
  (web), más el foco del teclado y el menú de una fila abierto. Con ellas
  corregí: cortes como «1.5 / L» (espacios que no se cortan), cifras
  tabulares que parecían de máquina de escribir (las quité), la leyenda
  pegada a la raya en Cobrar, el inicio que no entraba en 800 px de alto, la
  columna de cliente apretada en 1024 y un borde de campo con 2.8 a 1 sobre
  la mesa (lo oscurecí a 3.2 a 1).

## 6. Lo que no se pudo aplicar, y dónde ganó el encargo

- **«Confirmar con el cliente».** No pregunté: el encargo ya fija tema,
  público y trabajo de cada pantalla.
- **El «hero» de la primera vista.** Son pantallas de una aplicación, no una
  página de presentación, y el encargo pide una lista de tareas sin tablero.
  No hay cifra gigante de portada.
- **«Responsive hasta el teléfono» en la web.** El encargo fija la web entre
  1024 y 1440 px; el teléfono tiene su propia app. No diseñé la web por
  debajo de 1024.
- **Riesgo estético.** El cuaderno se dice solo con rayas y colores: nada de
  textura de papel, bordes a mano ni rotaciones. React Native no las dibuja
  bien, no se permiten imágenes bajadas y el contraste AA manda.
- **Un momento de animación orquestado.** No lo hay: la dueña cobra de pie y
  con prisa. Una entrada animada la haría esperar.
- **Modo oscuro.** Es opcional en el encargo y no lo hice.

## 7. Lo que omití o adapté de los datos

- Los frecuentes no muestran precio: en tres columnas no cabe sin cortar el
  nombre, y el precio aparece en cuanto el producto entra a la venta.
- La hora de `hoy` (10:48) no aparece en ninguna pantalla.
- Las acciones de cada fila de ventas cambian según el estado: «Reenviar a
  SUNAT» solo en las que están por enviar, y la anulada solo tiene «Ver».
- En Ventas dejé tres filas elegidas para mostrar la barra de lo elegido. Su
  suma, S/ 86.40, sale de los datos: coincide con las tres boletas por
  enviar del inicio.
- Los títulos «Medio de pago», «Comprobante», «En esta venta», «Frecuentes»
  y «Vuelto» no están como textos en `datos.json`; usé las palabras de las
  columnas y de los datos.

## 8. Autocrítica por pantalla

- **movil-caja.** La hoja de la venta se lee bien y la cartulina se ve desde
  lejos. Los frecuentes en tres columnas parten «Leche evaporada 400 g» en
  tres renglones; en 360 px la venta ya necesita desplazarse con cuatro
  productos.
- **movil-cobrar.** El aviso sin internet informa sin asustar y el vuelto es
  lo más grande después del total. Es mucho para «una decisión por
  pantalla»: el encargo pide las cuatro elecciones juntas y quedan apretadas
  en 360 × 740.
- **web-inicio.** La raya del margen con el importe es la idea más propia de
  esta versión y ordena «Para hoy» sin explicarlo. Las tres cifras en
  Londrina pueden competir con la cartulina; en 1024 los botones de acción
  pasan a dos renglones.
- **web-ventas.** Los separadores y el tachado de la anulada hablan el mismo
  idioma del cuaderno. La barra de lo elegido tapa las últimas filas en
  800 px de alto, y los números de comprobante con cero tachado se ven
  técnicos.
