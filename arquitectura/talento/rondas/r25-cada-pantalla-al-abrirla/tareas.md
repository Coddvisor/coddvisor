# R25 Cada pantalla, al abrirla: las tareas

Autor: FE
Fecha: 2026-12-17

Una solicitud a `main`, después de R23. Cada tarea empieza por la prueba que
falla.

- [x] T1 Las pruebas, como falla esperada: `pantalla-al-abrirla.e2e.ts` y la
  vigilancia de `menu.test.ts`. Cumple: RF-TAL-27, RF-TAL-19.
  Hecho cuando: fallan por el armado de hoy. (hecha por FA, 2026-12-28)
- [x] T2 El error de una pantalla que no bajó, dentro del Marco, con
  «Intentar otra vez» y la recarga si se publicó otra versión. Necesita: T1.
  Cumple: RF-TAL-19.
  Hecho cuando: los casos del error de T1 pasan sin la marca. (hecha por FA, 2026-12-28)
- [x] T3 `RUTAS_SIN_CUENTA` y cada ruta con cuenta con su pantalla aparte, y
  la bajada al tocar el enlace. Necesita: T1. Cumple: RF-TAL-27, EX-20.
  Hecho cuando: la vigilancia de `menu.test.ts` y el caso de `/` pasan, y
  las pruebas de punta a punta de cada pantalla siguen pasando. (hecha por FA, 2026-12-28)
- [x] T4 La medida y los documentos: la base y cada pantalla en KiB, en la
  solicitud; RF-TAL-27 y la skill `pantalla` dicen la regla. Necesita: T3.
  Cumple: RF-TAL-27.
  Hecho cuando: la solicitud trae la medida y los documentos dicen la regla. (hecha por FA, 2026-12-28)
