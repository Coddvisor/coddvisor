# La prueba de formularios (T4)

El mismo formulario, hecho con React Hook Form y con TanStack Form, en el
navegador y en el teléfono. Sirve para elegir la librería de formularios del
sistema y para saber si el campo de texto del teléfono puede ser controlado.
Es la tarea T1 de «El tema y los primeros componentes de la app»
(`arquitectura/funciones/2026-12-11-tema-y-componentes-de-la-app/`), y el tema
T4 de la investigación del stack.

No es parte del sistema: no lo revisa `pnpm verificar` y nada de aquí viaja a
un cliente. Se guarda para que cualquiera repita las cifras. Lo que salió está
en `../resultados/formularios.md`, con sus datos en los archivos
`../resultados/formularios-*.json`.

## Qué hay

| Carpeta o archivo | Qué es |
|---|---|
| `comun/definicion.ts` | El formulario como datos: diez campos, uno por cada tipo de campo del catálogo de la web, y el campo de texto con cada teclado |
| `comun/esquema.ts` | Las reglas, una sola vez, con Zod. El mensaje de cada regla es una clave del catálogo de textos |
| `comun/textos.ts` | Lee las frases del catálogo de verdad (`paquetes/textos/catalogo/es-PE/`). La prueba no escribe ninguna frase |
| `comun/controles.ts` | El contrato de los controles: las mismas opciones en la web y en el teléfono |
| `comun/a-mano.tsx` | El formulario sin librería: la referencia |
| `comun/con-rhf.tsx` | El formulario con React Hook Form |
| `comun/con-tanstack.tsx` | El formulario con TanStack Form |
| `comun/medicion.ts` | Cuenta cuántas veces se dibuja cada parte y cuánto tarda cada tecla |
| `web/` | La página del navegador (Vite) y sus controles. `con-rhf-registro.tsx` es React Hook Form con «register», que solo existe en la web |
| `movil/` | La app del teléfono (Expo) y sus controles. `solo/` trae las tres entradas de una sola versión, para pesarlas |
| `flujos/` | Los flujos de Maestro que manejan la app en el aparato |
| `medir/` | Los programas que miden; `datos-de-prueba.json`, con lo que se escribe en el formulario, en qué campo, cuántas veces y con cuánto trabajo de más por tecla en cada sistema; y `tablas.mjs`, que arma las tablas del informe |
| `medir/tipos/` | Lo que los tipos de cada librería atrapan, y la comparación de las tres opciones del teclado. Solo se compila. `nodenext/` revisa las dos librerías como compila la web del monorepo |

Los controles son los mínimos para llenar, tocar y medir: no son los del
catálogo. Los botones de arriba de la pantalla del teléfono llevan como rótulo
el nombre con que los flujos los tocan: `rhf`, `al-enviar`, `cero`, `leer`.
Son las órdenes de la prueba, no textos del producto.

## Las versiones del formulario

| Nombre | Qué es |
|---|---|
| `a-mano` | Sin librería. Todo lo escrito vive en el formulario, así que cada tecla lo dibuja entero |
| `rhf` | React Hook Form con el campo controlado (`useController`). Es igual en la web y en el teléfono |
| `rhf-registro` | React Hook Form con «register» en los campos de texto, sin controlar. Solo en la web |
| `tanstack` | TanStack Form con el esquema entero dado al formulario |
| `tanstack-por-campo` | TanStack Form con la regla de cada campo dada a su campo |

## Las versiones de las herramientas

Las del catálogo del monorepo (`pnpm-workspace.yaml`), con número exacto:
Expo 58.1.4, React Native 0.88.2, React 19.3.1, Vite 8.4.4, Zod 4.6.7,
TypeScript 7.0.2 y Playwright 1.66.0. React Hook Form va en la 7.92.0, la que
ya usa `bench/package.json`. Lo que el repositorio no tenía:
`@hookform/resolvers` 7.0.21 y `@tanstack/react-form` 1.33.6.

