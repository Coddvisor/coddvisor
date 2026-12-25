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

La app de Android se compiló con el NDK 27.1, las herramientas de compilar 36
y 37, y la plataforma 37. Los bajó sola la primera compilación.

## La respuesta corta

- **La librería: React Hook Form.** Las reglas se le dan una sola vez, como un
  esquema de Zod. Así, cada tecla vuelve a dibujar solo el campo donde se
  escribe, se valide cuando se valide. Medido en el navegador, en el simulador
  de iPhone y en el emulador de Android.
- **TanStack Form logra lo mismo solo con las reglas repartidas campo por
  campo.** Con el esquema entero, después de un envío con errores cada tecla
  vuelve a dibujar los diez campos. Medido en los tres.
- **En lo demás empatan, o la diferencia es chica.** Los tipos de las dos pasan
  con TypeScript 7. El registro por tipo de campo sale con las dos, con un
  esfuerzo parecido.
- **El peso depende del lado.** En Hermes, TanStack Form pesa 42 KiB menos
  (unos 14 con gzip). En el navegador, React Hook Form pesa 23 KiB menos (1.4
  con gzip).
- **El campo de texto del teléfono puede seguir controlado**, con lo medido en
  el simulador de iPhone y en el emulador de Android. Con las dos librerías, la
  mediana de lo que una tecla le cuesta a JavaScript va de medio milisegundo a
  dos, controlado o no. Con JavaScript atrasado a propósito más de un segundo,
  lo escrito llegó entero igual. Falta confirmarlo en un Android de verdad.
- **`inputMode` y `enterKeyHint` se llaman igual y aceptan lo mismo** en la web
  y en el teléfono. **`autoComplete` se llama igual, pero no acepta lo mismo:**
  dos de los nueve valores que la web usa hoy no existen en el teléfono. Leído
  en los tipos.
- **Falta un teléfono de verdad.** Lo que pedía un teléfono se midió en un
  simulador de iPhone y en el emulador de Android del repositorio. Los dos
  corren en una Mac mucho más rápida que el Android de una tienda.

## Cómo leer las cifras

| Dónde | Qué quiere decir |
|---|---|
| **navegador** | Medido en Chromium sin ventana, manejado con Playwright, con la página en su versión final (`vite build`). En una Mac con procesador M4 |
| **simulador de iPhone** | Medido en un simulador de iPhone, con la app en su versión final, sin modo de desarrollo, manejada con Maestro. En la misma Mac. No es un emulador de Android ni un teléfono |
| **emulador de Android** | Medido en el emulador de Android del repositorio (Android 10), con la app en su versión final, manejada con Maestro. En la misma Mac. No es un teléfono |
| **sin aparato** | Medido en la Mac, sin navegador ni simulador: `expo export` para el peso y `tsc` para los tipos |
| **leído** | Leído en los tipos o en el código de las librerías instaladas. Dice si además se comprobó al compilar |
| **visto a mano** | Visto en el simulador al probar. Ningún programa lo comprueba |
| **sin medir** | No se pudo medir. Dice por qué |

Las palabras que se repiten:

- **Controlado:** React le dice al campo qué texto mostrar después de cada
  tecla. **No controlado:** el campo guarda su texto y solo avisa.
- **Hermes:** el motor de JavaScript de la app del teléfono.
- **KiB:** 1,024 bytes.
- **Mediana:** de las teclas medidas, la del medio. La mitad tardó menos.
- **p95:** la tecla que solo 5 de cada 100 superan. Muestra las lentas sin
  quedarse con la peor.
- **Con carga:** la prueba le suma a cada tecla un trabajo de mentira, para
  atrasar a JavaScript.
- **Carga de la computadora:** cuántos programas esperan procesador en la Mac
  donde se mide. No es lo mismo que la carga de la prueba.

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
el teléfono, también en el **simulador de iPhone** y en el **emulador de
Android**. Al enviar el formulario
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

<!-- tabla:android-funciona -->
**Valida y envía en el emulador de Android**

