# R33 La portada en Mis avisos: tareas

Autor: FA
Fecha: 2026-12-22

**En pausa desde el 23-dic-2026.** Al ver «Mis avisos» en la maqueta, que la
dibuja sin portada, se decidió dejar la web como está. RF-TAL-42 se descartó y
salió de `../../RF-TAL.md`; su número no se vuelve a usar. Lo que sigue es lo
que se aprobó antes de la pausa, y no se construye así. Para retomarla se
vuelve a `/especificar` en modo cambio, con la portada dibujada antes en la
maqueta aprobada: lo que pida tendrá un código nuevo. Sus «Cumple» nombran
reglas de las bases y RF-TAL-19 para que el plan siga en regla.

- [ ] T1 La maqueta: Mis avisos abre con la portada, el título, el saludo
  debajo y «Publicar». Cumple: RF-TAL-19.
  Hecho cuando: se ve en `prototipos/talento-rediseno/` en computadora y en
  celular, y `maqueta-y-requerimientos.test.mjs` sigue en verde.
- [ ] T2 Las horas del saludo, como dato del país; primero la prueba que
  rechaza un país sin ellas o con horas fuera de orden. Cumple: RF-TAL-19.
  Hecho cuando: la prueba del formato del país pasa con las horas del Perú.
- [ ] T3 La regla del saludo y el primer nombre, con sus frases en el
  catálogo; primero `saludo.test.ts`. Necesita: T2. Cumple: RF-TAL-19.
  Hecho cuando: «RF-TAL-42: a las 12:00 saluda con Buenas tardes» y las demás
  de 4:59, 5:00, 19:00, la zona, sin nombre y primer nombre pasan.
- [ ] T4 En el encabezado en modo portada, la bajada va antes que las
  acciones; primero su prueba y su historia. Cumple: EX-10.
  Hecho cuando: la prueba del `Encabezado` pasa y las demás portadas se ven
  igual.
- [ ] T5 Una ruta puede decir que su portada es propia, y el marco no la
  envuelve; primero `menu.test.ts`. Cumple: RF-TAL-19.
  Hecho cuando: la prueba de las rutas acepta la portada propia y sigue
  rechazando una ruta incompleta.
- [ ] T6 Mis avisos pinta su portada con el saludo y «Publicar», también al
  cargar y en el error; primero la prueba de navegador. Necesita: T3, T4, T5.
  Cumple: EX-10, EX-22.
  Hecho cuando: Rosa a las 9:00 lee «Mis avisos» y «Buenos días, Rosa», hay una
  sola acción principal, el negocio sin avisos tiene «Publicar» solo en la
  pantalla vacía y quien solo revisa no lo ve.
- [ ] T7 Los casos al límite de Mis avisos en el navegador: un celular en otra
  zona, 360 px con un nombre largo y accesibilidad. Necesita: T6. Cumple:
  RF-TAL-19.
  Hecho cuando: esas pruebas pasan, sin mover la página de lado y sin faltas.
- [ ] T8 La revisión de pantallas y la de reglas del proyecto, lo que
  encuentren y la verificación completa. Necesita: T1, T7. Cumple: RF-TAL-19.
  Hecho cuando: la solicitud dice qué hallaron y `pnpm verificar` pasa.
