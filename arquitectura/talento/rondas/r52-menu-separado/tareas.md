# R52 El menú de cada lado, sin mezclarlos: las tareas

Autor: FA
Fecha: 2026-12-28

- [x] T1 El engranaje en el catálogo y en «Mi cuenta». Cumple: EX-08, EX-18.
  Hecho cuando: las pruebas de los íconos pasan y «Mi cuenta» y «Mi perfil» ya no
  llevan el mismo. (hecha por FA, 2026-12-29)
- [x] T2 El panel del menú de la cuenta, después de la cabecera, con el ancho
  mínimo y la sombra de la maqueta. Cumple: RF-TAL-59, EX-08, EX-18.
  Hecho cuando: pasan las pruebas de componentes «el panel sigue el tema de la
  página» y, sin `popover`, «tocar una fila la abre» y «Tab entra», y las de los menús de las tablas. (hecha por FA, 2026-12-29)
- [x] T3 El lado elegido, por pestaña y por cuenta. Cumple: RF-TAL-59.
  Hecho cuando: pasa `lado-elegido.test.ts`: sigue al recargar, no vale para otra
  cuenta, no se guarda sin negocio, se olvida al salir y aguanta un navegador que no deja guardar. (hecha por FA, 2026-12-29)
- [x] T4 `menu.ts`: el lado de quien mira y las filas de cada menú, con «Su
  equipo» en el de la cuenta, y lo mínimo de la raíz para que compile. Necesita: T3. Cumple: RF-TAL-59, EX-22, EX-26.
  Hecho cuando: pasa `menu.test.ts` con las filas exactas de cada quien y con el
  lado de cada ruta del enrutador. (hecha por FA, 2026-12-29)
- [x] T5 La raíz: el menú de cada lado, el logo al inicio del suyo y los dos
  «Salir» que olvidan lo elegido. Necesita: T1, T2, T4. Cumple: RF-TAL-59, RF-TAL-19, EX-20.
  Hecho cuando: pasan en `marco.e2e.ts` «el logo y Cómo lo ven no la sacan de su
  lado» y «en Su equipo el celular marca la cuenta», y `portada-sin-esperar.e2e.ts`
  y `marco-sin-fugas.test.ts`. (hecha por FA, 2026-12-29)
- [x] T6 Mi cuenta de cada lado, con su bajada y su fila provisional. Necesita: T5.
  Cumple: RF-TAL-59, EX-22.
  Hecho cuando: pasan en `marco.e2e.ts` «conserva el menú del negocio, también al
  recargar», «la fila pasa al otro lado y vuelve», «sin negocio no hay fila» y «quien abrió Mi
  perfil y registra su negocio queda en el negocio», y
  `cuenta.e2e.ts`. (hecha por FA, 2026-12-29)
- [x] T7 Las dos maquetas al día: el panel en oscuro se lee, y el menú del
  rediseño lleva solo lo que se abre. Cumple: EX-08, EX-22.
  Hecho cuando: el panel de `prototipos/talento/` en oscuro tiene fondo y
  `npm run verificar` pasa en `sistema/`. (hecha por FA, 2026-12-29)
- [x] T8 Las capturas junto a la maqueta, a 375 px y en computadora, en claro y en
  oscuro, los revisores y `empleo.md`. Necesita: T6, T7.
  Cumple: RF-TAL-59, EX-08, EX-10, EX-18.
  Hecho cuando: `revisor-de-pantallas` y `revisor-reglas-del-proyecto` no dejan
  hallazgos abiertos, `pnpm verificar` pasa y FA recibió las capturas. (hecha por FA, 2026-12-29)
