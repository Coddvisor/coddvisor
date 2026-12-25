# `aplicaciones/`: lo que la persona usa

Una carpeta por aplicación del monorepo nuevo. Cada una solo arma pantallas y
rutas con los paquetes y los módulos; la lógica del negocio no vive aquí.

| Carpeta     | Qué es                                                                              | Capa |
| ----------- | ----------------------------------------------------------------------------------- | ---- |
| `servidor/` | La API con Hono, en Node 26                                                         | F2   |
| `talento/`  | La web de Coddvisor Talento, con React, Vite y TanStack Router                      | F5   |
| `movil/`    | La app de Android e iPhone con Expo: la caja y todas las funciones, también sin red | F4   |
| `web/`      | La web del sistema: la caja y la oficina en la computadora, con React y Vite        | F5   |

Hoy existen las cuatro. `servidor/` y `talento/` nacieron con la ola 5;
`movil/`, con un habilitador de la ola 1, los cimientos de la app (HAB-07); y
`web/`, con «Entrar con Google»
(`../arquitectura/funciones/2026-12-12-entrar-con-google/`). `talento/` no
tiene pruebas unitarias: su prueba es la de punta a punta
(`pruebas-e2e/`, con Playwright en Chromium a 375 px, el Google falso de
identidad y el servidor sobre PGlite), que corre en `pnpm verificar`. A
talento.coddvisor.com la publica el flujo `desplegar-talento-real.yml`, a mano.

`movil/` hoy solo abre la pantalla de muestra de los formatos
(`../arquitectura/funciones/2026-12-11-la-app-arranca/`). Se prueba en tres
lugares:

- **Sus pruebas**, con jest-expo, en `movil/pruebas/`: corren en
  `pnpm verificar` sin teléfono, y su resultado llega al informe por ola.
- **Sus flujos**, con Maestro, en `movil/flujos/`: abren la app en un
  emulador. GitHub los corre en Android en cada solicitud que cambia la app o
  algo que usa, tres veces (el Perú en Lima, Chile, y el Perú con el aparato
  en otra zona). En el iPhone se corren en una Mac del equipo, como se explica
  abajo. No están en `pnpm verificar`. En su computadora, para Android, con
  Maestro, Java y Android, que son recomendados y no obligatorios
  (`../herramientas/LEEME.md`), y un emulador abierto:
  1. `pnpm --filter @coddvisor/movil construir`, que arma la variante de
     pruebas para la arquitectura de su máquina;
  2. `adb install -r aplicaciones/movil/dist/android/app.apk`;
  3. `pnpm --filter @coddvisor/movil flujos`.
- **`revisar-tienda`**: arma el JavaScript de la versión para las tiendas, de
  Android y de iPhone, y frena si lleva la muestra, un país de pruebas o los
  textos de Talento. La corre GitHub, en el trabajo de Android.

**En el iPhone, los flujos se corren en una Mac del equipo**, con Xcode,
CocoaPods, Java y Maestro. Los corre quien cambia la carpeta de la app, su
versión de Expo o la forma de correr los flujos, y quien cierra una ola. Cómo
salieron va en «Cómo se comprobó» de su solicitud: ninguna máquina lo exige, lo
mira quien aprueba (`../arquitectura/funciones/2026-12-11-la-app-arranca/plan.md`,
decisión 8). Con un simulador abierto:

1. `PLATAFORMA=ios pnpm --filter @coddvisor/movil construir`;
2. `xcrun simctl install booted aplicaciones/movil/dist/ios/Coddvisor.app`;
3. `PLATAFORMA=ios pnpm --filter @coddvisor/movil flujos`.

Corre las tres corridas y le pone la zona solo al simulador: no cambia la hora
de la Mac ni pide su clave. Con más de un simulador abierto, se le dice cuál en
el paso 2, en lugar de `booted`, y en el 3, con `SIMULADOR=<su código>`.

Quien no tenga una Mac puede lanzarlos en GitHub con el botón de «App en
iPhone» (`../.github/workflows/app-iphone.yml`). Nunca arranca solo, y a veces
GitHub no tiene una máquina que darle.

La variante se fija al compilar, con `EXPO_PUBLIC_VARIANTE`: `pruebas` trae la
muestra; sin variante es la de las tiendas. `pnpm --filter @coddvisor/movil
inicio` la abre en la variante de pruebas, y `construir` la arma para un
emulador (`PLATAFORMA=android`) o un simulador (`PLATAFORMA=ios`).

`web/` es la web del sistema. Hoy trae la entrada con Google y no se publica en
ninguna parte: la publica «La web se publica sola». Tiene dos fronteras que
revisa `pnpm verificar`:

- **Una pantalla no importa el servidor ni la base** (`.dependency-cruiser.cjs`,
  como en Talento y en la app). Tampoco los textos de Talento: usa
  `@coddvisor/textos/web`.
- **Nadie pide datos sin `pedir`**, el de `web/src/cliente.ts`, que dice en qué
  persona y en qué negocio está la pestaña
  (`../herramientas/fronteras/pedir-en-la-web.grit`).

Para verla y tocarla en su computadora, sin internet, sin llaves y sin ninguna
cuenta real:

```
pnpm --filter @coddvisor/web ensayo
```

Arma la web, prende el servidor del sistema con una base que vive en la memoria
y la abre en el navegador. Ábrala en Chrome o en Edge: Safari no guarda la
sesión en una dirección que no es https. En vez de Google aparece una lista de
personas inventadas (`web/pruebas-e2e/ensayo/personas.ts`). Al apagarlo no queda
nada. Trae además una pantalla que solo existe ahí, `/ensayo/formulario`.

Las herramientas de cada una y para qué sirven están en «Consultar stack»
(`arquitectura/consultas/stack.html`). Cómo se arma una pantalla lo dice la
skill `pantalla`, y una ruta, la skill `ruta-de-api`.
