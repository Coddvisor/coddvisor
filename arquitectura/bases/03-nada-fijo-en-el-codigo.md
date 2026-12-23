# Nada fijo en el código

La regla del fundador: **todo lo que se construye se piensa para crecer, y
ningún valor que pueda variar se escribe dentro del programa.**

Un valor fijo es cualquier cosa que cambia según el cliente, el país, el
rubro, el plan, la fecha o la marca, y que alguien dejó escrita en una línea
de código. Parece inofensivo el primer día. El día que cambia una tasa, entra
un segundo país o un cliente pide una excepción, hay que buscar y tocar el
programa en vez de cambiar un dato.

## Dónde vive cada cosa

| Si va a escribir en el código...                         | En realidad vive en...                                              |
|----------------------------------------------------------|---------------------------------------------------------------------|
| Una tasa, un tope, un plazo o un monto que fija una ley  | Una fila de `nucleo.parametro_legal`, con su fecha y su norma       |
| «Si el país es Perú...»                                  | El paquete del país: datos y funciones de ese país, elegidos por `empresa.pais_codigo` |
| «Si el plan es Pro...»                                   | Un derecho del plan: `puede(empresa, 'planilla.habilitado')`, `limite(empresa, 'locales.max')` |
| «Si el cliente es fulano...»                             | Nunca. Una excepción para un cliente es un derecho o un dato suyo   |
| «Si es bodega...», «si es ferretería...»                 | La plantilla del rubro: un paquete de datos que se aplica a la empresa |
| «Si el régimen es RER...»                                | El perfil fiscal de la empresa, con vigencia                        |
| «Si el medio es Yape...»                                 | El dato del medio que decide: dónde cae el dinero (`destino`) o si siempre está. El nombre lo cambia el negocio |
| «Si el módulo es tesorería...»                           | Si ese módulo está encendido para el negocio, que es un dato con fecha |
| Una lista de opciones que el negocio puede ampliar       | Una tabla de catálogo                                               |
| Una cuenta contable para un tipo de operación            | Una regla de contabilización, que es un dato                        |
| Un color, un tamaño de letra, un espacio                 | Un papel de `marca/colores.css` o una medida del sistema de diseño  |
| El tiempo o la curva de un movimiento                    | Una medida de movimiento del sistema de diseño (`--duracion-presion`, `--curva-salida`) |
| Un texto que lee la persona                              | El catálogo de textos, con su clave                                 |
| El nombre de una opción de una lista de un país (un distrito, un nivel de estudios) | La lista del país, que lo trae junto con su código. No pesa en cada página, y una opción nueva no rompe una página ya abierta (cambio del 23-dic-2026, R45 de Talento) |
| El símbolo «S/», el formato de un número o de una fecha  | `nucleo.moneda` y el formateador del idioma y país                  |
| El id de una fila («la caja principal es tal»)           | Se busca por su código o por su rol; un id nunca se copia al código |
| Una función nueva encendida solo para algunos            | Una bandera con anillos de liberación                               |
| Una dirección, una llave o una contraseña                | Variables de entorno y la bóveda. Nunca el repositorio              |

## Tres mecanismos que no se mezclan

- **Derechos del plan.** Qué puede usar un cliente y hasta cuánto. Son
  comerciales y permanentes. El código pregunta por el derecho, nunca por el
  nombre del plan.
- **Perfiles.** Qué reglas le aplican: el fiscal por empresa, el laboral por
  contrato, la plantilla de rubro por empresa. Todos con fecha de vigencia.
- **Banderas.** Qué versión del programa o de la configuración ve cada quien
  mientras se libera por anillos. Son temporales: cuando la función está
  liberada para todos, la bandera se retira.

## Toda regla tiene fecha

Un valor legal no se pisa: se agrega una fila con la fecha desde la que rige.
Lo calculado con el valor anterior sigue saliendo igual. Por eso toda consulta
de un parámetro lleva la fecha del hecho que se calcula (la de la venta, la
del período de planilla), nunca «hoy».

## Lo que sí va en el código

No todo es dato. Convertir en configuración lo que nunca varía solo esconde
la lógica.

- Lo que el programa debe entender caso por caso: los estados de un documento
  y sus transiciones, los tipos de movimiento de un libro.
- Las constantes de la matemática y de los formatos: mil milisegundos, sesenta
  minutos, el largo de un código de barras. Los decimales de una moneda no: son un
  dato de `nucleo.moneda`, y en el monorepo nuevo lo frena VF-08.
- Los límites técnicos del sistema (tiempos de espera, tamaños de página). Van
  con nombre, en un solo archivo de configuración por módulo, no regados.

La prueba es una pregunta: **¿podría ser distinto para otro cliente, otro
país, otro rubro, otro plan u otra fecha?** Si la respuesta es sí, es un dato.

## Cómo se agrega...

