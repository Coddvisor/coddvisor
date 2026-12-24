# Formularios: React Hook Form frente a TanStack Form

Fecha: 2026-12-23
Autor: DR
Cumple: EX-17

Es el informe de la tarea T1 de «El tema y los primeros componentes de la
app», la prueba T4 de la investigación del stack. La tarea está en
`arquitectura/funciones/2026-12-11-tema-y-componentes-de-la-app/tareas.md`.

Responde dos preguntas. Qué librería de formularios usa el sistema. Y si el
campo de texto del teléfono puede ser controlado, como dice la decisión 5 del
plan.

El código está en `bench/formularios/`, y se repite con las órdenes de su
`LEEME.md`. Las tablas de esta página las escribe `npm run tablas` con lo
medido. Los datos están al lado, en los archivos `formularios-*.json`.

## La respuesta corta

- **La librería: React Hook Form.** Las reglas se le dan una sola vez, como un
  esquema de Zod. Así, cada tecla vuelve a dibujar solo el campo donde se
  escribe, se valide cuando se valide. Medido en el navegador y en el
  simulador de iPhone.
- **TanStack Form logra lo mismo solo con las reglas repartidas campo por
  campo.** Con el esquema entero, después de un envío con errores cada tecla
  vuelve a dibujar los diez campos. Medido en los dos lados.
- **En lo demás empatan, o la diferencia es chica.** Los tipos de las dos pasan
  con TypeScript 7. El registro por tipo de campo sale con las dos, con un
  esfuerzo parecido.
- **El peso depende del lado.** En Hermes, TanStack Form pesa 42 KiB menos
  (unos 14 con gzip). En el navegador, React Hook Form pesa 23 KiB menos (1.4
  con gzip).
- **El campo de texto del teléfono puede seguir controlado**, con lo medido en
  el simulador de iPhone. Cada tecla le cuesta a JavaScript cerca de un
  milisegundo, controlado o no. Con JavaScript ocupado 100 ms de más por tecla,
  lo escrito llega entero igual. Falta confirmarlo en Android.
- **`inputMode` y `enterKeyHint` se llaman igual y aceptan lo mismo** en la web
  y en el teléfono. **`autoComplete` se llama igual, pero no acepta lo mismo:**
  dos de los nueve valores que la web usa hoy no existen en el teléfono. Leído
  en los tipos.
- **Falta Android.** Lo que pedía un teléfono se midió en un simulador de
  iPhone. Al medir, esta Mac no tenía el kit de Android. Llegó el mismo día,
  más tarde, y las órdenes para el emulador quedaron escritas.

## Cómo leer las cifras

| Dónde | Qué quiere decir |
|---|---|
| **navegador** | Medido en Chromium sin ventana, manejado con Playwright, con la página en su versión final (`vite build`). En una Mac con procesador M4 |
| **simulador de iPhone** | Medido en un simulador de iPhone, con la app en su versión final, sin modo de desarrollo, manejada con Maestro. En la misma Mac. No es un emulador de Android ni un teléfono |
| **sin aparato** | Medido en la Mac, sin navegador ni simulador: `expo export` para el peso y `tsc` para los tipos |
| **leído** | Leído en los tipos o en el código de las librerías instaladas. Dice si además se comprobó al compilar |
| **visto a mano** | Visto en el simulador al probar. Ningún programa lo comprueba |
| **sin medir** | No se pudo medir. Dice por qué |

Tres palabras que se repiten:

- **Controlado:** React le dice al campo qué texto mostrar después de cada
  tecla. **No controlado:** el campo guarda su texto y solo avisa.
- **Hermes:** el motor de JavaScript de la app del teléfono.
- **KiB:** 1,024 bytes.

## Qué se probó

Un formulario de diez campos, uno por cada tipo de campo que el catálogo de la
web tiene hoy (`paquetes/ui-web/src/Campos.tsx`). El campo de texto va con
cinco teclados: números, texto, correo, teléfono y decimales. Los demás son el
de varias líneas, el selector, la elección de una, el grupo de casillas y la
casilla sola.

