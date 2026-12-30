# R57 Mi gente: el plan

Autor: FA
Fecha: 2026-12-30
Aprobó: FA, 2026-12-30

Va en seis solicitudes de código. La salida se construye antes que la entrada:
la primera deja listo cómo se sale de la lista, cuando todavía nadie puede
entrar.

| Solicitud | Qué trae | Espera a |
|---|---|---|
| S1 | Las tablas, el catálogo del permiso, las políticas y todas las salidas | Nada |
| S2 | Preguntar, responder, ver la lista, quitar, salir y seguir, con sus rutas | S1 |
| S3 | La maqueta y las pantallas de guardar, y la página «Mi gente» | S2 |
| S4 | Invitar a un aviso y postular sin gastar cupo, con sus rutas | S2 |
| S5 | Las pantallas de llamar | S3 y S4 |
| S6 | «Su gente» y el acceso en el Inicio | S5 y la pantalla de R51 |

R54 no frena nada. Cuando esté en `main`, quien contrató entra como otro origen
de la misma lista, con su propio cambio a este plan.

## Lo que se construye

El dueño es `empleo`. No hay dinero, libros ni nada que baje al teléfono.

| Qué | Dónde | Cumple | Solicitud |
|---|---|---|---|
| `empleo.mi_gente`, clase `persona`: la pregunta y el permiso en una sola fila, con su local, su puesto, su origen, sus plazos, la versión del permiso y el nombre | Migraciones en `paquetes/base/migraciones-talento-comunidad/` | RF-TAL-64, RF-TAL-10 | S1 |
| `empleo.llamado`, clase `persona`: a qué aviso se invitó a quién y si dijo que esta vez no | La misma | RF-TAL-64 | S1 |
| `empleo.permiso_de_mi_gente`, catálogo: las versiones del texto | La misma | RF-TAL-64 | S1 |
| Cuatro políticas con fecha y país: meses en la lista (12), días para responder (30), días para renovar (30) y máximo por local (30) | La misma | RF-TAL-64 | S1 |
| `empleo.sacar_de_mi_gente`, el único núcleo que saca, y quienes lo usan: retirar, bloquear, olvidar, vaciar una postulación, retirar un aviso y olvidar un local | La misma | RF-TAL-64, RF-TAL-13, RF-TAL-16, RF-TAL-17 | S1 |
| El trabajo de cada noche vence y vacía | La misma y `modulos/empleo/servidor/trabajos.ts` | RF-TAL-20 | S1 |
| `control.acceso_retirado` suma el tipo «mi gente», y volver a olvidar lo aplica | La misma | RF-TAL-16 | S1 |
| Las puertas de guardar y sus rutas (abajo) | `modulos/empleo/contratos/mi-gente.ts` y `servidor/rutas-de-mi-gente.ts`, nuevos | RF-TAL-64, RF-TAL-09, RF-TAL-18, RF-TAL-21 | S2 |
| La maqueta: la página y el permiso quedan como esta ronda | `prototipos/talento-rediseno/` | EX-22 | S3 |
| «Guardar en Mi gente» en la ficha del postulante | `rutas/pantalla-de-postulantes.tsx` | RF-TAL-64, EX-10 | S3 |
| La pregunta y «Negocios que le guardan» en Mis postulaciones | `rutas/pantalla-de-mis-postulaciones.tsx` | RF-TAL-09, EX-15 | S3 |
| La página `/negocio/mi-gente` y su fila en el menú | `rutas/mi-gente.tsx`, nuevo, y `menu.ts` | RF-TAL-64, EX-14, EX-22 | S3 |
| Las puertas de llamar, `empleo.postulacion.ocupa_cupo` y el cupo, que hoy se cuenta en tres lugares | Migraciones y las rutas de S2 | RF-TAL-64, RF-TAL-08, RF-TAL-15 | S4 |
| El panel «Llamar a mi gente» y la invitación en Mis postulaciones | Las pantallas de S3 | RF-TAL-64, RF-TAL-09 | S5 |
| «Su gente» y el acceso «Llamar a mi gente» | La pantalla del Inicio de R51 | RF-TAL-58 | S6 |
| Los textos | `paquetes/textos/catalogo/es-PE/talento.json` | EX-04, EX-19 | S3, S5, S6 |
| «Lo que se decidió en R57», la página 02 (dos tablas más con puerta del negocio) y el inventario de datos personales | `arquitectura/` | RF-TAL-10 | S1 a S6 |

Las rutas. Toda escritura lleva `op_id`. Un id que ya no está en la lista
responde lo mismo que uno que nunca existió.

