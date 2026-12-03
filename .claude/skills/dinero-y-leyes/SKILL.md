---
name: dinero-y-leyes
description: Calcula importes, impuestos, cuotas, detracciones y redondeos en Coddvisor con dinero.js y con parámetros legales que son datos con fecha. Se usa al sumar, repartir o redondear dinero, al aplicar IGV, detracción, retención o cualquier tasa o tope de una ley, o al agregar las reglas de un país. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Dinero y leyes

Dos reglas: **el dinero nunca es un `number`**, y **una tasa o un tope de una
ley nunca se escribe en el código**.

## El dinero

- Todo importe es un `Dinero` de dinero.js 2 con `bigint`
  (`dinero.js/bigint`), con su moneda. Nace solo en el archivo de dinero del
  núcleo (`paquetes/nucleo/dinero.ts`); el resto del sistema usa sus funciones.
- Nunca `+`, `-`, `*`, `<` ni `===` sobre importes: `add`, `subtract`,
  `multiply`, `compare`, `equal`, que revisan la moneda.
- Los decimales de cada moneda son un dato de `nucleo.moneda`.
- Desde la base o el teléfono el importe llega como texto (`numeric`): se
  convierte con la función del núcleo, nunca con `Number()` ni `parseFloat`.

## Cálculos frecuentes

```ts
// Cuotas: reparte sin perder céntimos (33.34 + 33.33 + 33.33)
const cuotas = allocate(total, [1n, 1n, 1n])

// Un porcentaje sobre una base: multiplicar y redondear de forma explícita
const detraccion = transformScale(multiply(factura, { amount: 12n, scale: 2n }), 2n, halfUp)

// Separar el IGV de un precio que lo incluye: función del núcleo con enteros
const { base, impuesto } = separarImpuestoIncluido(total, tasaIgv)
// base = redondear(total × 100 ÷ (100 + tasa)), impuesto = total − base
```

**La trampa medida:** `allocate` reparte el céntimo sobrante en orden, no por
redondeo. Separar el IGV de S/ 59.90 con `allocate(total, [100n, 18n])` da
50.77 y 9.13; lo correcto es 50.76 y 9.14. `allocate` es para repartir (cuotas,
pagos divididos), nunca para impuestos.

Las tasas de los ejemplos (12, 18) salen de `nucleo.parametro_legal`, nunca
escritas así.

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
- `allocate` para separar impuestos.