- **Las reglas** van una sola vez, con Zod 4.6.7 (`comun/esquema.ts`).
- **Los textos** salen todos del catálogo de verdad (`paquetes/textos`): las
  etiquetas, las ayudas, los errores y el botón. La prueba no escribe ninguna
  frase.
- **Los controles** cumplen un mismo contrato en los dos lados
  (`comun/controles.ts`) y son controlados, como pide la decisión 5.
- **El formulario se escribe una vez por librería** y corre igual en el
  navegador y en el teléfono: solo cambian los controles.

Se compararon cinco versiones:

| Versión | Qué es |
|---|---|
| Sin librería | Todo lo escrito vive en el formulario. Es la referencia |
| React Hook Form, campo controlado | 7.92.0, con `useController` y el validador oficial de Zod (`@hookform/resolvers` 7.0.21) |
| React Hook Form con «register» | Los campos de texto sin controlar. Solo existe en la web |
| TanStack Form, esquema entero | 1.33.6, con el esquema dado al formulario |
| TanStack Form, regla por campo | 1.33.6, con la regla de cada campo dada a su campo |

Las cinco validan y envían bien en el **navegador**. Las cuatro que existen en
el teléfono, también en el **simulador de iPhone**. Al enviar el formulario
vacío, cada campo muestra su error con la frase del catálogo. Al llenarlo
bien, no queda ningún error y sale lo que devuelve el esquema.

<!-- tabla:iphone-funciona -->
**Valida y envía en el simulador de iPhone**

| Versión | Enviar vacío muestra cada error con su frase, y enviar lleno entrega lo del esquema |
|---|---|
| Sin librería | sí |
| React Hook Form, campo controlado | sí |
| TanStack Form, esquema entero | sí |
| TanStack Form, regla por campo | sí |
<!-- fin:iphone-funciona -->

## 1. Cuántas veces se vuelve a dibujar por tecla

**Cómo se midió.** Cada componente suma uno cada vez que React lo dibuja
(`comun/medicion.ts`). Se escribe letra por letra en el campo del nombre del
negocio, y se divide entre las teclas.

Cada celda dice tres cosas: cuántas veces se dibujó el formulario, cuántas el
campo donde se escribe y cuántas, sumados, los otros nueve campos. Lo ideal es
0 + 1 + 0.

Se midió en tres momentos. Antes de enviar. Después de enviar el formulario
vacío, cuando cada tecla vuelve a validar. Y con el formulario puesto a
validar en cada cambio desde el principio.

En el **navegador**, con 100 teclas por celda:

<!-- tabla:web-dibujos -->
**Dibujos por tecla en el navegador (Chromium 160.0.8195.19; formulario + el campo + los otros nueve)**

| Versión | Antes de enviar | Después de un envío con errores | Validando en cada cambio |
|---|---|---|---|
| Sin librería | 1 + 1 + 9 | 1 + 1 + 9 | 1 + 1 + 9 |
| React Hook Form, campo controlado | 0 + 1 + 0 | 0 + 1.01 + 0 | 0 + 1 + 0 |
| React Hook Form con «register» (solo web) | 0 + 0 + 0 | 0 + 0.01 + 0 | 0 + 0 + 0 |
| TanStack Form, esquema entero | 0 + 1 + 0 | 0 + 1 + 9 | 0 + 1 + 9 |
| TanStack Form, regla por campo | 0 + 1 + 0 | 0 + 1 + 0 | 0 + 1 + 0 |
<!-- fin:web-dibujos -->

En el **simulador de iPhone**, con 20 teclas por celda:

<!-- tabla:iphone-dibujos -->
**Dibujos por tecla en el simulador de iPhone (iPhone 17e, iOS 27.3; formulario + el campo + los otros nueve)**

| Versión | Antes de enviar | Después de un envío con errores | Validando en cada cambio |
|---|---|---|---|
| Sin librería | 1 + 1 + 9 | 1 + 1 + 9 | 1 + 1 + 9 |
| React Hook Form, campo controlado | 0 + 1 + 0 | 0 + 1.05 + 0 | 0 + 1 + 0 |
| TanStack Form, esquema entero | 0 + 1 + 0 | 0 + 1 + 9 | 0 + 1 + 9 |
| TanStack Form, regla por campo | 0 + 1 + 0 | 0 + 1 + 0 | 0 + 1 + 0 |
<!-- fin:iphone-dibujos -->

