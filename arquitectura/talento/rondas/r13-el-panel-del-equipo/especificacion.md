# R13 El panel del equipo de Coddvisor

Autor: FE
Fecha: 2026-12-10
Cumple: RF-TAL-24, RF-TAL-25, RF-TAL-06, RF-TAL-14, RF-TAL-17, RF-TAL-04
Aprobó: FE, 2026-12-10

## Para qué

El equipo de Coddvisor no tiene dónde ver cómo va Talento. El sitio
(www.coddvisor.com) tiene su panel del equipo, con las visitas, de dónde
llegan y quién puede verlo. Talento no tiene nada parecido: talento.coddvisor.com
no cuenta ni una visita, y lo que el equipo revisa (el primer aviso de cada
negocio, un aviso reportado, un negocio que cancela entrevistas) solo tiene
una pantalla suelta, sin cifras ni registro a la vista.

Ejemplo: Lucía, del equipo, quiere saber si el cartel de la puerta trae
gente, cuántos negocios tienen la verificación al día y qué espera su
revisión hoy. Hoy no puede verlo en ningún lado. Diego, que revisa, aprueba
el primer aviso de la Pollería La Brasa de Oro y nadie más del equipo puede
ver después quién lo aprobó ni cuándo. Marta solo necesita las cifras para el
informe del mes, y para verlas tendría que poder ver también los avisos que
se revisan.

Esta ronda arma ese panel: las cifras y el tráfico, los negocios y su
verificación, la cola de lo que espera al equipo y quién ve el panel. Lo
decidió la fundadora el 10-dic-2026, después de probarlo en la maqueta y en
el prototipo: `../../propuestas/talento.md`, «Lo que se decidió el 10 de
diciembre de 2026: el panel del equipo (R13)».

## Quién lo usa

- **Quien solo mira las cifras**: ve cómo va Talento, sin nombres de personas
  ni de negocios.
- **Quien revisa**: además, ve los negocios y su verificación, y decide los
  casos de la cola.
- **Quien administra el equipo**: además, ve quién entra al panel, con qué
  rol, y lo que leyó y decidió cada uno.
- **Un administrador del repositorio**, que sigue siendo quien cambia la
  lista del equipo, fuera del panel.

## Lo que hace

1. **Las cifras y el tráfico, sumados** (RF-TAL-24). Después de las visitas,
   primero las postulaciones; luego cuántas recibieron respuesta a tiempo
   (dentro de los 10 días de RF-TAL-15), los negocios verificados y los
   avisos abiertos y pausados. Además, lo más visto, de dónde llegan
   (WhatsApp, el cartel de la puerta, un buscador) y desde qué equipo. Se
   miran por día, semana o mes, como en el panel del sitio. Ninguna cifra
   nombra a una persona ni a un negocio: lo más visto se cuenta por tipo de
   página («Un aviso»), nunca por cada aviso.
2. **Un contador propio.** Las visitas las cuenta Talento, en su base, por
   hora y por tipo de página: sin cookies, sin la dirección de quien visita y
   sin un servicio de afuera, así que no suma un costo. Cuenta solo la web
   real: la dirección provisional y, al abrir, talento.coddvisor.com. El
   prototipo no se cuenta. El día es el del país donde opera Talento, con su
   zona horaria como dato, y un día sin visitas muestra cero. Contar nunca
   frena la página: una visita que no se pudo anotar se pierde, así que las
   visitas son aproximadas.
3. **Los negocios y su verificación.** Cada negocio con lo que se sabe de su
   RUC (RF-TAL-04): si figura activo y habido y desde cuándo, y lo que espera
   una revisión arriba. Cuando llegue la ronda de la Ficha RUC, esta lista
   suma su plazo: lo que vence primero, arriba, y lo vencido con sus avisos
   pausados. El plazo no se alarga desde el panel.
4. **La cola.** Lo que hoy decide el equipo, en una sola lista: el primer
   aviso de un negocio (RF-TAL-06), un aviso reportado (RF-TAL-17) y el
   negocio que canceló varias entrevistas ya aceptadas (RF-TAL-14). No
   publicar o retirar pide un motivo de su lista cerrada, que el negocio lee
   tal cual. Lo que entre después (la Ficha que no se revisó sola, por
   ejemplo) llega a esta misma cola. Los otros casos que ya muestra el
   prototipo (el celular, el cambio de local, la revisión sin RUC y el
   cierre en disputa) llegan con la ronda que los construya. Si dos personas
   del equipo deciden el mismo caso a la vez, vale la primera, y la otra ve
   que ya se resolvió.
5. **Tres roles.** Solo cifras, revisa y administra (RF-TAL-25). El menú y lo
   que responde el servidor dependen del rol: quien solo mira las cifras no
   recibe la cola aunque la pida. Revisar y administrar siguen siendo de
   quienes nombra RF-TAL-06: la fundadora y un administrador del repositorio.
   Si alguien deja el equipo, o su código vence, su pedido siguiente ya no
   recibe nada.