| Versión | Enviar vacío muestra cada error con su frase, y enviar lleno entrega lo del esquema |
|---|---|
| Sin librería | sí |
| React Hook Form, campo controlado | sí |
| TanStack Form, esquema entero | sí |
| TanStack Form, regla por campo | sí |
<!-- fin:android-funciona -->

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

En el **emulador de Android**, con 20 teclas por celda:

<!-- tabla:android-dibujos -->
**Dibujos por tecla en el emulador de Android (Android 10, Android SDK built for arm64, arm64-v8a; formulario + el campo + los otros nueve)**

| Versión | Antes de enviar | Después de un envío con errores | Validando en cada cambio |
|---|---|---|---|
| Sin librería | 1 + 1 + 9 | 1 + 1 + 9 | 1 + 1 + 9 |
| React Hook Form, campo controlado | 0 + 1 + 0 | 0 + 1 + 0 | 0 + 1 + 0 |
| TanStack Form, esquema entero | 0 + 1 + 0 | 0 + 1 + 9 | 0 + 1 + 9 |
| TanStack Form, regla por campo | 0 + 1 + 0 | 0 + 1 + 0 | 0 + 1 + 0 |
<!-- fin:android-dibujos -->

**Qué dice.** Sale lo mismo en los tres lados.

- **React Hook Form dibuja solo el campo donde se escribe**, en los tres
  momentos. El 1.01 y el 1.05 son un dibujo de más, una sola vez: cuando la
  primera letra borra el error del campo. En Android no hubo ese dibujo de
  más.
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
rápido de lo que JavaScript las atiende, React junta varias en un solo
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

**Cómo se midió.** En el **simulador de iPhone** y en el **emulador de
Android**, con React Native 0.88.2 y Hermes. La demora de una tecla va desde
que JavaScript recibe el cambio hasta que React termina de dibujar el campo con
la letra nueva. No incluye lo que tarda el aparato en pintar la pantalla.

Maestro escribe 40 letras de corrido en el campo del nombre del negocio, con
el campo controlado y sin controlar:

<!-- tabla:iphone-milisegundos -->
**Milisegundos por tecla en el simulador de iPhone, escribiendo de corrido y sin carga: mediana (p95). Con «*», lo medido con la computadora cargada**

| Versión | Controlado | No controlado |
|---|---|---|
| Sin librería | 1.46 (2.19) | 1.62 (2.24) * |
| React Hook Form, campo controlado | 0.61 (0.75) | 0.67 (0.85) |
| TanStack Form, esquema entero | 0.96 (1.41) | 0.90 (1.25) * |
| TanStack Form, regla por campo | 1.03 (1.25) | 1.04 (1.47) * |
<!-- fin:iphone-milisegundos -->

<!-- tabla:android-milisegundos -->
**Milisegundos por tecla en el emulador de Android, escribiendo de corrido y sin carga: mediana (p95). Con «*», lo medido con la computadora cargada**

| Versión | Controlado | No controlado |
|---|---|---|
| Sin librería | 3.13 (6.44) | 4.98 (6.53) |
| React Hook Form, campo controlado | 1.45 (2.27) | 1.34 (7.94) |
| TanStack Form, esquema entero | 1.81 (5.39) | 1.92 (2.68) |
| TanStack Form, regla por campo | 1.39 (5.53) | 2.02 (6.23) * |
<!-- fin:android-milisegundos -->

Después repite con trabajo de más por tecla, para imitar un JavaScript que no
da abasto. Y revisa que lo escrito llegue entero. La carga es de mentira: ocupa
a JavaScript, no al aparato.

La carga tiene que durar más que el tiempo entre dos teclas, o JavaScript nunca
se atrasa. Ese tiempo depende de cómo escribe Maestro en cada aparato. La
tabla da un tope: lo que tardó toda la orden de escribir, repartido entre las
letras. El tiempo entre dos letras es menor.

<!-- tabla:telefonos-ritmo -->
**Cuánto tarda Maestro en escribir de corrido, sin carga: la mediana de los casos**