**Qué dice.** Sale lo mismo en los dos lados.

- **React Hook Form dibuja solo el campo donde se escribe**, en los tres
  momentos. El 1.01 y el 1.05 son un dibujo de más, una sola vez: cuando la
  primera letra borra el error del campo.
- **TanStack Form dibuja igual de poco antes de enviar.** Cuando ya valida,
  depende de dónde se le dieron las reglas. Con el esquema entero, cada tecla
  vuelve a dibujar también los otros nueve campos. Cada revisión arma de nuevo
  el error de todos los campos que están mal. Con la regla de cada campo dada
  a su campo, dibuja solo el campo donde se escribe.
- **Sin librería se dibuja todo siempre:** el formulario y los diez campos, en
  cada tecla.
- **Con «register» no se dibuja nada**, porque el navegador guarda lo escrito.
  No existe en el teléfono: React Native no tiene dónde enlazarlo.

Validar en cada cambio deja ver otra diferencia. Después de escribir en un
solo campo, estos son los errores a la vista en los otros nueve, que la
persona todavía no tocó (**navegador**):

<!-- tabla:web-errores -->
**Errores a la vista en los otros nueve campos después de escribir, validando en cada cambio (navegador)**

| Versión | Errores a la vista |
|---|---|
| Sin librería | 9 |
| React Hook Form, campo controlado | 0 |
| React Hook Form con «register» (solo web) | 0 |
| TanStack Form, esquema entero | 9 |
| TanStack Form, regla por campo | 0 |
<!-- fin:web-errores -->

La prueba dibuja todo error que la librería guarda. Con el esquema entero,
TanStack Form guarda el error de los diez campos en cuanto valida. Para no
mostrar los de un campo sin tocar, ese campo tiene que mirar si lo tocaron
(`isTouched`). React Hook Form revisa el mismo esquema, pero guarda solo el
error del campo que cambió: no hay nada que esconder.

En el teléfono, un dibujo por tecla es lo máximo. Cuando las teclas llegan más
rápido de lo que JavaScript las atiende, React Native junta varias en un solo
dibujo. Se ve en el punto 4.

## 2. El peso en Hermes

**Cómo se midió.** **Sin aparato**, con `expo export`. Esa orden arma el
JavaScript de la app y lo convierte al código de bytes de Hermes, igual que al
compilar. Se exportó la app tres veces, cada vez con una sola versión del
formulario.

Lo que pesa cada librería es lo que su versión suma sobre la del formulario
sin librería. Esa base ya trae React, React Native, Zod y el catálogo de
textos. El mapa de cada exportación confirma que cada versión trae solo su
librería. El gzip da una idea de lo que suma a la descarga de la app.

<!-- tabla:peso-android -->
**Peso en Hermes, exportado para Android (KiB del archivo .hbc)**

| Versión | La app entera | Suma sobre el formulario a mano | Suma con gzip | Módulos |
|---|---|---|---|---|
| Sin librería | 1,806.7 | — | — | 689 |
| React Hook Form | 1,992.8 | 186.1 | 76.4 | 693 |
| TanStack Form | 1,950.4 | 143.7 | 61.9 | 738 |
<!-- fin:peso-android -->

<!-- tabla:peso-ios -->
**Peso en Hermes, exportado para iPhone (KiB del archivo .hbc)**

| Versión | La app entera | Suma sobre el formulario a mano | Suma con gzip | Módulos |
|---|---|---|---|---|
| Sin librería | 1,802.8 | — | — | 691 |
| React Hook Form | 1,988.8 | 186.0 | 75.9 | 695 |
| TanStack Form | 1,946.7 | 143.9 | 62.2 | 740 |
<!-- fin:peso-ios -->

Como referencia, lo mismo en el **navegador**, con lo que arma Vite:

<!-- tabla:web-peso -->
**Peso en el navegador: lo que cada versión suma a la página con el formulario a mano**