6. **Quién ve el panel.** Las personas del equipo, su rol y su última vez, y
   lo que leyó y decidió cada una. Se anota lo que nombra a alguien: abrir un
   caso, la lista de negocios y cada decisión. Mirar las cifras no se anota.
   El registro guarda el nombre de quien leyó o decidió por 2 años; después
   la fila sigue, sin quién. Solo se mira: la lista la cambia un
   administrador del repositorio por un flujo revisado (RF-TAL-06).
7. **La misma entrada de hoy.** Google y el código de la app de códigos,
   como pide RF-TAL-06. Nada nuevo para entrar.
8. **Con el diseño aprobado.** Las pantallas siguen la maqueta
   (`prototipos/talento-rediseno/equipo.js`), que ya las tiene, igual que el
   prototipo de talento.coddvisor.com.

## Lo que cumple

- **RF-TAL-24**, nuevo: las cifras y el tráfico, sumados y contados por
  Talento.
- **RF-TAL-25**, nuevo: los tres roles, quién ve el panel y el registro de lo
  que leyó y decidió el equipo.
- **RF-TAL-06**, **RF-TAL-14** y **RF-TAL-17**: lo que el equipo ya decide,
  ahora en la cola del panel, con sus mismas reglas.
- **RF-TAL-04**: lo que se sabe del RUC de cada negocio, a la vista del
  equipo.

RF-TAL-24 y RF-TAL-25 entran a la ola 5, que está abierta: los aprueba un
administrador del repositorio, y suman a la estimación de la ola.

## Fuera de alcance

- **Recibir de verdad la Ficha RUC**: la dirección de un solo uso, el correo
  que llega y la revisión de la firma de SUNAT. Va en su propia ronda
  (decidido el 10-dic-2026). Esta ronda deja el lugar para su plazo y su caso.
- **Cambiar la lista del equipo desde el panel.** Sigue en manos de un
  administrador del repositorio. (Cambio del 23-dic-2026: la cambia R44,
  `../r44-el-equipo-se-invita/`.)
- **Alargar el plazo de la Ficha RUC** a un negocio. Es parejo para todos.
- **Un servicio de analítica de afuera**, gratis o pagado. Si alguna vez hace
  falta, lo decide un administrador.
- **Escribirle al negocio desde el panel.**
- **Abrir Talento al público.** Espera «La lista para abrir».

## Terminado cuando

- Una persona del equipo entra con Google y su código y ve las cifras de un
  día, una semana y un mes con visitas reales de la web, sin ningún dato de
  quien visitó ni el nombre de un negocio.
- Una visita de un robot, una recarga y una página del panel no se cuentan,
  y si contar falla, la página se ve igual.
- Quien solo mira las cifras no recibe la cola ni la lista de negocios, ni
  pidiéndolas al servidor.
- Un caso de cada tipo de la cola se decide desde el panel, con su motivo
  cuando corresponde, y queda anotado con quién, cuándo y qué.
- Quien administra el equipo ve quién entra al panel y lo anotado; quien
  revisa, no. Mirar las cifras no deja nada anotado, y una anotación de hace
  más de 2 años ya no dice quién.
- Las pantallas siguen la maqueta en el celular y en la computadora.

## Dudas

Ninguna: se aclararon el 10-dic-2026.

## Aclaraciones

- ¿Qué tráfico cuenta el contador? Solo la web real: la dirección
  provisional y, al abrir, talento.coddvisor.com. El prototipo no se cuenta,
  para no mezclar datos de ejemplo con los reales. FE, 2026-12-10.
- ¿Lo más visto se cuenta por cada aviso o por tipo de página? Por tipo de
  página: ninguna cifra nombra a un negocio. Cada negocio ya ve las vistas de
  los suyos. FE, 2026-12-10.
- ¿Cómo se miran las cifras? Por día, semana o mes, como en el panel del
  sitio. FE, 2026-12-10.
- ¿Cuánto tiempo guarda el registro el nombre de quien leyó o decidió? 2
  años, como dato; después la fila sigue, sin quién. FE, 2026-12-10.
- ¿Qué lecturas se anotan? Lo que nombra a alguien: abrir un caso, la lista
  de negocios y cada decisión. Mirar las cifras sumadas no. FE, 2026-12-10.
- ¿Qué cifra va primero, después de las visitas? Las postulaciones. FE,
  2026-12-10.
- ¿Qué es «responden a tiempo»? Las postulaciones que recibieron respuesta
  dentro de los 10 días de RF-TAL-15, no los negocios con el sello. Lo
  responde RF-TAL-15. FE, 2026-12-10.
- ¿Quién puede revisar y administrar? Quienes nombra RF-TAL-06: la fundadora
  y un administrador del repositorio. El rol de solo cifras es el nuevo. Lo
  responde RF-TAL-06. FE, 2026-12-10.