| Quién | Ruta | Solicitud |
|---|---|---|
| Negocio | `POST /api/talento/negocio/postulaciones/{id}/mi-gente`: pregunta | S2 |
| Negocio | `GET /api/talento/negocio/mi-gente`: la lista, por páginas | S2 |
| Negocio | `POST /api/talento/negocio/mi-gente/{id}/quitar` | S2 |
| Persona | `GET /api/talento/quienes-me-guardan`: preguntas, invitaciones y negocios | S2 |
| Persona | `POST /api/talento/quienes-me-guardan/{id}/responder`, `/salir` y `/seguir` | S2 |
| Negocio | `GET /api/talento/negocio/avisos/{id}/mi-gente`: a quién se puede invitar | S4 |
| Negocio | `POST /api/talento/negocio/avisos/{id}/llamados` | S4 |
| Persona | `POST /api/talento/llamados/{id}/esta-vez-no` | S4 |

## Decisiones

1. **El nombre se copia al aceptar, no al preguntar.**
   - Se decidió: mientras se pregunta, la fila no tiene nombre. Al aceptar se
     copia de lo que la persona envió, y se vacía al salir o vencer.
   - Se descartó: leerlo siempre de la postulación, que se vacía a los 730 días y
     dejaría sin nombre a quien renovó.
   - Se rompe si: la persona cambia de nombre. La lista dice el que envió hasta
     que vuelva a postular y aceptar.
2. **Un solo núcleo saca, y no guarda por qué.**
   - Se decidió: decir que no, salir, retirarse, bloquear y que el negocio la quite
     dejan la fila igual. Ni la base dice cuál fue.
   - Se descartó: una situación por motivo, que un error de una puerta delataría.
   - Se rompe si: alguien pide saber cuántas dijeron que no. No se puede, a
     propósito.
3. **El permiso tiene su propio catálogo.**
   - Se decidió: `empleo.permiso_de_mi_gente`, con su texto congelado y su prueba,
     como el consentimiento de postular. La persona acepta una versión y unos
     meses: si cambiaron mientras leía, vuelve a leer.
   - Se descartó: sumar una versión al consentimiento de postular. Ese toma el
     número más alto: desde ese día, todos postularían aceptando el texto de Mi
     gente.
   - Se rompe si: se publica el texto del abogado y el provisional queda vigente.
     Cada versión nueva rige desde su fecha.
4. **La lista es del local que tenía el aviso al preguntar.** Es la decisión del
   3-dic-2026. No cambia aunque el aviso pase a otro local, igual que la
   entrevista. Se descartó una lista por negocio, que dejaría al encargado de un
   local ver a la gente de otro. Se rompe si la dueña de dos locales quiere
   llamar a la misma persona desde los dos: le pregunta por cada uno.
5. **«Ya postuló» se lee, no se guarda.**
   - Se decidió: el llamado guarda solo si la persona dijo que esta vez no. Si
     postuló y si el aviso terminó se leen de donde ya están.
   - Se descartó: copiar esos estados, que se contradirían al primer retiro.
   - Se rompe si: la persona postula y se retira. El negocio lee «Todavía no
     responde», no que se retiró.
6. **La postulación por invitación se marca al nacer.**
   - Se decidió: `empleo.postular` conserva su firma. Si la persona tiene una
     invitación vigente a ese aviso, salta solo el freno del cupo y la postulación
     nace sin ocuparlo. Sirve aunque llegue desde la lista pública.
   - Se descartó: mandar la invitación desde la web, que cambia lo que usa el
     servidor ya publicado; y adelantar su vencimiento, que cambiaría la fecha
     para responder.
   - Se rompe si: invitar y postular ocurren en el mismo instante. Puede gastar un
     cupo; la postulación sale igual.
7. **Un aviso vuelto a publicar no sirve para llamar a quien ya postuló a él.**
   - Se decidió: no se la ofrece, y la pantalla dice que uno nuevo sí sirve. No
     dice «ya postuló», porque delataría a quien se retiró.
   - Se descartó: dejar postular dos veces al mismo aviso, que cambia RF-TAL-08.
   - Se rompe si: las dueñas renuevan siempre el aviso del año pasado. Entonces
     conviene «duplicar un aviso», en otra ronda.
8. **Si el equipo retira el aviso de origen, la persona sale.** Un negocio que
   captó gente con un aviso falso no se queda con ella. Se descartó conservarla,
   porque su permiso nació de ese aviso. Se rompe si el equipo retiró por error:
   el negocio no la recupera.
9. **Página propia y resumen en el Inicio.** La maqueta del rediseño la dibuja en
   el menú, y así no espera a R51. Se descartó solo el Inicio, que no puede llevar
   treinta nombres. Se rompe si el menú del celular no entra a 360 px con letra
   grande: entonces la fila queda en Cuenta, y se llega también desde el Inicio.
10. **Nada de esto lo cambia cada negocio.** El texto, el plazo, el máximo y el
    orden protegen a la persona. Son datos del país, con fecha.

## Pruebas

Cada una se escribe antes que su código, falla y nombra su requerimiento.