| Versión | KiB | KiB con gzip |
|---|---|---|
| React Hook Form | 44.2 | 15.0 |
| React Hook Form con «register» (solo web) | 45.5 | 15.6 |
| TanStack Form | 67.2 | 16.4 |
<!-- fin:web-peso -->

**Qué dice.** En el teléfono, TanStack Form pesa 42 KiB menos que React Hook
Form con su validador: unos 14 con gzip. En el navegador es al revés: React Hook
Form pesa 23 KiB menos, y solo 1.4 con gzip.

Frente a los 1,800 KiB de la app, ninguna de las dos pesa mucho. TanStack Form
suma un 8 % y React Hook Form, un 10 %.

La diferencia entre los dos lados se explica por cómo se arma cada paquete.
Esto se deduce de los archivos que entraron: no se midió aparte. De React Hook
Form entran al teléfono cuatro archivos: dos de la librería y dos de su
validador. De TanStack Form entran 49 archivos chicos: 45 suyos y 4 de una
librería que usa por dentro. Vite deja fuera lo que no se usa de un archivo;
Metro, el que arma la app, mete el archivo entero.

## 3. Los tipos con TypeScript 7

**Cómo se midió.** **Sin aparato**, con `tsc` 7.0.2 y las exigencias del
monorepo: `strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`,
`erasableSyntaxOnly` y `verbatimModuleSyntax`. Cada versión del formulario se
revisó sola.

Las instancias son las veces que el compilador tuvo que armar un tipo
genérico. Cuanto más altas, más trabajo le da la librería.

<!-- tabla:tipos -->
**Tipos con TypeScript 7.0.2**

| Versión | Pasa | Pasa sin saltarse los tipos de la librería | Tipos | Instancias | Segundos de revisión |
|---|---|---|---|---|---|
| Sin librería | sí | sí | 12,647 | 6,728 | 0.010 |
| React Hook Form | sí | sí | 21,281 | 29,401 | 0.018 |
| TanStack Form | sí | sí | 14,835 | 17,568 | 0.012 |
<!-- fin:tipos -->

**Qué dice.** Las dos pasan, también cuando se revisan los tipos de la propia
librería. React Hook Form le da más trabajo al compilador. Con TypeScript 7 no
se nota: la revisión de un formulario tarda centésimas de segundo con
cualquiera de las dos.

La prueba entera se revisó como compila la app del teléfono
(`aplicaciones/movil/tsconfig.json`). Las dos librerías se revisaron además
como compila la web, con `nodenext` (`paquetes/ui-web/tsconfig.json`). Pasan
de las dos formas. Un caso de control con una afirmación falsa frena la
revisión.

En la parte del teléfono, sin saltarse los tipos de las librerías, aparecen
errores de React Native contra los tipos del navegador. El monorepo también
se los salta. Ninguno es de las librerías de formularios.

Lo que los tipos de cada una atrapan. Está **leído** y comprobado al compilar,
en `medir/tipos/rhf.tipos.tsx` y `medir/tipos/tanstack.tipos.tsx`:

| Caso | React Hook Form | TanStack Form |
|---|---|---|
| Un nombre de campo que no existe | No compila | No compila |
| Leer el valor de un campo con otro tipo | No compila | No compila |
| Avisar un cambio con un valor de otro tipo | Compila: el aviso de cambio acepta cualquier cosa | No compila |
| El componente de texto puesto en un campo de sí o no | Se puede impedir: un componente puede pedir solo los campos de su tipo (`FieldPathByValue`) | Compila: el registro no mira el tipo del campo |
| Un componente que no está en el registro | No aplica: el registro se arma a mano | No compila |
| Lo que recibe el envío | Lo que sale del esquema, ya transformado | Lo escrito: hay que pasarlo otra vez por el esquema |
| Una casilla que solo vale marcada, con `z.literal(true)` | No compila: pide que el formulario abra con la casilla marcada. Se escribe `z.boolean()` con su regla | Compila |
| El mensaje del error | Un texto cualquiera: no sabe que es una clave | Un texto cualquiera: no sabe que es una clave |

