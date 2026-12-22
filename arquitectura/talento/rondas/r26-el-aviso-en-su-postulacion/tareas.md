# R26 El aviso en su postulación: las tareas

Autor: DN
Fecha: 2026-12-17

(Cambio del 20-dic-2026, sin aprobar todavía: falta la aprobación de la
fundadora. Se afinaron T1, T2, T4, T5 y T6 y se dijo qué va junto; nada estaba
hecho.)

Una sola solicitud de código. Cada tarea empieza por su prueba, que falla.
**T1 a T3 son un solo paquete de base:** escriben la misma migración, su sello
en `migraciones.candado.json` y el mismo archivo de pruebas, así que los hace
una sola sesión, en tres commits en orden (nunca a la vez). Después de T3, T4
(servidor) y la parte del contrato de T6 (el tope del nombre, que es de otro
módulo) pueden ir a la vez.

- [ ] T1 La foto de cada versión publicada: primero la prueba en
  `paquetes/base/pruebas/postular.test.ts` (cada versión publicada tiene su
  foto, también la que aprueba el equipo y la que sale de la pausa, y con RUC
  de persona natural su nombre es null); después la migración con
  `empleo.version_publicada` y `exponer_aviso` que la llena. La columna
  `nombre_publico` lleva `set statistics 0`, y se suma
  `["empleo","version_publicada","nombre_publico"]` a `COPIAS` en
  `aviso-publicado-personal.test.ts`. «Cada versión publicada» quiere decir las
  posteriores a la migración, más la vigente de cada aviso visible y las que
  tienen postulaciones.
  Cumple: RF-TAL-09, RF-TAL-07. Hecho cuando: esa prueba pasa y `pnpm
  candado` no frena.
- [ ] T2 El relleno de lo que ya existe: primero la prueba (una versión con
  postulaciones, publicada antes de la migración, tiene su foto con las
  opciones de su versión; **y un aviso visible publicado antes de la migración,
  sin postulaciones, recibe su primera postulación después y la persona la
  abre, sin 404**); después el relleno, que cubre las versiones con
  postulaciones y la vigente de cada fila de `empleo.aviso_publicado`. El
  relleno lee `empleo.aviso_version` y `empleo.postulacion`, que tienen la
  seguridad por fila forzada y a quien migra no lo deja pasar: la migración las
  desforza con `alter table ... no force row level security` bajo la marca
  `-- contraer:` (el precedente de `identidad.membresia` en
  `20261209100000_empleo_postulaciones.sql`), copia y las vuelve a forzar en la
  misma transacción. La prueba de T2 arma sus datos antes de la migración
  (como `indice-de-membresias-al-migrar.test.ts`), exige filas en la foto (no
  cero) y comprueba que las dos terminan forzadas: es la que atrapa este
  hueco, porque el ensayo de migraciones corre sobre una base vacía.
  Necesita: T1. Cumple: RF-TAL-09. Hecho cuando: las dos pruebas del relleno
  pasan, la foto tiene las filas esperadas y las dos tablas terminan
  forzadas.
- [ ] T3 La postulación lee lo que aceptó: primero las pruebas (el negocio
  corrige a S/ 1,250.00 y la persona sigue leyendo 1300.00 con sus horas y
  días; el aviso se cierra y sigue igual; el negocio cambia de nombre y sigue
  el de antes; otra persona sigue recibiendo CV043); después
  `empleo.mi_postulacion` suma `nombrePublico` y `opcion`, y `pnpm foto`.
  Necesita: T1. Cumple: RF-TAL-09, RF-TAL-03. Hecho cuando: esas pruebas
  pasan.
- [ ] T4 El contrato y la ruta, en dos commits: primero, ordenar: `conDecimales`
  se mueve de `rutas.ts` a `modulos/empleo/servidor/comun.ts` (evita una
  dependencia circular; `lista-publica.test.ts` ya la prueba y debe seguir
  igual). Después, la prueba en `aplicaciones/servidor/pruebas/postulaciones.test.ts`
  (la respuesta trae `nombrePublico` y `opcion` con el sueldo en los decimales
  de su moneda y cumple `MiPostulacion`) y entonces `OpcionAceptada`,
  `MiPostulacion` y la ruta. Necesita: T3. Cumple: RF-TAL-09, RF-TAL-03.
  Hecho cuando: esa prueba y `postulaciones-entre-personas.test.ts` pasan.
- [ ] T5 La pantalla, en dos commits: primero, ordenar: `personas` pasa a ser
  opcional en `DeOpcion` (`aplicaciones/talento/src/opciones.ts`) sin cambiar
  lo que dice nada. Después, el caso en
  `aplicaciones/talento/pruebas-e2e/una-postulacion.e2e.ts` (Rosa postula, el
  negocio corrige el pago, y Rosa ve el nombre con el distrito, «S/ 1,300.00
  al mes» y sus horas y días; con RUC de persona natural ve «Negocio de una
  persona») y entonces `una-postulacion.tsx`. La solicitud #548 edita el mismo
  archivo en líneas cercanas: se rebasa sobre ella. Necesita: T4. Cumple:
  RF-TAL-09, RF-TAL-07, EX-08, EX-19. Hecho cuando: ese caso pasa.
- [ ] T6 Los datos al límite: primero el caso en
  `aplicaciones/talento/pruebas-e2e/datos-al-limite.e2e.ts` con el puesto (120
  letras), el nombre (120 letras, y aparte uno ya guardado de 200) y el pago
  (12 cifras y 4 decimales), a 360 y 1280 px; el tope del nombre se pone en el
  contrato de abrir un negocio (de 200 a 120), con su prueba de 120 que pasa y
  121 que se rechaza. Necesita: T5. Cumple: EX-08. Hecho cuando: ese caso y la
  prueba del contrato pasan.
- [ ] T7 Revisar y validar con la revisión adversaria, los revisores de base,
  de privacidad y de pantallas, y la verificación. Necesita: T1, T2, T3, T4,
  T5, T6. Cumple: RF-TAL-09. Hecho cuando: lo que encontraron está arreglado
  o anotado en la solicitud y `pnpm verificar` sale con 0.