| Prueba | Cumple |
|---|---|
| Base, `mi-gente-salidas.test.ts` (nueva): no hay nombre sin permiso; una pregunta por postulación; retirar, bloquear, olvidar, retirar el aviso y borrar el local la sacan y vacían su nombre | RF-TAL-64, RF-TAL-13, RF-TAL-16, RF-TAL-17 |
| Base, `mi-gente-plazos.test.ts` (nueva): lo vencido no se ve sin que corra nada; el trabajo vacía, y dos veces da igual; quien renovó sigue con su nombre después de los 730 días | RF-TAL-64, RF-TAL-20 |
| Base, `mi-gente.test.ts` (nueva): solo «Para la próxima»; la versión y los meses que leyó; el nombre que envió; el máximo; el orden; renovar en dos pestañas suma una vez | RF-TAL-64, RF-TAL-10, RF-TAL-21 |
| Base, `mi-gente-no-delata.test.ts` (nueva): cada puerta responde igual al no, a salir, al retiro, al bloqueo y al vencimiento | RF-TAL-64, RF-TAL-13 |
| Base, `llamar-a-mi-gente.test.ts` (nueva): aviso abierto y del mismo local; ya postuló, ya fue invitada, ya es del equipo; el aviso vuelto a publicar | RF-TAL-64 |
| La misma: con el cupo lleno, la invitada postula y las tres cuentas del cupo coinciden; quien dijo que esta vez no gasta cupo normal; el consentimiento vigente no cambia | RF-TAL-15, RF-TAL-08 |
| Base, se amplían: `todas-las-puertas-del-negocio` (también mira las dos tablas nuevas), las de salida, `clase-persona`, `accesos-retirados`, `volver-a-olvidar` | RF-TAL-10, RF-TAL-16 |
| Servidor, `mi-gente.test.ts` (nueva): cada ruta, repetida con su `op_id`; el encargado de otro local; otro negocio; ninguna respuesta con celular ni cuenta | RF-TAL-64, RF-TAL-18 |
| Servidor, carreras: dos que preguntan; aceptar y retirar el aviso; invitar y salir; invitar y cerrar | RF-TAL-64 |
| El texto de cada versión del permiso, congelado | RF-TAL-64 |
| Navegador, `mi-gente.e2e.ts` (nueva): el recorrido de «Terminado cuando»; la lista vacía; sin avisos abiertos; sin conexión; fechas 30/12/2027; una acción principal | RF-TAL-64, RF-TAL-09, EX-04, EX-10, EX-14, EX-15, EX-19 |
| Navegador, se amplían: `menu.test.ts`, `rutas-por-quien`, `peso` y la del Inicio | EX-22, RF-TAL-58 |

## Riesgos

- **Datos personales.** Es una lista de nombres nueva. S1, S2 y S4 pasan por la
  revisión adversaria, y la lista no queda en memoria al salir de la página.
- **Dos personas a la vez.** Dos preguntas dejan una. Si alguien sale mientras la
  invitan, vale salir: no le llega nada y al negocio no se le dice.
- **Sin internet.** Lo dice y deja reintentar; repetir no pregunta ni invita dos
  veces.
- **Una persona sin ayuda.** Puede creer que «guárdenme» es un puesto. El texto
  dice que es para invitarla, no una oferta. Se prueba con personas antes de
  abrir.
- **La persona no se entera.** Sin correos, quien no entra a Talento no ve la
  invitación. Está aceptado por FA; R56 y R37 lo mejoran.
- **Restaurar una copia.** Los tipos de acceso retirado están escritos en cinco
  lugares de la base. Si falta uno, alguien volvería a la lista: la prueba
  recorre los cinco. Una pregunta posterior a la copia se pierde, y se podría
  volver a hacer.
- **El abogado.** El texto y los plazos son provisionales. No se abre al público
  sin su revisión, como ya pide RF-TAL-34.
- **Otras rondas.** R51, R54, R56 y R58 tocan el Inicio, la ficha y Mis
  postulaciones. Se trae `main` antes de cada solicitud, y las fechas de las
  migraciones las da quien coordina las rondas.
- **Un millón de filas.** Cada local tiene a lo más treinta vivas. Lo que crece es
  lo vencido: el trabajo usa índices solo de lo pendiente, y se mide.
- **La ola.** RF-TAL-64 entra a la ola 5, que está abierta: lo aprueba el
  administrador que una este plan, y la estimación se vuelve a calcular.

## Qué no cambia

- Los tres toques, sus motivos y lo que lee la persona al recibirlos.
- El consentimiento de postular y los términos.
- Las lecturas del día y Postulantes: quien postula por invitación llega como
  cualquiera, sin un lugar aparte.
- Publicar, renovar y lo que cuesta.
- El celular: sigue saliendo solo con la entrevista aceptada.
- Los correos: ninguno nuevo.
- `sistema/` y la app del teléfono.

## Skills y revisores

`implementar`, `base-de-datos`, `ruta-de-api`, `personalizacion`,
`sistema-de-diseno`, `design-taste-frontend`, `pantalla` y `textos`. S1, S2 y S4
piden `/revision-adversaria` y `revisor-de-base`; S3, S5 y S6,
`revisor-de-pantallas` y `revisor-reglas-del-proyecto`. Ninguna pantalla se une
sin el visto bueno de FA, con la maqueta y la pantalla lado a lado a 1440 y a
375 px.
