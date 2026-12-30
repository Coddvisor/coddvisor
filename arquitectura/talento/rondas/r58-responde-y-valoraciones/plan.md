# R58 Cómo responde el negocio: el plan

Autor: FA
Fecha: 2026-12-30
Aprobó: FA, 2026-12-30

Va en tres solicitudes: la base y el servidor, que no cambia ninguna pantalla; el aviso
y «Mi negocio»; e Inicio, que espera a que R51 termine. Las valoraciones no están aquí:
tendrán su plan (la especificación dice qué esperan).

## Lo que se construye

| Qué | Dónde | Cumple | Solicitud |
|---|---|---|---|
| Cinco datos con fecha: 5 personas, 90 y 365 días, 80% y 3 días | `empleo.politica` | RF-TAL-65 | 1 |
| La cifra: una fila por negocio, con el día, el porcentaje, los días y si es rápida. No guarda cuántas personas | `control.respuesta_del_negocio`, con su fila en `destinos.ts`, en `verificador.ts` y en BD-15 y BD-16 | RF-TAL-65, RNF-PRI-06 | 1 |
| Un índice por negocio y fecha en que se cumplen los días | `empleo.postulacion` | RF-TAL-65 | 1 |
| El cálculo diario, por tandas | `empleo.trabajo_medir_respuestas` y el trabajo `medir_respuestas`, con su hora y su aviso si falla | RF-TAL-65 | 1 |
| Lo que lee el público | `empleo.respuesta_del_aviso`: sin porcentaje ni días si el RUC no es de una empresa o no se sabe | RF-TAL-65, RF-TAL-04 | 1 |
| Lo que lee el negocio | `empleo.mi_respuesta`, e `identidad.puede_en_todo_el_negocio` en `migraciones-comun/` | RF-TAL-65, RF-TAL-18 | 1 |
| La página del aviso suma `comoResponde`, y la ficha del negocio lo mismo y qué se mide. Optativos: la web que alguien dejó abierta sigue leyendo | `modulos/empleo` | RF-TAL-54, RF-TAL-65 | 1 |
| Las listas pública y de postulantes no cambian, con una prueba que lo cuida | `aplicaciones/servidor/pruebas` | RF-TAL-07, RF-TAL-21 | 1 |
| El ícono del rayo, los textos y la maqueta del rediseño | `paquetes/ui-web`, `paquetes/textos`, `prototipos/talento-rediseno/` | EX-08, EX-18 | 2 |
| La etiqueta y la frase en «Quién es el negocio», también si el negocio no llenó su ficha | `piezas/quien-es-el-negocio.tsx`, `piezas/aviso.tsx` | RF-TAL-54, RF-TAL-65, EX-22 | 2 |
| La vista previa y la línea de qué se mide | `rutas/la-ficha-del-negocio.tsx` | RF-TAL-54, EX-14 | 2 |
| La cuarta cifra de Inicio | la ruta y la pantalla de R51 | RF-TAL-58, RF-TAL-18, EX-14 | 3 |

## Decisiones

1. **La cifra vive en una tabla que la aplicación no puede leer.**
   - Se decidió: `control.respuesta_del_negocio`. El aviso la pide por una puerta que
     quita los números si el RUC es de una persona.
   - Se descartó: copiarla a cada aviso, como la ficha de R46. Reescribiría todos los
     avisos cada noche, y si un RUC pasa a ser de persona dejaría su número a la vista
     hasta el día siguiente.
   - Se rompe si: la lista de avisos necesita la cifra. Ahí convendría copiarla.
2. **Se calcula de noche, una vez al día.**
   - Se decidió: un trabajo propio, a las 3:15 de Lima. Guarda solo si el día guardado es
     anterior: repetirlo, o correr dos a la vez, no cambia nada.
   - Se descartó: calcular al abrir el aviso, que cuesta en cada visita; llevar
     contadores al responder, que obliga a restar con cada retiro, bloqueo y olvido; y
     colgarlo del trabajo que vacía lo vencido, porque un fallo aquí frenaría algo que
     pide la ley.
   - Se rompe si: alguien espera ver su cifra cambiar el mismo día. «Mi negocio» dice que
     se actualiza una vez al día.
3. **La primera respuesta sale de la historia de la postulación.**
   - Se decidió: el primer paso que dio el negocio. La fecha que está en la postulación
     es la de la última respuesta.
   - Se descartó: una columna nueva, que obliga a cambiar cómo se responde y a rellenar
     lo anterior.
   - Se rompe si: hay decenas de millones de pasos guardados.
4. **Una postulación cuenta recién cuando se cumplen sus 10 días.**
   - Se decidió: todas esperan lo mismo, respondidas o no.
   - Se descartó: contar las respondidas al momento, que da 100% a quien contestó 5 de 40
     el primer día.
   - Se rompe si: un negocio nuevo quiere su señal en la primera semana. Tarda al menos
     10 días.