## 4. La demora al escribir en un `TextInput` controlado

**Cómo se midió.** En el **simulador de iPhone**, con React Native 0.88.2 y
Hermes. La demora de una tecla va desde que JavaScript recibe el cambio hasta
que React termina de dibujar el campo con la letra nueva. No incluye lo que
tarda el aparato en pintar la pantalla.

Maestro escribe 40 letras de corrido en el campo del nombre del negocio, con
el campo controlado y sin controlar:

<!-- tabla:iphone-milisegundos -->
**Milisegundos por tecla en el simulador de iPhone, escribiendo de corrido y sin carga: mediana (p95)**

| Versión | Controlado | No controlado |
|---|---|---|
| Sin librería | 1.94 (2.51) | 1.06 (1.65) |
| React Hook Form, campo controlado | 0.52 (1.67) | 0.51 (0.83) |
| TanStack Form, esquema entero | 0.98 (1.12) | 1.03 (1.34) |
| TanStack Form, regla por campo | 1.08 (1.36) | 1.04 (1.20) |
<!-- fin:iphone-milisegundos -->

Después repite con 100 ms de trabajo de más por tecla, para imitar un
JavaScript que no da abasto. Y revisa que lo escrito llegue entero. La carga
es de mentira: ocupa a JavaScript, no al aparato.

<!-- tabla:iphone-carga -->
**Con 100 ms de trabajo de más por tecla en el simulador de iPhone, al escribir 40 letras de corrido**

| Versión | Controlado | No controlado |
|---|---|---|
| Sin librería | Llegó entero; 40 cambios, 5 dibujos del campo | Llegó entero; 40 cambios, 5 dibujos del campo |
| React Hook Form, campo controlado | Llegó entero; 40 cambios, 5 dibujos del campo | Llegó entero; 40 cambios, 5 dibujos del campo |
| TanStack Form, esquema entero | Llegó entero; 40 cambios, 5 dibujos del campo | Llegó entero; 40 cambios, 5 dibujos del campo |
| TanStack Form, regla por campo | Llegó entero; 40 cambios, 5 dibujos del campo | Llegó entero; 40 cambios, 5 dibujos del campo |
<!-- fin:iphone-carga -->

Lo que esperó cada tecla antes de llegar a JavaScript, sin carga. Sale de la
hora que trae el propio evento de React Native:

<!-- tabla:iphone-espera -->
**Espera de la tecla antes de llegar a JavaScript en el simulador de iPhone, sin carga: mediana (p95) en milisegundos**

| Versión | Controlado | No controlado |
|---|---|---|
| Sin librería | 4.54 (7.15) | 2.54 (4.23) |
| React Hook Form, campo controlado | 4.05 (9.84) | 3.71 (5.81) |
| TanStack Form, esquema entero | 4.37 (5.46) | 4.57 (7.10) |
| TanStack Form, regla por campo | 4.52 (6.62) | 4.48 (5.97) |
<!-- fin:iphone-espera -->

**Qué dice.**

- **Controlar el campo no lo hizo más lento.** Sin carga, una tecla le cuesta
  a JavaScript entre medio milisegundo y uno con las dos librerías. Entre
  controlado y no controlado, la diferencia es de centésimas.
- **Con JavaScript ocupado no se perdió ninguna letra.** Las letras llegan más
  rápido de lo que JavaScript las atiende, y React Native junta varios cambios
  en un solo dibujo. Al final el campo tiene todo lo escrito, controlado o no,
  con las cuatro versiones.
- **La espera antes de JavaScript es del aparato**, no de la librería: es
  parecida en todas las versiones.
- **La decisión 5 no se rompe con lo medido.** El campo controlado ni se
  retrasó ni perdió letras en el simulador de iPhone. Falta lo que más pesa
  para esa decisión, que es Android.

Cuando el formulario ya valida, la librería sí se nota. Los mismos
milisegundos, escribiendo letra por letra, en los tres momentos del punto 1:

<!-- tabla:iphone-milisegundos-por-momento -->
**Milisegundos por tecla en el simulador de iPhone, letra por letra, con el campo controlado: mediana (p95)**

