---
name: dinero-y-leyes
description: Calcula importes, impuestos, cuotas, detracciones y redondeos en Coddvisor con el Dinero del núcleo y con parámetros legales que son datos con fecha. Se usa al sumar, repartir o redondear dinero, al aplicar IGV, detracción, retención o cualquier tasa o tope de una ley, o al agregar las reglas de un país. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Dinero y leyes

Dos reglas: **el dinero nunca es un `number`**, y **una tasa o un tope de una
ley nunca se escribe en el código**.

## El dinero

- Todo importe es un `Dinero` del núcleo (`paquetes/nucleo/dinero.ts`): un
  entero en diezmilésimas, el espejo de la columna `nucleo.importe`, con su
  moneda. Nace solo en ese archivo; el resto del sistema usa sus funciones,
  que entran por `paquetes/nucleo/publico.ts`. No usa librerías.
- El entero no se ve en el tipo: `+`, `-` o `*` sobre un importe no compilan.
  `<` y `===` sí compilan, pero comparan el objeto y no el monto: nunca se usan.
  Se usa `sumar`, `restar`, `sumarTodos`, `comparar` y `esIgual`, que revisan la
  moneda.
- Nada redondea en silencio. Lo que no se puede decir exacto vuelve como un
  error con nombre (`fraccion_no_representable`, `monedas_distintas`,
  `fuera_de_rango`) dentro de un `Result`.
- Los decimales de cada moneda son un dato de `nucleo.moneda`: una `Moneda`
  nace solo de su fila, con `monedaDesdeCatalogo`.
- Desde la base el importe llega como texto (`numeric`): se convierte con
  `dineroDesdeBase`, y lo que escribe una persona con `dineroDesdePantalla`.
  Nunca con `Number()` ni `parseFloat`.

(Cambio del 5-dic-2026: antes, el Dinero era el de dinero.js 2. Se usa el del
núcleo, traído de `sistema/nucleo`, porque no agrega una librería al núcleo,
guarda siempre la escala de la base, no se puede desarmar ni sumar con `+` y
reparte el céntimo sobrante por resto mayor. Multiplicar y aplicar una tasa
llegan con su primer uso, con el redondeo a la vista.)

## Cálculos frecuentes

```ts
// Cuotas: reparte sin perder céntimos (33.34 + 33.33 + 33.33)
const cuotas = repartir(total, [1n, 1n, 1n], moneda)

// Una caja del día: la suma exacta de todas sus ventas
const totalDelDia = sumarTodos(moneda, ventas)

// Separar el IGV de un precio que lo incluye: una función del núcleo con enteros,
// que todavía no existe y llega con su primer uso, con el redondeo a la vista
const { base, impuesto } = separarImpuestoIncluido(total, tasaIgv)
// base = redondear(total × 100 ÷ (100 + tasa)), impuesto = total − base
```

**La trampa:** repartir no es redondear. Separar el IGV de S/ 59.90 en partes
de 100 y 18 con `repartir` da 50.76 y 9.14, lo correcto, pero solo porque con
dos partes el resto mayor coincide con redondear la base hacia arriba desde la
mitad. Con dinero.js, que da el céntimo en orden, daba 50.77 y 9.13. El
redondeo de un impuesto lo dice la ley y vive en su función, a la vista;
`repartir` es para cuotas y pagos divididos, nunca para impuestos.

Las tasas de los ejemplos salen de `nucleo.parametro_legal`, nunca escritas
así.

## Las leyes

- Una tasa, un tope, un plazo o un monto fijado por ley es una fila de
  `nucleo.parametro_legal`, con la norma y la fecha desde la que rige.
- Se consulta con la **fecha del hecho** (la de la venta, la del período), nunca
  con hoy. Lo calculado antes sigue saliendo igual.
- Si cambia la fórmula y no solo el valor, se agrega una versión nueva del
  cálculo en el paquete del país. La anterior no se toca.
- El código de un módulo nunca dice «si el país es Perú»: le pregunta al
  paquete del país que corresponde a la empresa (`paquetes/paises/pe`).
- El régimen tributario es el perfil fiscal de la empresa, con vigencia.

## Pruebas, antes del código

- Cada regla con una tabla de casos revisada por un contador: importes
  redondos, céntimos sueltos, el límite exacto del tope, montos grandes.
- Los mismos casos corren en el servidor y en el teléfono.
- Un caso con una fecha anterior al cambio de una tasa.

## Lo que nunca

- `number` para dinero, `toFixed`, `Math.round` sobre importes.
- El símbolo «S/» escrito a mano: lo pone el formateador del país.
- Una tasa, un tope o una UIT escritos en el código.
- `repartir` para separar impuestos.
- Una librería de dinero en el núcleo.