5. **Si la persona salió o el aviso terminó, manda lo que pasó primero.**
   - Se decidió: retirarse y bloquear se tratan igual, por su hora.
   - Se descartó: excluir siempre a quien se fue, que baja la cuenta de quien cerró sin
     contestar.
   - Se rompe si: se restaura una copia. Un aviso vuelto a retirar lleva la hora de la
     restauración, y alguna postulación podría contar como sin respuesta.
6. **Nada de esto lo elige el negocio.**
   - Se decidió: ni qué cuenta, ni mostrarla u ocultarla, ni un plan que la mejore.
   - Se descartó: un interruptor para no mostrarla. Solo la mostraría quien la tiene alta.
   - Se rompe si: el abogado pide que alguien pueda oponerse.

## Pruebas

Cada una se escribe antes que su código, falla, y nombra su requerimiento.

| Prueba | Cumple |
|---|---|
| Base: 14 de 15 en 2 días da 93, 2 y rápida; 40 recientes no cuentan; 5 respondidas y 35 cerradas dan 12; nadie respondido da 0 sin días | RF-TAL-65 |
| Base: un minuto antes y uno después; Me interesa y después Esta vez no; 80% en 3 días, 79% y 4 días | RF-TAL-65 |
| Base: retirarse y bloquear, antes, después, ya respondida y con el aviso ya cerrado, dan la misma cifra | RF-TAL-65 |
| Base: olvidada, integrante, aviso retirado por el equipo antes y después, y pausado por el RUC | RF-TAL-65 |
| Base: 4 personas con 9 postulaciones no; 5 sí; la ventana reciente y la larga; la que deja de llegar al mínimo se vacía | RF-TAL-65 |
| Base: un valor que cambia desde mañana no cambia hoy; la ventana larga es menor que el plazo de vaciado | RF-TAL-65 |
| Base: la aplicación no lee la tabla, y el inventario nombra sus columnas | RNF-PRI-06 |
| PostgreSQL de verdad: dos trabajos a la vez, repetido y seguido desde su cursor; la medida con cien mil negocios y un millón de postulaciones | RF-TAL-65 |
| Servidor: con RUC de persona, o sin saberlo, ninguna respuesta pública trae números; si el RUC pasa a ser de persona, deja de darlos enseguida | RF-TAL-65, RF-TAL-04 |
| Servidor: la ficha para la dueña, el encargado y uno ajeno; Inicio para quien revisa todo, para un encargado y con RUC de persona | RF-TAL-54, RF-TAL-58, RF-TAL-18 |
| Servidor: las dos listas responden igual que antes, en el mismo orden | RF-TAL-07, RF-TAL-21 |
| Navegador: el aviso y la vista previa dicen lo mismo; sin cifra no se nota en el aviso y se explica en Mi negocio; un negocio sin ficha y con cifra | RF-TAL-54, EX-14, EX-22 |
| Navegador: 375 y 1440 px, claro y oscuro, y axe sin faltas; las tres o cuatro cifras de Inicio | EX-08, EX-18, RF-TAL-58 |

## Riesgos

- **Cuentas amigas.** Cinco cuentas que postulan y reciben respuesta dan 100%. El mínimo
  lo encarece, no lo impide. Contra eso está el reporte (RF-TAL-17).
- **Pocas cifras al comienzo.** Un negocio necesita 5 personas y 10 días. No se sabe
  cuántos llegan hoy: no se miró la base real.
- **Dos personas a la vez.** Nadie la escribe a mano. Dos corridas dejan una sola fila.
- **Un servicio caído.** Si el trabajo no corre, queda la última cifra y sale un aviso. Si
  falla leerla, el aviso de trabajo se muestra sin ella.
- **El costo.** Una prueba reducida, con 300 mil postulaciones, tardó 3,8 segundos. No
  incluye los permisos por fila ni las escrituras: se mide de verdad en T6.
- **El plan gratis** trae 30 lecturas al día, y sin leer no se responde. Aprieta solo a
  quien recibe más de unas 300 postulaciones en 10 días.
- **Una persona sin ayuda.** Hay que ver que entiende que «Responde al 93%» habla de otros
  y no le promete respuesta. Se prueba con alguien que nunca usó Talento.
- **Otras rondas.** R51 toca Inicio, y sus migraciones y las de aquí se ordenan según cuál
  se una primero.

## Qué no cambia

- Responder, retirarse, bloquear, cerrar un aviso y el cupo de 10 días.
- La lista de avisos, la búsqueda y el orden de los postulantes.
- Los permisos de cada papel y lo que trae cada plan.
- La ficha que llena el negocio y lo que espera al equipo.
- `sistema/`, el sistema de gestión y la app del teléfono.

## Skills y revisores

`base-de-datos`, `ruta-de-api`, `personalizacion`, `sistema-de-diseno`, `pantalla`,
`design-taste-frontend` y `textos`. La primera solicitud pasa por
`/revision-adversaria`, con `revisor-de-base` y `revisor-privacidad`; la segunda y la
tercera, por `revisor-de-pantallas` y el visto bueno de FA con la maqueta al lado. El
plan técnico lo propuso el subagente `arquitecto`.
