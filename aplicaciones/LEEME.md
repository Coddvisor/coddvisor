# `aplicaciones/`: lo que la persona usa

Una carpeta por aplicación del monorepo nuevo. Cada una solo arma pantallas y
rutas con los paquetes y los módulos; la lógica del negocio no vive aquí.

| Carpeta     | Qué es                                                                              | Capa |
| ----------- | ----------------------------------------------------------------------------------- | ---- |
| `servidor/` | La API con Hono, en Node 24                                                         | F2   |
| `movil/`    | La app de Android e iPhone con Expo: la caja y todas las funciones, también sin red | F4   |
| `web/`      | La caja y la oficina en la computadora, con React y Vite                            | F5   |

Todavía no hay ninguna: el monorepo solo tiene su primera capa, F0, los
cimientos. La carpeta de cada una nace con la primera ola que la necesita.
Las herramientas de cada una y para qué sirven están en «Consultar stack»
(`arquitectura/consultas/stack.html`). Cómo se arma una pantalla lo dice la
skill `pantalla`, y una ruta, la skill `ruta-de-api`.
