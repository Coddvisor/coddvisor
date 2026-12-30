# R60 El local y su zona: el plan

Autor: FA
Fecha: 2026-12-29
Aprobó: FA, 2026-12-29

Va en cinco solicitudes de código. Las dos primeras traen la base y el servidor y
no cambian nada de lo que ve la persona. La tercera trae la revisión del equipo;
va antes que Mi negocio, para que ningún cambio quede esperando sin que nadie
pueda verlo. Después, Mi negocio y, al final, lo que ve quien busca trabajo.

Ningún módulo nuevo ni dependencia nueva: `empleo` ya usa a `identidad`, que
sigue siendo la dueña del local. Nada baja al teléfono.

## Lo que se construye

| Qué | Dónde | Cumple | Solicitud |
|---|---|---|---|
| Corregir un local: una puerta interna, que solo ejecuta `empleo`, como la del nombre del negocio. Con versión y sin pisar | `identidad.corregir_local_de`, en `migraciones-talento-comunidad/` | RF-TAL-32, RF-TAL-18 | 1 |
| Nombre único entre los locales activos. Los que ya se repiten se numeran « (2)», « (3)» (es la T8 de R20) | Los nombres, en `migraciones-talento-comunidad/`; el índice, en `migraciones-comun/` | RF-TAL-32 | 1 |
| Guardar un local, o sumar uno desde Mi negocio, con `op_id`. La puerta y la ruta de hoy para sumar siguen hasta que «Su equipo» quite su formulario; entonces la aplicación deja de poder usarlas (T24) | `empleo.guardar_local` | RF-TAL-67, RF-TAL-32, RF-TAL-18 | 1 y 2 |
| Con una cita en el local que no pasó, no se corrige la dirección ni el distrito | La misma puerta, y un disparador sobre el local | RF-TAL-32, RF-TAL-14 | 1 |
| El distrito corregido pasa a los avisos, y se guarda el de antes con su fecha. Quien postuló lee cuál era | `empleo.distrito_anterior_del_aviso`, con su disparador, y `empleo.distrito_al_postular` | RF-TAL-32, RF-TAL-07 | 1 |
| Los tipos de local: los metros de su círculo, si es un domicilio y si se publica con RUC de persona | `empleo.tipo_de_local`, catálogo | RF-TAL-67 | 2 |
| Lo de cada local: su tipo, su referencia y su punto | `empleo.lugar_del_local`, sin lectura directa para la aplicación | RF-TAL-67, RNF-PRI-06 | 2 |
| Las zonas sorteadas de cada local: centro y radio | `empleo.zona_del_local`, sin lectura directa, solo se anexa | RF-TAL-67 | 2 |
| Pedir la zona de un punto antes de guardar, para dibujarla al pegar la ubicación | `empleo.zona_para` | RF-TAL-67 | 2 |
| Las copias públicas: el tipo y la zona. Se ponen al publicar, al volver de la pausa, al guardar el local y al cambiar lo que dice el RUC | `empleo.aviso_publicado`, un disparador y `empleo.poner_lugar_en_avisos` | RF-TAL-67, RF-TAL-04, RF-TAL-07 | 2 |
| La referencia y el punto para quien aceptó | `empleo.como_llegar`, que llama `empleo.mi_entrevista` | RF-TAL-67, RF-TAL-11, RF-TAL-14 | 2 |
| Olvidar el local, y volver a olvidarlo al restaurar | `empleo.al_olvidar_un_local` | RF-TAL-16 | 2 |
| Una ubicación quitada o una casa corregida no vuelven a publicarse al restaurar | Un tipo más en `control.acceso_retirado` y en `volver_a_olvidar` | RF-TAL-16 | 2 |
| El tope de zonas nuevas por local y por día (20), con fecha | `empleo.politica` | RF-TAL-67 | 2 |
| Los límites del país, con su fuente | `paquetes/paises/pe`, por un puerto de `empleo` | RF-TAL-67 | 2 |
| Leer un enlace largo o dos coordenadas | `modulos/empleo/dominio/ubicacion.ts`, función pura | RF-TAL-67 | 2 |
| `GET /api/talento/negocio/locales`, `POST …/locales/{id}/zona`, y `local` optativo en `PUT /api/talento/negocio/ficha` | `modulos/empleo` | RF-TAL-67, RF-TAL-18 | 1 y 2 |
| La ficha pública suma el tipo y la zona; la postulación, `distritoAlPostular`; la entrevista, la referencia y el punto. Todo optativo | `modulos/empleo/contratos` | RF-TAL-67, RF-TAL-32, RF-TAL-11 | 1 y 2 |
| La marca del equipo guarda también la huella del punto y la referencia | `control.direccion_verificada`, `empleo.leer_caso`, `empleo.verificar_direccion_del_local` | RF-TAL-14, RF-TAL-67 | 3 |
| El caso «Cambió su local» en la cola, con su lectura anotada y sus motivos de una lista cerrada. Se vacía al olvidar el local | `control.cambio_de_local`, con su fila en `paquetes/base/destinos.ts` y en el verificador; sus puertas, sus rutas y su pantalla | RF-TAL-06, RF-TAL-25 | 3 |
| El dibujo de la zona, con o sin pin | `MapaDeZona`, en `paquetes/ui-web`, y sus colores en los tokens | RF-TAL-67, EX-08 | 4 |
| Elegir el distrito de la lista: una pieza que R20 usará en el registro | `aplicaciones/talento/src/piezas/` | RF-TAL-32 | 4 |
| «Su local» y «La zona que ve el público» en Mi negocio; elegir y sumar local ahí mismo. «Su equipo» quita su formulario y enlaza | `la-ficha-del-negocio.tsx`, `integrantes.tsx` | RF-TAL-67, RF-TAL-54, RF-TAL-32, EX-08, EX-10, EX-18, EX-22 | 4 |
| «Dónde queda» en el aviso; el distrito de antes en la postulación; la referencia y el punto en la entrevista | `piezas/aviso.tsx`, `pantalla-de-una-postulacion.tsx` | RF-TAL-67, RF-TAL-32, RF-TAL-11 | 5 |
| La maqueta dice lo mismo que producción | `prototipos/talento-rediseno/` | EX-08 | 4 y 5 |
| El inventario, los textos y «Lo que se decidió en R60» | `datos-personales.json`, `talento.json`, `modulos/empleo.md` e `identidad.md` | RNF-PRI-06 | Cada una lo suyo |

