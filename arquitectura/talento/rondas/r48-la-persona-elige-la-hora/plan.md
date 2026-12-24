# R48 La persona elige la hora de su entrevista: el plan

Autor: FA
Fecha: 2026-12-23
Aprobó: FA, 2026-12-23

Rosa ofrece las horas de un día, Carlos toca la que puede, y la base impide que
dos personas queden cruzadas en el mismo local.

## Lo que se construye

Todo es del módulo `empleo`. No cambia de qué módulos depende, nada baja al
teléfono y no hay dinero.

| Qué | Dónde | Cumple |
|---|---|---|
| Cinco columnas nuevas, que pueden ir vacías, en `empleo.entrevista`: `ofrece_desde`, `ofrece_hasta`, `minutos`, `termina_en` y `cierre_sin_hora`, con sus revisiones, y la restricción `entrevista_sin_cruces` | Migración en `paquetes/base/migraciones-talento-comunidad/` | RF-TAL-56, RF-TAL-14 |
| El catálogo `empleo.minutos_de_entrevista` (país, minutos, vigencia y fuente) y la clave `talento.minutos_de_entrevista` en `empleo.politica`, de fábrica 20 | La misma migración | RF-TAL-56, EX-13 |
| `empleo.horas_de_la_entrevista`, interna: la única que dice qué horas quedan libres, y su envoltura para la persona | Migración | RF-TAL-56 |
| `empleo.proponer_entrevista` recibe hasta cuándo y cada cuántos minutos; `empleo.aceptar_entrevista` recibe la hora elegida. Los dos datos son optativos | Migración | RF-TAL-56, RF-TAL-14 |
| `empleo.ninguna_me_acomoda`, nueva | Migración | RF-TAL-56, EX-11 |
| Las lecturas: `mi_entrevista`, `mi_postulacion`, `mis_postulaciones`, `seguimiento_de_postulacion` y `postulaciones_del_aviso`. Cada paso de la línea de tiempo dice cómo terminó su invitación | Migración | RF-TAL-56, RF-TAL-14, RF-TAL-11, RF-TAL-09 |
| Olvidar a la persona vacía lo nuevo, y `ofrece_hasta` queda para quien cuida la dirección de un local (R20) | Migración | RF-TAL-16, RF-TAL-32 |
| Los contratos, y `horasOfrecidas()`, que cuenta las horas de un rango | `modulos/empleo/contratos/entrevista.ts`, `postulacion.ts` y `valores.ts` | RF-TAL-56 |
| Las rutas y sus errores | `modulos/empleo/servidor/rutas-de-postulaciones.ts` y `problema.ts` | RF-TAL-56, EX-04 |
| El diálogo de invitar, la tarjeta de la entrevista y «Ofrecer otras horas» | `aplicaciones/talento/src/entrevista-del-negocio.tsx` y `rutas/postulaciones.tsx` | RF-TAL-56, EX-13, EX-18 |
| Elegir la hora y «Ninguna me acomoda» | `aplicaciones/talento/src/rutas/una-postulacion.tsx` | RF-TAL-56, EX-11, EX-18 |
| La fila de Mis postulaciones y la de quienes postulan | `aplicaciones/talento/src/rutas/mis-postulaciones.tsx` y `src/postulaciones.ts` (`filaAnotada`) | RF-TAL-09, RF-TAL-56 |
| Los textos, la maqueta aprobada y la página del módulo | `talento.json`, `prototipos/talento-rediseno/` y `arquitectura/modulos/empleo.md` | RF-TAL-56 |

No falta ninguna pieza: las píldoras (`Eleccion`), el diálogo, la confirmación y
los campos ya existen.

| Ruta | Cambio |
|---|---|
| `POST /api/talento/negocio/postulaciones/{id}/entrevistas` | `hasta` y `cadaMinutos`, optativos. Sin `hasta`, una sola hora |
| `POST /api/talento/entrevistas/{id}/aceptar` | `iniciaEn`, optativo. Sin él, la primera hora ofrecida |
| `POST /api/talento/entrevistas/{id}/ninguna-me-acomoda` | Nueva, con `opId` y `version` |
| `GET /api/talento/mis-postulaciones/{id}` | Las horas libres, y en cada una si la persona ya tiene otra entrevista |
| `GET /api/talento/negocio/postulaciones/{id}/seguimiento` | Qué se ofreció, cuántas horas quedan, cómo terminó la última invitación y los minutos que se pueden elegir |