| Dónde | Letras | Segundos de toda la orden | Milisegundos por letra, como mucho |
|---|---|---|---|
| Simulador de iPhone | 40 | 2.4 | 60 |
| Emulador de Android | 40 | 5.4 | 134 |
<!-- fin:telefonos-ritmo -->

En el emulador de Android se probó primero con 100 ms de carga. JavaScript no
se atrasó: cada tecla esperó lo mismo que sin carga. Por eso ahí la carga es
de 400 ms. En el simulador de iPhone las letras llegan mucho más seguidas, y
alcanzan 100 ms.

La espera de cada celda dice cuánto se atrasó JavaScript: es la mediana de lo
que esperó cada tecla antes de que JavaScript la atendiera. Los dibujos son los
que había al leer lo medido. Con JavaScript atrasado, alguno llega después.

<!-- tabla:iphone-carga -->
**Con 100 ms de trabajo de más por tecla en el simulador de iPhone, al escribir 40 letras de corrido. La espera es la mediana de lo que esperó cada tecla antes de llegar a JavaScript. Con «*», lo medido con la computadora cargada**

| Versión | Controlado | No controlado |
|---|---|---|
| Sin librería | Llegó entero; 40 cambios, 5 dibujos del campo; espera de 1,191 ms | Llegó entero; 40 cambios, 5 dibujos del campo; espera de 1,194 ms * |
| React Hook Form, campo controlado | Llegó entero; 40 cambios, 5 dibujos del campo; espera de 1,191 ms * | Llegó entero; 40 cambios, 5 dibujos del campo; espera de 1,202 ms * |
| TanStack Form, esquema entero | Llegó entero; 40 cambios, 5 dibujos del campo; espera de 1,197 ms | Llegó entero; 40 cambios, 5 dibujos del campo; espera de 1,200 ms |
| TanStack Form, regla por campo | Llegó entero; 40 cambios, 5 dibujos del campo; espera de 1,207 ms | Llegó entero; 40 cambios, 5 dibujos del campo; espera de 1,197 ms |
<!-- fin:iphone-carga -->

<!-- tabla:android-carga -->
**Con 400 ms de trabajo de más por tecla en el emulador de Android, al escribir 40 letras de corrido. La espera es la mediana de lo que esperó cada tecla antes de llegar a JavaScript. Con «*», lo medido con la computadora cargada**

| Versión | Controlado | No controlado |
|---|---|---|
| Sin librería | Llegó entero; 40 cambios, 1 dibujo del campo; espera de 3,842 ms * | Llegó entero; 40 cambios, 1 dibujo del campo; espera de 4,423 ms * |
| React Hook Form, campo controlado | Llegó entero; 40 cambios, 1 dibujo del campo; espera de 5,561 ms * | Llegó entero; 40 cambios, 1 dibujo del campo; espera de 4,964 ms * |
| TanStack Form, esquema entero | Llegó entero; 40 cambios, 5 dibujos del campo; espera de 4,739 ms * | Llegó entero; 40 cambios, 6 dibujos del campo; espera de 4,223 ms * |
| TanStack Form, regla por campo | Llegó entero; 40 cambios, 9 dibujos del campo; espera de 3,289 ms * | Llegó entero; 40 cambios, 7 dibujos del campo; espera de 3,858 ms * |
<!-- fin:android-carga -->

Lo que esperó cada tecla antes de llegar a JavaScript, sin carga. Sale de la
hora que trae el propio evento de React Native:

<!-- tabla:iphone-espera -->
**Espera de la tecla antes de llegar a JavaScript en el simulador de iPhone, sin carga: mediana (p95) en milisegundos. Con «*», lo medido con la computadora cargada**

| Versión | Controlado | No controlado |
|---|---|---|
| Sin librería | 4.61 (6.50) | 3.99 (6.47) * |
| React Hook Form, campo controlado | 3.90 (5.43) | 4.69 (6.72) |
| TanStack Form, esquema entero | 4.38 (7.21) | 4.76 (6.39) * |
| TanStack Form, regla por campo | 4.15 (5.67) | 4.88 (7.29) * |
<!-- fin:iphone-espera -->