El `package-lock.json` se armó el 23-dic-2026 con
`npm install --before=2026-12-16T23:00:00Z`: ninguna dependencia, ni las de
adentro, tenía menos de siete días. `.npmrc` deja escrita esa espera para lo
que se sume después, y no deja que ningún paquete corra scripts al instalarse.

## Cómo se repite

Hace falta Node 26. Las tres primeras mediciones no piden ningún aparato. Las
del teléfono anotan la carga de la computadora mientras miden: con la máquina
ocupada en otra cosa, los milisegundos salen inflados.

```bash
cd bench/formularios && npm ci
```

Los tipos, con TypeScript 7 (escribe `formularios-tipos.json`):

```bash
npm run tipos
```

El navegador. Usa el Chromium de Playwright 1.66.0; si no está, se instala con
`npx playwright-core install chromium`. Escribe `formularios-web.json`:

```bash
npm run web:construir
```

```bash
npm run web:medir
```

El peso en Hermes, con `expo export` (escribe `formularios-peso.json`):

```bash
npm run peso
```

### En un simulador de iPhone

Hace falta una Mac con Xcode, CocoaPods, Maestro 2.13 y Java 17. La
compilación tarda unos minutos y `ios/` ocupa cerca de 2 GB: se borra apenas
termina, porque la app queda en `dist/ios/`.

```bash
npm run iphone:construir
```

```bash
rm -rf ios
```

Con el simulador encendido, y su identificador (`xcrun simctl list devices`)
en lugar de `<UDID>`. Tarda unos 20 minutos y escribe
`formularios-iphone.json`:

```bash
npm run iphone:medir -- --aparato=<UDID>
```

Si después cambia solo el JavaScript, no hace falta compilar lo nativo otra
vez:

```bash
npm run iphone:rearmar
```

### En un emulador de Android

Hacen falta el kit de Android con un emulador encendido, Maestro y Java 17.
`ANDROID_HOME` tiene que apuntar al kit, y `adb` tiene que estar en el PATH.
Se midió en un emulador con Android 10, la misma versión que arma
`.github/workflows/cimientos.yml` para las pruebas de la app.

La primera compilación de Android en una computadora baja varios GB: el NDK,
las herramientas de compilar y lo que pide Gradle. Después tarda poco más de un
minuto. `android/` ocupa medio GB: se borra apenas termina, porque la app queda
en `dist/android/`.

```bash
npm run android:construir
```

```bash
rm -rf android
```

Con la serie del emulador (`adb devices`) en lugar de `<serie>`. Tarda unos 25
minutos y escribe `formularios-android.json`:

```bash
npm run android:medir -- --aparato=<serie>
```

Los flujos y la app son los mismos que en el iPhone.

### Las tandas y la carga de la prueba

La medición del teléfono corre por tandas. De cada versión del formulario hay
dos: una con los casos sin carga y otra con los casos con carga. Si el aparato
se desconecta en medio de una, la intenta otra vez sola: hasta tres intentos.
El resultado dice qué día y a qué hora se midió cada tanda, y en cuántos
intentos.

Los casos con carga le suman a cada tecla un trabajo de mentira, para ver si el
campo pierde letras cuando JavaScript se atrasa. Ese trabajo tiene que durar
más que el tiempo entre dos teclas de Maestro, o JavaScript nunca se atrasa.
En el emulador de Android, Maestro manda una letra cada 130 ms como mucho. Con
100 ms de carga JavaScript no se atrasó, y hacen falta 400. En el simulador de
iPhone las manda mucho más seguidas, y alcanzan 100. Está en
`medir/datos-de-prueba.json`. Como el número va dentro de la app, cambiarlo
pide compilar otra vez.

### Si la computadora estaba ocupada

Con la computadora ocupada en otra cosa, los milisegundos salen inflados. La
medición del teléfono anota la carga de la computadora en cada caso: cuántos
programas esperan procesador. En las tablas, las cifras medidas con más carga
que núcleos rápidos tiene la máquina salen con «*».

