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
| `medir/` | Los programas que miden; `datos-de-prueba.json`, con lo que se escribe en el formulario, en qué campo, cuántas veces y con cuánta carga; y `tablas.mjs`, que arma las tablas del informe |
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

Hace falta Node 26. Las tres primeras mediciones no piden ningún aparato.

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
en lugar de `<UDID>`. Tarda unos 25 minutos y escribe
`formularios-iphone.json`:

```bash
npm run iphone:medir -- --aparato=<UDID>
```

Si después cambia solo el JavaScript, no hace falta compilar lo nativo otra
vez:

```bash
npm run iphone:rearmar
```

### En un emulador de Android (lo que falta)

El 23-dic-2026 no se corrió: la Mac donde se midió no tenía el kit de Android
al medir. Las órdenes quedan listas, sin probar. Hacen falta el kit de Android
con un emulador encendido, Maestro y Java 17. `ANDROID_HOME` tiene que apuntar
al kit, y `adb` tiene que estar en el PATH. La primera compilación baja varios
GB. Escribe `formularios-android.json`:

```bash
npm run android:construir
```

```bash
rm -rf android
```

Con la serie del emulador (`adb devices`) en lugar de `<serie>`:

```bash
npm run android:medir -- --aparato=<serie>
```

Los flujos y la app son los mismos que en el iPhone. Si un paso de un flujo no
encuentra algo en Android, es el flujo lo que se ajusta, no la medición.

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

- El teléfono es un simulador de iPhone en una Mac con procesador M4. Es mucho
  más rápido que el Android de gama baja que usa una tienda. Los milisegundos del
  simulador sirven para comparar las versiones entre sí, no para saber cuánto
  tarda un teléfono de verdad.
- En Android no se midió nada todavía: ni el emulador ni un aparato. Ninguna
  tarea tiene hoy a su cargo medir el campo de texto en el aparato de
  referencia: T6 mide la tabla.
- Se mide el tiempo de JavaScript y que lo escrito llegue entero, no cuánto
  tarda la letra en pintarse. React Native mide hasta el pintado algunos
  eventos, pero el cambio de texto de un campo no está entre ellos.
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