<!-- tabla:android-espera -->
**Espera de la tecla antes de llegar a JavaScript en el emulador de Android, sin carga: mediana (p95) en milisegundos. Con «*», lo medido con la computadora cargada**

| Versión | Controlado | No controlado |
|---|---|---|
| Sin librería | 14.15 (16.62) | 12.92 (15.52) |
| React Hook Form, campo controlado | 13.45 (15.66) | 14.57 (17.11) |
| TanStack Form, esquema entero | 16.50 (20.36) | 14.11 (17.21) |
| TanStack Form, regla por campo | 15.67 (18.45) | 14.22 (25.90) * |
<!-- fin:android-espera -->

**Qué dice.**

- **Controlar el campo no lo hizo más lento.** Sin carga, con las dos
  librerías, la mediana de lo que una tecla le cuesta a JavaScript va de medio
  milisegundo a dos. Entre controlado y no controlado no hay un lado que gane:
  las diferencias son de décimas, y van para los dos lados.
- **Con JavaScript atrasado no se perdió ninguna letra.** Ni en el simulador
  de iPhone ni en el emulador de Android, controlado o no, con las cuatro
  versiones. Y el atraso fue de verdad. Sin carga, una tecla espera entre 4 y
  5 ms en el iPhone y unos 15 en Android. Con carga esperó más de un segundo
  en el iPhone, y más de tres en Android.
- **Con JavaScript atrasado, React junta varios cambios en un solo dibujo.**
  Por eso hay menos dibujos que cambios.
- **La espera antes de JavaScript es del aparato**, no de la librería: sin
  carga, es parecida en todas las versiones. En el emulador de Android es más
  larga que en el simulador de iPhone.
- **La decisión 5 no se rompe con lo medido.** El campo controlado ni se
  retrasó ni perdió letras, en el simulador de iPhone ni en el emulador de
  Android. Falta un Android de gama baja de verdad.

Cuando el formulario ya valida, la librería sí se nota. Los mismos
milisegundos, escribiendo letra por letra, en los tres momentos del punto 1:

<!-- tabla:iphone-milisegundos-por-momento -->
**Milisegundos por tecla en el simulador de iPhone, letra por letra, con el campo controlado: mediana (p95). Con «*», lo medido con la computadora cargada**

| Versión | Antes de enviar | Después de un envío con errores | Validando en cada cambio |
|---|---|---|---|
| Sin librería | 1.05 (1.42) * | 1.24 (1.40) * | 1.22 (1.56) |
| React Hook Form, campo controlado | 0.46 (0.49) | 0.56 (0.66) | 0.56 (1.06) |
| TanStack Form, esquema entero | 0.65 (0.73) | 2.28 (2.61) | 2.24 (2.72) |
| TanStack Form, regla por campo | 0.69 (1.03) * | 0.71 (1.04) | 0.68 (1.03) |
<!-- fin:iphone-milisegundos-por-momento -->

<!-- tabla:android-milisegundos-por-momento -->
**Milisegundos por tecla en el emulador de Android, letra por letra, con el campo controlado: mediana (p95)**

| Versión | Antes de enviar | Después de un envío con errores | Validando en cada cambio |
|---|---|---|---|
| Sin librería | 1.24 (2.13) | 1.45 (2.03) | 2.06 (5.61) |
| React Hook Form, campo controlado | 0.55 (0.85) | 0.92 (1.38) | 0.91 (3.77) |
| TanStack Form, esquema entero | 1.33 (2.21) | 2.62 (4.04) | 3.49 (4.73) |
| TanStack Form, regla por campo | 0.79 (2.74) | 1.01 (2.85) | 1.08 (1.65) |
<!-- fin:android-milisegundos-por-momento -->

Cuando cada tecla valida, TanStack Form con el esquema entero es la más lenta
en los dos aparatos. Tarda varias veces lo que tarda React Hook Form:

<!-- tabla:telefonos-veces -->
**TanStack Form con el esquema entero frente a React Hook Form: cuántas veces tarda, según las medianas de las dos tablas de arriba**