## Lo que se toma de R20

R20 sigue viva. Sus tareas dicen cuáles hace R60, para que nadie las haga dos
veces.

| Tarea de R20 | Qué pasa |
|---|---|
| T8 (nombre único) y T9 (corregir) | Las hace R60 |
| T13 (el distrito pasa al aviso, con el de antes) | La hace R60, de otra forma (decisión 5) |
| T12, T14 y T15 | R60 hace la parte de corregir; la de quitar queda en R20 |
| T7 (elegir distrito) | R60 deja la pieza hecha; usarla al registrar el negocio queda en R20 |
| T16 («Sus locales» en su página) | No se hace. Quitar y reactivar irán en Mi negocio |
| T18 (lo que lee quien postuló) | La hace R60; la marca de local quitado queda en R20 |
| T10, T11, T17, T20 | Siguen en R20 |

## Decisiones

1. **Lo nuevo vive en `empleo`, no en la tabla del local.**
   - Se decidió: tablas de `empleo`, por local.
   - Se descartó: columnas en `nucleo.establecimiento`. Esa tabla está también en
     la base del sistema de gestión, que no usa ninguna zona, y la lee toda la
     gente del negocio.
   - Se rompe si: el sistema de gestión quiere el punto, para un reparto. Ese día
     se muda o se le entrega por una puerta.