| Versión | Antes de enviar | Después de un envío con errores | Validando en cada cambio |
|---|---|---|---|
| Sin librería | 1.07 (1.42) | 1.34 (1.78) | 1.29 (2.24) |
| React Hook Form, campo controlado | 0.45 (0.74) | 0.54 (0.64) | 0.54 (0.75) |
| TanStack Form, esquema entero | 0.71 (1.35) | 2.43 (2.99) | 2.21 (2.72) |
| TanStack Form, regla por campo | 0.69 (0.89) | 0.72 (0.85) | 0.70 (0.95) |
<!-- fin:iphone-milisegundos-por-momento -->

TanStack Form con el esquema entero tarda unas cuatro veces más que React Hook
Form cuando cada tecla valida. Con la regla por campo, tarda parecido.

**Cuánto confiar en estos milisegundos.** Se midió dos veces el mismo día.
Entre una tanda y la otra, la mediana de un mismo caso cambió hasta un
milisegundo. La Mac estaba compartida con otras tareas, que por momentos
ocuparon todo el procesador. Las diferencias de décimas entre versiones no
dicen nada. Lo que se repitió en las dos tandas es el orden entre ellas y que
ninguna letra se perdió.

Se midió con el corrector, las mayúsculas automáticas y la ortografía del
teclado apagados, y con Maestro escribiendo. Una persona con el corrector
prendido puede dar otro resultado.

En el **navegador**, como referencia, los milisegundos por tecla después de un
envío con errores, que es cuando más se trabaja:

<!-- tabla:web-milisegundos -->
**Milisegundos por tecla en el navegador, después de un envío con errores: mediana (p95)**

| Versión | Sin freno | Con freno ×4 |
|---|---|---|
| Sin librería | 0.26 (0.45) | 1.11 (2.01) |
| React Hook Form, campo controlado | 0.28 (0.43) | 1.18 (1.82) |
| React Hook Form con «register» (solo web) | no dibuja; 0.16 (0.26) en el manejador | no dibuja; 0.68 (1.13) en el manejador |
| TanStack Form, esquema entero | 0.49 (1.18) | 2.24 (3.24) |
| TanStack Form, regla por campo | 0.24 (0.47) | 0.95 (1.41) |
<!-- fin:web-milisegundos -->

Sin freno, la mediana de todas queda por debajo de medio milisegundo. Con el
procesador frenado cuatro veces, TanStack Form con el esquema entero tarda el
doble que las demás. No es solo por dibujar los diez campos: la versión sin
librería también los dibuja, y tarda la mitad.

## 5. `inputMode`, `autoComplete` y `enterKeyHint`

**Cómo se midió.** **Leído** en los tipos de React para la web
(`@types/react` 19.3.4) y en los de React Native 0.88.2, y comprobado al
compilar. Cada fila de la tabla es una afirmación de
`medir/tipos/nombres.tipos.ts`, que solo compila si es cierta.

En el **navegador**, además, `medir/web.mjs` comprueba que las tres opciones
llegan a la página con el valor pedido.

| Opción | ¿Se llama igual? | ¿Acepta lo mismo? |
|---|---|---|
| `inputMode` | Sí | Sí: los mismos ocho valores (`none`, `text`, `decimal`, `numeric`, `tel`, `search`, `email`, `url`) |
| `enterKeyHint` | Sí | Sí: los mismos siete valores (`enter`, `done`, `go`, `next`, `previous`, `search`, `send`). React Native avisa en sus tipos que `previous` es de Android y `enter` de iPhone |
| `autoComplete` | Sí | No. La web acepta cualquier texto. El teléfono, solo los valores de su lista |

La web de Talento usa hoy nueve valores de `autoComplete`. Siete valen también
en el teléfono: `off`, `name`, `organization`, `street-address`, `tel`,
`one-time-code` y `current-password`. Dos no existen ahí con ese nombre:
`bday`, la fecha de nacimiento, y `address-level3`, el distrito. El teléfono
tiene nombres propios, como `birthdate-full` y `postal-address-locality`.