| Dónde | Antes de enviar | Después de un envío con errores | Validando en cada cambio |
|---|---|---|---|
| Simulador de iPhone | 1.4 | 4.1 | 4.0 |
| Emulador de Android | 2.4 | 2.9 | 3.9 |
<!-- fin:telefonos-veces -->

Con la regla por campo, TanStack Form tarda parecido a React Hook Form.

**Cuánto confiar en estos milisegundos.** La Mac estaba compartida con otras
tareas, que por momentos ocuparon todo el procesador. Con la computadora
cargada, los milisegundos salen inflados. Por eso la medición anota la carga
de la computadora en cada caso. La Mac tiene 4 núcleos rápidos y 6 lentos. Con
más de 4 programas esperando procesador, lo medido puede caer en un núcleo
lento: esas cifras llevan «*».

<!-- tabla:iphone-carga-de-la-maquina -->
**Carga de la computadora mientras se medían los milisegundos por tecla en el simulador de iPhone**

| La más baja | La más alta | Núcleos rápidos de la computadora | Casos medidos | Casos con la computadora cargada (llevan «*») |
|---|---|---|---|---|
| 2.6 | 6.5 | 4 | 20 | 6 |
<!-- fin:iphone-carga-de-la-maquina -->

<!-- tabla:android-carga-de-la-maquina -->
**Carga de la computadora mientras se medían los milisegundos por tecla en el emulador de Android**

| La más baja | La más alta | Núcleos rápidos de la computadora | Casos medidos | Casos con la computadora cargada (llevan «*») |
|---|---|---|---|---|
| 1.5 | 12.1 | 4 | 20 | 1 |
<!-- fin:android-carga-de-la-maquina -->

**El emulador de Android** se midió en dos partes. Los casos sin carga, entre
las 20:54 y las 21:32, con la Mac libre casi todo el tiempo. Los casos con
carga, entre las 22:10 y las 22:27, con la Mac ocupada: su carga fue de 43 a
161. Por eso sus esperas llevan «*». De esos casos importa que lo escrito
llegó entero y que la espera fue de segundos, no su valor exacto. La hora de
cada tanda está en los datos.

Dos tandas de Android se midieron dos veces, y vale la segunda. Las dos
primeras cayeron en una ráfaga de otras tareas:

- **La tanda sin carga de TanStack Form con la regla por campo.** La primera
  se midió a las 21:13, y la carga de la computadora subió hasta 35 en medio.
- **La tanda con carga de TanStack Form con el esquema entero.** La primera
  vez, Maestro tardó 40 segundos en escribir las 40 letras, y JavaScript se
  atrasó mucho menos que en las demás. Lo escrito también llegó entero.

**El simulador de iPhone** se midió entre las 22:40 y las 23:11. Antes de cada
tanda, la medición esperó a que la Mac se desocupara. Aun así, la primera
tanda cayó en una ráfaga de otras tareas, con una carga de 44 a 65. Se repitió
al final, y vale la segunda.

En lo que quedó, la carga del iPhone fue de 2.6 a 6.5, como dice la tabla.
Parte de esa carga es de la propia medición: el simulador y Maestro también
ocupan procesador. Por eso varias cifras llevan «*» con una carga apenas mayor
que 4.

Una medición anterior del iPhone, de las 20:08, se descartó. Se hizo con la
Mac cargada y sin anotar la carga de cada caso. Sus datos quedaron en la
historia de la rama.

Lo demás que se descartó no está en el repositorio:

- las primeras tandas que se repitieron;
- la prueba de Android con 100 ms de carga;
- la carga de la Mac durante la medición de las 20:08.

Lo que este informe dice de ellas no se puede comprobar con los datos de al
lado.

Con 20 o 40 teclas por caso, las diferencias de décimas entre versiones no
dicen nada. Lo que salió igual en el navegador, en el simulador de iPhone y en
el emulador de Android sí dice algo. TanStack Form con el esquema entero es la
más lenta cuando cada tecla valida. Y ninguna letra se perdió.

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
En el emulador de Android no se miró el teclado.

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
existen solo dentro de los textos de Talento. Son cinco: «Complete este
dato.», «Faltan datos…», y las del correo, el celular y el importe mal
escritos. La app del sistema no carga esos textos
(`paquetes/textos/movil.ts`). El primer formulario del sistema las va a
necesitar en un espacio que la app sí cargue.