| Lo nuevo                  | Qué se toca                                                         | Qué no se toca        |
|---------------------------|---------------------------------------------------------------------|-----------------------|
| Un país                   | Un paquete nuevo: filas de país, moneda, parámetros, catálogos y sus funciones fiscales | El núcleo y los demás países |
| Un rubro                  | Una plantilla nueva: categorías, campos, reglas y reportes como datos | El código de los módulos |
| Un plan o una excepción   | Filas de derechos                                                   | El código             |
| Un cambio de ley          | Una fila con fecha de vigencia. Si cambia la fórmula, una versión nueva del cálculo en el paquete del país | Lo ya calculado |
| Un campo propio del cliente | Una definición de campo                                           | El esquema de la base |

## La guardia automática

`npm run verificar` incluye una búsqueda de las formas más comunes de valor
fijo en el código del sistema. Es una red, no un juez: lo que se le escapa lo
atrapa la revisión del cambio.

| Código | Qué atrapa                                                           |
|--------|----------------------------------------------------------------------|
| VF-01  | Una decisión por cliente, plan, país, rubro o régimen comparando contra un texto |
| VF-02  | Un valor legal asignado a mano (IGV, UIT, RMV, AFP, detracción y similares) |
| VF-03  | Un color escrito a mano fuera del archivo de colores                 |
| VF-04  | El identificador de una fila copiado al código                       |
| VF-05  | El símbolo de una moneda escrito a mano                              |
| VF-06  | El tiempo o la curva de un movimiento escritos a mano (`90ms`, `ease-out`, `cubic-bezier(...)`, `steps(4, end)`) en una transición, una animación o una propiedad propia (`--rapido: 150ms`), fuera de un archivo `medidas.css` o de una carpeta `tokens/` (desde el 6-dic-2026) |
| VF-07  | Una decisión por el nombre de un medio de cobro o de un módulo, comparando contra un texto. Solo en el monorepo nuevo (desde el 12-dic-2026) |
| VF-08  | Un número de decimales escrito a mano (`toFixed(2)`, `maximumFractionDigits: 2`). Solo en el monorepo nuevo (desde el 12-dic-2026) |

Una línea puede quedar exenta con el comentario `valor-fijo-permitido: motivo`.
Se usa poco y quien revisa el cambio lee el motivo.

VF-06 también lee el tiempo pegado a los dos puntos (`transition:150ms`) y la
declaración partida en varias líneas: si `transition:` queda en una línea y
`box-shadow 150ms;` en otra, avisa en la línea del tiempo. Para exentar esa
declaración, la marca va en la línea que la abre, y exenta los tiempos y las
curvas por su nombre de las líneas que siguen, o en la línea del tiempo, y
exenta solo esa línea: las que siguen se revisan igual. Una curva dibujada
(`cubic-bezier(`, `steps(4, end)`) que queda en otra línea lleva su propia
marca. `steps(` y `linear(` cuentan como curva solo si llevan un número
primero, como en una hoja de estilo; una función del programa que se llame así
y no reciba un número primero (`steps(lista)`) no es una curva. (Cambio del
6-dic-2026.)

### En el monorepo nuevo

Desde el 3-dic-2026, el monorepo nuevo tiene la misma guardia, con los mismos
códigos, como complementos de Biome (`herramientas/valores-fijos/`). Corre en
`pnpm verificar` y también cada vez que Claude edita un archivo, con el gancho
de formato. Mira la forma del código y no solo el texto de la línea, así que
atrapa algo más:

- VF-01 también atrapa un `switch` por país, plan o rubro con casos de texto.
  Mira palabras enteras del nombre: `planilla` o `explanation` no cuentan
  como «plan».
- VF-03 también atrapa los colores dentro de una clase de Tailwind
  (`bg-[#0b1841]`) y los colores `oklch()` y parecidos. Los colores se definen
  solo en `paquetes/tokens`.
- VF-05 también atrapa el símbolo escrito en una pantalla:
  `<span>S/ {total}</span>`. «S/N» en una dirección no cuenta.
- VF-06 también atrapa:
  - las clases de Tailwind con su número o con un valor a medida
    (`duration-150`, `duration-[150ms]`, `ease-out`,
    `animate-[spin_2s_linear_infinite]`, `[transition:opacity_150ms]`);
  - un estilo con su tiempo, también justo después de la comilla
    (`transitionDuration: "150ms"`);
  - la clave `duration` o `delay` con un número dentro de una llamada de
    movimiento (`withTiming(1, { duration: 200 })`,
    `Animated.timing(v, { delay: 50 })`,
    `LayoutAnimation.configureNext({ duration: 300 })`), de un atributo de
    movimiento de una pantalla (`transition={{ duration: 0.3 }}`,
    `whileInView`, `variants`) o de una configuración de movimiento guardada
    aparte: la que declara su tipo
    (`const config: WithTimingConfig = { duration: 300 }`), la que lleva al
    lado una clave de movimiento como `easing` o `damping`
    (`const config = { duration: 500, easing: ... }`) y
    `transition: { duration: 0.3 }` dentro de unas variantes. Fuera de ellos es
    otra cosa, como la espera de una cola o de un reintento, y pasa. Una
    configuración que solo trae el tiempo (`const config = { duration: 500 }`)
    todavía no la ve la guardia: la ve quien revisa el cambio;
  - las animaciones del teléfono con su tiempo o su curva:
    `FadeIn.duration(300).delay(100)`, `withDelay(100, ...)` y
    `Easing.bezier(...)`;
  - en una hoja, una propiedad propia que guarda un tiempo o una curva
    (`--duration-slow: 400ms`).

  La medida se usa por su nombre: en Tailwind, `duration-(--duration-press)` y
  `ease-(--ease-ui)`, o `duration-[var(--duration-press)]`; en un estilo,
  `var(--duration-press)`. Los tiempos y las curvas se definen solo en
  `paquetes/tokens`. (Cambio del 6-dic-2026.)
