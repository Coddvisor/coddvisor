# R43 Mis avisos como la maqueta: el plan

Autor: FA
Fecha: 2026-12-23
Aprobó: FA, 2026-12-23

Va en dos solicitudes. La primera trae casi todo lo que se ve: los filtros, la
tabla, el menú y «Ver más avisos». La segunda trae la frase y la barra del
plan, porque toca la función que deja publicar y conviene revisarla sola.

## Lo que se construye

El dueño es `empleo`. No hay tablas nuevas ni nada baja al teléfono.

| Qué | Dónde | Cumple | Solicitud |
|---|---|---|---|
| La política `talento.dias_por_vencer`, de fábrica 5, para todo país | Una migración en `paquetes/base/migraciones-talento-comunidad/` | RF-TAL-51 | 1 |
| `empleo.lo_que_espera_al_negocio` suma `postularon`, cuántas personas muestra la lista de ese aviso. Cambia lo que devuelve, así que se elimina y se crea con sus mismos permisos | La misma migración | RF-TAL-39 | 1 |
| `GET /api/talento/avisos` acepta `grupo`, `cursor` y `limite`. Responde el grupo que muestra, las cuatro cuentas (en la primera página) y `siguiente`. Cada aviso suma `postularon`, `vencido`, `diasParaVencer` y `zonaHoraria` | `modulos/empleo/servidor/rutas.ts`, `contratos/aviso.ts` | RF-TAL-51, RF-TAL-40, RF-TAL-18 | 1 |
| Mis avisos: los filtros, la tabla, el estado, el menú y «Ver más avisos» | `aplicaciones/talento/src/rutas/avisos.tsx` | RF-TAL-51, RF-TAL-39, RF-TAL-40, RF-TAL-18, EX-08, EX-14, EX-18, EX-19 | 1 |
| La píldora puede llevar un número, y copiar un enlace sale de `CopiarEnlace` a una función que usan los dos | `paquetes/ui-web`, `paquetes/ui-recetas` | EX-08, EX-18 | 1 |
| La maqueta vuelve a llevar los cuatro filtros y deja «Vistas» para su ronda | `prototipos/talento-rediseno/` | EX-08 | 1 |
| `empleo.publicaciones_del_mes`, cuántas usó y cuántas trae el plan, y `publicar_aviso` la usa para decidir | Una migración | RF-TAL-05 | 2 |
| `GET /api/talento/publicaciones-del-mes`, solo para quien publica en algún local | `modulos/empleo/servidor` | RF-TAL-51, RF-TAL-05, RF-TAL-18 | 2 |
| La frase del plan y su barra | `avisos.tsx` | RF-TAL-51, RF-TAL-05 | 2 |
| Los textos | `paquetes/textos/catalogo/es-PE/talento.json` | todos | 1 y 2 |
| «Lo que se decidió en R43» | `arquitectura/modulos/empleo.md` | todos | 1 y 2 |

## Decisiones

1. **Los grupos se calculan en la consulta de la ruta, una sola vez.**
   - Se decidió: una condición escrita una vez dice el grupo de cada aviso, y de
     ella salen la página y las cuatro cuentas, en la misma consulta, para que
     cuadren. La consulta de hoy ya deja solo los avisos de los locales de la
     persona. «Cerrados»: cerrado, o publicado o pausado con la fecha pasada.
     «Por vencer»: publicado, con cinco días o menos, contados a la hora del
     local. «Abiertos»: todo lo demás, con los por vencer. Un borrador, uno en
     revisión o uno no publicado puede guardar una fecha vieja de cuando salió:
     esa no lo vence.
   - Se descartó: una función nueva de la base, que repite los permisos; y
     contar en la web, que solo ve lo que ya cargó.
   - Se rompe si: un negocio junta decenas de miles de avisos. Ahí entra un
     índice por negocio y fecha de creación.
2. **Por páginas, del más nuevo al más viejo, y el servidor elige el filtro de
   entrada.**
   - Se decidió: el cursor de la lista pública, por fecha de creación. Sin
     filtro en el pedido, responde los abiertos o, si no hay, todos, y dice cuál.
   - Se descartó: ordenar por vencimiento. Renovar cambia la fecha, y un aviso
     se repetiría o se saltaría entre dos páginas.
   - Se rompe si: alguien deja abierta la web de antes. Verá una página de
     abiertos hasta que recargue.
3. **Los cinco días son una política de Talento, con fecha.**
   - Se decidió: vive donde ya están los días para corregir, y la cambia un
     administrador del repositorio.
   - Se descartó: un ajuste de cada negocio, que nadie pidió, y un derecho del
     plan, porque no se vende.
   - Se rompe si: un país no tiene valor. Por eso la fila vale para todos.
4. **El total de quienes postularon sale de la función que ya cuenta.**
   - Se decidió: se suma a `lo_que_espera_al_negocio`, con la misma condición de
     la lista. Si una persona retira su postulación, bloquea al negocio o se
     olvida, baja en los dos lados a la vez.
   - Se descartó: un contador guardado, que se desfasa sin que nadie lo note.
   - Se rompe si: un aviso junta miles de postulaciones, porque se mira una por
     una. Se mide con 20 avisos de 500 en PostgreSQL antes de unir.
