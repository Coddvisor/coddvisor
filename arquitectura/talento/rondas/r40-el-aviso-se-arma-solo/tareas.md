# Tareas de R40 El aviso se arma solo

Autor: FA
Fecha: 2026-12-23

Van en dos solicitudes de código. La primera (T1 a T13) trae las piezas y el
servidor, y no cambia lo que se ve. La segunda (T14 a T22) trae la maqueta y la
pantalla.

## Solicitud 1: las piezas y el servidor

- [x] T1 La prueba de la lista de puestos: cada uno con un oficio del catálogo,
  una tarea o más, dentro de lo que admite un aviso, sin repetidos y sin
  palabras de sexo, edad o apariencia. Cumple: RF-TAL-48.
  Hecho cuando: falla porque la lista no existe. (hecha por FA, 2026-12-23)
- [x] T2 `puestos.json` del Perú con las 22 áreas, los puestos con tareas
  propias y los frecuentes. Necesita: T1. Cumple: RF-TAL-48.
  Hecho cuando: T1 pasa con ellos y «caj» tiene un puesto llamado «Cajero». (hecha por FA, 2026-12-23)
- [x] T3 Los demás puestos de la maqueta, con su oficio y con nombres que sirven
  para cualquiera; los de antes quedan como otros nombres. «Modelo» no entra.
  Necesita: T2. Cumple: RF-TAL-48.
  Hecho cuando: T1 pasa con la lista entera. (hecha por FA, 2026-12-23)
- [x] T4 El generador que deja un archivo por país para la web, y la revisión de
  que lo generado está al día. Necesita: T2. Cumple: RF-TAL-48, RF-TAL-27.
  Hecho cuando: cambiar un puesto sin generar de nuevo hace fallar la revisión. (hecha por FA, 2026-12-23)
- [x] T5 Ordenar: el buscador sin tildes sale de `distritos.ts` a su archivo.
  Cumple: RF-TAL-48.
  Hecho cuando: las pruebas de los distritos pasan sin cambiarlas. (hecha por FA, 2026-12-23)
- [x] T6 Buscar puestos por su nombre y por sus otros nombres. Necesita: T3, T5.
  Cumple: RF-TAL-48.
  Hecho cuando: «caj», «CAJ» y «vendedora» encuentran lo suyo en la prueba. (hecha por FA, 2026-12-23)
- [x] T7 `CampoConSugerencias`, con su receta y su historia. Parte del que quedó
  sin unir en la rama de gastos. Cumple: RF-TAL-48, EX-10.
  Hecho cuando: la historia lo muestra vacío, con sugerencias y sin resultados. (hecha por FA, 2026-12-23)
- [x] T8 Su prueba de navegador: teclado, lo que oye un lector de pantalla y
  accesibilidad, a 375 y 1280, en claro y en oscuro. Necesita: T7. Cumple:
  RF-TAL-48.
  Hecho cuando: con una sugerencia marcada, Enter la elige y no envía el
  formulario. (hecha por FA, 2026-12-23)
- [x] T9 Multiplicar un `Dinero` por una fracción exacta, con el redondeo a la
  vista. Cumple: RF-TAL-03.
  Hecho cuando: pasan sus límites, también en una moneda sin decimales. (hecha por FA, 2026-12-23)
- [x] T10 El mínimo de una opción como función pura. Necesita: T9. Cumple:
  RF-TAL-03.
  Hecho cuando: a 40 horas en 5 días, S/ 5.97 la hora queda debajo y S/ 5.98
  no; y pasan los otros límites de RF-TAL-03. (hecha por FA, 2026-12-23)
- [x] T11 La ruta `para-publicar` con las publicaciones del mes, los días y el
  permiso por local. Las pruebas primero. Cumple: RF-TAL-05.
  Hecho cuando: con 1 de 3 usadas quedan 2, quien no publica recibe 403 y un
  negocio no ve lo de otro. (hecha por FA, 2026-12-23)
- [x] T12 Los parámetros del mínimo en esa ruta, vacíos si falta alguno, y la
  prueba que compara la función con lo que decide la base. Necesita: T10, T11.
  Cumple: RF-TAL-03.
  Hecho cuando: las dos dicen lo mismo con el Perú y con un país inventado, y
  un mínimo que falta no se lleva las publicaciones. (hecha por FA, 2026-12-23)
- [x] T13 La página del módulo, la revisión adversaria, corregir y abrir la
  solicitud. Necesita: T4, T6, T8, T12. Cumple: RF-TAL-48, RF-TAL-03,
  RF-TAL-05.
  Hecho cuando: no queda ningún hallazgo confirmado sin corregir. (hecha por FA, 2026-12-23)

## Solicitud 2: la maqueta y la pantalla

- [x] T14 La maqueta aprobada: buscador, frecuentes, cuántas quedan, el mínimo y
  la muestra con tareas, con su prueba. Cumple: RF-TAL-48.
  Hecho cuando: su prueba pasa y las demás de la maqueta también. (hecha por FA, 2026-12-23)
- [x] T15 Ordenar: el puesto, el oficio y las tareas del editor se pueden llenar
  desde el programa, sin cambiar lo que hacen hoy. Cumple: EX-12.
  Hecho cuando: las pruebas del editor pasan sin cambiarlas. (hecha por FA, 2026-12-23)
- [x] T16 Qué se llena, qué se conserva y qué se ofrece al elegir un puesto.
  Necesita: T6. Cumple: RF-TAL-48, EX-12.
  Hecho cuando: unas tareas cambiadas a mano siguen al elegir otro puesto. (hecha por FA, 2026-12-23)
- [x] T17 El buscador y los puestos frecuentes en el primer paso; la lista baja
  aparte y, si no llega, se escribe a mano. Necesita: T7, T15, T16. Cumple:
  RF-TAL-48, RF-TAL-27.
  Hecho cuando: «caj» y «Cajero» llenan los tres campos en el navegador. (hecha por FA, 2026-12-23)
- [x] T18 El oficio sin marcar en un aviso nuevo, y su error en su campo.
  Necesita: T15. Cumple: RF-TAL-48.
  Hecho cuando: un puesto escrito a mano no sigue sin oficio, y uno guardado
  abre con el suyo. (hecha por FA, 2026-12-23)
- [x] T19 Cuántas publicaciones quedan, arriba, y lo que gasta y cuántos días se
  ve, en el último paso. Si la ruta falla, el editor abre igual. Necesita: T11.
  Cumple: RF-TAL-05.
  Hecho cuando: con las 3 usadas se lee desde el principio y se puede guardar. (hecha por FA, 2026-12-23)
- [x] T20 Si cada opción llega al mínimo, al escribirla, y el freno al avanzar.
  Necesita: T12, T19. Cumple: RF-TAL-03.
  Hecho cuando: S/ 1,000 al mes por 48 horas dice el mínimo y no avanza, y
  guardar sin publicar sí funciona. (hecha por FA, 2026-12-23)
- [x] T21 «Así se verá» con las tareas y la experiencia. Necesita: T15. Cumple:
  RF-TAL-48.
  Hecho cuando: cambian mientras se escribe, en la computadora y en el teléfono. (hecha por FA, 2026-12-23)
- [x] T22 Las pruebas de navegador de todos los casos, el peso, el revisor de
  pantallas, corregir y abrir la solicitud. Necesita: T14, T17, T18, T20, T21.
  Cumple: RF-TAL-48, RF-TAL-27, EX-10.
  Hecho cuando: todas pasan, también las que ya existían, y la lista de avisos
  no baja los puestos. (hecha por FA, 2026-12-23)