## Decisiones

1. **Las horas son una regla en la entrevista, no una lista guardada.**
   - Se decidió: guardar desde, hasta y cada cuántos minutos. Mientras nadie
     elige, `inicia_en` es la primera hora ofrecida; al elegir, es la elegida. En
     lo de antes, las columnas quedan vacías y se lee como una sola hora.
   - Se descartó: una tabla con cada hora (hasta 96 filas por invitación, otra
     tabla de la persona que aislar, vaciar y restaurar), y dejar `inicia_en`
     vacía, que rompe a todos los que la leen hoy.
   - Se rompe si: se ofrecen varios días u horas sueltas. Ahí sí toca la tabla.
2. **Que dos no se crucen lo cuidan dos cosas a la vez.**
   - Se decidió: la puerta toma una traba por local, al final y siempre en el
     mismo orden (la persona, la postulación, la entrevista, el local), y vuelve a
     mirar la hora. La traba va en una sentencia propia, antes de leer: juntas, se
     leería lo de antes de esperar. De respaldo, la tabla tiene una restricción de
     exclusión por negocio, local y rango de tiempo, sobre las aceptadas y las
     realizadas que dicen cuándo terminan. `btree_gist` ya está instalada.
   - Cómo ve la persona lo ocupado: con su sesión solo ve lo suyo, así que contaría
     todo como libre (probado). La envoltura firma el negocio de esa entrevista, abre la
     puerta, lee las horas, cierra y devuelve el contexto. No usa la que abre todos los
     negocios. Si ya tiene otra cita se calcula con la puerta cerrada.
   - Lo ocupado se busca por cruce de rangos, no por día: una de las 23:50 sigue hasta
     pasada la medianoche.
   - Al elegir, se revisa en este orden: que se haya ofrecido, que no haya pasado y que
     no esté ocupada. Al revés, alguien podría preguntar hora por hora y averiguar la
     agenda del local.
   - Se descartó: solo la traba, que un camino futuro olvidaría; solo la
     restricción, que con dos a la vez puede terminar en un fallo sin explicación; y
     una tabla de horas tomadas, que habría que cuidar en cada camino que cancela.
   - Se rompe si: un local entrevista a dos personas a la vez, con dos encargadas.
     Vale también para las llamadas. Se quita con otra migración.
   - La persona recibe solo horas libres, nunca de quién es una tomada. El error de la
     restricción trae la otra cita: se atrapa en la puerta y se responde sin ese detalle.
     Que ella ya tiene otra cita, ninguna lectura del negocio lo lleva.
3. **Las entrevistas aceptadas antes no se rellenan.**
   - Se decidió: quedan fuera de la restricción, así la migración pasa aunque dos ya
     se crucen. Para no ofrecer su hora, cuentan con los minutos de fábrica. Una
     propuesta de antes recibe sus minutos al aceptarse. Una revisión que no mira lo de
     antes (`not valid`) exige que toda aceptada nueva diga cuándo termina: sin ella, la
     restricción no la ve y dos se cruzan calladas (probado).
   - Se descartó: ponerles una duración, que fallaría si dos se cruzan.
   - Se rompe si: alguien da por hecho que toda aceptada dice cuándo termina.
4. **«Ninguna me acomoda» es una invitación cancelada que dice por qué.**
   - Se decidió: `cancelada`, por la persona, con `cierre_sin_hora` en
     `ninguna_acomoda`. No se cuenta como cancelación del negocio, y la etapa
     vuelve sola a Me interesan. La ficha, la lista y la línea de tiempo dicen
     «Ninguna hora le acomodó», no «cancelada». La revisión de `cierre_sin_hora` admite
     también una entrevista `olvidada`: si pide `cancelada`, esa persona no se puede
     olvidar (probado).
   - Se descartó: una situación nueva. La web que alguien tenga abierta no la
     conocería, y habría que tocar todos los catálogos cerrados.
   - Se rompe si: alguien cuenta cancelaciones de la persona sin mirar esa columna.
     Lo dice su comentario y lo cuida una prueba.