5. **La frase del plan usa la cuenta que deja publicar.**
   - Se decidió: `empleo.publicaciones_del_mes` da lo usado y lo que trae el
     plan, y `publicar_aviso` decide con ella. Va en una ruta aparte: si falla,
     la lista se ve sin la frase. Con locales en meses distintos, cuenta
     el del que menos le queda, y si empatan el del que va más atrás: nunca
     promete una publicación de más. (Cambio del 30-dic-2026: antes, siempre el
     que va más atrás, y el adelantado podía tener su mes ya gastado.)
   - R40 («El aviso se arma solo») también dice cuántas quedan, al publicar (su
     T11). Las dos usan esta función: la primera en construirse la hace, y la
     otra la llama.
   - Se descartó: repetir la cuenta en la ruta. El día que cambie una regla (R27
     ya suma devoluciones), la pantalla diría una cosa y Talento haría otra.
   - Se rompe si: otra ronda escribe `publicar_aviso` desde un cuerpo viejo (R8
     la cambia en su T29). La que se una después parte del último de `main`, y
     la prueba «la pantalla y publicar dan el mismo número» lo atrapa.
6. **El filtro va en la dirección, sin sumar una visita.**
   - Se decidió: tocar un filtro cambia la dirección en el mismo lugar del
     historial. «Atrás» desde un aviso vuelve al filtro que se tenía.
   - Se descartó: que cada píldora sea un enlace. Cada toque contaría como una
     visita nueva en las cifras del equipo (RF-TAL-24).
   - Se rompe si: llega un filtro que no existe. Se responde como sin filtro.
7. **«Cómo lo ven» y «Copiar el enlace» salen solo en un aviso a la vista.**
   - Se decidió: publicado y sin vencer. Los demás no tienen página pública. Al
     copiar se dice; si el teléfono no deja, se muestra el enlace.
   - Se descartó: no contar la visita de la dueña a su propio aviso. Hoy ya se
     cuenta si abre su enlace, y RF-TAL-24 solo suma por tipo de página.
   - Se rompe si: la ronda de «Vistas» cuenta por aviso. Ahí sí se decide.

## Pruebas

Cada una se escribe antes que su código y falla.

| Prueba | Cumple |
|---|---|
| Base: el total es igual a las filas de la lista, también con un retiro, un bloqueo y un olvido; sin permiso en el local, no llega | RF-TAL-39, RF-TAL-18 |
| Servidor: un abierto y tres cerrados dan 1, 0, 3 y 4 | RF-TAL-51 |
| Servidor: vence hoy, vence mañana, ya venció y el cambio de día a la hora del local | RF-TAL-51 |
| Servidor: el borrador (también con una fecha vieja), en revisión, pausado y no publicado van en «Abiertos»; el pausado vencido, en «Cerrados» | RF-TAL-51 |
| Servidor: sin abiertos, llegan todos | RF-TAL-51 |
| Servidor: con más de una página por filtro, cada aviso llega una vez; un cursor que no vale es 400 | RF-TAL-51, RF-TAL-40 |
| Servidor: el encargado no ve ni cuenta los de otro local, ni pidiéndolos | RF-TAL-51, RF-TAL-18 |
| Componentes: la píldora dice su nombre y su número, también al lector de pantalla | EX-08, EX-18 |
| Navegador: el filtro sigue al abrir un aviso y volver, y al recargar; un filtro sin avisos lo dice; copiar, y copiar sin permiso; el enlace abre sin cuenta | RF-TAL-51 |
| Navegador: ve 3 que esperan, responde una y ve 2; quien solo publica no ve números | RF-TAL-39, RF-TAL-18 |
| Navegador: 375 px y computadora, claro y oscuro, con el puesto más largo; sin avisos, la pantalla de hoy; las fechas, «Domingo 17 de enero» | EX-08, EX-14, EX-18, EX-19 |
| Base: publicar y la pantalla dan el mismo número; las pruebas y las carreras de publicar siguen pasando | RF-TAL-05 |
| Servidor: 2 de 3, luego 3 de 3 y cuándo vuelven; el primer día del mes, 0; dos locales con zonas distintas | RF-TAL-51, RF-TAL-05 |
| Servidor: quien solo revisa no recibe el uso del plan | RF-TAL-51, RF-TAL-18 |
| Navegador: si el uso del plan falla, la lista se ve sin la frase | RF-TAL-51 |

## Riesgos

- **Dos personas a la vez.** La pantalla solo lee. Si otra persona cierra un
  aviso entre dos páginas, no se repite; los números se corrigen al volver.
  Dos que publican a la vez siguen sin gastar juntas la última.
- **Sin internet.** Si la lista no llega, la pantalla lo dice y deja
  reintentar. Nunca se inventa un cero.
- **Una persona sin ayuda.** Hay que comprobar que entiende por qué un borrador
  está en «Abiertos»: su estado lo dice. Se prueba con alguien que nunca usó
  Talento.
- **Un segundo país.** La hora sale de la zona del local, no del teléfono.
- **El peso de la página** (RF-TAL-27). Se mide antes y después, y se usan
  piezas que ya existen.
- **Otras rondas en el mismo archivo.** R8 (T38 y T39) y R36 (la tabla) también
  lo tocan. La segunda en unirse vuelve a probar a 375 px.

## Qué no cambia

- Cuántas publicaciones trae cada plan, publicar y cerrar un aviso.
- La lista pública y su búsqueda, que siguen en R31.
- Las lecturas del día: contar no es leer.
- El contador de visitas del equipo.
- `sistema/` y la app del teléfono.

## Skills y revisores

`base-de-datos`, `ruta-de-api`, `sistema-de-diseno`, `pantalla`,
`design-taste-frontend` y `textos`. Las dos solicitudes pasan por
`/revision-adversaria`, porque cambian funciones de la base con permisos, con
`revisor-de-base` en las dos y `revisor-de-pantallas` en las dos.