2. **La zona se sortea una vez y se guarda.**
   - Se decidió: el centro sale al azar, con la misma probabilidad en toda el área
     del círculo menos 15 m de margen por el redondeo. Se vuelve a usar la zona más
     antigua guardada de ese local y ese radio que contenga el punto: así, probar
     otro punto sin guardarlo no cambia la que ya se publicó. Si el local pasa a un
     círculo más grande, el nuevo contiene entero al anterior y se sortea a partir
     de él, no del punto: juntar los dos no dice nada más. El centro se
     redondea a 4 decimales, unos 11 m, antes de comprobar que el punto quede
     dentro.
   - Se descartó: el sorteo de la maqueta, entre el 20 % y el 55 % del radio. El
     repositorio es público: quien lo lea sabría que el local está en un anillo
     que ocupa la cuarta parte del círculo. Y calcular el centro con una clave
     secreta: volver a pegar el punto unos metros al lado daría otro círculo, y el
     cruce de los dos acota el lugar.
   - Se rompe si: el local se muda poco, fuera de su círculo. Quien guardó el
     anterior sabe que ya no está ahí y descarta la parte que se cruza. O si pasa de una casa a la calle: el
     círculo chico y el grande se pueden cruzar. Se acepta.
   - Quitar la ubicación deja la zona guardada, sin publicarla, para no sortear
     otra. Lo dice el inventario de datos personales.
3. **La zona se dibuja antes de guardar, y la pone la base.**
   - Se decidió: al pegar un punto válido, la web pide su zona y la dibuja. Es la
     misma que se publica al guardar. Pedirla no guarda el punto. En un local que
     todavía no existe, el dibujo sale al guardarlo, y la pantalla lo dice.
   - Se descartó: sortear en el teléfono, como la maqueta. La página podría mandar
     un círculo centrado en el local.
   - Se rompe si: alguien pide miles de zonas para un local. Lo para un tope de
     zonas nuevas por local y por día, que es un dato con fecha (20): pasado el
     tope, la pantalla dice que se vuelva a intentar mañana, y se guarda igual sin
     la ubicación nueva.
4. **La ficha y el local se guardan en un solo pedido.**
   - Se decidió: una transacción, con el local primero. Cada parte lleva su propio
     `op_id`. La fila del local, el candado de publicaciones y los avisos por id se
     toman en ese orden, el de olvidar un local.
   - Se descartó: dos pedidos con el mismo botón. Uno puede guardarse y el otro no.
   - Se rompe si: una parte cambió en otra pestaña. No se guarda ninguna, lo
     escrito queda y la pantalla dice cuál cambió.
5. **El distrito de antes se guarda en el aviso, no en cada postulación.**
   - Se decidió: cada vez que cambia el distrito de un aviso queda el anterior, con
     su fecha. Quien postuló lee el primero que se cambió después de su envío, si
     no es el de hoy. Así no se espera a R26 ni a la T33 de R8, que no están
     construidas, ni se reescribe `mi_postulacion`.
   - Se descartó: dos columnas en la postulación (R20). Cambiarían la versión de
     cada una, y el negocio leería «cambió» sin que nadie hubiera respondido.
   - Se rompe si: R8 muestra también el lugar aceptado. La que se una después deja
     una sola línea.
6. **Mover el punto pide lo mismo que cambiar la dirección; ponerlo, no.**
   - Se decidió: con una cita pendiente en el local, un punto ya puesto no se
     mueve. Poner el primero, quitarlo y corregir la referencia o el tipo se puede.
   - Se descartó: vetar todo. Un negocio con citas todas las semanas no podría
     estrenar su mapa.
   - Se rompe si: alguien quita el punto y pone otro. La puerta compara con el
     último que tuvo mientras la cita siga pendiente.
