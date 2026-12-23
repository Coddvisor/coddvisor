# R36 Cinco pantallas de primer nivel: las tareas

Autor: FA
Fecha: 2026-12-22

Cinco solicitudes: S1 (T1 a T3), S2 (T4 a T9), S3 (T10 a T12), S4 (T13 a
T15) y S5 (T16 a T18). S1 y S2 pueden ir a la vez.

- [ ] T1 EX-18, EX-29, la guía de marca y las skills `design-taste-frontend`
  y `sistema-de-diseno` dicen el botón discreto, las filas de Quienes
  postulan en el teléfono y la franja sobre cobalto. Cumple: EX-18.
  Hecho cuando: `pnpm verificar` pasa y cada cambio lleva su fecha y su
  porqué. (Al 23-dic-2026 los cambios están escritos, con su fecha y su
  porqué, y `main` con R29 ya está unido. Falta ver pasar `pnpm verificar`
  entero, que corre en GitHub con su navegador: se marca entonces.)
- [x] T2 La prueba de la maqueta conoce el botón discreto y las cinco
  pantallas, como falla esperada. Necesita: T1. Cumple: EX-18.
  Hecho cuando: `maqueta-y-requerimientos.test.mjs` falla solo por la maqueta
  de hoy. Quedan cuatro: Mi cuenta salió de esta ronda (FA, 2026-12-23, R39).
  (hecha por FA, 2026-12-23)
- [x] T3 La maqueta `prototipos/talento-rediseno/` recibe las piezas y las
  cinco pantallas del lienzo. Necesita: T2. Cumple: EX-08, EX-17.
  Hecho cuando: la prueba de T2 pasa sin la marca de falla esperada. Quedan
  cuatro: Mi cuenta volvió al diseño de producción (FA, 2026-12-23, R39).
  (hecha por FA, 2026-12-23)
- [x] T4 Las medidas nuevas: el ancho común, el separador de la franja y el
  ancho del campo del RUC. Cumple: EX-17.
  Hecho cuando: `marca.test.ts` pasa con las tres medidas. (hecha por FA, 2026-12-23)
- [x] T5 `Boton` discreto, con su prueba primero. «Volver» del encabezado y
  el libro del pie lo usan. Cumple: EX-18, EX-08.
  Hecho cuando: en `componentes.test.tsx` mide 48 px, lleva ícono y no
  subraya. (hecha por FA, 2026-12-23)
- [x] T6 La portada: baja, alta, con persona y con la franja al pie.
  Necesita: T4, T5. Cumple: RF-TAL-19, EX-08, EX-17.
  Hecho cuando: `encabezado.e2e.ts` ve los siete tonos en claro y en oscuro. (hecha por FA, 2026-12-23)
- [x] T7 `Cifra` con partes, para el sueldo. Cumple: EX-08.
  Hecho cuando: un monto de nueve cifras no se sale a 320 px, en su prueba. (hecha por FA, 2026-12-23)
- [x] T8 `ListaDeFilas` de acceso, con ícono y flecha. Cumple: EX-08, EX-18.
  Hecho cuando: su prueba toca cualquier punto de la fila y navega. (hecha por FA, 2026-12-23)
- [x] T9 El ancho `comun` y la portada puesta por la página. Necesita: T6.
  Cumple: EX-26, RF-TAL-19.
  Hecho cuando: `marco-en-todas-las-rutas.e2e.ts` y `menu.test.ts` pasan. (hecha por FA, 2026-12-23)
- [x] T10 `cinco-pantallas.e2e.ts`, como falla esperada por pantalla.
  Necesita: T9. Cumple: EX-10, EX-18.
  Hecho cuando: cada pantalla falla por el armado de hoy y por nada más. (hecha por FA, 2026-12-23)
- [x] T11 Mi cuenta conserva el diseño que ya tiene en producción, sin portada:
  salió de esta ronda (FA, 2026-12-23, R39). Necesita: T8, T10.
  Cumple: EX-10, EX-18.
  Hecho cuando: `cuenta.e2e.ts` y `apariencia.e2e.ts` pasan sin cambios, y T10
  no espera nada de Mi cuenta. (hecha por FA, 2026-12-23)
- [x] T12 Registre su negocio, con los dos grupos y la vista previa.
  Necesita: T10. Cumple: EX-08.
  Hecho cuando: la vista cambia al escribir, dice «Negocio de una persona con
  RUC» con un RUC que no empieza en 20, y el RUC repetido sigue frenado. (hecha por FA, 2026-12-23)
- [ ] T13 `TarjetaDeCifra` con una cifra por opción y su pie. Necesita: T7.
  Cumple: EX-08.
  Hecho cuando: `tarjeta-de-aviso.test.tsx` pasa con 1 y con 20 opciones.
- [ ] T14 Inicio: la portada alta y las tarjetas en dos columnas, y
  `aviso-al-lado.e2e.ts` reescrita de página a página. Necesita: T10, T13.
  Cumple: EX-08, EX-10.
  Hecho cuando: hay dos columnas a 1440 y una a 375, y la prueba reescrita
  conserva sus 11 casos.
- [ ] T15 Ficha del trabajo, con el panel de pago y «Postular» fijo en el
  teléfono. Necesita: T7, T10. Cumple: EX-08, EX-10.
  Hecho cuando: `postular.e2e.ts` y `reportar.e2e.ts` pasan con el mismo
  número de comprobaciones.
- [ ] T16 `Tabla` que pasa a filas según su caja, y el estado sin fondo.
  Cumple: EX-08, EX-18.
  Hecho cuando: `tabla.e2e.ts` la ve como tabla en una caja de 960 px y como
  filas en una de 420 px.
- [ ] T17 Quienes postulan. Necesita: T10, T16. Cumple: EX-08, EX-18.
  Hecho cuando: sale «Sin abrir», el aviso del tope va una vez, y ninguna
  lectura se pide sin tocar «Abrir».
- [ ] T18 El cierre: la comparación con el lienzo a 375 y a 1440, Safari, los
  revisores y `talento.md`. Necesita: T3, T11, T12, T14, T15, T17.
  Cumple: RF-TAL-19, EX-26.
  Hecho cuando: cada diferencia con el lienzo queda corregida o anotada, y
  «Salir de su cuenta» es igual en la web y en la maqueta, como lo elija FA
  (las aclaraciones de Mi cuenta en `especificacion.md`).
