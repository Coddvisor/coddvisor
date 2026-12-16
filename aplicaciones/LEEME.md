# `aplicaciones/`: lo que la persona usa

Una carpeta por aplicación del monorepo nuevo. Cada una solo arma pantallas y
rutas con los paquetes y los módulos; la lógica del negocio no vive aquí.

| Carpeta     | Qué es                                                                              | Capa |
| ----------- | ----------------------------------------------------------------------------------- | ---- |
| `servidor/` | La API con Hono, en Node 26                                                         | F2   |
| `talento/`  | La web de Coddvisor Talento, con React, Vite y TanStack Router                      | F5   |
| `movil/`    | La app de Android e iPhone con Expo: la caja y todas las funciones, también sin red | F4   |
| `web/`      | La caja y la oficina en la computadora, con React y Vite                            | F5   |

Hoy existen `servidor/` y `talento/`, que nacieron con la ola 5, y `movil/`,
que nació con un habilitador de la ola 1, los cimientos de la app (HAB-07).
La carpeta de cada una de las demás nace con la primera ola que la necesita,
o con un habilitador de esa ola, que se hace antes de abrirla. `talento/` no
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
  en otra zona), y en un simulador de iPhone a pedido y al cerrar una ola. No
  están en `pnpm verificar`. En su computadora, con Maestro, Java y Android,
  que son recomendados y no obligatorios (`../herramientas/LEEME.md`), y un
  emulador abierto:
  1. `pnpm --filter @coddvisor/movil construir`, que arma la variante de
     pruebas para la arquitectura de su máquina;
  2. `adb install -r aplicaciones/movil/dist/android/app.apk`;
  3. `pnpm --filter @coddvisor/movil flujos`.
- **`revisar-tienda`**: arma el JavaScript de la versión para las tiendas, de
  Android y de iPhone, y frena si lleva la muestra, un país de pruebas o los
  textos de Talento. La corre GitHub, en el trabajo de Android.

La variante se fija al compilar, con `EXPO_PUBLIC_VARIANTE`: `pruebas` trae la
muestra; sin variante es la de las tiendas. `pnpm --filter @coddvisor/movil
inicio` la abre en la variante de pruebas, y `construir` la arma para un
emulador (`PLATAFORMA=android`) o un simulador (`PLATAFORMA=ios`).

Las herramientas de cada una y para qué sirven están en «Consultar stack»
(`arquitectura/consultas/stack.html`). Cómo se arma una pantalla lo dice la
skill `pantalla`, y una ruta, la skill `ruta-de-api`.