La regla para que nadie elija la tanda que le conviene: repetir o no repetir
se decide por la carga, nunca por las cifras. Una tanda con casos marcados con
«*» se puede repetir, y vale la última que se midió.

Para que cada tanda espere a que la computadora se desocupe, hasta 20 minutos:

```bash
npm run android:medir -- --aparato=<serie> --esperar-calma=20
```

Si en ese tiempo no se desocupa, esa tanda no se mide y la medición termina sin
escribir el resultado: el anterior queda como estaba.

Para repetir solo unas versiones, o solo los casos con carga, sin perder lo
demás:

```bash
npm run android:medir -- --aparato=<serie> --versiones=tanstack-por-campo
```

```bash
npm run android:medir -- --aparato=<serie> --partes=con-carga
```

Lo que no se mide se relee de lo que dejó la corrida anterior en `salida/`.
Todo vale igual con `iphone:medir`. Los nombres de las versiones están en «Las
versiones del formulario».

Dos opciones más. `--releer` no mide nada: vuelve a escribir el resultado con
lo que hay en `salida/`, sin pedir el aparato. `--solo=funciona` y
`--solo=escribir` prueban que los flujos corren, sin escribir el resultado ni
tocar lo medido. Una opción mal escrita se rechaza: si no, mediría todo y
pisaría lo anterior.

### Las tablas del informe

Después de medir, las tablas de `../resultados/formularios.md` se vuelven a
escribir con lo medido, cada una entre sus marcas. Si ya existe
`formularios-android.json`, arma también sus tablas, y avisa de las que el
informe todavía no tiene dónde poner:

```bash
npm run tablas
```

## Lo que no está en el repositorio

`.gitignore` deja fuera lo que se instala o se arma:

- `node_modules/`;
- `ios/` y `android/`, lo nativo que genera Expo;
- `dist/`, con la página y la app compilada;
- `salida/`, con lo que exporta Expo para pesar y lo que deja Maestro.

## Límites

- El teléfono es un simulador de iPhone y un emulador de Android, en una Mac
  con procesador M4. Es mucho más rápido que el Android de gama baja que usa
  una tienda. Sus milisegundos sirven para comparar las versiones entre sí,
  no para saber cuánto tarda un teléfono de verdad.
- No se midió en ningún aparato de verdad. Ninguna tarea tiene hoy a su cargo
  medir el campo de texto en el aparato de referencia: T6 mide la tabla.
- Se mide el tiempo de JavaScript y que lo escrito llegue entero, no cuánto
  tarda la letra en pintarse. React Native mide hasta el pintado algunos
  eventos, pero el cambio de texto de un campo no está entre ellos.
- Los casos con carga atrasan a JavaScript a propósito, con un trabajo de
  mentira. No dicen cuánto se atrasa un teléfono de verdad: dicen qué pasa con
  lo escrito cuando se atrasa.
- Los milisegundos del teléfono piden la computadora libre. En una máquina
  compartida conviene medir con `--esperar-calma`.
- En el navegador, el freno es el de las herramientas de Chromium.
  `bench/LEEME.md` explica por qué no sirve cuando hay Workers; este
  formulario no los usa. No equivale a ningún teléfono.
- El formulario tiene diez campos. Un formulario de cincuenta puede comportarse
  distinto.
- En el teléfono, el selector y la elección de una son el mismo control: una
  fila de botones. React Native no trae una lista desplegable, y la del
  catálogo todavía no existe.
- `comun/textos.ts` lee dos archivos de frases de `paquetes/textos` por su
  ruta. Si el catálogo los mueve, la prueba deja de compilar y `pnpm verificar`
  no avisa, porque no mira esta carpeta.
- No se midió la validación que espera a un servidor. Tampoco los campos que
  se repiten en una lista, como las líneas de una venta. Ni un campo que cambia
  lo que se escribe, como pasarlo a mayúsculas o dejar solo números.
