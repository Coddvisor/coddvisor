# Tareas de R45 Mi perfil como la maqueta

Autor: FA
Fecha: 2026-12-23

Van en tres solicitudes de código. Antes va la lista oficial de distritos, que es la
T19 de R20 y se marca allá. La 1 y la 2 pueden ir a la vez. Antes de cada migración se
mira qué dejó `main`, porque R21, R8 y R20 redefinen puertas vecinas.

Todas están hechas y publicadas desde el 30-dic-2026 (#800, #825, #798 y #806). Quedan
dos pendientes que no son de código: probar Mi perfil en un teléfono de verdad y que el
abogado revise, antes de abrir al público, el texto que se acepta y que la persona declare
su carné de sanidad (los riesgos del plan; R18, T19).

## Solicitud 1: la base y el servidor

- [x] T1 Las pruebas de base del perfil a toques, con un país de ensayo que tiene otras
  listas y otros topes. Cumple: RF-TAL-53.
  Hecho cuando: `perfil-a-toques.test.ts` falla porque faltan las tablas. (hecha por FA, 2026-12-28)
- [x] T2 La tabla de las listas, las cuatro políticas y la puerta que las lee. Necesita:
  T1. Cumple: RF-TAL-53.
  Hecho cuando: un país sin listas responde vacío y el de ensayo da las suyas con sus
  topes. (hecha por FA, 2026-12-28)
- [x] T3 El catálogo de requisitos y en qué oficios sale cada uno, sin nada de lo que
  marca un aviso. Necesita: T1. Cumple: RF-TAL-30, RF-TAL-53.
  Hecho cuando: el verificador de la base pasa, y al perfil no se le ofrece lo que solo
  se enseña ni lo que no va en un perfil. (hecha por FA, 2026-12-28)
- [x] T4 Las listas y los requisitos del Perú, su siembra y sus archivos en el flujo de
  migraciones. Necesita: T2, T3. Cumple: RF-TAL-53, RF-TAL-30.
  Hecho cuando: sembrar dos veces no duplica, retirar una opción la deja inactiva y los
  estudios, tiempos y horarios llevan los códigos del CV. (hecha por FA, 2026-12-28)
- [x] T5 Las columnas del perfil, su olvido, el permiso de leer los distritos y el
  inventario de datos personales. Necesita: T1. Cumple: RF-TAL-53, RF-TAL-16.
  Hecho cuando: olvidar no deja nada de lo nuevo y la prueba del inventario pasa. (hecha por FA, 2026-12-28)
- [x] T6 Guardar y leer el perfil: lo que no llega no se toca, los topes, las listas, lo
  retirado, el distrito y el plazo de «Puedo empezar ya». Necesita: T2, T3, T5. Cumple:
  RF-TAL-53, RF-TAL-32, EX-12.
  Hecho cuando: un guardado de la web de hoy no borra lo nuevo, y quien tenía 7 oficios
  cambia su celular. (hecha por FA, 2026-12-28)
- [x] T7 La copia en su propia función, según la versión aceptada, y postular con ella.
  Necesita: T6. Cumple: RF-TAL-10, RF-TAL-08, RF-TAL-53.
  Hecho cuando: con la versión 1 no viaja nada nuevo y las pruebas de postular de hoy
  pasan sin cambiarlas. (hecha por FA, 2026-12-28)
- [x] T8 Los contratos y las rutas de las listas, los requisitos y el perfil. Necesita:
  T4, T7. Cumple: RF-TAL-53, RF-TAL-30, RF-TAL-21.
  Hecho cuando: las pruebas del servidor pasan, también con un pedido sin los campos
  nuevos y con tres postulaciones de perfiles distintos en el mismo orden. (hecha por FA, 2026-12-28)
- [x] T9 El texto de la versión 2 con su huella, sin que rija todavía. La ficha del aviso
  abre aunque no conozca una versión, y postular manda solo la que se leyó. Cumple:
  RF-TAL-08.
  Hecho cuando: con una versión desconocida la ficha abre y pide recargar. (hecha por FA, 2026-12-28)
- [x] T10 La página del módulo, la revisión adversaria, corregir lo que halle y abrir la
  solicitud. Necesita: T8, T9. Cumple: RF-TAL-53, RF-TAL-16.
  Hecho cuando: no queda ningún hallazgo confirmado sin corregir. (hecha por FA, 2026-12-28)

## Solicitud 2: la maqueta y las piezas

- [x] T11 La maqueta dice lo mismo que producción: con la fecha de nacimiento, «Sobre
  usted» y las listas del CV, y sin documentos, CV, sueldo ni «Escríbalo». Cumple:
  RF-TAL-53.
  Hecho cuando: sus pruebas pasan y FA la vio a 375 px y en computadora. Al verla junto a
  la web, FA eligió seguir `prototipos/talento` para el dibujo (30-dic-2026); los campos
  siguen siendo los de la especificación. (hecha por FA, 2026-12-30)
- [x] T12 Ordenar: leer el perfil sale de la pantalla, y la pantalla baja aparte. Cumple:
  EX-20.
  Hecho cuando: las pruebas de hoy pasan sin cambiarlas y la solicitud dice cuánto bajó
  el programa principal. (hecha por FA, 2026-12-28)
- [x] T13 El campo con prefijo, los campos de dos en dos y el tope en las fichas. Cumple:
  EX-08, EX-18.
  Hecho cuando: sus historias pasan accesibilidad a 375 y 1280, en claro y en oscuro. (hecha por FA, 2026-12-28)
- [x] T14 Las etiquetas y las filas que se suman y se quitan. Cumple: EX-08, EX-18.
  Hecho cuando: al quitar una fila con el teclado, el foco no se pierde. (hecha por FA, 2026-12-28)
- [x] T15 `CampoConSugerencias`, que R40 ya dejó en `main`, con distritos: cada uno con
  su provincia, y se puede seguir escribiendo si la lista no bajó. Cumple: RF-TAL-32,
  EX-18.
  Hecho cuando: su historia con dos distritos del mismo nombre pasa teclado y
  accesibilidad, y con una sugerencia marcada, Enter la elige y no envía el formulario. (hecha por FA, 2026-12-28)
- [x] T16 El revisor de pantallas sobre las piezas y abrir la solicitud. Necesita: T11,
  T12, T13, T14, T15. Cumple: EX-08, EX-18.
  Hecho cuando: cada hallazgo está corregido o anotado con su motivo. (hecha por FA, 2026-12-28)

## Solicitud 3: la pantalla y la ficha

- [x] T17 Lo escrito guarda las listas y los trabajos, y se junta con lo último; el avance
  como función pura. Necesita: T8, T12. Cumple: RF-TAL-53, EX-12.
  Hecho cuando: dos pestañas que cambian cosas distintas no se pisan, y «Sin
  experiencia» completa su parte. (hecha por FA, 2026-12-28)
- [x] T18 La ficha de la persona, una sola, en la vista previa, en lo que lee el negocio y
  en «Lo que envió». Necesita: T8, T14. Cumple: RF-TAL-53, RF-TAL-10, RF-TAL-21.
  Hecho cuando: las tres muestran lo mismo y una copia vieja sale sin huecos. (hecha por FA, 2026-12-28)
- [x] T19 La pantalla, primera parte: sus datos con el distrito de la lista, qué trabajo
  busca y dónde trabajó antes, con lo que ya había escrito. Necesita: T13, T15, T17.
  Cumple: RF-TAL-53, RF-TAL-32.
  Hecho cuando: «sjl» halla su distrito, suma hasta tres trabajos y el cuarto no se
  ofrece. (hecha por FA, 2026-12-28)
- [x] T20 La pantalla, segunda parte: cuándo y dónde puede, lo que sabe hacer, sobre usted,
  el avance y guardar. Necesita: T18, T19. Cumple: RF-TAL-53, EX-12.
  Hecho cuando: al cambiar de oficio lo marcado sigue a la vista, y el sexto distrito no
  se deja sumar. (hecha por FA, 2026-12-28)
- [x] T21 La versión 2 empieza a regir, con el recorrido de Carlos y Rosa. Antes: la
  solicitud 1 publicada en verde. Necesita: T9, T20. Cumple: RF-TAL-08, RF-TAL-53.
  Hecho cuando: todo «Terminado cuando» pasa en el navegador. La #798 se publicó en verde
  antes de unir la #806, y las dos ya están publicadas. (hecha por FA, 2026-12-30)
- [x] T22 El peso, la revisión adversaria, el revisor de pantallas y abrir la solicitud.
  Necesita: T16, T21. Cumple: RF-TAL-53, EX-18, EX-20.
  Hecho cuando: la web junto a la maqueta se ven iguales a 375 y 1280 px, en claro y en
  oscuro, y no queda ningún hallazgo sin corregir. FA aprobó el dibujo junto a
  `prototipos/talento`, a 375 y 1440 px en claro, con las diferencias a la vista; en oscuro lo
  revisan las pruebas. Los detalles menores sin corregir están en la #806, cada uno con su
  motivo. (hecha por FA, 2026-12-30)