**Lo enviado.** React Hook Form le entrega al envío lo que sale del esquema:
el nombre ya sin espacios a los lados. TanStack Form entrega lo escrito, y el
formulario lo tiene que pasar otra vez por el esquema.

**Zod pesa más que cualquiera de las dos librerías.** En el **navegador**, el
archivo que lo trae, con las reglas del formulario, pesa 77 KiB: 22 con gzip.
Va en la base que se resta, porque las tres versiones lo usan. La web de
Talento hoy no importa el esquema, justo para no bajar ese peso (skill
`pantalla`). Un formulario con cualquiera de las dos librerías y el esquema de
Zod lo baja.

**El foco al primer error.** Visto en el **navegador**, después de enviar el
formulario vacío. Con «register», el foco quedó en el primer campo con error:
React Hook Form lo lleva solo. Con las otras cuatro versiones no quedó en
ningún campo. De ahí no sale que con el campo controlado haya que llevarlo a
mano. En esta prueba, el campo controlado no le presta su referencia a React
Hook Form.

## Lo que no se midió

- **Un Android de gama baja de verdad.** El simulador y el emulador corren en
  un procesador mucho más rápido que el teléfono de una tienda. Sus
  milisegundos sirven para comparar las versiones entre sí, no para saber
  cuánto tarda ese teléfono.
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
  con esta página.
- **La skill `pantalla`** no cambia: ya dice React Hook Form con el esquema de
  Zod y un registro por tipo de campo.
- **La decisión 5 del plan** sigue en pie con lo medido: el campo controlado.
  Queda por confirmar en un Android de verdad.
- **El contrato del campo de texto:** `autoComplete` como una lista de valores
  con nombre, no como texto libre.
- **Un pedido:** que medir el campo de texto en el aparato de referencia tenga
  una tarea y alguien a cargo, para cuando se compre. Hoy no es de nadie. Las
  órdenes del `LEEME.md` sirven igual con un teléfono conectado.

La fila para la tabla «Qué hay» de `bench/LEEME.md`:

```text
| `formularios/` | La prueba T4 del 23-dic-2026: el mismo formulario de diez campos, uno por tipo de campo, con Zod y las claves de error del catálogo de textos, hecho con React Hook Form y con TanStack Form, en el navegador (Vite) y en el teléfono (Expo 58, en un simulador de iPhone y en el emulador de Android). Mide los dibujos por tecla, el peso en Hermes, los tipos con TypeScript 7, la demora del campo controlado y sin controlar, y los nombres de `inputMode`, `autoComplete` y `enterKeyHint`. Tiene su propio `package.json`, pide Node 26 y se repite con su `LEEME.md`. Su informe está en `resultados/formularios.md` |
```

La marca de T1 en `tareas.md` tiene dos partes. Cambiar `- [ ] T1` por
`- [x] T1`. Y agregar ` (hecha por DR, 2026-12-23)` al final de su «Hecho
cuando».

## De dónde sale cada cifra

| Cifra | Programa | Dónde corre | Datos |
|---|---|---|---|
| Dibujos y milisegundos por tecla, y peso, en el navegador | `medir/web.mjs` | Navegador | `formularios-web.json` |
| Peso en Hermes | `medir/peso.mjs` | Sin aparato | `formularios-peso.json` |
| Tipos | `medir/tipos.mjs` y `medir/tipos/` | Sin aparato | `formularios-tipos.json` |
| Dibujos y milisegundos por tecla en el iPhone | `medir/telefono.mjs ios` y `flujos/` | Simulador de iPhone | `formularios-iphone.json` |
| Lo mismo en Android | `medir/telefono.mjs android` y `flujos/` | Emulador de Android | `formularios-android.json` |
| Los teclados del simulador | Ninguno | Visto a mano | No hay |