7. **El equipo revisa el local que cambia.**
   - Se decidió: un caso propio en la cola, con el molde del cambio de nombre: uno
     pendiente por local, que se aprueba solo si nadie lo cambió desde que se leyó.
     También entra el local que se suma después del primer aviso. El caso no copia
     la dirección: guarda cuál local, su huella y el motivo, y el equipo lee lo de
     hoy. El negocio ve en Mi negocio cómo va y, si no vale, por qué.
     Lo nuevo se ve enseguida; lo que espera es la primera entrevista en el local.
     La huella del punto va aparte de la de la dirección, para que sumar un pin no
     quite lo ya revisado.
   - Se descartó: mostrar el local anterior hasta que el equipo mire, como la
     maqueta. R20 ya lo había decidido al revés.
   - Se rompe si: el equipo no mira. El negocio sigue publicando y entrevista por
     llamada. La cola dice desde cuándo espera.
8. **Sin saber de quién es el RUC, la zona de una casa no se publica.**
   - Se decidió: se publica solo si la última consulta dice que es de una empresa.
   - Se descartó: publicarla mientras no diga que es de una persona.
   - Se rompe si: la consulta tarda. El círculo aparece cuando llega.
9. **El dibujo es de adorno y lo dice.**
   - Se decidió: calles fijas, iguales para todos, y una línea que lo explica. El
     enlace a Google Maps lleva solo el centro de la zona, y sale solo si la
     persona lo toca. A Google no le llega desde qué página salió.
   - Se descartó: un servicio de mapas (decisión de FA).
   - Se rompe si: alguien cree que son las calles de su barrio.
10. **El enlace se lee en Talento, sin abrirlo.**
    - Se decidió: se aceptan coordenadas y enlaces que ya las traen. Se prefiere
      el pin del lugar; si solo viene el centro de la vista, se pide comprobarlo.
    - Se descartó: abrir los enlaces cortos desde el servidor.
    - Se rompe si: Google cambia la forma de sus enlaces. Las coordenadas siguen.

## Pruebas

Cada una se escribe antes que su código y falla.

| Prueba | Cumple |
|---|---|
| Base: corregir con versión vieja, dos veces el mismo pedido, local ajeno, encargado y vendedor; nombre repetido y los que ya se repetían | RF-TAL-32, RF-TAL-18 |
| Base: cada veto con una cita propuesta, aceptada, pasada y por llamada; y con una invitación de varias horas, cuando R48 esté unida | RF-TAL-32, RF-TAL-67 |
| Base: el distrito pasa al aviso sin gastar una publicación; quien postuló antes y después lee cada uno lo suyo; un distrito que vuelve al original no se anuncia; el aviso que pasó a otro local | RF-TAL-32, RF-TAL-07 |
| Base: el punto queda siempre dentro; en muchas zonas se reparte por toda el área; quitar y poner, mover dentro del círculo y alternar el tipo dan la misma zona; probar otro punto y volver a guardar el de antes, también; el círculo grande contiene al chico que ya había; el tope por día | RF-TAL-67 |
| Base: sin tipo elegido o sin ubicación no hay zona; corregir la ubicación cambia la zona del aviso sin gastar una publicación; cada tipo con RUC de empresa, de persona y sin consultar; el RUC que cambia con el aviso publicado; pausar y volver; un aviso cerrado no lleva zona | RF-TAL-67, RF-TAL-04 |
| Base: el punto y la referencia, según cada situación de la entrevista; en la primera, sin revisar, no | RF-TAL-11, RF-TAL-14, RF-TAL-67 |
| Base: olvidar y volver a olvidar no dejan nada; una ubicación quitada o una casa corregida después de la copia no se publican | RF-TAL-16 |
| Base: el caso entra una vez, también por un local sumado, se actualiza, no se aprueba lo que no se leyó, y con RUC de persona no entra; al olvidar el local queda vacío | RF-TAL-06, RF-TAL-25 |
| Base: el inventario nombra cada columna personal nueva | RNF-PRI-06 |
| PostgreSQL de verdad: corregir contra proponer, aceptar, publicar, olvidar y otro corregir | RF-TAL-32, RF-TAL-67 |
| Servidor: la página, la lista y la vista del enlace de un aviso no traen punto, dirección, referencia ni distancia; la lista tampoco trae la zona | RF-TAL-67, RF-TAL-07 |
| Servidor: 403, 404 y 409; si el local no pasa, la ficha tampoco | RF-TAL-18, RF-TAL-67 |
| Dominio: enlaces largos, con pin y sin él, cortos, coordenadas al revés, fuera del país e ilegibles | RF-TAL-67 |
| Componentes: el dibujo se lee con un lector de pantalla y se ve en claro y en oscuro | EX-08, EX-18 |
| Navegador: Julio pega, ve su zona, guarda, y el aviso muestra el mismo círculo sin pin; con dos locales; sin red; axe; 375 y 1440 px | RF-TAL-67, RF-TAL-54, EX-08, EX-10 |
| Navegador: el aviso de una casa lo dice, con zona y sin ella; un local sin ubicación muestra su distrito sin dibujo; Mi negocio dice cómo va la revisión y por qué no valió | RF-TAL-67, RF-TAL-06 |
| Navegador: los locales se corrigen en un solo sitio, y «Su equipo» enlaza ahí | EX-22 |
| Navegador: ninguna página pide nada a otra empresa al dibujar la zona | RF-TAL-67 |