5. **Una invitación sin horas la cierra la siguiente.**
   - Se decidió: si a la vigente no le queda ninguna hora libre, ofrecer otras la
     cierra con `sin_horas` y crea la nueva, en la misma operación. Queda `cancelada`,
     por el negocio, que es quien ofrece otras. Toda lectura mira `cierre_sin_hora` antes
     que el lado, y los dos leen «La invitación se quedó sin horas».
   - Se descartó: pedirle al negocio que cancele antes. La persona leería «El
     negocio canceló».
   - Se rompe si: se libera una hora justo antes. Entonces responde, como hoy, que ya
     hay una invitación.
6. **Se amplían las puertas de hoy; no se hacen otras.**
   - Se decidió: los datos nuevos son optativos. Cada puerta se quita con su firma de
     antes y se crea con la nueva en la misma migración: con las dos, la llamada de hoy
     falla (probado). El servidor publicado sigue
     llamando igual, y la web que alguien tenga abierta acepta la hora que mostraba.
     La huella de la operación suma lo nuevo solo si viene, para que un reintento a
     mitad de la publicación no se rechace.
   - Los errores nuevos se traducen en el servidor en la misma solicitud que la base. Aun
     así, la base cambia unos minutos antes que el servidor: en ese rato, una hora que se
     cruza responde un error general, y no se propone ni se acepta nada.
   - Se descartó: puertas gemelas. Serían dos caminos para entregar un celular.
   - Se rompe si: alguien vuelve obligatoria la hora con webs viejas abiertas.
7. **Los minutos son un dato con fecha.**
   - Se decidió: la lista, en un catálogo por país, y el de fábrica, en la política.
     Cada entrevista guarda los suyos: cambiar la lista no toca lo ya ofrecido.
   - Se descartó: la lista en el código, y un ajuste por negocio que nadie pidió.
   - Se rompe si: un país necesita minutos que no están. Se agregan como dato.
8. **La pantalla de la postulación de la persona baja aparte.**
   - Se decidió: separarla en su propio archivo, como el editor de avisos, en un
     cambio que solo ordena. La web está a 3 308 bytes de su techo (RF-TAL-27) y
     esta ronda suma unos 6 o 7 KB.
   - Se descartó: subir el techo.
   - Se rompe si: se suma más de lo que se libera. Se mide antes de construir encima.
9. **Cada hora lleva su propio número de operación.**
   - Se decidió: si se perdió la respuesta y la persona toca otra hora, lee que la
     entrevista cambió y ve la que ya quedó.
   - Se descartó: un número por entrevista, que repetiría la primera elección como si
     fuera la segunda.
   - Se rompe si: la pantalla no vuelve a leer después de un fallo. Hoy no lo hace, y
     entra en esta ronda.

## Pruebas

Cada una nombra su código. Los casos son los de RF-TAL-56, salvo que diga otro.

