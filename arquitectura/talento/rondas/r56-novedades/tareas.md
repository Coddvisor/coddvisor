# R56 La campana y Novedades: las tareas

Autor: FA
Fecha: 2026-12-30

Van en dos solicitudes. Cada tarea empieza por su prueba, que falla. La segunda
espera la base de Inicio (solicitud #814, de R51).

## Solicitud 1: quien busca trabajo

- [x] T1 La tabla de hasta qué noticia vio cada cuenta, y su puerta para marcar.
  Cumple: RF-TAL-63, RF-TAL-59. Hecho cuando: `novedades-vistas.test.ts` comprueba que
  no retrocede, no adelanta el reloj, conserva los microsegundos y separa lados y negocios. (hecha por FA, 2026-12-30)
- [x] T2 Olvidar vacía esa fila, también al volver a olvidar, y el inventario de datos
  personales la nombra. Necesita: T1. Cumple: RF-TAL-16. Hecho cuando: tras olvidar no
  queda la cuenta ni la fecha, y pasan las pruebas del inventario. (hecha por FA, 2026-12-30)
- [x] T3 La regla de «todavía se puede responder» en una función que usa Mis
  postulaciones, y `mis_pendientes` con ella. Cumple: RF-TAL-63. Hecho cuando: las pruebas
  de Mis postulaciones pasan sin cambiarlas, y una propuesta pasada o detenida no sale. (hecha por FA, 2026-12-30)
- [x] T4 La política de los 30 días y `mis_noticias`, por páginas. Necesita: T1. Cumple:
  RF-TAL-63. Hecho cuando: `mis-novedades.test.ts` pasa con cada noticia, una por
  postulación, silencio, bloqueo, quitada, vencido y vuelto a publicar. (hecha por FA, 2026-12-30)
- [x] T5 El contrato y las tres rutas de la persona. Necesita: T3, T4. Cumple: RF-TAL-63,
  RF-TAL-59, EX-15. Hecho cuando: `novedades.test.ts` da 2, 1 y 0 en el recorrido de
  Carlos, y a una cuenta con negocio no le llega nada de él. (hecha por FA, 2026-12-30)
- [x] T6 La medida en PostgreSQL de lo de la persona. Necesita: T5. Cumple: RF-TAL-63.
  Hecho cuando: queda anotado cuánto tarda el número con un millón de pasos, y no pasa de
  100 ms. (hecha por FA, 2026-12-30)
- [x] T7 La campana en el catálogo: ícono, cifra, nombre y marca, y EX-26 lo dice. Cumple:
  EX-18, EX-22, EX-26. Hecho cuando: su historia pasa axe en claro y en oscuro, y a 360 px
  con letra al 200 % nada se tapa. (hecha por FA, 2026-12-30)
- [x] T8 Quién ve la campana y cuándo se pide su número. Necesita: T5, T7. Cumple:
  RF-TAL-63, RF-TAL-59, EX-20. Hecho cuando: `numero-de-novedades.test.ts` y
  `menu.test.ts` pasan con «9+», una falla, una respuesta tardía y otra cuenta, y el lado
  del negocio no la muestra todavía. (hecha por FA, 2026-12-30)
- [x] T9 La página Novedades: las dos listas, «sin leer», «Ver más», vacía y sin conexión,
  con sus textos. Necesita: T5, T7. Cumple: RF-TAL-63, EX-04, EX-14, EX-15, EX-19, EX-31.
  Hecho cuando: cada fila lleva a su postulación y cada caso se ve en el navegador. (hecha por FA, 2026-12-30)
- [x] T10 La maqueta dice lo que esta ronda decidió. Cumple: EX-31. Hecho cuando: las dos
  maquetas muestran las filas y las fechas de esta ronda, y sus pruebas pasan. (hecha por FA, 2026-12-30)
- [x] T11 El recorrido de Carlos, el peso y las capturas junto a la maqueta, a 375 y a
  1440 px, en claro y en oscuro. Necesita: T8, T9, T10. Cumple: RF-TAL-63, EX-18. Hecho
  cuando: `novedades.e2e.ts` pasa, la web no supera su techo y FA dio su visto bueno. (hecha
  por FA, 2026-12-30)
- [x] T12 Las revisiones de S1 y «Lo que se decidió en R56» en `empleo.md`. Necesita: T2,
  T6, T11. Cumple: RF-TAL-63, RF-TAL-16. Hecho cuando: cada hallazgo está corregido o
  anotado con su motivo, y `pnpm verificar` pasa. (hecha por FA, 2026-12-30)

## Solicitud 2: el negocio

- [x] T13 «Por resolver» en un solo lugar, que usa Inicio. Cumple: RF-TAL-58, RF-TAL-39.
  Hecho cuando: las pruebas de Inicio pasan sin cambiarlas. (hecha por FA, 2026-12-30)
- [x] T14 `noticias_del_negocio` y sus dos índices. Necesita: T4. Cumple: RF-TAL-63,
  RF-TAL-10, RF-TAL-18. Hecho cuando: `noticias-del-negocio.test.ts` pasa por local y por
  papel, con el nombre, el retiro, el bloqueo, el olvido, el aviso aprobado y la ficha.
  (hecha por FA, 2026-12-30)
- [x] T15 Las tres rutas del negocio. Necesita: T1, T13, T14. Cumple: RF-TAL-63,
  RF-TAL-18, RF-TAL-58, RF-TAL-59. Hecho cuando: Por hacer da las mismas filas que Inicio,
  una cuenta con dos lados no recibe lo del otro, y no se gastan lecturas.
  (hecha por FA, 2026-12-30)
- [x] T16 La medida con 300 avisos y 20,000 postulaciones. Necesita: T15. Cumple:
  RF-TAL-63. Hecho cuando: el número no pasa de 100 ms. (hecha por FA, 2026-12-30)
- [x] T17 La campana y la página del lado del negocio, con sus textos. Necesita: T8, T9,
  T15. Cumple: RF-TAL-63, RF-TAL-59, EX-15. Hecho cuando: cada fila lleva a donde se
  resuelve, y pasar de un lado al otro cambia la campana. (hecha por FA, 2026-12-30)
- [x] T18 El recorrido de Rosa y del encargado, y las capturas junto a la maqueta, a 375 y
  a 1440 px. Necesita: T17. Cumple: RF-TAL-63, RF-TAL-18, EX-18. Hecho cuando: pasa en el
  navegador y FA dio su visto bueno. (hecha por FA, 2026-12-31)
- [ ] T19 Las revisiones de S2, `empleo.md` y el inventario al día. Necesita: T16, T18.
  Cumple: RF-TAL-63, RF-TAL-10. Hecho cuando: cada hallazgo está corregido o anotado con su
  motivo, y `pnpm verificar` pasa.