- VF-07 existe solo aquí. Atrapa el nombre, el código, la clave o el id de un
  medio de cobro o de un módulo comparado contra un texto:
  - una comparación (`medio.nombre === "Yape"`, `modulo === "tesoreria"`,
    `nombreComparable(medio.nombre) === "yape"`) o un `switch`;
  - una búsqueda en una lista escrita o en los módulos del negocio
    (`["yape", "plin"].includes(medio.nombre)`, `modulos.has("tesoreria")`);
  - lo mismo dentro de la función con que se buscan o se recorren los medios o
    los módulos (`medios.find((m) => m.nombre === "Yape")`, `map`, `forEach`);
  - un módulo leído por su clave (`modulos["tesoreria"]`).

  Mira la propiedad que se compara, como VF-01, y no una lista de nombres: cada
  negocio escribe los suyos y otro país trae otros, así que esa lista sería otro
  valor fijo que envejece. El destino, el estado, el tipo y el orden sí se
  comparan (`medio.destino === "caja"`): son valores que el programa entiende
  caso por caso. Tampoco son un nombre la acción, la vista o el error de una
  pantalla (`accionDelMedio === "apagar"`), ni cuentan un texto vacío ni la ruta de un archivo. Además
  de las pruebas, no revisa las carpetas `pruebas/` y `pruebas-e2e/`.

  Lo que no alcanza a ver, y mira quien revisa el cambio:
  - una variable que no dice que es un medio o un módulo
    (`nombre === "Yape"`, o `m.nombre === "Yape"` dentro de un `for`);
  - un nombre guardado antes en una constante (`medio.nombre === YAPE`,
    `BILLETERAS.includes(medio.nombre)`);
  - un módulo leído con un punto (`modulos.tesoreria`) o pedido a una función
    (`encendido("tesoreria")`);
  - el nombre envuelto de otra forma (`medio["nombre"]`, `medio.nombre ?? ""`,
    `medio.nombre.replace(...)`), o un nombre escrito con `/`, `:` o `$`;
  - un objeto con los nombres como claves (`{ Yape: 1 }[medio.nombre]`) o una
    expresión regular (`/yape/i.test(medio.nombre)`);
  - un nombre en inglés (`paymentMethod`, `module`);
  - una condición escrita en SQL, dentro de una migración o de una consulta.

  (Cambio del 12-dic-2026.)

- VF-08 existe solo aquí. Atrapa un número de decimales escrito a mano:
  `total.toFixed(2)` (también `total["toFixed"](2)`, con un comentario dentro
  o con `2.0`), y `maximumFractionDigits: 2` o `minimumFractionDigits: 2` en
  un formato, también asignados después (`opciones.maximumFractionDigits = 2`)
  o con `as const`. Los decimales de una moneda son un dato de
  `nucleo.moneda` (PL-04, en `05-modulos.md`): un importe se muestra con el
  formateador de importes, que redondea con enteros y nunca pasa por un número
  de coma flotante (skill `dinero-y-leyes`), y así el peso chileno, sin
  decimales, sale bien sin cambiar el código. La regla frena todo número de
  decimales, no solo el de un importe: lo que no es dinero (un tiempo, un
  porcentaje) va exento con su motivo, para que quien revisa lo lea. No
  revisa las carpetas `pruebas/` y `pruebas-e2e/` de un paquete. Lo que no
  alcanza a ver, y mira quien revisa el cambio: un número guardado antes en
  una constante (`toFixed(DECIMALES)`), un redondeo hecho a mano
  (`Math.round(x * 100) / 100`), las cifras significativas (`toPrecision(4)`,
  `maximumSignificantDigits`) y una clave calculada
  (`{ ["maximumFractionDigits"]: 2 }`). (Cambio del 12-dic-2026, «La app
  arranca».)

Las pruebas (`*.test.*`) no se revisan. Una línea queda exenta con el
comentario de Biome justo encima, con el nombre del complemento y el motivo:
`// biome-ignore lint/plugin/vf-03: color del logo en el PDF`. Cada aviso dice
cómo. Las pruebas de la guardia están en `herramientas/valores-fijos.test.ts`.
