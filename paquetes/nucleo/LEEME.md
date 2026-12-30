# `paquetes/nucleo/`: las reglas del negocio puras

Lo usan la app, la web y el servidor por una sola puerta: `@coddvisor/nucleo`
(`publico.ts`). Trae cómo se cuenta una conexión, de qué página nació un pedido, qué es un trabajo de fondo
(`trabajos.ts`, solo su forma: cada módulo define los suyos) y el Dinero exacto: la parte del núcleo de HAB-05 y
RNF-INT-03. La guía de uso está en la skill `dinero-y-leyes`; el porqué de cada
decisión, en el comentario de `dinero.ts`.

## Lo que promete

- **Un monto es exacto.** Un entero en diezmilésimas, el espejo de la columna
  `nucleo.importe`, con el código de su moneda. Nunca un `number`, nunca un
  redondeo escondido.
- **Mostrar redondea; cobrar no.** `partesParaMostrar` lleva un monto a los
  decimales de su moneda para escribirlo en pantalla, con enteros y con un modo
  de la lista cerrada `MODOS_DE_REDONDEO` que dice el país: «mitad, lejos del
  cero» (el del Perú: S/ 1.0050 se ve S/ 1.01 y -S/ 1.0050, -S/ 1.01), «mitad,
  hacia arriba» o «mitad, al par». Un negativo que redondea a cero se ve sin
  signo. Lo que se cobra o se guarda sigue exacto (`dineroEnSuMoneda`,
  `dineroATexto`): lo que no se puede decir exacto es un error con nombre.
- **Las filas de una tabla suman el total que se ve.** `repartirParaMostrar`
  redondea juntas las filas de una tabla con total: un lote de S/ 100.00 en
  tres prendas se ve 33.34 + 33.33 + 33.33, nunca 99.99. Cada fila se ve como
  su importe redondeado hacia arriba o hacia abajo, lo anulado no cuenta, y un
  total que no es la suma exacta de sus filas vuelve como
  `total_no_sale_de_las_filas`. Lo guardado no cambia.
- **Las monedas no se mezclan.** Sumar, restar o comparar soles con dólares
  devuelve `monedas_distintas`.
- **Repartir no pierde céntimos.** `repartir` trabaja en la unidad de la moneda:
  las partes suman el total y cada una se puede cobrar.
- **Nada lanza por un dato.** Un texto mal escrito, un monto que no cabe o una
  fracción que la moneda no tiene vuelve como un `Result` con el error por su
  nombre. Solo lanza lo que es un error de quien programa: algo que no es un
  Dinero o una Moneda.
- **Lo que se revisa es lo que se usa.** Cada valor de afuera se lee una sola
  vez.
- **Una conexión se cuenta igual en todas partes.** `claveDeLaConexion` da la IPv4
  entera o la red /64 de una IPv6: la usan los frenos de `empleo` y los topes de los
  códigos para entrar (RF-TAL-17, RF-TAL-55). El Worker tiene su copia, y una prueba
  las compara.

## Lo que todavía no hace

- Frenar `<`, `===`, `Number()`, `Object.assign` u `Object.values` sobre un
  Dinero: compilan y no lanzan. Lo hará la guardia de la plata (PL-01).
- Multiplicar por una cantidad, aplicar una tasa y separar un impuesto (por una
  fracción, hacia arriba, ya está: `fraccionHaciaArriba`): llegan
  con su primer uso, con el modo de redondeo a la vista.
- Repartir a cuatro decimales, como el costo de un lote (RF-CAT-09): llega con
  RF-CAT.
- Lo que toca a la base vive en `paquetes/base`: el catálogo `nucleo.moneda`,
  el dominio `nucleo.importe`, que la base rechace una fracción que la moneda
  no tiene (RNF-INT-03) y la prueba de que `ESCALA_DE_LA_BASE` coincide con la
  columna. Con los dos paquetes, HAB-05 está cerrado.

## Cómo se prueba

```bash
pnpm --filter @coddvisor/nucleo pruebas
```

Las pruebas están en `pruebas/`. `dinero.tipos.ts` no se ejecuta: lo revisa
`tsc`, y falla si algo que no debe compilar llega a compilar.