| Caso | Dónde |
|---|---|
| De 15:00 a 18:00 cada 20 minutos son 9 horas, hasta las 17:40; a 17:50, la última es la de las 17:20. Igual en la pantalla y en la base, también con un cambio de reloj a mitad del rango (America/Santiago) | Base, servidor y unitaria |
| Elegir una la deja aceptada, y los dos ven la misma | Servidor y punta a punta |
| Una hora no ofrecida se rechaza, por la ruta y con SQL directo | Base y servidor |
| Una sola hora: se acepta o se dice que no | Servidor y punta a punta |
| Una tomada no se ofrece; cancelada, retirada, bloqueada u olvidada, vuelve | Base |
| 15:20 por 20 minutos tapa las 15:00 y las 15:30 de quien tiene horas cada 30, y no las 16:00 | Base |
| Como `coddvisor_app`, la persona no recibe una hora que tomó otra | Base |
| RF-TAL-16: se olvida a quien dijo que ninguna le acomodaba | Base |
| La dirección del local dejó de estar revisada: no ve horas y puede decir que ninguna | Servidor y punta a punta |
| RF-TAL-09: la fila pide elegir una hora mientras quede alguna libre | Base y punta a punta |
| RF-TAL-32: la dirección no se corrige hasta que pase la última hora ofrecida | Base, cuando R20 construya ese impedimento |
| Otra cita suya en otro local: lo lee, puede elegir, y el negocio no lo recibe. En el mismo local, esa hora no se le ofrece | Base y servidor |
| Una invitación con todas sus horas ocupadas no se envía; con algunas, sí | Base, servidor y punta a punta |
| La invitación cambió mientras elegía | Servidor y punta a punta |
| El otro local del mismo negocio sigue libre | Base |
| Dos a la vez por la misma hora: gana una, y la otra lee que se ocupó sin saber de quién es | Carreras, en la imagen de Supabase |
| Una hora que ya pasó en el huso del local, también si pasó mientras esperaba | Base y carreras |
| «Ninguna me acomoda»: termina, se ve, se ofrece otra vez y nada se cuenta | Base, servidor y punta a punta |
| Sin horas libres, por el reloj y por ocupadas | Base, servidor y punta a punta |
| El mismo número de operación da lo mismo | Servidor |
| Una propuesta de antes a hora fija, y dos aceptadas de antes que se cruzan: la migración pasa | Base |
| RF-TAL-14: una vigente, la primera por llamada, la dirección se mira otra vez al elegir, y cancelar antes de elegir no cuenta | Se amplían las de hoy |
| RF-TAL-14: el negocio cancela mientras ella elige | Carreras |
| RF-TAL-11: el celular y la dirección salen al elegir, no antes, y las 24 horas cuentan desde la hora elegida | Base y servidor |
| EX-04, EX-11, EX-13 y EX-18: los errores, la pregunta antes de «Ninguna», los valores puestos, el teclado y el lector, a 375 y 1280, en claro y en oscuro | Punta a punta |
| RF-TAL-27: el peso | `peso.e2e.ts` |

## Riesgos

- **Dos personas a la vez** por la misma hora: lo cuida la decisión 2.
- **Sin internet**, nada se da por elegido hasta que responde el servidor, y
  reintentar no elige dos veces.
- **Una persona que nunca lo usó:** botones grandes con la hora, uno solo principal,
  y una pregunta antes de «Ninguna me acomoda». Que el negocio verá su celular se
  dice antes de elegir, porque eso no se deshace.
- **Con cien mil negocios** se mira un local y un día, con índice. En Mis
  postulaciones solo se calcula para las invitaciones vigentes de la página.
- **La migración** traba la tabla un momento al crear la restricción: lleva un tope
  de espera corto y se reintenta.
- **Otras rondas tocan lo mismo.** R41 cambia dos de las lecturas: la que llegue
  segunda suma sus campos. R37 (los correos) tendrá que distinguir «ninguna me
  acomoda» de cancelar. R20 (T12 y T15) y R21 deben mirar hasta cuándo se ofrece, no la
  primera hora. R30 T7 dibuja la fila de Mis postulaciones: la que llegue segunda pone
  el texto de elegir una hora.
- **Las trabas en cadena.** No se halló un ciclo leyendo las puertas, pero no se probó con
  dos a la vez: lo confirma la prueba de carreras.

## Qué no cambia

Una entrevista vigente por postulación, la primera por llamada, las 3 cancelaciones
en 30 días, las 24 horas del celular, el plazo para proponer, responder, bloquear,
retirar, olvidar, el panel del equipo, el sistema de gestión y la aplicación.

## Skills y revisores

Skills: `implementar`, `base-de-datos`, `ruta-de-api`, `personalizacion`,
`pantalla`, `sistema-de-diseno`, `textos` y `validar`. Pide `/revision-adversaria` en
la base y en el servidor, con `revisor-de-base`, y `revisor-de-pantallas` en la web.