## Riesgos

- **Dos personas a la vez.** La versión del local, el orden de los candados y el
  `op_id`. Las carreras se prueban en PostgreSQL.
- **Sin internet.** Lo escrito queda en la pantalla. Sin red no se dibuja la zona:
  lo dice, y no inventa un círculo.
- **Una persona sin ayuda.** Copiar la ubicación es lo más difícil de la ronda, y
  la app de Google Maps suele dar el enlace corto. Es opcional, y se prueba con
  una persona que nunca lo hizo.
- **Lo que ya se copió.** Una zona publicada pudo guardarla cualquiera: pasar
  después a «en una casa» no la recoge. Por eso el tipo se pide antes.
- **Un círculo no es un secreto.** En un lugar con un solo taller, 300 m pueden
  bastar para reconocerlo. La pantalla no promete lo contrario.
- **Locales de antes, sin código de distrito.** El distrito viaja solo si la
  persona lo cambió: guardar otra cosa no quita la revisión.
- **Los límites del país.** Salen de una fuente oficial, que se nombra. Si no se
  halla, se pregunta; no se escribe de memoria.
- **Otras rondas en lo mismo.** R46 retoca cómo se ve Mi negocio; R48, la
  entrevista; R21, el olvido; R44, «Su equipo». La que se une después parte de lo
  último de `main`. Las fechas de las migraciones se piden al subir cada una.
- **El peso de la web** (RF-TAL-27). Mi negocio ya va en su archivo aparte; el
  dibujo en el aviso se mide.

## Qué no cambia

- La lista de avisos, la búsqueda, publicar, renovar y cerrar.
- La regla de la primera entrevista (RF-TAL-14), salvo que ahora se puede
  recuperar la revisión después de un cambio.
- Registrar un negocio, que no pide nada nuevo, y elegir el local de un aviso.
- Quién ve la dirección: quien aceptó, no quien fue invitado.
- `sistema/`, el sistema de gestión y la app del teléfono.

## Skills y revisores

`base-de-datos`, `ruta-de-api`, `personalizacion`, `sistema-de-diseno`,
`pantalla`, `design-taste-frontend` y `textos`. Las cinco solicitudes pasan por
`/revision-adversaria`: hay tablas, permisos y datos personales. Las tres primeras,
con `revisor-de-base` y `revisor-privacidad`; las dos últimas, con
`revisor-de-pantallas`, y antes de unirse, con el visto bueno de FA sobre la
maqueta y la pantalla lado a lado, a 1440 y a 375 px. El plan de base y servidor
lo propuso el subagente `arquitecto`.