**Visto a mano** en el simulador de iPhone: las opciones cambian el teclado.
Con `tel` sale el teclado de teléfono, y con `decimal`, el de números con
punto. En esos dos teclados aparece un botón «Next» o «Done», según
`enterKeyHint`. Sale en inglés porque la app de la prueba no está traducida.

**Qué dice.** El campo de texto puede tener las tres opciones con el mismo
nombre en los dos lados, como quiere la decisión 5. `inputMode` y
`enterKeyHint` se pasan tal cual. Para `autoComplete`, el contrato común tiene
que ser una lista de valores con nombre, y cada lado la traduce a lo suyo. Si
se deja como texto libre, lo que vale en la web puede no valer en el teléfono.

## Lo demás que salió

**El registro por tipo de campo.** Sale con las dos. TanStack Form lo trae
hecho: `createFormHook` recibe un componente por tipo, y cada campo los ofrece
ya enlazados. Con React Hook Form se arma a mano: un componente por tipo, que
se enlaza con `useController`. En esta prueba costaron parecido: seis
componentes de unas doce líneas cada uno. El de TanStack Form no revisa que el
componente corresponda al tipo del campo.

**Las claves de error del catálogo.** El mensaje de cada regla de Zod es una
clave, y quien dibuja el error pide su frase. Funciona igual con las dos. La
prueba usó siete claves que ya existen:

- `talento.abrir.errores.obligatorio` y `talento.abrir.errores.faltan`;
- `identidad.errores.ruc_mal_escrito`;
- `talento.integrantes.correo_falta`;
- `talento.perfil.celular_no_vale`;
- `talento.editor.sueldo_no_se_entiende`;
- `talento.postular.acepte`.

Una clave que no existe no compila. Lo cuida la lista de errores de la prueba
(`comun/definicion.ts`), no Zod, que acepta cualquier texto. Ninguna de las
dos librerías sabe que el error es una clave: lo guardan como un texto, y la
prueba lo comprueba al dibujarlo.

**Las claves que faltarían.** Las frases de siempre de un formulario hoy
existen solo dentro de los textos de Talento: «Complete este dato.», «Faltan
datos…», y el correo, el celular o el importe mal escritos. La app del sistema
no carga esos textos (`paquetes/textos/movil.ts`). El primer formulario del
sistema va a necesitar esas cinco frases en un espacio que la app sí cargue.

**Lo enviado.** React Hook Form le entrega al envío lo que sale del esquema:
el nombre ya sin espacios a los lados. TanStack Form entrega lo escrito, y el
formulario lo tiene que pasar otra vez por el esquema.

**Zod pesa más que cualquiera de las dos librerías.** En el **navegador**, el
archivo que lo trae, con las reglas del formulario, pesa 77 KiB: 22 con gzip.
Va en la base que se resta, porque las tres versiones lo usan. La web de
Talento hoy no importa el esquema, justo para no bajar ese peso (skill
`pantalla`). Un formulario con cualquiera de las dos librerías y el esquema de
Zod lo baja.

**El foco al primer error.** En el **navegador**, después de enviar el
formulario vacío, con «register» el foco quedó en el primer campo con error:
React Hook Form lo lleva solo. Con las otras cuatro versiones el foco no quedó
en ningún campo. De ahí no sale que con el campo controlado haya que llevarlo
a mano. En esta prueba, el campo controlado no le presta su referencia a React
Hook Form.

## Lo que no se midió

- **El emulador de Android**, que es lo que pide la tarea. Al medir, esta Mac
  no tenía el kit de Android. Llegó el 23-dic-2026 por la noche, todavía sin
  su primera compilación, que baja varios GB. Falta correr en el emulador lo
  mismo que en el simulador de iPhone.
  Sobre todo, la demora del campo controlado y sin controlar. Las órdenes están en `bench/formularios/LEEME.md`. El peso en
  Hermes para Android sí se midió, porque no pide aparato.
- **Un Android de gama baja de verdad.** El simulador corre en un procesador
  mucho más rápido que el teléfono de una tienda. Sus milisegundos sirven para
  comparar las versiones entre sí, no para saber cuánto tarda ese teléfono.
  Ninguna tarea tiene hoy a su cargo medir el campo de texto en el aparato de
  referencia: T6 mide la tabla.
