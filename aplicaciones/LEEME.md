# `aplicaciones/`: lo que la persona usa

Una carpeta por aplicación del monorepo nuevo. Cada una solo arma pantallas y
rutas con los paquetes y los módulos; la lógica del negocio no vive aquí.

| Carpeta     | Qué es                                                                              | Capa |
| ----------- | ----------------------------------------------------------------------------------- | ---- |
| `servidor/` | La API con Hono, en Node 26                                                         | F2   |
| `talento/`  | La web de Coddvisor Talento, con React, Vite y TanStack Router                      | F5   |
| `movil/`    | La app de Android e iPhone con Expo: la caja y todas las funciones, también sin red | F4   |
| `web/`      | La caja y la oficina en la computadora, con React y Vite                            | F5   |

Hoy existen `servidor/` y `talento/`, que nacieron con la ola 5; la carpeta de
cada una de las demás nace con la primera ola que la necesita. `talento/` no
tiene pruebas unitarias: su prueba es la de punta a punta
(`pruebas-e2e/`, con Playwright en Chromium a 375 px, el Google falso de
identidad y el servidor sobre PGlite), que corre en `pnpm verificar`. A
talento.coddvisor.com la publica el flujo `desplegar-talento-real.yml`, a mano.
Las herramientas de cada una y para qué sirven están en «Consultar stack»
(`arquitectura/consultas/stack.html`). Cómo se arma una pantalla lo dice la
skill `pantalla`, y una ruta, la skill `ruta-de-api`.