- ¿Qué casos del prototipo entran a la cola? Los de RF-TAL-06, 14 y 17. El
  celular, el cambio de local, la revisión sin RUC y el cierre en disputa
  llegan con la ronda que los construya. FE, 2026-12-10.
- ¿Qué pasa si dos personas del equipo deciden el mismo caso a la vez? Vale
  la primera, y la otra ve que ya se resolvió, como hoy. FE, 2026-12-10.
- ¿El contador suma por día o por hora? Por hora: la vista «Día» muestra
  cada hora, como la maqueta. Lo que no se cuenta no se recupera. FE,
  2026-12-11 (al planear).
- A los 2 años, ¿a qué se le quita el nombre? Al registro y a quien resolvió
  cada caso, para que el nombre no quede en ningún lado. FE, 2026-12-11 (al
  planear).
- ¿Dónde viven los roles del equipo? En el plano de control, junto a la
  lista del equipo, porque son datos de Coddvisor y no de un negocio. Al
  implementar, el plan los ponía en `identidad`, y la regla de fronteras de
  RF-TAL-10 no deja que `control.equipo_coddvisor` les apunte. Lo que hace
  la ronda no cambia; cambian el plan (decisión 3) y la tarea T2. FE,
  2026-12-11 (al implementar, en modo cambio).
- ¿Las pantallas esperan al marco de R12? Sí, pero lo que no es pantalla no:
  la solicitud 4 se parte en 4a (el contador del navegador, `GraficoDeBarras`
  y `ListaConBarras`, y los textos del panel, T21 a T24), que solo necesita
  las rutas ya unidas, y 4b (las pantallas, T25 a T29), que sigue esperando
  el marco y `equipo.tsx` de R12 (sus solicitudes 3 y 6b). Lo que hace la
  ronda no cambia; cambian el plan («Las solicitudes») y las tareas. FE,
  2026-12-14 (al implementar, en modo cambio).
- ¿Los textos del panel van con el contador y las piezas? No: van con las
  pantallas. El catálogo no deja una clave que el código no use, y esos
  textos solo los usan las pantallas, así que T24 pasa de la 4a a la 4b.
  FE, 2026-12-14 (al implementar, en modo cambio).
- (Cambio del 20-dic-2026, papel al día; la fundadora todavía no lo aprobó.)
  La primera aclaración del 14-dic-2026 sobre la solicitud 4 dice que 4a trae
  «los textos del panel, T21 a T24» y que 4b son T25 a T29. La siguiente
  aclaración movió T24 a 4b y no corrigió la anterior. Vale la segunda: 4a es
  T21 a T23 (el contador del navegador y las dos piezas), y 4b es T24 a T29
  (los textos y las pantallas).
- (Cambio del 20-dic-2026, a aprobar por la fundadora.) ¿Cuándo empieza 4b? Con la 4a unida. Lo que hace
  esperar a las pantallas no es el marco de R12, que ya está en `main`, sino
  `TarjetaDeCifra`, que R12 trae en su solicitud 4a (#526, en borrador) y
  todavía no está en `main`; `Tabla`, `Pastilla`, `GraficoDeBarras` y
  `ListaConBarras` ya están. Los textos (T24) van en la misma solicitud 4b que
  las pantallas que los usan (T26 a T28), porque el catálogo no deja una clave
  que el código no use: la prueba de palabras se mira con la solicitud
  entera. La
  cola de T28 ya no espera a la solicitud 6b de R12: el 20-dic-2026 la
  fundadora decidió adelantar la cola «Revisión de avisos» y, después de ella,
  «Su equipo» y la invitación, que no son de la ola 1. Fuente: su respuesta a
  la pregunta de la auditoría del 20-dic-2026 sobre el orden de R12 y R13; no
  estaba escrita en otro documento del repositorio, y R12 la anota ahora en su
  plan, en «Las solicitudes», con la misma fecha. Las dos rondas reescriben
  `equipo.tsx` (R13 en T28, R12 en S6b y su T78): va primero la que se una
  antes, y la otra se rehace encima, no al revés.
- (Cambio del 20-dic-2026, a aprobar por la fundadora.) Los tres roles del equipo se prueban de punta a
  punta. T25 suma a la prueba una persona de solo cifras y una que administra,
  además de la que revisa, que es la única que hoy crea el servidor de la
  prueba. La razón: una persona de solo cifras que ya dio su segundo paso hoy
  no tiene salida. La cola le responde 404, como manda la decisión 6, pero la
  pantalla lo trata como «falta el código» y le pide otra vez el código sin
  fin. Con la prueba, el estado «es del equipo y ya dio su segundo paso» se
  decide por las partes de su rol (`cuenta.partesDelEquipo`) y la manda a la
  primera parte que su rol ve.
- (Cambio del 23-dic-2026, R44.) «Quién ve el panel» y «Equipo de Coddvisor» son
  una sola pantalla, `/equipo/personas`. La que llegue primero la crea: si es R44,
  T27 solo le suma lo que leyó y decidió cada persona.