- **Lo que ve el ojo.** Se midió el tiempo de JavaScript y que el texto llegue
  entero, no cuánto tarda la letra en pintarse. React Native mide hasta el
  pintado algunos eventos, y el cambio de texto de un campo no está entre
  ellos. **Leído** en su código (`EventPerformanceLogger.cpp`). La tecla sí
  está en esa lista: no se probó medir por ahí.
- **Una persona escribiendo**, con el corrector y las mayúsculas automáticas
  prendidos.
- **Un campo que cambia lo que se escribe**, como pasarlo a mayúsculas o dejar
  solo números. Ahí es donde un campo controlado puede parpadear.
- **La validación que espera a un servidor.**
- **Los campos que se repiten en una lista**, como las líneas de una venta.
- **Un formulario de cincuenta campos.**
- **Otras versiones.** React Hook Form 7.93.0 y 7.94.0 salieron en diciembre.
  Se midió la 7.92.0, que es la que el repositorio ya usa. TanStack Form 2
  está en pruebas. **Leído** en el registro de npm el 23-dic-2026.

## Para quien arma la solicitud de S0

- **`arquitectura/consultas/stack.json`:** «React Hook Form» se queda como la
  librería de formularios, ya sin el tema T4 pendiente, con su validador de
  Zod (`@hookform/resolvers`).
- **La sección 8 de `investigacion-del-stack-indice.md`:** T4 queda resuelto
  con esta página, y falta su parte de Android.
- **La skill `pantalla`** no cambia: ya dice React Hook Form con el esquema de
  Zod y un registro por tipo de campo.
- **La decisión 5 del plan** sigue en pie con lo medido: el campo controlado.
  Queda por confirmar en Android.
- **El contrato del campo de texto:** `autoComplete` como una lista de valores
  con nombre, no como texto libre.
- **Un pedido:** que medir en Android tenga una tarea y alguien a cargo. Son
  dos mediciones: en el emulador, con las órdenes del `LEEME.md`, y en el
  aparato de referencia cuando se compre. Hoy no son de nadie.

La fila para la tabla «Qué hay» de `bench/LEEME.md`:

```text
| `formularios/` | La prueba T4 del 23-dic-2026: el mismo formulario de diez campos, uno por tipo de campo, con Zod y las claves de error del catálogo de textos, hecho con React Hook Form y con TanStack Form, en el navegador (Vite) y en el teléfono (Expo 58, en un simulador de iPhone). Mide los dibujos por tecla, el peso en Hermes, los tipos con TypeScript 7, la demora del campo controlado y sin controlar, y los nombres de `inputMode`, `autoComplete` y `enterKeyHint`. Tiene su propio `package.json`, pide Node 26 y se repite con su `LEEME.md`. Su informe está en `resultados/formularios.md` |
```

La marca de T1 en `tareas.md` tiene dos partes. Cambiar `- [ ] T1` por
`- [x] T1`. Y agregar ` (hecha por DR, 2026-12-23)` al final de su «Hecho
cuando». Antes de ponerla, conviene decidir si T1 se da por hecha con el
simulador de iPhone: la tarea pide el emulador.

## De dónde sale cada cifra

| Cifra | Programa | Dónde corre | Datos |
|---|---|---|---|
| Dibujos y milisegundos por tecla, y peso, en el navegador | `medir/web.mjs` | Navegador | `formularios-web.json` |
| Peso en Hermes | `medir/peso.mjs` | Sin aparato | `formularios-peso.json` |
| Tipos | `medir/tipos.mjs` y `medir/tipos/` | Sin aparato | `formularios-tipos.json` |
| Dibujos y milisegundos por tecla en el teléfono | `medir/telefono.mjs` y `flujos/` | Simulador de iPhone | `formularios-iphone.json` |
| Lo mismo en Android | `medir/telefono.mjs android` | Sin medir | `formularios-android.json`, cuando se corra |
| Los teclados del simulador | Ninguno | Visto a mano | No hay |
