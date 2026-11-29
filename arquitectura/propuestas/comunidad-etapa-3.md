# Propuesta: la comunidad, etapa 3 (seguir y avisos)

Estado: **borrador para aprobar**. No es código, migración ni contratación.
Sigue a [comunidad-etapa-2.md](comunidad-etapa-2.md), que trajo publicar,
responder y «Me sirvió», y a lo que [comunidad.md](comunidad.md) dice de
seguir, «Lo que sigo» y los avisos. Respeta las normas y su revisión legal
([comunidad-normas.md](comunidad-normas.md) y
[comunidad-riesgos-legales.md](comunidad-riesgos-legales.md)) y el inventario
de [datos-personales.md](datos-personales.md). El código llega después, en
solicitudes aparte, cuando la fundadora apruebe esta.

**Esta propuesta no contrata nada ni crea ninguna cuenta.** El servicio de
correo lo decide y lo crea la fundadora (secciones 2, 14 y 20).

## En corto

- **Lo que trae la etapa**: seguir a una persona, un espacio o una pregunta;
  «Lo que sigo»; los avisos dentro de la comunidad; el correo del día, solo
  para quien lo pide; recuperar por correo los enlaces de lo publicado sin
  firma; y seguir en la comunidad la pregunta que alguien hizo en una guía, o
  retirarla desde el sitio.
- **Se abre con escribir**, al terminar la etapa 4. Antes no hay nada que
  seguir que no sea del equipo.
- **Nadie ve quién sigue a quién.** Lo que sigue cada persona va a lo
  reservado, con su número al azar, como sus marcas. No hay contador de
  seguidores ni aviso a quien es seguido.
- **Los avisos no se escriben: se cuentan al leer.** Cuando alguien publica o
  responde, no se anota nada: ni para los demás ni para quien escribió. Cada
  persona guarda solo lo que eligió seguir y hasta dónde vio, y la base cuenta
  lo nuevo desde ahí. Lo propio se sigue solo, sin escribirlo: las preguntas de
  sus 500 aportes firmados más recientes.
- **Lo sin firma, con su llave.** Cuántas respuestas nuevas tiene lo que la
  autora publicó sin firma lo cuenta la base cuando ella trae su llave. Lo
  único que se guarda es hasta dónde vio, en una fila de esa publicación, sin
  su cuenta.
- **El correo, solo si lo pide**: como mucho uno al día, a la misma hora para
  todos, y dice solo que hay novedades. Se apaga con un toque, también desde
  el correo y sin entrar. Nunca habla del sistema de Coddvisor.
- **La comunidad no guarda el correo de nadie.** La dirección la da
  identidad, en el momento de mandar, solo a la puerta que entrega los correos
  del día. Quien manda ve la dirección y nada más.
- **Si el servicio de correo cae, no se pierde nada**: los avisos siguen en la
  comunidad, el correo se reintenta hasta 20 horas desde su primer intento y,
  con Resend, ninguno sale dos veces.
- **Si el correo deja de salir, el sistema le avisa**: una línea en el panel del
  equipo y un correo a `equipo@coddvisor.com`, sin que nadie tenga que mirar el
  panel de Resend (sección 7).
- **El servicio de correo, con números**: Resend, en un equipo aparte del
  sitio. Gratis para probar; 20 USD al mes entre el segundo y el tercer mes de
  abrir para escribir, si se crece parejo (antes, si la apertura trae un pico);
  unos 33 USD al mes al tercer año si se suma el aviso de «espera su ayuda», con
  el cobro de lo que pasa de 50 000 correos encendido (sección 14).
- **Cambia tres cosas de la etapa 2 y una de la etapa 1**: los avisos se cuentan
  al leer, en vez de sumarse en `comunidad.al_nacer_un_aporte` y
  `comunidad.poner_eleccion`, y la etapa no cambia ninguna función de la etapa
  2; hasta dónde vio la autora lo sin firma va en una tabla aparte, no un
  contador en su fila reservada (sección 5); la copia de las preguntas de las
  guías también retira de la comunidad lo que el sitio dejó de publicar
  (sección 9); y reclamar una pregunta de una guía es seguirla (decisión 3).

## Lo que había antes

Se revisó el 28-nov-2026, después de un `git fetch`: `origin/main` en
`39fcfa7` y las solicitudes abiertas. **Ninguna trae trabajo de la etapa 3.**
La #130 (las páginas para leer y la sección 22 de la etapa 2) y la #140 (la
decisión g y la sección 23) se unieron a sus ramas de base, no a `main`: la
#142 las lleva a `main` tal como se revisaron. La #137 trae el repartidor con
la dirección de la comunidad. Esta propuesta parte de:

- la sección 12 de [comunidad-etapa-2.md](comunidad-etapa-2.md), «Lo que la
  etapa 3 necesita de esta»;
- lo reservado de la etapa 2 (`comunidad.participante`, `comunidad.sin_firma`
  y las marcas) y la decisión g de la #140: lo de cada perfil pasa a
  `comunidad.perfil_reservado`, y la aplicación no lee ni la cuenta ni el
  negocio de un perfil;
- el aprendizaje 3 de la #85: toda respuesta genera los mismos avisos, la
  escriba quien la escriba ([comunidad-etapa-1.md](comunidad-etapa-1.md));
- lo que ya hace el sitio con Resend ([web/LEEME.md](../../web/LEEME.md),
  «Preguntas en las guías», «Libro de reclamaciones» y el paso 5b).

Sus migraciones van después de las de la etapa 2 y de la #140.

## 1. Lo que trae la etapa y cuándo se abre

| Qué | Lo que hace la persona |
|---|---|
| Seguir | Toca el botón que nombra lo que sigue: «Seguir esta pregunta», «Seguir el espacio SUNAT» o, junto a algo que escribió Rosa, «Seguir a Rosa». Lo deja con «Dejar de seguir», y puede deshacerlo |
| «Lo que sigo» | Ve lo nuevo de las personas y los espacios que sigue, y las preguntas que sigue con respuestas nuevas, lo más nuevo primero |
| Avisos | Un número arriba cuenta solo lo suyo: las preguntas que sigue con respuestas nuevas, y si eligieron su respuesta. En «Avisos» ve eso y, aparte y sin número, las preguntas de los temas que sigue que esperan ayuda |
| El correo del día | Si lo pide, le llega como mucho un correo al día, cuando tiene novedades |
| Recuperar sus enlaces | Si perdió el enlace de algo que publicó sin firma, pide un correo y los recupera en su celular |
| Su pregunta de una guía | Desde su pregunta en el sitio, la sigue en la comunidad, o la retira del sitio y de la comunidad |

Todo esto crea filas por una persona: es escribir. Se abre con la apertura
para escribir de `comunidad.apertura` (etapa 2, sección 3), al terminar la
etapa 4.

DECIDÍ: seguir, los avisos y el correo se abren con escribir. Las puertas que
los encienden fallan con el país cerrado para escribir (CV322). Dejar de
seguir y apagar el correo no fallan nunca.
DESCARTÉ: abrirlos al terminar esta etapa, antes que escribir, porque «Entrar
a la comunidad» tendría que abrirse antes que las normas y su aceptación
(etapa 4). Sería solo para seguir preguntas que hasta entonces responde el
equipo, y el sitio ya le avisa a quien preguntó.
SE ROMPE SI usted quiere que quien preguntó en una guía siga su pregunta antes
de la etapa 4. Entonces «Entrar» se abre antes, con los términos, y seguir se
separa de escribir con un tercer estado en `comunidad.apertura`.

## 2. Lo que decide la fundadora

Cuatro decisiones, más aprobar o corregir esta propuesta con el cambio de
reglas de la sección 18. En cada una, el camino recomendado va primero.

Los números de los textos de pantalla (las 12 horas, las 8 de la noche, cuántas
publicaciones se recuperaron) salen de los ajustes o de una cuenta. En el
catálogo irán como huecos con nombre, con su plural (EX-19). Aquí se escriben
con su valor para que se puedan leer.

### Decisión 1. ¿Qué dice el correo y cuándo llega?

1. **Uno al día como mucho, a las 8 de la noche del país, que dice solo «Hay
   novedades para usted en la comunidad»**, con un botón. Igual para todo,
   firmado o sin firma (recomendado).
   - Gana: nadie que vea el correo, ni el servicio de correo, sabe qué
     preguntó ni si publicó sin firma. La hora del correo no dice a qué hora
     le respondieron. Llegan menos correos.
   - Paga: una respuesta a lo firmado se conoce por correo hasta un día
     después (dentro de la comunidad, al instante). El correo no cuenta qué
     pasó: hay que entrar para verlo. Y un correo que no dice nada, con un solo
     botón y de un remitente nuevo, tiene la forma de los correos falsos que
     piden entrar: una dueña que ya sufrió un intento de estafa puede no
     tocarlo, o marcarlo como no deseado. Por eso, al pedirlo se muestra «Así
     se verá el correo», el pie dice que nunca le pedimos su contraseña, y se
     prueba con dueños reales (secciones 6 y 21).
2. **Lo firmado al momento y con el título de la pregunta; lo sin firma en un
   correo del día que dice solo que hay novedades.**
   - Gana: se entera enseguida de lo firmado, y sabe de qué se trata.
   - Paga: ese correo de las 8 de la noche que no dice nada delata a quien
     publicó sin firma, ante quien vea su bandeja y ante el servicio de
     correo. Y los títulos de sus preguntas quedan en Estados Unidos junto a
     su dirección.

Si no responde, queda así: el camino 1.

### Decisión 2. ¿Qué cuenta el correo del día?

1. **Dos opciones.** «Cuando haya novedades en lo mío» (lo que publicó o
   respondió, firmado o sin firma, y las preguntas que sigue). Y aparte,
   apagada al comienzo, «Cuando una pregunta de los temas que sigo lleve 12
   horas sin respuesta» (recomendado). En pantalla, cada opción es un
   interruptor.
   - Gana: quien quiere ayudar recibe la palanca que usted eligió para
     activar la comunidad (avisar a quien sigue el tema, decisión del
     27-nov). A los demás les llega poco.
   - Paga: una opción más en la pantalla, y el doble de correos al tercer
     año: unos 33 USD al mes en vez de 20, con el cobro de lo que pasa de
     50 000 encendido (sección 14).
2. **Una sola opción, solo lo suyo.**
   - Gana: lo más simple y lo más barato.
   - Paga: lo que espera ayuda se ve solo al entrar. Responder lo que nadie
     contestó depende de que la gente vuelva sola.
3. **Una sola opción, con todo junto.**
   - Gana: una sola opción.
   - Paga: casi todo el que siga un espacio activo recibe un correo diario,
     lo quiera o no. Cinco veces más correos que el camino 2, y más personas
     que lo marcan como no deseado. En la comunidad casi todas las
     direcciones son de Gmail, y Gmail no le avisa a Resend quién lo marcó:
     lo que pasa no es que Resend pause la cuenta, sino que Gmail manda a
     «Spam» los correos de la comunidad, también los de recuperar los
     enlaces.

Si no responde, queda así: el camino 1.

### Decisión 3. ¿Qué gana quien reclama su pregunta de una guía?

1. **La sigue desde su cuenta, como cualquier pregunta** (recomendado). Desde
   la página de su pregunta en el sitio, un botón la lleva a la comunidad;
   ahí la sigue, recibe los avisos y, si lo pidió, el correo.
   - Gana: no hace falta probarle a la base que la pregunta es suya, que es
     lo que la base no puede revisar (sección 9). Nada une su cuenta con su
     pregunta más que con cualquier otra que siga.
   - Paga: desde la comunidad no puede retirarla, ni elegir otra respuesta,
     ni pasarla a su nombre. Para retirarla toca «Retirar mi pregunta» en la
     página de su pregunta en el sitio, y la copia de las guías la retira
     también de la comunidad (sección 9).
2. **La maneja con una llave de la comunidad, como lo sin firma**: puede
   retirarla, elegir otra respuesta y responder como «Quien preguntó».
   - Gana: control de lo suyo desde la comunidad.
   - Paga: la base tendría que creerle al servicio que la llave del sitio era
     buena. Un error del servicio dejaría a otra persona retirar una pregunta
     ajena. Cerrarlo pide que el sitio y el sistema compartan un secreto, otra
     pieza que cuidar en dos proyectos.
3. **La pasa a su perfil, como decía la etapa 1.**
   - Gana: queda en su historial, con su nombre.
   - Paga: lo mismo que el camino 2, y además cambia la firma de una página
     que Google ya leyó.

Si no responde, queda así: el camino 1.

### Decisión 4. ¿Qué servicio de correo, y en qué cuenta?

1. **Resend, en un equipo aparte («Comunidad de Coddvisor») dentro de su
   misma cuenta**, con su propio dominio, `comunidad.coddvisor.com`, que manda
   desde São Paulo (recomendado). Gratis mientras se prueba; Pro, de 20 USD al
   mes por 50 000 correos, cuando entre unas 205 y 360 personas pidan el
   correo (con el tope de 90 al día). Si se crece parejo, eso pasa entre el
   segundo y el tercer mes de abrir para escribir; antes, si la apertura trae
   un pico.
   - Gana: ya lo conoce, empieza gratis y se configura en una tarde. Lo que
     haga mal un correo de la comunidad no frena las copias del libro de
     reclamaciones del sitio, que pide la ley.
   - Paga: guarda los datos de cada correo en Estados Unidos aunque los mande
     desde São Paulo. Además de decirlo en el aviso de privacidad y al
     inscribir el banco de datos, hace falta una base para mandarlos a
     Estados Unidos: el abogado dice cuál (sección 20). Y el cobro de lo que
     pasa de 50 000 correos al mes viene apagado: al acercarse, usted decide
     si lo enciende o pasa al plan de 100 000 (sección 20).
2. **Resend, en el mismo equipo del sitio.**
   - Gana: no hay nada nuevo que configurar.
   - Paga: el cupo gratis de 100 correos al día se comparte con el libro de
     reclamaciones. Si alguien que lee su correo en Outlook o en Yahoo marca
     un aviso de la comunidad como no deseado, Resend deja de escribirle
     desde todo el equipo, también la copia de su reclamo (Gmail no se lo
     avisa a Resend). Si las quejas que ve Resend pasan del 0,08 %, o los
     rebotes del 4 %, Resend puede pausar todo. Y la reputación del sitio y
     la de la comunidad serían una sola.
3. **Amazon SES en São Paulo.**
   - Gana: el más barato (de 1 a 10 USD al mes con los números de la sección
     14) y los datos no salen de Brasil.
   - Paga: una cuenta de AWS y salir de su modo de prueba. AWS da su primera
     respuesta en hasta 96 horas, y tarda más si pide datos. Mientras tanto
     solo escribe a direcciones verificadas, así que no le sirve a nadie de la
     comunidad. Pide atender los rebotes y las quejas desde el primer día, y
     no tiene la llave que impide repetir un correo (sección 14). Son horas
     suyas y de cada sesión, para ahorrar entre 18 y 26 USD al mes con las dos
     opciones de la decisión 2, o entre 15 y 17 con una.

Si no responde, queda así: la tercera solicitud se construye para el camino 1
y queda sin conectar, porque crear el equipo y su llave es suyo (sección 20).
Cuando lo cree, empieza en el plan gratis con un tope de 90 correos al día, y
el sistema le avisa cuando el tope se llene dos días seguidos (sección 7).

## 3. Seguir

Se sigue a tres cosas:

- **Una pregunta**: para enterarse de las respuestas nuevas y de la respuesta
  elegida.
- **Un espacio** de su país (un tema, un rubro, una región u
  «Oportunidades»): para ver lo nuevo y lo que espera ayuda.
- **Una persona**: para ver en «Lo que sigo» lo que publica y responde con su
  firma.

Cómo funciona:

- **El botón nombra lo que sigue**: «Seguir esta pregunta», «Seguir el espacio
  SUNAT», «Seguir a Rosa». En una misma página puede haber los tres, y un
  «Seguir» a secas también se lee como «continuar». Al seguir a una persona,
  la pantalla le dice que lo que ella publique aparecerá en «Lo que sigo» y
  que no le llegarán avisos.
- **Si no había entrado**, el botón la lleva a entrar (Google, las normas y su
  edad) y la devuelve a la misma página, con lo que quería seguir ya seguido.
- **La puerta recibe el estado que se quiere**, como «Me sirvió». Seguir lo
  que ya sigue no hace nada, y un doble toque deja una sola fila. Dejar de
  seguir no borra: apaga la fila. Lo reversible no pregunta «¿Está segura?»:
  se hace y se ofrece deshacer (EX-11).
- **Lo propio se sigue solo, sin escribir nada.** Toda pregunta donde la
  persona publicó o respondió con su firma cuenta como seguida: la base la
  encuentra al leer, por el índice de lo que escribió cada perfil
  (`comunidad.aporte_del_perfil`). Así se entera de lo que le responden y de
  si eligieron su respuesta, sin una regla aparte para cada caso. Si la deja
  de seguir, queda una fila apagada, y responder otra vez no la vuelve a
  seguir: lo que la persona apagó queda apagado. Publicar y responder no
  escriben nada de esta etapa, y `comunidad.al_nacer_un_aporte` no cambia
  (sección 5, «Las horas y lo que anota Postgres»).
- **Lo propio se acota al leer**: cuentan las preguntas de sus 500 aportes
  firmados más recientes, por ese mismo índice. Es un límite técnico con
  nombre (sección 13). Lo más viejo deja de avisar, y lo puede seguir a mano.
- **Lo sin firma no se sigue solo.** Ni la publicación ni lo que responde
  «Quien preguntó» crean nada por cuenta. Sus novedades las ve la autora con
  su llave (sección 5).
- **A una persona se la sigue desde algo que escribió.** El botón nombra una
  publicación o una respuesta suya, y la base busca el perfil. Las páginas
  nunca llevan el id de un perfil, que dice cuándo se creó (etapa 2, sección 7).
- **Solo desde algo que las páginas firman con su nombre.** Si una página
  calla quién escribió algo (la decisión h de la etapa 2, sobre los espacios
  de rubro y de región), no hay botón, y la puerta lo rechaza con la misma
  regla: seguir a esa persona mostraría en «Lo que sigo» de quién era.
- **Se sigue a un perfil, no a una cuenta.** Si la persona deja la comunidad y
  vuelve con otro perfil, es otra firma, y no se la sigue.
- **Hay un tope** de personas y de preguntas que se siguen a mano (sección
  13), para que «Lo que sigo» salga rápido. Lo propio no cuenta en ese tope:
  tiene su propio límite, que se aplica al leer, así que nunca falla publicar
  por eso.

DECIDÍ: lo propio se acota al leer, con las preguntas de los 500 aportes
firmados más recientes de la persona, por `comunidad.aporte_del_perfil`.
DESCARTÉ: dejarlo sin tope, porque quien responde tres veces al día lleva unas
3 000 preguntas al tercer año, y cada página que abre, y su correo del día, las
recorrerían todas. Y anotar lo propio al publicar, porque la transacción de
quien publica tocaría una tabla de esta etapa (sección 5).
SE ROMPE SI alguien espera avisos de una pregunta donde respondió hace mucho:
ya no le llegan. La puede seguir a mano, y entonces cuenta en el tope de 500
preguntas.

DECIDÍ: lo que sigue cada persona se guarda con su número al azar
(`comunidad.participante.marcador_id`), el mismo de sus marcas, en una tabla
que la aplicación no lee.
DESCARTÉ: guardarlo con la cuenta, porque olvidar a la persona tendría que
tocar cada fila de lo que seguía, y olvidar escribe siempre lo mismo para que
nadie cuente cuántas cosas tenía (etapa 2, sección 5). Y un número aparte solo
para seguir, porque olvidar tendría que cambiar dos números, con un reemplazo
de `comunidad.olvidar_perfil`, sin proteger nada más: los dos viven donde la
aplicación no lee.
SE ROMPE SI se filtra lo reservado: el mismo número une lo que la persona
marcó con lo que sigue. Hoy su fila de participante ya une los dos con su
cuenta, así que un número aparte no cambiaría lo que se filtra.

**Lo que no se hace**: no se cuenta cuántos siguen a alguien, no se muestra
quiénes, y no se le avisa a quien es seguido.

DECIDÍ: sin contadores de seguidores y sin aviso a quien es seguido.
DESCARTÉ: mostrar «12 personas siguen esta pregunta», porque esa cifra estaría
en una tabla que lee la aplicación y se movería al momento. Unida a lo que la
persona firma en la misma visita, diría a quién sigue: es lo que la decisión g
tuvo que cerrar en los perfiles. Y premia lo popular, no lo que sirve
([comunidad.md](comunidad.md), «Lo que no se hace»).
SE ROMPE SI usted quiere mostrar qué preguntas les importan a muchos. Para eso
ya existen «A mí también me pasa» y «Me sirvió».

## 4. «Lo que sigo» y los avisos

### «Lo que sigo»

Una lista de 20 en 20, con «Ver más», lo más nuevo primero:

- lo nuevo de los espacios que sigue;
- lo que publicaron o respondieron con su firma las personas que sigue;
- las preguntas que sigue, cuando tienen respuestas nuevas.

Cada tarjeta se ve como en las demás listas. **De una persona sale solo lo que
las páginas firman con su nombre.** Si una página calla quién escribió algo
(la decisión h de la etapa 2, sobre los espacios de rubro y de región), aquí
tampoco sale. Una sola regla decide cómo se firma cada cosa, para las páginas
y para esta lista. Lo de una persona que dejó la comunidad tampoco sale: las
páginas lo muestran como «Alguien que dejó la comunidad».

DECIDÍ: «Lo que sigo» se arma al leer, con lo que sigue la persona y los
índices de las listas de la etapa 2.
DESCARTÉ: copiar cada publicación nueva a la lista de cada seguidor al momento
de publicarla, porque un espacio con 2 000 seguidores escribiría 2 000 filas
por cada pregunta, en la transacción de quien pregunta.
SE ROMPE SI alguien sigue a miles de cosas: por eso el tope de la sección 13 y
el límite de lo propio. Una página lee como mucho 20 filas por índice de cada
cosa que sigue. En el peor caso son unas 1 250 cosas: 200 personas, todos los
espacios del país (unos 48), 500 preguntas a mano y las de sus 500 aportes más
recientes. Son unas 25 000 filas por página. En promedio, como mucho unas 90
cosas: unas 30 seguidas (sección 15) y las preguntas de unos 60 aportes
firmados por perfil (1 200 000 publicaciones y respuestas entre 20 000
perfiles, etapa 2, sección 14). Son unas 1 800 filas. La meta es que la página
salga en menos de una décima de segundo, y se mide en el ensayo con esos dos
casos.

### Los avisos dentro de la comunidad

| Lo que sigue | Qué cuenta como novedad |
|---|---|
| Una pregunta (también la suya y aquella donde respondió) | Las respuestas de otros desde la última vez que la vio, y la respuesta elegida, si cambió. Si la elegida es la suya: «Eligieron su respuesta». Esto es lo único que cuenta el número de arriba |
| Un espacio | Las preguntas que cumplieron 12 horas sin respuesta desde la última vez que vio sus avisos (ajuste `horas_para_esperar_ayuda`, como dice [comunidad.md](comunidad.md)). Van aparte, en una línea «Espera su ayuda», sin número: si sigue un tema activo, el número casi nunca bajaría y dejaría de decirle si le respondieron |
| Una persona | Nada en «Avisos»: lo suyo sale en «Lo que sigo» |

- **«Me sirvió» no es un aviso.** Es lo que más pasa y taparía las
  respuestas. Un aviso es una decisión de un toque, y son pocos, ordenados por
  lo que importan (EX-15).
- **Lo propio no es novedad**: su respuesta no le avisa a ella. La base lo
  separa por sus perfiles, nunca por el lazo de lo sin firma (sección 5).
- **Lo sin firma, en su pantalla.** El programa del navegador que guarda sus
  llaves suma en «Avisos» y en el número las novedades de lo suyo sin firma,
  con sus llaves y solo en su pantalla. También lo reconoce: lo saca de
  «Espera su ayuda», no le cuenta como novedad lo que ella respondió como
  «Quien preguntó», y en la página de su pregunta le ofrece responder como
  «Quien preguntó». Antes de que responda con su nombre en su propio hilo, le
  avisa: «Si responde con su nombre, otros podrían adivinar que la pregunta es
  suya». El servicio y la base no cambian: siguen sin mirar el lazo de lo sin
  firma.
- **En «Avisos», una línea igual para todos**: «Lo que publicó sin firma se ve
  en el celular donde guardó sus enlaces. ¿Perdió un enlace?». Si abre el
  correo en otro aparato, que no tiene sus llaves, sabe por qué no ve esas
  novedades.
- **Las pantallas vacías enseñan** (EX-14). Sin nada seguido, «Lo que sigo» y
  «Avisos» dicen: «Todavía no sigue nada. Toque “Seguir esta pregunta” para
  enterarse cuando le respondan».
- **«Visto» es hasta lo que vio, no hasta ahora.** Al abrir una pregunta que
  sigue, la base anota la hora de la última respuesta que la página le
  mostró. Una respuesta que llegó mientras leía sigue siendo nueva. Lo visto
  nunca retrocede, para que una página vieja que guardó la memoria no reviva
  avisos que ya vio, y nunca pasa de la hora de la base.
- **De lo suyo, lo visto empieza en lo último que escribió**: en una pregunta
  donde respondió y que nunca abrió después, es nuevo lo que llegó después de
  su respuesta.
- **Lo que salió de circulación no tiene novedades.**

DECIDÍ: los avisos se cuentan al leer. Por cada cosa que sigue, la persona
guarda hasta dónde la vio. La base compara con lo publicado (la última
respuesta de cada hilo, la respuesta elegida y lo que espera ayuda) y cuenta
lo nuevo.
DESCARTÉ: escribir un aviso para cada seguidor al nacer cada respuesta, como
decía la sección 12 de la etapa 2. La transacción de quien responde escribiría
en las filas de otras personas, y dos respuestas a la vez en un hilo con
muchos seguidores se pondrían en fila por esos avisos. Cada aviso de algo sin
firma tendría que esquivar la cuenta de la autora, con un camino aparte. Al
olvidar a alguien quedarían avisos sin dueño. Y habría que rehacerlos cuando
se atrasen. Contando al leer, no existe ninguna fila de aviso que proteger, y
ni `comunidad.al_nacer_un_aporte` ni `comunidad.poner_eleccion` cambian.
SE ROMPE SI leer los avisos se vuelve caro. El número de arriba lee una fila
por índice por cada pregunta que sigue. En promedio son como mucho unas 90 por
página, y en el peor caso unas 1 000: 500 preguntas a mano y las de sus 500
aportes más recientes. A diez veces el tráfico de la etapa 2 (200 páginas por
segundo), el promedio da unas 18 000 lecturas por índice cada segundo, y eso es
poco para una base Large. El peor caso es de unas pocas personas, las que más
escriben: si todas las páginas fueran de alguien así, serían unas 200 000 por
segundo, y eso no es poco. Se mide en el ensayo. Si un día no alcanza, se suma
una proyección que se rehace desde lo publicado, sin cambiar las puertas.

## 5. No delatar

### Quién sigue a quién

- Lo que sigue cada persona vive en `comunidad.seguimiento`, de clase
  `control`: la aplicación no tiene ningún permiso sobre ella.
- No hay contador de seguidores, ni aviso al seguido, ni un índice para
  buscar «quién sigue esto»: ninguna puerta lo necesita, porque los avisos se
  cuentan desde quien lee (sección 4).
- El botón de seguir a una persona nombra algo que ella escribió, no su perfil
  (sección 3).

### Lo sin firma y una cuenta

- **Nada se guarda por cuenta.** Publicar sin firma o responder como «Quien
  preguntó» no siguen nada ni crean avisos.
- **Las novedades, con su llave.** `comunidad.novedades_sin_firma` recibe las
  llaves del navegador (hasta 50) y la misma cuenta, y cuenta las respuestas
  de otros en cada hilo suyo desde que lo vio. `comunidad.ya_vi_lo_sin_firma`
  anota hasta dónde vio, con la llave y la misma cuenta, sola en su
  transacción (CV324), en `comunidad.visto_sin_firma`: una fila por
  publicación, sin cuenta.
- **Lo que cambia de la etapa 2.** Su sección 12 decía que la fila reservada
  de lo sin firma llevaría cuántas novedades hay. No se guarda un contador: se
  guarda hasta dónde vio ella, y lo nuevo se cuenta al leer. El efecto es el
  mismo: nada por cuenta, y solo ella ve sus novedades.
- **Las puertas por cuenta nunca usan el lazo.** Si la autora sigue el espacio
  donde publicó sin firma, la base le entrega su pregunta como a cualquiera,
  también en «Espera su ayuda». Separarla diría, en lo que responde una puerta
  por cuenta, que es suya: la regla de la etapa 2 es que ninguna puerta
  responde distinto según la cuenta sea o no la autora, salvo que traiga la
  llave. La separa el programa del navegador que guarda sus llaves, solo en su
  pantalla (sección 4): la base no se entera.
- **La única pieza que usa el lazo por cuenta es el armado del correo del
  día**, como aprobó la sección 12 de la etapa 2 («de lo sin firma dice solo
  que hay novedades, una vez al día»). Su resultado no dice por qué: un correo
  del día no tiene motivo, ni texto, ni pregunta.

DECIDÍ: las novedades de lo sin firma se cuentan al leer, con su llave, desde
`comunidad.visto_sin_firma`, una tabla aparte de `comunidad.sin_firma`.
DESCARTÉ: un contador en la fila de `comunidad.sin_firma`, porque quien
responde tendría que trabar esa fila después de su participante y del hilo,
mientras la tanda traba primero esa fila y después el hilo o la participante:
las dos transacciones se esperarían en círculo. La migración de la etapa 2 lo
advierte: «una puerta nueva que trabe una fila de comunidad.sin_firma para
escribir después de su participante sí se trabaría con la tanda». Y un
contador en otra tabla, porque habría que moverlo en cada respuesta y
rehacerlo cuando se atrase.
SE ROMPE SI una autora tiene cientos de publicaciones sin firma: contar lo
nuevo de cada una al leer cuesta una búsqueda por índice por publicación. El
tope de 50 llaves por llamada lo acota.

### Las horas y lo que anota Postgres

Postgres anota en cada fila qué transacción la escribió (`xmin`) y cuál la
trabó por última vez (`xmax`), y la aplicación lee esas anotaciones en toda
tabla común. Ese fue el problema de la decisión g: dos filas legibles escritas
juntas decían que eran de la misma persona. La regla de esta etapa:

- **Ninguna puerta nueva escribe ni traba una fila que lea la aplicación.**
  Seguir, ver, recuperar y el correo escriben solo en lo reservado, y leen lo
  común sin trabarlo. Una prueba corre cada puerta nueva y comprueba que
  ninguna fila legible quedó anotada con su transacción, como en la etapa 2.
- **Cuando alguien publica o responde, no se escribe nada de esta etapa**: ni
  para quien sigue, ni para la autora sin firma, ni para quien escribió. No
  queda ninguna fila cuya hora o cuya transacción una lo publicado con quien
  lo va a leer.
- **Los contadores de Postgres no delatan a quien publica.** Postgres cuenta,
  por tabla, cuántas filas se insertaron y cuántas cambiaron, y esos
  contadores los lee cualquiera, también la aplicación. Si publicar anotara el
  seguimiento de lo propio, quien mirara los contadores justo cuando sale una
  respuesta firmada vería si nació una fila o no: si esa persona ya seguía esa
  pregunta. Por eso lo propio se cuenta al leer, y la transacción de quien
  publica no toca ninguna tabla de esta etapa. Lo que queda es lo que aceptó
  la decisión m de la etapa 2 (sección 23): los contadores dicen que corrió
  una puerta, y cuándo, no de quién ni qué.
- **El correo del día sale a la misma hora para todos.** La hora del correo no
  dice cuándo llegó la respuesta, y dos personas que lo reciben juntas no
  dicen nada la una de la otra.

### Lo que no cubre, a la vista

- **Quien vigile la base en vivo con el rol del servicio** ve el momento en que
  alguien sigue algo, mira sus avisos o usa una llave, y cuántas llaves cambió
  una recuperación. No de quién ni de qué. Es lo mismo que acepta la etapa 2.
- **Quien tome el control del servicio** puede comparar a quién le llega el
  correo del día con los avisos firmados de cada cuenta, y adivinar que
  alguien tiene novedades de algo sin firma, no de cuál. La etapa 2 ya lo
  acepta: quien toma el servicio puede todo.
- **Pedir la recuperación ya dice algo** a quien vea ese correo: quien la pide
  suele tener algo sin firma. El correo es igual para quien no tiene nada.
- **El servicio de correo sabe a qué direcciones les escribe la comunidad, y
  cuándo.** No qué pasó.
- **Quien vea la bandeja** de la persona sabe que participa en la comunidad.
- **Cualquiera puede saber si el correo de la comunidad está saliendo**: la
  ruta que lee el panel del equipo es pública (sección 7). No dice nada de
  nadie, ni cuántos correos salen.
- **Lo que sigue una persona dice qué le preocupa de su negocio**, como sus
  marcas. Quien lea lo reservado o una copia de respaldo lo une con su cuenta,
  y por las horas también después de olvidarla: es el mismo lazo bloqueado de
  N7, con su plazo.

## 6. El correo

### Solo si lo pide

- **Nace apagado.** La primera vez que sigue algo o publica, la comunidad
  pregunta: «¿Le avisamos a {correo} cuando haya algo nuevo? Le escribimos a
  las 8 de la noche, como mucho una vez al día. El correo no dice qué pasó:
  para verlo, entre a la comunidad. Lo apaga con un toque». `{correo}` es la
  dirección de su cuenta: el servicio la conoce por su pase, y mostrarla no
  obliga a guardarla. Debajo, «Así se verá el correo», con el correo de
  verdad. Dos botones: «Sí, avíseme» y «Ahora no».
- **Si dijo «Ahora no» al seguir algo**, se le pregunta una sola vez más,
  cuando publica por primera vez, que es cuando más le importa. Después, nunca:
  lo cambia cuando quiera en «Avisos por correo», arriba en «Avisos».
- **Cada cambio es una fila nueva** de `comunidad.consentimiento_de_correo`,
  que solo se anexa: para qué (lo suyo, o lo que espera ayuda), sí o no, con
  qué texto (su clave en el catálogo), con qué versión del aviso de privacidad
  vigente (`aviso_version`, como el sitio), desde dónde (la comunidad o el
  enlace del correo) y cuándo. Es la prueba de que lo pidió (Ley 29733), y vale
  la última fila.
- **El texto con que se pide no se edita.** Cada cambio es una clave nueva del
  catálogo, y una prueba falla si cambia el de una clave ya usada. Así la clave
  de cada fila dice siempre qué leyó, y su `aviso_version` qué aviso de
  privacidad regía: el aviso va a cambiar justo con esta etapa, para nombrar al
  servicio de correo y a Estados Unidos.
- **Encenderlo** pide un perfil vivo y la comunidad abierta para escribir.
  **Apagarlo** funciona siempre: también después de dejar la comunidad, con el
  país cerrado y sin entrar.
- **Le llega a la dirección de su cuenta**, la misma con que entra a la
  comunidad. No se pide otra.

### Qué dice

Con el camino recomendado de la decisión 1, el mismo texto para todos, en el
catálogo de textos:

- Asunto: «Hay novedades para usted en la comunidad de Coddvisor».
- Cuerpo: una frase y un botón, «Ver mis avisos».
- Pie: quién escribe (Coddvisor, con su razón social y su domicilio), por qué
  («Le escribimos porque pidió avisos por correo, como mucho una vez al día»),
  «Nunca le pedimos su contraseña ni sus datos por correo» y «Dejar de recibir
  estos correos». La razón social y el domicilio son condición para mandar el
  primer correo: sin ellos, no sale ninguno.

Lo que nunca lleva:

- **Nada de lo publicado**: ni títulos, ni nombres, ni cuántas novedades, ni el
  nombre de la persona.
- **Nada del sistema de Coddvisor**: ni un enlace, ni una promoción. Un aviso
  que no promueve nada no es comercial. Uno con un anuncio pediría su propio
  consentimiento (Ley 29571, art. 58.1.e, y Ley 28493; ficha «Los correos de
  aviso y las promociones» de la revisión legal).
- **Seguimiento de aperturas ni de clics** del servicio de correo: dirían a qué
  hora leyó cada persona, y pasarían los enlaces por otro dominio. Resend lo
  trae apagado en todos los dominios; se comprueba que siga así (sección 20).

La dirección que envía (`avisos@comunidad.coddvisor.com`) y su nombre
(«Comunidad de Coddvisor») son configuración del servicio, no código.
`comunidad.coddvisor.com` no recibe correo: si alguien responde el correo, su
respuesta va a `equipo@coddvisor.com`, por el encabezado Reply-To, y el pie lo
dice. Por eso Zoho, que guarda ese buzón, entra al aviso de privacidad de la
comunidad (sección 20).

### Cuándo llega

- **Uno por persona y por día, como mucho**: lo impide un índice único.
- **Desde la hora del país**: el ajuste `correo_hora_del_resumen` nace en 20, y
  se lee en la zona horaria principal del país (`nucleo.pais`): las 8 de la
  noche en Lima.
- **Solo si hay algo nuevo** desde el último correo que le salió (uno que
  venció no cuenta: sus novedades pasan al siguiente) y desde la última vez que
  miró. Si ya lo vio en la comunidad, no le llega.
- **Solo a quien tiene un perfil vivo**, a la hora del país de su perfil.
  Quien dejó la comunidad no recibe correos, aunque no los haya apagado. Si
  vuelve, se le muestra cómo quedó su elección.

DECIDÍ: el servicio arma el correo del día al atender una página, como mucho
una vez cada 10 minutos desde la hora del país, en una transacción propia,
como la tanda y la copia de las guías.
DESCARTÉ: un reloj del repartidor de Cloudflare que llame a esa ruta a las 8
de la noche, porque sería una segunda forma de correr lo que corre solo: la
tanda y la copia ya usan la primera. Y una extensión de reloj dentro de la
base, porque la base en memoria de las pruebas no la tiene.
SE ROMPE SI de noche nadie pide una página: el correo sale con la primera
visita. Si se nota, el repartidor llama a esa misma ruta con su reloj: es el
mismo pedido. Y cuando exista el primer programa de fondo, lo hace él.

### Apagarlo con un toque, también desde el correo

- **Cada correo lleva su enlace para darse de baja**:
  `comunidad.coddvisor.com/correo/baja/<id del correo>`. Abrirlo, sin entrar,
  muestra una pregunta, «¿Dejar de recibir estos correos?», y un solo botón,
  «Dejar de recibir estos correos». Después del toque: «Listo. Ya no le
  escribiremos. Si cambia de idea, enciéndalo en “Avisos por correo”».
- **La baja de un toque.** El correo lleva además los encabezados
  `List-Unsubscribe` y `List-Unsubscribe-Post: List-Unsubscribe=One-Click`
  (RFC 8058), que Resend acepta. Con ellos, Gmail y los demás pueden mostrar su
  propio botón de baja: lo decide cada servicio de correo. Su servidor manda el
  pedido a esa misma dirección, que responde 200 y apaga en el momento: Resend
  pide dejar de escribir dentro de 48 horas. La baja de un toque, el enlace de
  baja a la vista y el registro DMARC, que `coddvisor.com` ya tiene, son
  también lo que Google pide a quien manda más de 5 000 correos al día a Gmail.
- **Abrir el enlace no apaga nada.** Los programas que revisan el correo abren
  cada enlace para buscar engaños: si abrirlo apagara, a muchas les llegaría
  un solo correo. Apaga el botón de la página, o el pedido de un toque de su
  servicio de correo. Por eso la página deja claro que falta un toque: quien
  la cierre creyendo que ya quedó seguiría recibiendo correos, y podría
  marcarlos como no deseados.
- **Esa dirección solo apaga, nunca enciende.** Es la única ruta de la
  comunidad que cambia algo sin exigir el origen `comunidad.coddvisor.com`
  (etapa 2, sección 2), porque la baja de un toque llega desde el servidor del
  correo de la persona. El repartidor la frena por IP, como al resto.
- **El enlace lleva el id al azar de ese correo** (UUID versión 4). No dice
  quién es ni cuándo se escribió, y sirve siempre.

DECIDÍ: la baja va por el id de cada correo, sin entrar.
DESCARTÉ: pedir que entre con Google para apagarlo, porque darse de baja tiene
que ser un toque, y los grandes servicios de correo lo esperan así; y un
enlace con la cuenta, porque la dirección de un enlace queda en el registro de
cada servidor por donde pasa.
SE ROMPE SI ella reenvía uno de sus correos: quien lo reciba puede apagarle
los avisos. Solo apaga, y ella los vuelve a encender en la comunidad.

### Quién lee la dirección de correo

La dirección vive en `control.cuenta.correo`, que es de identidad. La comunidad
no lee esa tabla ni guarda ninguna dirección.

- **Lo que hace identidad**: una función nueva,
  `identidad.correo_para_la_comunidad(cuenta)`, que devuelve la dirección solo
  si la cuenta está activa. Como `identidad.cuenta_activa`, solo la ejecuta el
  rol de la comunidad.
- **Quién la llama**: solo la puerta que le entrega al servicio los correos del
  día (`comunidad.tomar_correos`), en el momento de mandarlos. La dirección
  viaja en su respuesta y no se escribe en ninguna tabla de la comunidad. Una
  revisión comprueba que ninguna otra función de la comunidad la llame y que
  ninguna columna de la comunidad guarde un correo.
- **Lo que ve quien manda**: la dirección, el id del correo y el texto del
  catálogo. Ni la cuenta, ni el motivo, ni qué hay de nuevo (aprendizaje 7 de
  la #85: quien envía lee solo las columnas de su oficio).
- **El correo de recuperación** va a la dirección del pase de quien lo pide,
  que entró con su cuenta: ahí la base no entrega ninguna dirección.

DECIDÍ: la dirección la da identidad, por una función que solo ejecuta el rol
de la comunidad y que solo llama la puerta que entrega los correos del día.
DESCARTÉ: darle a la comunidad permiso de leer `control.cuenta`, porque los
permisos se dan por tabla y leería todos los correos (por eso nació
`cuenta_activa`). También una puerta de identidad que le dé al servicio el
correo de cualquier cuenta, porque un error del servicio podría pedir el de
todas: hoy el servicio no conoce el correo de nadie que no haya entrado. Y
copiar el correo a la comunidad, porque serían dos copias del dato de una
persona, y la de la comunidad quedaría vieja cuando ella lo cambie.
SE ROMPE SI alguien suma otra puerta de la comunidad que llame a esa función.
La revisión lo impide: para sumarla se cambia la regla, con su porqué.

## 7. Cuando el servicio de correo no responde

Cómo va un correo del día: se **arma** (la base anota que esa persona tiene
correo hoy), se **toma** (una copia del servicio lo pide, con su dirección y un
plazo de 5 minutos), se **manda** (un pedido al servicio de correo) y se
**anota** lo que respondió. Lo anotado primero y lo mandado después, como los
pedidos de contacto del sitio: si el correo falla, lo anotado queda.

| Qué falla | Qué pasa | Qué no se pierde |
|---|---|---|
| El servicio de correo no responde o da un error | El correo vuelve a «por mandar» y se reintenta en las tomas siguientes, cada vez más espaciado, hasta 20 horas desde su primer intento (`correo_horas_para_reintentar`, de la configuración del servicio de correo), y nunca después de que se arma el siguiente de esa persona. Después vence | Las novedades: siguen en «Avisos», y el correo siguiente las incluye |
| Se llenó el tope del día | El servicio no toma más correos que el tope diario de su configuración (90 en el plan gratis, que da 100). Cuenta por el día del servicio de correo, que también va en su configuración: para Resend, el día UTC, que en Lima va de 7 de la noche a 7 de la noche. Los 10 que quedan son para los correos de recuperación, que la persona espera en el momento, y para el aviso a usted. Los que no caben no salen ese día. Al armar el correo del día siguiente, el del día anterior que no salió vence, y el nuevo incluye sus novedades. Ese día se entrega primero a quien hace más tiempo que no recibe uno | Las novedades. Y el orden no deja sin correo siempre a las mismas personas |
| Resend dice que se acabó el cupo del día o del mes | Se dejan de tomar correos hasta que el cupo se renueve: el del día, a medianoche UTC; el del mes, con el ciclo siguiente. Ese pedido no gasta un intento del correo. El sistema le avisa a usted (abajo) | Las novedades, y los intentos de cada correo |
| Resend pide esperar: demasiados pedidos por segundo, o otro pedido con la misma llave todavía en curso | Se espera y se sigue con el mismo correo. No es un intento fallido | Los intentos de cada correo |
| El servicio de correo aceptó, pero el servicio se cayó antes de anotarlo | El reintento va con la misma llave, el id del correo. Resend responde lo de antes y no manda otro | Que salga una sola vez, con Resend (sección 14) |
| La dirección cambió entre un intento y otro | El servicio de correo rechaza la llave usada con otros datos: el correo se da por mandado | Puede faltar un correo, nunca sobra uno |
| La base no responde | No se arma ni se toma nada; se intenta en la página siguiente | Todo |
| La persona apagó el correo, la cuenta dejó de estar activa o pidió que la olviden, mientras su correo esperaba | No sale: se revisa al tomarlo, no solo al armarlo | Su elección |
| El correo de recuperación no sale | La pantalla dice que no se pudo, igual para todos. Si fue por el cupo del día, dice desde qué hora lo puede pedir otra vez: en Lima, desde las 7 de la noche. Si no, que lo pida otra vez en unos minutos. Ese pedido no cuenta en su tope | El código que no salió vence sin usarse |
| La baja desde el correo no responde | La página dice que lo intente otra vez. Dentro de la comunidad también se apaga | — |

Resend responde con el mismo número, 429, a «demasiados pedidos» y a «se acabó
el cupo del día o del mes». La pieza que manda los separa por el nombre del
error (`rate_limit_exceeded`, `daily_quota_exceeded` y
`monthly_quota_exceeded`): el primero es una espera; los otros dos, la pausa.

**Se degrada así**: si el servicio de correo cae, la comunidad sigue igual y
los avisos se ven al entrar. No se pierde ninguna novedad ni ninguna elección
de la persona, y, con Resend, ningún correo sale dos veces. Si el correo deja
de salir, el sistema le avisa a usted.

DECIDÍ: un pedido al servicio de correo por cada correo, con el id del correo
como llave para que repetir el pedido no mande otro.
DESCARTÉ: mandar de a 100 en un solo pedido. Si una persona apaga el correo
mientras su grupo espera un reintento, hay dos salidas y las dos fallan: el
reintento va igual, y le llega después de apagarlo; o se arma otro grupo, y a
los demás les puede llegar dos veces.
SE ROMPE SI el día más alto pasa de unos 30 000 correos: a 10 pedidos por
segundo, el ritmo de Resend por equipo, mandarlos toma casi una hora de envío
sin pausa, y más si llegan pocas páginas. Entonces se le pide más ritmo a
Resend, o se pasa a grupos con su propia regla.

DECIDÍ: el tope del día cuenta por el día del servicio de correo, y lo que no
cabe vence cuando se arma el correo siguiente de esa persona, que lo incluye.
Ese día se entrega primero a quien hace más tiempo que no recibe uno.
DESCARTÉ: contarlo por el día del país, porque en Lima dos tandas de 90 caerían
en el mismo día de Resend, que rechaza lo que pasa de 100 y no lo guarda. Y que
lo que no cabe salga al día siguiente con su propio plazo de 20 horas, porque
el correo armado a las 8 de la noche de Lima cae en un día de Resend que
termina 23 horas después: a las 20 horas ya venció, y nada lo cubría.
SE ROMPE SI día tras día hay muchas más personas esperando su correo que las
que caben en el tope: el orden reparte la falta, pero cada día alguien se queda
sin el suyo. Por eso el sistema le avisa cuando el tope se llena dos días
seguidos, y ese es el momento de pasar a Pro (sección 20).

### El ritmo

- **Una sola toma a la vez en todo el sistema.** Resend da 10 pedidos por
  segundo a todo el equipo, no a cada copia del servicio. `tomar_correos` no
  entrega nada mientras otra toma no venció: así manda una sola copia a la
  vez, a ese ritmo.
- **Lo que es del envío, y no de un correo**, vive en una fila por servicio de
  correo, `comunidad.envio_de_correo`: hasta cuándo no hay cupo y cuándo salió
  el último aviso a usted. `tomar_correos` la traba antes de tomar. Con esa
  fila trabada cuenta lo que salió en el día del servicio de correo y lo que
  está tomado, y nunca pasa del tope.
- **Cuánto tarda depende de dos cosas**: de cuántas páginas llegan, porque cada
  toma sale al atender una página, como el armado (sección 6), y del ritmo de
  10 por segundo. Las páginas de quien no entró las guarda Cloudflare 60
  segundos y no llegan al servicio (etapa 2, sección 1). Al ritmo de Resend,
  3 500 correos necesitan unos 6 minutos de envío. Pero si a las 8 de la noche
  llega una página por minuto, salen 50 por minuto, y esos 3 500 toman más de
  una hora. Se mide en el ensayo, con las páginas de esa hora.

DECIDÍ: lo que es del envío vive en una sola fila por servicio de correo,
`comunidad.envio_de_correo`, que `tomar_correos` traba antes de tomar. Por eso
hay una sola toma a la vez y el tope se cuenta bien.
DESCARTÉ: guardarlo en la memoria de cada copia del servicio, porque cada copia
tendría su propia cuenta, y entre todas pasarían el tope y el ritmo. Y una fila
por día, porque en el cambio de día dos tomas trabarían filas distintas y
correrían juntas.
SE ROMPE SI un día hay dos servicios de correo a la vez, por ejemplo uno por
país: cada uno tiene su fila, su tope y su ritmo, y armar tiene que decir por
cuál sale cada correo.

### Cuando el correo deja de salir, el sistema le avisa

Usted no tiene que mirar el panel de Resend cada día, ni tiene por qué. Una
pieza del servicio, la que manda, le avisa en dos lugares a la vez: una línea
en «Para hoy» del panel del equipo (`/equipo/`) y un correo a
`equipo@coddvisor.com`. Avisa en tres casos:

- **El tope diario se llenó dos días seguidos**: hay más personas esperando su
  correo que las que caben en el plan. Es la señal para pasar a Pro (sección
  20).
- **Resend respondió que se acabó el cupo del día o del mes**: el envío se
  detuvo hasta que se renueve.
- **En un día vencieron más correos que los del ajuste
  `correo_vencidos_para_avisar`** (nace en 10): el servicio de correo falló
  muchas horas, o el tope dejó a muchos sin el suyo.

La línea dice qué pasó y qué puede hacer, en palabras, y se va sola cuando el
correo vuelve a salir. El correo a `equipo@` sale como mucho una vez al día,
de los 10 que el tope deja libres.

**Se degrada así**: si lo que falla es el propio servicio de correo, el correo
a `equipo@` tampoco sale, y queda la línea del panel. Si el servicio de la
comunidad no responde, la línea dice que no se pudo saber si sale el correo de
la comunidad: eso ya es un aviso.

DECIDÍ: el panel del equipo arma la línea leyendo, desde el navegador, una ruta
de la comunidad que dice solo qué casos están abiertos y desde cuándo, sin
datos de nadie.
DESCARTÉ: que la comunidad escriba en la base del sitio, porque los dos
proyectos tendrían que compartir un secreto, lo mismo que evita la decisión 3.
Y avisar solo por correo, porque ese correo sale por el mismo servicio que
puede estar fallando.
SE ROMPE SI Gmail manda a «Spam» todo lo de `comunidad.coddvisor.com`: Resend
no se entera, porque Gmail no le avisa las quejas, y ningún caso se abre. Eso
solo se ve en Google Postmaster Tools (sección 20).

## 8. Recuperar los enlaces de lo sin firma

Cómo se ve:

1. «Lo que publicó sin firma» se ve siempre, para todos, con llaves o sin
   ellas: quien cambió de celular justo no las tiene. Abajo hay un enlace,
   «¿Perdió un enlace?». Si en ese celular no hay ninguna, su pantalla vacía
   dice: «¿Publicó algo sin firma desde otro celular? Recupere sus enlaces».
   Antes del botón, la pantalla dice: «Le mandaremos un correo para recuperar
   los enlaces de lo que publicó sin firma desde esta cuenta. Los enlaces de
   antes dejarán de servir, también los que se mandó por WhatsApp». Un botón:
   «Mandarme el correo».
2. El servicio inventa un código al azar, le pide a la base que anote su
   huella (`comunidad.pedir_recuperacion`, sola en su transacción) y manda el
   correo a la dirección de su pase. El código va después del `#` del enlace,
   que el navegador no le manda a nadie. La pantalla dice lo mismo a todos:
   «Le mandamos un correo. Ábralo en el celular donde quiere tener sus
   enlaces. Si no lo ve, búsquelo en “Spam” o en “Promociones”».
3. Ella abre el enlace en su celular. Si ahí todavía no entró a la comunidad,
   la página guarda el código en la pestaña antes de llevarla a entrar con
   Google, y sigue sola al volver: un viaje de ida y vuelta a Google perdería
   lo que va después del `#`. El programa del navegador inventa una llave
   nueva por cada cosa (hasta 50, el mismo tope de `mis_sin_firma`) y manda
   sus huellas con el código. `comunidad.recuperar_enlaces` va sola en su
   transacción. Revisa que el código sea de la misma cuenta y esté dentro de
   su hora. Después cambia la llave de cada publicación sin firma de esa
   cuenta cuyo lazo no está bloqueado, de la más nueva a la más vieja. Si
   tiene más de 50, el mismo código, dentro de su hora, sigue con las 50
   siguientes, hasta terminar. El navegador las pide una tras otra, sin que
   ella toque nada.
4. La pantalla dice lo que pasó, y solo ella lo ve: «Recuperamos 2
   publicaciones», con los enlaces nuevos. La acción principal es
   «Mándeselos por WhatsApp»: así los guarda aunque el enlace se haya abierto
   dentro de la aplicación de Gmail, que usa otro navegador. O «Esta cuenta no
   tiene publicaciones sin firma. Si publicó con otra cuenta de Google, entre
   con esa».

Lo que cuida:

- **El correo llega siempre que se pide**, tenga o no publicaciones sin firma,
  con el mismo texto. La puerta que anota el pedido ni siquiera lee lo sin
  firma: responde lo mismo a todos.
- **El código vale una hora y solo con su cuenta** (ajuste
  `recuperacion_minutos`), para una sola recuperación: si hay más de 50, la
  misma recuperación sigue de 50 en 50, y al terminar ya no sirve. Quien vea
  el correo en el panel del servicio de correo, que lo guarda 30 días, no lo
  puede usar.
- **Los enlaces de antes dejan de servir.** Si perdió el celular, quien lo
  tenga no los puede usar.
- **Un tope de 3 pedidos por día y por cuenta** (ajuste
  `recuperaciones_por_dia`), más los cupos por IP de las rutas de entrar de la
  comunidad. Un pedido cuyo correo no salió no cuenta.
- **Después de pedir que la olviden**, lo bloqueado no recibe llaves nuevas.
  Retirar con una llave de antes sigue funcionando: es su derecho.
- **No se traba con la tanda.** Recuperar traba su fila de participante en
  modo compartido, el que deja leer a otros, y cambia las llaves en el orden de
  su id. La tanda traba primero la fila de lo sin firma y después la de
  participante, también en modo compartido. Los dos modos compartidos
  conviven: una puede esperar a la otra, pero nunca las dos en círculo
  (sección 16).

DECIDÍ: las llaves nuevas las inventa el navegador al abrir el correo, y
reemplazan a las de antes.
DESCARTÉ: mandar en el correo los enlaces de antes, porque la base no los
tiene: guarda solo su huella, y ni el servicio ve la llave hasta que ella la
usa. Y que la base invente las llaves nuevas y las mande por correo, porque el
servicio y el servicio de correo las verían.
SE ROMPE SI ella guardó el enlace de antes en otro lado y lo usa después de
recuperar: ya no sirve, y la página le dice que use el nuevo.

DECIDÍ: el mismo código, dentro de su hora, recupera de 50 en 50, de la
publicación más nueva a la más vieja, hasta terminar.
DESCARTÉ: cambiar siempre las 50 más recientes, porque con más de 50 las más
viejas no se recuperarían nunca: cada pedido cambiaría otra vez las mismas. Y
subir el tope de 50, porque cada vuelta va sola en su transacción y traba lo
suyo mientras dura.
SE ROMPE SI ella cierra el navegador a mitad de camino: lo que falta queda con
las llaves de antes, que ya no tiene. Pide otro correo, y la recuperación nueva
cambia otra vez todas, también las que ya había recuperado.

## 9. Su pregunta de una guía

**Hoy**: el navegador de quien preguntó en una guía guarda su enlace propio
(`www.coddvisor.com/pregunta/#…`). La comunidad vive en
`comunidad.coddvisor.com`, con otro cajón en el navegador, y no puede ver ese
enlace: es lo que usted eligió en la etapa 2 para que un error del sitio no
llegue a las llaves de la comunidad. Por eso «reclamar» no puede ser, como
decía la etapa 1, que la comunidad encuentre sola el enlace.

Con ese enlace, el sitio hoy le deja ver su pregunta y su respuesta
(`sitio_mis_preguntas`) y borrar su correo de aviso («No me avisen por
correo», `sitio_quitar_aviso`). No le deja retirarla: archivar una pregunta
pide el permiso del equipo para responder preguntas (`sitio_archivar_pregunta`,
desde el panel). El aviso de privacidad del sitio dice: «Si quiere que quitemos
la suya, escríbanos y la retiramos».

**Con el camino recomendado de la decisión 3:**

1. En el sitio, la página de su pregunta y la franja «Su pregunta ya tiene
   respuesta» muestran «Siga su pregunta en la comunidad», desde que un ajuste
   del sitio se encienda el día que la comunidad abra para escribir. Solo en
   las preguntas ya publicadas: una sin respuesta no tiene copia en la
   comunidad. Una línea le explica por qué tendrá que entrar: para seguir una
   pregunta hace falta una cuenta, como para escribir.
2. El botón lleva a `comunidad.coddvisor.com/guia/<id de la pregunta>`, que
   muestra la copia: la etapa 2 guarda el id del sitio como origen de cada
   pregunta copiada (sección 10). Si la copia todavía no llegó (corre como
   mucho una vez por hora), una página amable le dice que su pregunta
   aparecerá pronto.
3. Ahí entra con Google, si no entró, y toca «Seguir esta pregunta», como en
   cualquier pregunta. Recibe los avisos y, si lo pidió, el correo.

- **La llave del sitio no sale del sitio.** El botón necesita solo el id de la
  pregunta, que el sitio ya hace público: lo usa «A mí también me pasa». La
  función `sitio_mis_preguntas` lo devuelve también, con un cambio chico en
  `web/` y su propia solicitud.
- **Seguir no dice que la preguntó ella**: la base guarda que la sigue, como
  cualquier otra.
- **Llegar tampoco lo dice.** El botón lleva `rel="noreferrer"`: sin eso, el
  navegador le mandaría a la comunidad el origen del sitio. Y cada pregunta
  publicada de las guías lleva un enlace público, «Ver en la comunidad», a su
  copia (sección 19). Así, quien llega a `/guia/<id>` puede ser cualquiera que
  leyó la guía, no solo quien preguntó.
- **Si además pidió el aviso del sitio**, la misma respuesta le puede llegar
  dos veces: una del sitio y otra en el correo del día. Se acepta: el del sitio
  sale una sola vez y borra su correo al avisar.
- **Cuando el formulario de las guías escriba en la comunidad** (etapa 4),
  quien pregunte desde una guía la podrá seguir desde ahí mismo. Se diseña
  con la etapa 4.

DECIDÍ (si aprueba la decisión 3): reclamar una pregunta de una guía es
seguirla desde la cuenta.
DESCARTÉ: manejarla con una llave como lo sin firma, o pasarla a su perfil,
porque la base no puede revisar la llave del sitio: tendría que creerle al
servicio, y un error del servicio dejaría a otra persona retirar o firmar una
pregunta ajena.
SE ROMPE SI ella quiere elegir otra respuesta o pasarla a su nombre: desde la
comunidad no puede. Se diseña con la etapa 4, cuando el formulario de las
guías escriba en la comunidad.

### Retirar su pregunta

- **«Retirar mi pregunta»**, en la página de su pregunta en el sitio, que
  tiene su llave. Una función nueva del sitio, con esa llave, la archiva como
  hoy la archiva el equipo, y su historial dice que la retiró quien preguntó.
  Deja de verse en la guía al momento.
- **La copia de las guías retira de la comunidad lo que el sitio dejó de
  publicar**, con `comunidad.sacar_de_circulacion`, la misma función de todo
  retiro (etapa 2, sección 6). Eso le pide a la copia (cuarta solicitud de la
  etapa 2, todavía sin construir) que también retire, no solo que agregue: la
  función del sitio que lee le dice también qué preguntas dejaron de
  publicarse. Sale de la comunidad en la copia siguiente, como mucho en una
  hora si alguien pide una página. Queda «El autor retiró este texto», y lo
  que respondieron otros sigue.
- **Quien la seguía deja de tener novedades**: lo que salió de circulación no
  tiene novedades (sección 4).
- **El plazo de la ley.** Para borrar u oponerse, la ley da 10 días hábiles. Si
  este camino los cumple, y qué plazo tiene el equipo mientras «Retirar mi
  pregunta» no exista, lo dice el abogado (sección 20).

DECIDÍ: quien preguntó en una guía retira su pregunta desde el sitio, con su
llave, y la copia de las guías la retira también de la comunidad.
DESCARTÉ: retirarla desde la comunidad con la llave del sitio, porque la base
no puede revisar esa llave (camino 2 de la decisión 3). Y dejarlo en un pedido
al equipo o en «¿Hay un problema?» de la etapa 4, porque sus cuatro razones no
tienen una para «quiero retirar lo mío», y un pedido por correo que nadie lee a
tiempo ya incumple el plazo.
SE ROMPE SI perdió el enlace de su pregunta, por ejemplo al cambiar de celular
sin guardarlo: sin la llave, el sitio no la reconoce, y tiene que pedirlo al
equipo, como hoy.

## 10. Los estados que nunca deben existir

| Nunca debe existir | Cómo lo impide la base |
|---|---|
| Que la aplicación sepa quién sigue a quién | `comunidad.seguimiento` es de clase `control`: la aplicación no tiene permisos. No hay contador ni lista de seguidores en ninguna tabla común |
| Que seguir, ver o recuperar deje rastro en lo que lee la aplicación | Las puertas nuevas no escriben ni traban filas comunes: leen sin trabar. Una prueba compara `xmin` y `xmax` de las filas legibles con la transacción de cada puerta |
| Que publicar o responder diga, en lo que lee cualquiera, si esa persona ya seguía la pregunta | Publicar y responder no tocan ninguna tabla de esta etapa: lo propio se cuenta al leer. Una prueba comprueba que sus contadores de Postgres no se mueven al publicar |
| Seguir a una persona desde algo que las páginas no firman con su nombre | La puerta aplica la misma regla de firma de las páginas, y lo rechaza |
| Un «visto» que retrocede o que pasa de ahora | La puerta guarda el mayor entre lo que había y lo que trae, y nunca más que la hora de la base |
| Que abrir el enlace de baja apague el correo | Abrirlo no cambia nada: apaga solo el botón de la página o el pedido de un toque |
| Un aviso de algo sin firma guardado por cuenta | No existe ninguna fila de aviso: las novedades se cuentan al leer. Las de lo sin firma, solo con la llave, desde `comunidad.visto_sin_firma`, que no tiene cuenta |
| Dos correos del día a la misma persona el mismo día | Índice único por el número de la persona y el día en `comunidad.correo_del_dia` |
| Un correo a quien no lo pidió o ya lo apagó | La puerta que entrega los correos revisa la última fila de `comunidad.consentimiento_de_correo` al tomarlos, no solo al armarlos. Apagar anexa una fila, y lo que no salió ya no sale |
| Un correo a una cuenta que no está activa, o a quien pidió que la olviden | Identidad da la dirección solo si la cuenta está activa. El correo lleva el número de la persona, que cambia al olvidarla: ya no se encuentra, y no sale |
| Un correo que dice qué pasó, qué pregunta o que es sin firma | El correo del día no tiene ninguna columna de texto: guarda a quién y cuándo. El texto es uno solo del catálogo, igual para todos |
| El mismo correo mandado dos veces | Vale con Resend: cada correo va con su id como llave del servicio de correo, se toma con un plazo, y no se reintenta después de 20 horas desde su primer intento, porque Resend recuerda la llave 24. Una revisión de la configuración del servicio exige que esas horas queden bajo lo que el servicio de correo recuerda. Con un servicio sin esa llave, como Amazon SES, no queda impedido (sección 14) |
| Un correo que sale después de armado el siguiente de esa persona | Armar el correo del día siguiente vence, en la misma transacción, el del día anterior que no salió. Tomar nunca entrega uno vencido |
| Un reintento más allá de su plazo | `vence_en` nace con el primer intento: ese intento más las horas de la configuración del servicio de correo. Tomar no entrega un correo vencido |
| Más correos en un día del servicio de correo que su tope | `tomar_correos` traba la fila del envío y cuenta lo que salió ese día del servicio de correo y lo que está tomado. Nunca entrega más que el tope de la configuración |
| Dos tomas a la vez | `tomar_correos` traba la fila del envío, y no entrega nada mientras otra toma no venció |
| Correos tomados mientras no hay cupo | Mientras rige `sin_cupo_hasta_en` de la fila del envío, `tomar_correos` no entrega nada |
| Un correo que vence por esperas que pidió el servicio de correo | La espera y el cupo agotado no cuentan como intentos, y no mueven el plazo |
| Un correo que no sale sin que usted lo sepa | En los tres casos de la sección 7, la línea del panel y el correo a `equipo@`. Si el que falla es el propio servicio de correo, queda la línea |
| Dos filas de seguimiento con el mismo destino | Un índice único por persona y destino, con `nulls not distinct`: las columnas de los otros tipos van vacías, y sin esa regla dos filas iguales cabrían |
| Una dirección de correo guardada en la comunidad | Ninguna columna del esquema `comunidad` guarda un correo, y solo `comunidad.tomar_correos` llama a `identidad.correo_para_la_comunidad`: lo revisa el verificador |
| Un enlace de baja que apaga a otra persona, o que enciende algo | El enlace lleva el id al azar de un correo y apaga solo a la persona de ese correo. La ruta no tiene cómo encender |
| Un código de recuperación que sirve dos veces, para otra cuenta o fuera de su hora | Su huella es única. La puerta exige la misma cuenta, el código sin usar y su plazo vigente, con la fila trabada |
| Un pedido de recuperación que responde distinto si la cuenta tiene algo sin firma | La puerta que lo anota no lee `comunidad.sin_firma`: siempre anota y siempre responde lo mismo |
| Una llave nueva para lo bloqueado de quien pidió que la olviden | Recuperar cambia solo las llaves cuyo número de olvidos coincide con el de su fila de participante |
| Seguir algo que no existe, que es de otro país o que está fuera de circulación | La puerta lo revisa al seguir. No hay clave foránea hacia lo común (BD-03) |
| Avisos o correos para quien pidió que la olviden | Todo lo de esta etapa va con el número al azar de la persona, que cambia al olvidarla |
| Alguien que sigue más de lo que se puede leer rápido | Un tope con nombre en la puerta, para lo que se sigue a mano |
| Lo propio leído sin límite | Las puertas leen las preguntas de los 500 aportes firmados más recientes, por `comunidad.aporte_del_perfil`, con el límite con nombre del módulo |
| Una novedad que se pierde porque falló el correo | El correo solo avisa que hay novedades: las novedades salen de lo publicado, y el correo que no salió lo cubre el del día siguiente, que se arma con sus novedades y lo vence |

## 11. Las tablas

Todas en el esquema `comunidad`, con comentarios en cada columna, lo de una
persona marcado `[personal]` y sin resúmenes (BD-17), y los sellos de la base
en las que se editan. Cada una se registra con
`nucleo.preparar_tabla(..., 'control')`, como manda la regla 3 de
[CLAUDE.md](../../CLAUDE.md), y como las reservadas de la etapa 2 no lleva
`tenant_id`: no es de ningún negocio.

| Tabla | Clase | Qué guarda |
|---|---|---|
| `comunidad.seguimiento` | `control` | Lo que sigue cada persona, por su número al azar: una persona, un espacio o una pregunta, si lo sigue a mano o por ser suyo, y hasta dónde lo vio |
| `comunidad.visto_sin_firma` | `control` | Hasta dónde vio la autora, con su llave, las respuestas de lo suyo sin firma. Una fila por publicación |
| `comunidad.consentimiento_de_correo` | `control`, solo se anexa | Cada vez que alguien pide o apaga el correo: para qué, con qué texto y qué aviso de privacidad, desde dónde y cuándo |
| `comunidad.correo_del_dia` | `control` | Cada correo del día: a qué persona, de qué día y de qué país, cómo va y lo que respondió el servicio de correo |
| `comunidad.envio_de_correo` | `control` | Una fila por servicio de correo: hasta cuándo no hay cupo y cuándo salió el último aviso a usted. Ordena las tomas. No guarda nada de nadie |
| `comunidad.recuperacion_de_enlaces` | `control` | Cada pedido de recuperar los enlaces: la cuenta, la huella del código, su plazo, hasta dónde llegó y si terminó |

**No hay ninguna tabla común nueva**: la etapa no agrega nada que la
aplicación lea. Ninguna de las seis apunta con clave foránea a una tabla
común ni a un catálogo (BD-03). `comunidad.visto_sin_firma` apunta a
`comunidad.sin_firma`, y `comunidad.recuperacion_de_enlaces` a
`control.cuenta`: del plano de control a sí mismo, que está permitido. Ninguna
apunta a `comunidad.participante`: su número cambia al olvidar, y una clave
foránea lo impediría o arrastraría lo seguido al número nuevo.

### `comunidad.seguimiento`

| Columna | Qué guarda |
|---|---|
| `marcador_id` | `[personal]` El número al azar de la persona (`comunidad.participante`). Al olvidarla cambia, y lo que seguía queda sin dueño |
| `tipo_codigo` | `[personal]` `pregunta`, `espacio` o `persona` |
| `raiz_id` | `[personal]` La pregunta que sigue, si es `pregunta` |
| `pais_codigo`, `espacio_codigo` | `[personal]` El espacio que sigue, si es `espacio` |
| `perfil_id` | `[personal]` La persona que sigue, si es `persona` |
| `esta_activo` | `[personal]` Si lo sigue. Dejar de seguir lo apaga; no se borra |
| `es_automatico` | `[personal]` Si lo sigue por ser suyo, sin haberlo seguido a mano. No cuenta en el tope |
| `visto_en` | `[personal]` Hasta dónde vio sus novedades: la hora de lo último que la página le mostró |
| sellos | `creado_en`, `creado_por`, `actualizado_en`, `actualizado_por`, `version` |

Una regla de la tabla exige un solo destino según el tipo. La clave es la
persona y su destino: un índice único con `nulls not distinct`, porque las
columnas de los otros tipos van vacías y, sin esa regla, dos filas con el
mismo destino cabrían. Lo que la persona sigue dice qué le preocupa: por eso
todo va marcado `[personal]`.

La fila nace cuando la persona hace algo: seguir, dejar de seguir o mirar.
Nunca al publicar ni al responder. Lo suyo que nunca miró después no tiene
fila: la base lo encuentra por lo que escribió (sección 3).

### `comunidad.correo_del_dia`

| Columna | Qué guarda |
|---|---|
| `id` | Al azar (UUID versión 4), sorteado por la base. Va en el enlace de baja y es la llave que impide mandarlo dos veces |
| `marcador_id` | `[personal]` La persona, por su número al azar |
| `pais_codigo` | El país del perfil |
| `fecha_del_resumen` | `[personal]` El día, en la zona horaria del país. Uno por persona y día. Dice qué días tuvo novedades |
| `estado_codigo` | `por_mandar`, `tomado`, `mandado`, `no_sale` (apagó el correo, la cuenta no está activa o la olvidaron) o `vencido` (no salió en su plazo, o se armó el siguiente de esa persona) |
| `anterior_mandado_en` | `[personal]` Cuándo salió su correo anterior, copiado al armar este. Ordena la entrega: primero quien hace más tiempo que no recibe uno. Vacío si nunca recibió uno, y entonces va primero |
| `tomado_hasta_en` | Hasta cuándo lo tiene una copia del servicio; después, otra lo puede tomar |
| `intentos`, `proximo_intento_en` | Cuántas veces se intentó y cuándo se vuelve a intentar. La espera y el cupo agotado no cuentan |
| `vence_en` | Hasta cuándo se reintenta: el primer intento más las horas de la configuración del servicio de correo. Vacío hasta el primer intento. Armar el siguiente de esa persona lo vence antes, si no salió |
| `proveedor_codigo`, `mandado_en` | Qué servicio de correo lo aceptó, y cuándo. `mandado_en` es `[personal]`: dice cuándo tuvo novedades |
| `mensaje_en_el_proveedor` | `[personal]` El número que le dio el servicio de correo (`text`: el de SES no es un UUID). Con la llave del servicio, lleva a la dirección |
| `ultimo_error_codigo` | Lo último que respondió el servicio de correo, si falló |
| sellos | Los de toda tabla que se edita |

No tiene columna para el texto ni para la dirección. Con el proveedor anotado,
se sabe qué servicio aceptó cada correo; pasar a uno sin la llave que impide
repetir, como Amazon SES, pide la regla de la sección 14.

### `comunidad.envio_de_correo`

| Columna | Qué guarda |
|---|---|
| `proveedor_codigo` | El servicio de correo. Una fila por servicio |
| `sin_cupo_hasta_en` | Si el servicio de correo dijo que se acabó el cupo del día o del mes: hasta cuándo no se toma ningún correo. Vacío si hay cupo |
| `aviso_al_equipo_en` | Cuándo salió el último correo del aviso a usted, para mandarlo como mucho una vez al día |
| sellos | Los de toda tabla que se edita |

`tomar_correos` la traba antes de tomar: así hay una sola toma a la vez, y el
tope del día se cuenta sin que dos tomas cuenten lo mismo. El tope y el día del
servicio de correo no van aquí: son de la configuración del servicio (sección
13).

### `comunidad.consentimiento_de_correo`

| Columna | Qué guarda |
|---|---|
| `id` | UUID versión 7, del servicio |
| `marcador_id` | `[personal]` La persona, por su número al azar |
| `finalidad_codigo` | `[personal]` `lo_suyo` o `espera_ayuda` (con el camino 1 de la decisión 2) |
| `esta_dado` | `[personal]` Si lo pidió o lo apagó |
| `texto_clave` | La clave del texto que vio, en el catálogo. Esos textos no se editan: cada cambio es una clave nueva (sección 6) |
| `aviso_version` | La versión del aviso de privacidad vigente cuando lo pidió o lo apagó, como la guarda el sitio con cada pregunta |
| `canal_codigo` | `comunidad` (desde su cuenta) o `enlace_del_correo` |
| `correo_del_dia_id` | El correo desde cuyo enlace lo apagó, si fue así |
| `ocurrido_en` | `[personal]` Cuándo |

Solo se anexa: un disparador rechaza editarla, borrarla o vaciarla, como
`comunidad.ajuste`.

### `comunidad.visto_sin_firma`

| Columna | Qué guarda |
|---|---|
| `sin_firma_id` | La publicación sin firma: su fila reservada en `comunidad.sin_firma` |
| `visto_en` | `[personal]` Hasta dónde vio sus respuestas la autora, con su llave |
| sellos | Los de toda tabla que se edita |

### `comunidad.recuperacion_de_enlaces`

| Columna | Qué guarda |
|---|---|
| `id` | El id de la operación, que inventa el navegador (UUID versión 4): pedir dos veces con el mismo id es un solo pedido |
| `cuenta_id` | `[personal]` La cuenta que lo pidió |
| `olvidos_de_la_cuenta` | Cuántas veces había pedido que la olviden. Si cambia, el código ya no sirve |
| `huella_del_codigo` | `[personal]` La huella SHA-256 del código del correo. Nunca el código |
| `vence_en` | Hasta cuándo sirve |
| `salio_en` | Cuándo salió el correo. Vacío si no salió: no cuenta en el tope |
| `ultima_cambiada_id` | `[personal]` La última publicación cuya llave cambió en esta recuperación: la vuelta siguiente sigue con las más viejas. Vacía al empezar |
| `usado_en` | Cuándo terminó: lo anota la vuelta que ya no encuentra nada más que cambiar. Después, el código no sirve |
| sellos | Los de toda tabla que se edita |

## 12. Las puertas

Cada una exige la firma del servicio con su propósito (`comunidad_` y un nombre
de hasta 30 letras), sobre todos los datos que recibe. Ninguna abre un negocio
(CV014). Las que escriben por una persona traban primero su fila de
participante. Las que tocan lo sin firma o los correos del día van solas en su
transacción (CV324), y ninguna otra corre después de ellas en la misma
transacción. Los códigos de error nuevos siguen a los de la etapa 2: hoy el
último es CV329, y su tercera solicitud sumará los suyos antes.

| Puerta | Qué hace | Propósito firmado |
|---|---|---|
| `seguir` | Sigue o deja de seguir una pregunta, un espacio o a quien escribió un aporte, con el estado que se quiere. Se puede repetir. Encender pide perfil vivo y país abierto para escribir; apagar, nunca | `comunidad_seguir` |
| `mis_seguimientos` | Lo que sigue, también lo que sigue por ser suyo, para verlo y dejar de seguir, de 20 en 20 | `comunidad_mis_seguimientos` |
| `lo_que_sigo` | Los hilos de «Lo que sigo», lo más nuevo primero, de 20 en 20 por cursor, con la misma regla de firma de las páginas | `comunidad_lo_que_sigo` |
| `mis_avisos` | Para el número: las preguntas que sigue con novedades desde que las vio, y si eligieron su respuesta. Aparte, cuántas preguntas de los temas que sigue esperan ayuda. De lo propio, solo las preguntas de sus 500 aportes firmados más recientes. Nunca mira el lazo de lo sin firma: eso lo suma el navegador, con sus llaves | `comunidad_mis_avisos` |
| `ya_lo_vi` | Anota hasta dónde vio una pregunta o los avisos de sus espacios, con la hora que le mostró la página | `comunidad_ya_lo_vi` |
| `novedades_sin_firma` | Con las llaves del navegador (hasta 50) y la misma cuenta, cuántas respuestas de otros hay en lo suyo sin firma desde que lo vio. Solo lee | `comunidad_novedades_sin_firma` |
| `ya_vi_lo_sin_firma` | Con la llave y la misma cuenta, anota hasta dónde vio. Sola en su transacción | `comunidad_ya_vi_sin_firma` |
| `poner_correo` | Pide o apaga el correo, para una finalidad, y anexa la prueba | `comunidad_poner_correo` |
| `apagar_correo_por_enlace` | Apaga el correo de la persona de un correo del día, desde su enlace, sin entrar. Solo apaga | `comunidad_apagar_por_enlace` |
| `armar_el_resumen` | Anota los correos del día de un país desde su hora, hasta un tope por llamada, y vence el del día anterior de esa persona que no salió. Devuelve cuántos anotó: el servicio la llama hasta que devuelva 0. Sola | `comunidad_armar_el_resumen` |
| `tomar_correos` | Traba la fila del envío y entrega hasta 50 correos por mandar, con su dirección (que lee identidad) y un plazo, primero a quien hace más tiempo que no recibe uno. No entrega nada mientras otra toma no venció o no hay cupo, ni más que el tope del día del servicio de correo. Aparta los que ya no salen. Sola | `comunidad_tomar_correos` |
| `anotar_correo` | Anota lo que respondió el servicio de correo: mandado, reintento, vencido, espera o sin cupo. La espera y el sin cupo no cuentan como intento; el sin cupo pausa las tomas. Sola | `comunidad_anotar_correo` |
| `casos_del_correo` | Dice qué casos del aviso a usted están abiertos (sección 7) y desde cuándo, sin datos de nadie. Solo lee | `comunidad_casos_del_correo` |
| `anotar_aviso` | Anota que salió el correo del aviso a usted, para no repetirlo ese día. Sola | `comunidad_anotar_aviso` |
| `pedir_recuperacion` | Anota el pedido con la huella del código. No lee lo sin firma, y responde lo mismo a todos. Sola | `comunidad_pedir_recuperacion` |
| `recuperar_enlaces` | Con el código, la misma cuenta y las huellas nuevas del navegador, cambia las llaves de lo suyo sin firma que no está bloqueado, de 50 en 50 y de la más nueva a la más vieja, hasta terminar. Sola | `comunidad_recuperar_enlaces` |

Y fuera de esta lista:

- **Ningún reemplazo de la etapa 2**: `comunidad.al_nacer_un_aporte`,
  `comunidad.poner_eleccion`, `comunidad.sacar_la_tanda`,
  `comunidad.olvidar_perfil` y las puertas de lo sin firma quedan como están.
  Olvidar ya cambia el número al azar, y eso suelta todo lo de esta etapa. La
  migración de la etapa 2 dice, en un comentario junto a
  `comunidad.revisar_eleccion`, que la etapa 3 sumaría ahí sus avisos. Las
  migraciones aceptadas no se editan, así que ese comentario queda: lo que
  vale es esta propuesta.
- **Una función de identidad**: `identidad.correo_para_la_comunidad(cuenta)`,
  que devuelve la dirección de una cuenta activa. No lleva firma: solo la
  ejecuta el rol de la comunidad, y solo la llama `tomar_correos`.

## 13. Los números con que nace

Son filas de `comunidad.ajuste`, por país y con el instante desde el que
rigen. Se cambian con una fila nueva, sin tocar el programa. Si falta uno, la
acción que lo necesita no se hace (aprendizaje 12).

| Ajuste | Nace en | Qué es |
|---|---|---|
| `correo_hora_del_resumen` | 20 | La hora, en la zona horaria principal del país, desde la que sale el correo del día |
| `horas_para_esperar_ayuda` | 12 | Las horas sin respuesta con que una pregunta de sus espacios sale como «Espera su ayuda» |
| `correo_vencidos_para_avisar` | 10 | Cuántos correos del día pueden vencer en un día, en el país, antes de que el sistema le avise a usted (sección 7) |
| `recuperaciones_por_dia` | 3 | Los correos de recuperación que una cuenta puede pedir en un día |
| `recuperacion_minutos` | 60 | Los minutos que sirve el enlace del correo de recuperación |

Límites técnicos con nombre, en el código del módulo:

- 20 por página en «Lo que sigo», en «Avisos» y en lo que sigue;
- 200 personas y 500 preguntas que se siguen a mano;
- las preguntas de los 500 aportes firmados más recientes, para lo que se
  sigue por ser suyo (sección 3);
- 50 llaves por llamada, como `mis_sin_firma`, también en cada vuelta de la
  recuperación;
- 500 correos anotados por llamada al armar el correo del día;
- 50 correos por toma, con 5 minutos de plazo;
- una vez cada 10 minutos para intentar armar el correo del día.

En la configuración del servicio va lo que es del servicio de correo y de su
plan, no de la comunidad ni del país:

- el tope de correos por día: 90 en el plan gratis de Resend, que da 100;
- el día con que cuenta ese tope: para Resend, el día UTC;
- las horas para reintentar un correo (`correo_horas_para_reintentar`): 20,
  desde su primer intento. Una revisión del servicio exige que queden bajo lo
  que el servicio de correo recuerda la llave, 24 horas en Resend: cambiar de
  servicio cambia ese límite, no cambiar de país;
- la dirección que envía y su nombre.

La llave del servicio de correo va en los secretos de la función, por su flujo
de GitHub Actions.

## 14. El servicio de correo: cuántos correos y cuánto cuesta

Los precios se leyeron en las páginas oficiales el 28-nov-2026 (Fuentes, al
final). Las cifras que se tenían de fuentes no oficiales para Resend coinciden
con su página: el plan gratis da 3 000 correos al mes con un tope de 100 al día,
y Pro cuesta 20 USD al mes por 50 000. La página oficial dice además que el
plan gratis admite 3 dominios.

### Los supuestos

Ninguno está medido: son el punto de partida, y se miden en el primer mes.

| Supuesto | Valor | De dónde sale |
|---|---|---|
| Perfiles al final del primer año de abrir para escribir | 4 000 | Una quinta parte de los de tres años |
| Cómo crecen en el primer año | Parejos: unos 333 perfiles por mes, o sea unas 133 personas más con el correo cada mes | Supuesto: la apertura puede traer un pico, y entonces todo llega antes |
| Perfiles a los tres años | 20 000 | Sección 14 de la etapa 2 |
| Quienes piden el correo | 40 % | Supuesto: se pregunta en el momento en que importa |
| Días con novedades de lo suyo, por mes | 4 | Supuesto: las respuestas a una pregunta llegan en pocos días |
| Quienes encienden «espera ayuda» (decisión 2, camino 1) | 25 % de quienes piden el correo | Supuesto: los que ayudan son pocos (en redes de salud, unos pocos escribieron el 74,7 %, [comunidad.md](comunidad.md)) |
| Días con correo de quien enciende «espera ayuda» | 20 al mes | Casi todo espacio activo tiene algo que espera |
| El día más alto | 25 % de quienes piden solo lo suyo, más todos los de «espera ayuda» | Supuesto: un día de noticias de SUNAT |
| Tope | 1 correo por persona por día | Sección 6 |
| Recuperaciones | Menos de 100 al mes | Pocas personas pierden un enlace |

### Cuántos correos

| | Primer año | Tres años | Techo de tres años (todos, todos los días) |
|---|---|---|---|
| Personas que piden el correo | 1 600 | 8 000 | 8 000 |
| Correos al mes, decisión 2 camino 1 (dos opciones) | unos 12 800 | unos 64 000 | 240 000 |
| Correos al mes, decisión 2 camino 2 (solo lo suyo) | unos 6 400 | unos 32 000 | 240 000 |
| El día más alto, camino 1 | unos 700 | unos 3 500 | 8 000 |
| El día más alto, camino 2 | unos 400 | unos 2 000 | 8 000 |

Con el camino 1, el cálculo es: quienes no encienden «espera ayuda» por 4 días,
más quienes la encienden por 20. Por ejemplo, a los tres años: 6 000 × 4 +
2 000 × 20 = 64 000. Quien enciende «espera ayuda» recibe como mucho uno al
día: sus 4 días de lo suyo caen dentro de sus 20. El día más alto, a los tres
años: el 25 % de los 6 000 que piden solo lo suyo, más los 2 000 de «espera
ayuda»: 1 500 + 2 000 = 3 500.

Al ritmo de Resend, 10 pedidos por segundo para todo el equipo, el día más
alto de los tres años (3 500 correos) necesita unos 6 minutos de envío, y el
techo (8 000), unos 14. Pero el envío va en tomas de 50, cada una al atender
una página (sección 7): cuánto tarda de verdad depende de cuántas páginas
llegan a esa hora. Se mide en el ensayo.

### Cuánto cuesta

En dólares al mes, sin impuestos.

| Servicio | Cómo cobra | Primer año, camino 1 | Tres años, camino 1 | Tres años, camino 2 | Dónde quedan los datos |
|---|---|---|---|---|---|
| **Resend** | Gratis: 3 000 al mes, 100 al día. Pro: 20 USD por 50 000 o 35 USD por 100 000, sin tope diario, 0,90 USD por mil de más. Scale: desde 90 USD por 100 000. El cobro de lo que pasa del cupo viene apagado: sin encenderlo, el envío se detiene al llegar al cupo del mes | Pro, 20 | Pro, unos 33, con el cobro de lo que pasa encendido | Pro, 20 | Manda desde la región elegida (hay São Paulo), pero guarda los datos de la cuenta, los registros y los datos de cada correo en Estados Unidos. Guarda 30 días |
| **Amazon SES** | 0,10 USD por mil sin plan; 0,16 por mil en Essentials, el plan con que empiezan las cuentas nuevas desde el 21-jul-2026, y se puede volver al precio sin plan. Las cuentas nuevas reciben hasta 200 USD en créditos, que se usan dentro de 12 meses; el plan gratis de AWS dura 6 meses desde que se crea la cuenta | entre 1,28 y 2,05 | entre 6,40 y 10,24 | entre 3,20 y 5,12 | En la región elegida: tiene São Paulo |
| **Postmark** | Gratis: 100 al mes, solo para probar. Basic: 15 USD por 10 000 y 1,80 por mil de más. Pro: 16,50 USD por 10 000 y 1,30 por mil de más. Platform: 18 USD por 10 000 y 1,20 por mil de más | Pro, unos 20 | Platform, unos 83 | Platform, unos 44 | No se confirmó. Guarda 45 días |

Lo de Postmark por encima de 10 000 se calculó con su precio por mil de más:
su página no muestra los tramos más grandes, que pueden costar menos. Al
tercer año, Platform cuesta menos que Pro: 82,80 USD en vez de 86,70 con las
dos opciones de la decisión 2, y 44,40 en vez de 45,10 con una. El primer año,
Pro sigue siendo el más barato: 20,14 contra 21,36.

Lo de Resend a los tres años con las dos opciones, también: con 64 000 correos
al mes, el plan de 20 USD más lo que pasa de 50 000 (14 000 correos a 0,90 por
mil, 12,60 USD) cuesta unos 33, menos que el plan de 35 por 100 000. Eso vale
solo con el cobro de lo que pasa encendido, que es un gasto que usted autoriza
(sección 20). El plan de 100 000 conviene desde unos 66 667 correos al mes.

**Cuándo deja de alcanzar el plan gratis de Resend**: el tope de 90 al día de
la configuración se llena cuando entre unas 205 y 360 personas piden el
correo. Con las dos opciones, el día más alto lleva 0,4375 correos por persona
(el 25 % de las tres cuartas partes que piden solo lo suyo, más la cuarta parte
que pide «espera ayuda»), y 90 se llenan con unas 205 personas. Con una opción
lleva 0,25, y se llenan con 360. El cupo del mes del plan, 3 000, llega
después: con 375 y con 750 personas. Si se crece parejo, el de 90 se llena
hacia la semana 7 con las dos opciones y hacia la semana 12 con una: entre el
segundo y el tercer mes de abrir para escribir. Antes, si la apertura trae un
pico. Mientras tanto, el tope de 90 evita que Resend rechace correos: los que
no caben no salen ese día, y el correo siguiente los incluye (sección 7).

### La recomendación

DECIDÍ (si aprueba la decisión 4): Resend, en un equipo aparte de su misma
cuenta, con el dominio `comunidad.coddvisor.com` en la región de São Paulo.
Gratis mientras se prueba, y Pro desde que el tope diario se llene.
DESCARTÉ: Amazon SES, porque crear y operar una cuenta de AWS (salir de su modo
de prueba, llaves de AWS, avisos de rebote) cuesta horas suyas y de cada
sesión, para ahorrar entre 18 y 26 USD al mes con las dos opciones de la
decisión 2, o entre 15 y 17 con una. Y Postmark, porque cobra desde el primer
correo y sube más rápido con el volumen.
SE ROMPE SI el abogado pide que los datos de la comunidad no salgan de Brasil:
entonces se pasa a Amazon SES en São Paulo. Cambia la pieza del servicio que
manda y los registros del dominio, y cada correo anota qué servicio lo aceptó.
Pero cuesta más que eso. AWS pide atender los rebotes y las quejas desde el
primer día para salir de su modo de prueba. Y SES no tiene la llave que impide
repetir un correo: si SES aceptó y el servicio se cayó antes de anotarlo, el
reintento lo manda otra vez. Hay que elegir entre dos reglas: no reintentar un
correo tomado cuyo plazo venció sin respuesta, y entonces puede faltar uno,
nunca sobra; o aceptar que a veces sobre uno.

### ¿La misma cuenta del sitio o una aparte?

**La misma cuenta de Resend, un equipo aparte.** En Resend cada equipo tiene
sus llaves, su plan y su uso. Cuatro razones:

1. **El cupo.** En el plan gratis, los 100 correos al día del equipo del sitio
   se comparten entre los avisos al equipo, las respuestas a quien preguntó en
   una guía y las copias del libro de reclamaciones, que pide la ley. Un
   correo del día de la comunidad a las 8 de la noche podría dejarlos sin cupo
   hasta que Resend lo renueve: a medianoche del meridiano de Greenwich, las 7
   de la noche del día siguiente en Lima.
2. **La lista de bloqueados es de todo el equipo.** Resend anota ahí las
   direcciones que rebotan y las de quien marca un correo como no deseado en
   los servicios que le avisan, como Outlook o Yahoo. Si una de esas personas
   marca un aviso de la comunidad, Resend deja de escribirle desde todos los
   dominios del equipo: tampoco le llegaría la copia de su reclamo. Gmail, en
   cambio, no le avisa a Resend quién marcó un correo. En la comunidad casi
   todas las direcciones son de Gmail, porque se entra con Google: ahí el
   riesgo es que Gmail mande a «Spam» los correos de la comunidad, y eso solo
   se ve en Google Postmaster Tools (sección 20).
3. **Las pausas.** Si las quejas que ve Resend pasan del 0,08 % o los rebotes
   del 4 %, Resend puede pausar el equipo entero.
4. **La reputación.** Según Resend, la reputación va atada a la cuenta que
   manda, a sus dominios y a sus direcciones de internet: lo que haga mal la
   comunidad no debe pesar en los correos del sitio. Esa página habla de
   cuentas; si un equipo cuenta como una cuenta aparte, no está confirmado
   (sección 21).

Separar las llaves no pide un equipo aparte: dentro de un mismo equipo ya se
crean llaves que mandan solo desde un dominio, y así se creó la del sitio,
solo para `coddvisor.com` ([web/LEEME.md](../../web/LEEME.md), paso 5b). Esa
llave vive en la bóveda del proyecto de Supabase del sitio (`resend_api_key`)
y en Cloudflare Pages (`RESEND_API_KEY`, paso 5c). La de la comunidad irá en
los secretos de su función.

### La identidad necesita lo mismo

La decisión 4 de [identidad-y-membresia.md](identidad-y-membresia.md) sigue
abierta: «Contratar un servicio de correo con dominio de Coddvisor». Sin él no
llegan las invitaciones ni los enlaces de alta, porque el correo incluido de
Supabase solo entrega al equipo del proyecto. Es la misma pregunta. Si elige
Resend, conviene un tercer equipo («Cuentas de Coddvisor»), que Supabase usa
como servidor de correo propio con la llave de ese equipo. Así una queja por
un aviso de la comunidad nunca bloquea el enlace para entrar a una cuenta. Va
en la solicitud de la identidad que lo necesite, no en esta.

## 15. Para crecer

Números estimados a tres años, para elegir los índices y no adivinar:

- **Cuántas filas**: hasta unas 600 000 en `comunidad.seguimiento` (unas 30
  por persona: lo que siguió a mano, lo que dejó de seguir y lo suyo que ya
  miró); cerca de un millón de correos del día en tres años; unas 20 000 en lo
  visto de lo sin firma, una por publicación, si una de cada diez de las
  200 000 publicaciones de la etapa 2 es sin firma; más de 10 000 de
  consentimiento al tercer año (al menos 8 000 «sí», 2 000 de «espera ayuda»,
  más las bajas y los cambios); las de recuperación, pocas miles; y una sola
  fila del envío. Cabe holgado en la base de la etapa 2.
- **Cuántas escrituras**: en la hora más alta, unos 5 toques de «Seguir» por
  segundo, uno cada cuatro páginas de las 20 por segundo de la etapa 2 (un
  supuesto alto: casi todos ya existen y no escriben), y unos 5 «ya lo vi».
  Una respuesta no escribe nada para sus seguidores.
- **Cuántas lecturas**, con el promedio aparte del peor caso (sección 4): el
  número de avisos de cada página con sesión lee en promedio como mucho unas 90
  filas por índice, y en el peor caso unas 1 000; «Lo que sigo», en promedio
  como mucho unas 1 800 por página, y en el peor caso unas 25 000. A diez veces
  el tráfico, el promedio da unas 18 000 lecturas por índice cada segundo, y
  eso es poco; el peor caso es de unas pocas personas, y si fuera de todas no
  lo sería. Armar los correos del día recorre unas 8 000 personas en tandas de
  500.
- **Nada sin límite**: las listas van por cursor y con tope; lo que se sigue a
  mano tiene tope, y lo propio se lee con su límite.
- **Un segundo país**: su hora del correo, sus esperas y sus textos son filas.
  Ningún «si el país es Perú». La hora se lee en su zona horaria principal.
- **Nada fijo en el código**: la hora, las esperas, los topes por persona y los
  vencidos para avisarle son ajustes; el tamaño de las páginas, los topes por
  llamada y cuánto de lo propio se lee, límites técnicos con nombre; el tope
  del plan de correo, su día y las horas para reintentar, configuración del
  servicio.

## 16. Lo que se prueba con dos conexiones a la vez

PGlite tiene una sola conexión (aprendizaje 13). Estas pruebas corren en el
ensayo que GitHub ya hace en cada solicitud con un Postgres como el de Supabase:

- Un doble toque en «Seguir»: queda una fila.
- Seguir y dejar de seguir lo mismo a la vez: queda el último, y nada falla.
- Responde en una pregunta suya mientras la deja de seguir: queda apagada, y
  su respuesta no la vuelve a seguir.
- Pide que la olviden mientras sigue algo o publica: lo que siguió queda con
  su número viejo, y ya no le avisa.
- Abre una pregunta que sigue mientras llega una respuesta: la respuesta nueva
  sigue siendo nueva.
- La autora anota lo visto de lo sin firma mientras la tanda saca una
  respuesta en su hilo, en los dos órdenes.
- Dos copias del servicio arman el correo del día a la vez: un correo por
  persona.
- Dos copias piden correos a la vez: solo una toma, y la otra no recibe nada
  mientras esa toma no termine ni venza. Ninguno queda en las dos, y no pasan
  del tope del día. Uno cuyo plazo venció lo toma la otra, con la misma llave.
- Se arma el correo del día siguiente mientras se toma el del día anterior de
  la misma persona: no salen los dos.
- Apaga el correo mientras se arma o se toma el suyo: si no salió, no sale.
- Recupera sus enlaces mientras sale la tanda de lo suyo, en los dos órdenes, y
  mientras pide que la olviden.
- Usa el mismo código de recuperación dos veces a la vez: sirve una, y la otra
  sigue desde donde quedó la primera.

Y en PGlite, con una conexión:

- ninguna puerta nueva deja su transacción en una fila legible;
- `mis_avisos` responde igual a la autora con su publicación sin firma y sin
  ella;
- un correo del día por novedades sin firma es igual a uno por novedades
  firmadas;
- publicar y responder, con firma o sin ella, no mueven ningún contador de
  Postgres de las tablas de esta etapa;
- olvidar después de cada cosa nueva que hace la persona no falla
  (aprendizaje 6);
- lo propio cuenta solo las preguntas de los 500 aportes firmados más
  recientes;
- dos filas de seguimiento con el mismo destino no caben;
- armar el correo del día siguiente vence el del día anterior que no salió, y
  el orden de entrega pone primero a quien hace más tiempo que no recibe uno;
- el tope cuenta por el día del servicio de correo, no por el del país;
- recuperar más de 50 publicaciones con el mismo código llega hasta la más
  vieja.

Y en la pieza que manda, con un servicio de correo de prueba:

- «demasiados pedidos» espera y sigue con el mismo correo, sin sumar un
  intento;
- «se acabó el cupo del día» deja de tomar hasta la medianoche UTC, y «del
  mes», hasta el ciclo siguiente, sin gastar intentos, y abre el caso del aviso
  a usted;
- un error se reintenta hasta 20 horas desde el primer intento, y nunca después
  de armado el siguiente;
- la configuración que pone las horas para reintentar en 24 o más no arranca;
- los tres casos del aviso abren la línea del panel y un solo correo a
  `equipo@` por día, y la línea se va sola cuando el correo vuelve a salir.

## 17. Lo que no trae, a propósito

| Qué | Por qué espera | Cuándo |
|---|---|---|
| Avisos por WhatsApp | Cada mensaje cuesta, pide la plataforma de empresas de WhatsApp y su propio consentimiento | Después |
| Avisos del navegador en el celular | Piden un programa aparte en el navegador y un permiso más, y el aviso se ve con la pantalla bloqueada | Después |
| «Me sirvió» como aviso | Es lo que más pasa y taparía las respuestas (EX-15) | — |
| Contar seguidores, o avisar a quien es seguido | Diría quién sigue a quién (sección 3) | Nunca |
| El correo con el título o el texto de lo que pasó | Decisión 1 | — |
| Que cada persona elija la hora del correo | Una hora por país alcanza para empezar | Si se pide |
| Anotar los rebotes y las quejas que avisa el servicio de correo | Resend ya deja de mandar solo a las direcciones que rebotan y a las de quien se quejó en los servicios que le avisan. Gmail no le avisa: con Gmail, lo que pasa no es que Resend pause la cuenta, sino que Gmail manda los correos a «Spam», y eso se mira en Google Postmaster Tools (sección 20). Anotarlo en la comunidad pide una ruta que reciba sus avisos firmados | Cuando pase de 1 000 correos al día, al primer «no me llegan», o antes de pasar a Amazon SES, que lo pide desde el primer día |
| Pausar el correo de quien no entra hace un mes | Cuida que no lo marquen como no deseado. Se decide con el uso | Después |
| Elegir o firmar una pregunta de una guía desde la comunidad | Decisión 3. Retirarla sí se puede, desde el sitio (sección 9) | Etapa 4 |
| Seguir un grupo | Los grupos llegan después | Etapa 6 |
| Cuánto se guardan los correos del día, las pruebas del consentimiento y las recuperaciones, y qué pasa con ellos al olvidar a la persona | Lo dice el abogado (sección 20). Olvidar hoy no toca ninguna de las tres, y el consentimiento solo se anexa. Los plazos van como ajustes con fecha, y el archivo los aplica cuando exista el primer programa de fondo. El enlace de baja de cada correo tiene que seguir sirviendo después de archivarlo | Los plazos, antes de abrir para escribir; el archivo, con la decisión 7 de identidad |
| Descargar lo que sigue y su elección de correo | Va con «descargar lo suyo» de los términos | Cuando exista |
| «Lo que sigo» de una persona con lo que las páginas callan | Depende de la decisión h de la etapa 2 | Antes de abrir para escribir |

## 18. Lo que cambia en las bases

Tocar las listas del verificador es cambiar una regla
(`verificador/configuracion.mjs`), y lo aprueba la fundadora.

- **`tablasDeControl` (BD-16)** suma `comunidad.seguimiento`,
  `comunidad.visto_sin_firma`, `comunidad.consentimiento_de_correo`,
  `comunidad.correo_del_dia`, `comunidad.envio_de_correo` y
  `comunidad.recuperacion_de_enlaces`, cada una con su porqué: lo que guardan
  dice qué le preocupa a una persona, o la une con lo que publicó sin firma, o
  con su correo; la del envío ordena las tomas y la aplicación no tiene nada
  que hacer con ella. `tablasComunes` no cambia.
- **`permisosPorTabla` (BD-05)** de `coddvisor_comunidad` suma esas seis.
  Del plano de control fuera de lo suyo sigue sin nada: de una cuenta, si está
  activa y, desde ahora, su dirección, por la función de identidad.
- **`puertas`** suma las de la sección 12 y
  `identidad.correo_para_la_comunidad`, que solo ejecuta el rol de la
  comunidad.
- **Una revisión nueva**, con su prueba de la falta: ninguna columna del
  esquema `comunidad` guarda un correo, y solo `comunidad.tomar_correos` llama
  a `identidad.correo_para_la_comunidad`.
- **BD-06, una nota**: el id de cada correo del día lo sortea la base y el de
  cada recuperación lo inventa el navegador, los dos al azar (versión 4): van
  en un enlace o vienen de afuera, y no deben decir cuándo se escribieron.
- **[02-base-de-datos.md](../bases/02-base-de-datos.md)**: «Las puertas de la
  comunidad» suma su tabla y sus reglas; «Lo que todavía no existe» cierra la
  fila de la recuperación y del reclamo, y suma las de la sección 17 que
  esperan otra pieza. Y cambian tres frases que esta etapa deja falsas. Las
  bases sí se editan; lo que no se edita son las migraciones:
  - en «Las puertas de la comunidad», «Todo aporte nace por
    `comunidad.al_nacer_un_aporte`, y toda elección pasa por
    `comunidad.poner_eleccion`: ahí la etapa 3 suma los avisos». Pasa a decir
    que los avisos se cuentan al leer, y que esas dos funciones no cambian;
  - al comienzo de «Las puertas de la comunidad», y en BD-05, que de una
    cuenta la comunidad solo sabe, o solo pregunta, si está activa, por
    `identidad.cuenta_activa`. Pasa a sumar su dirección, por
    `identidad.correo_para_la_comunidad`, que solo llama `tomar_correos`.
- **[05-modulos.md](../bases/05-modulos.md)**: el servicio gana la pieza que
  habla con el servicio de correo (`aplicaciones/servicio/correo/`, con
  `fetch`), la única que lo llama. La comunidad sigue usando solo a `nucleo` e
  `identidad`. Cambia la frase de su tabla que dice que de identidad usa
  «solo la cuenta (si está activa, por `identidad.cuenta_activa`)»: suma la
  dirección, con la misma función de identidad.
- **[datos-personales.md](datos-personales.md)**: el servicio de correo, con su
  equipo, entra a «Quién más los trata: el sistema» antes del primer correo, en
  el mismo cambio que lo conecta.
- **La sección 2 de la etapa 2**: todo pedido que cambia algo exige el origen
  de la comunidad, salvo la baja desde el correo, que solo apaga.

## 19. Las solicitudes en que se construye

Cada una con sus pruebas primero, `npm run verificar` en verde, sus migraciones
selladas y una revisión independiente antes de pedir que se una:

1. **Las tablas y las puertas**: las seis tablas, las puertas de la sección
   12, la función de identidad, el cambio de reglas con su revisión nueva, las
   pruebas en PGlite y las de dos conexiones en el ensayo.
2. **Las pantallas**: los botones que nombran lo que siguen («Seguir esta
   pregunta», «Seguir el espacio SUNAT», «Seguir a Rosa»), con la vuelta a la
   misma página después de entrar; «Lo que sigo»; «Avisos» con su número, su
   línea aparte de «Espera su ayuda» y sus pantallas vacías; en el programa
   del navegador que guarda las llaves, las novedades de lo sin firma en
   «Avisos» y en el número, y lo suyo sin firma fuera de «Espera su ayuda»;
   «Avisos por correo» con sus interruptores, la pregunta del correo con «Así
   se verá el correo», y la página de baja; «Lo que publicó sin firma», que se
   ve siempre, y la página de la recuperación, que guarda el código antes de
   entrar; y la ruta `/guia/<id>`. Los textos en el catálogo, con sus huecos y
   sus plurales, y las pruebas de las páginas.
3. **El correo**: la pieza que manda (un pedido por correo, con su llave), con
   una sola toma a la vez, la espera ante «demasiados pedidos» y la pausa
   cuando se acaba el cupo; el correo del día con sus reintentos; la
   recuperación de enlaces; los textos del correo, con los encabezados de la
   baja de un toque y el Reply-To a `equipo@coddvisor.com`; el aviso a usted
   cuando el correo deja de salir, con su ruta, su línea en el panel del equipo
   (un cambio chico en `web/`, sin migración) y su correo a `equipo@`; el flujo
   de GitHub Actions para la llave; la configuración del servicio (el tope
   diario, su día y las horas para reintentar, con su revisión); y los cambios
   de `datos-personales.md` y del aviso de privacidad de la comunidad. Va
   después de que la fundadora cree el equipo y el dominio en el servicio de
   correo. El primer correo no sale sin la razón social y el domicilio del
   pie.
4. **El sitio** (`web/`): `sitio_mis_preguntas` devuelve también el id de cada
   pregunta; la página de la pregunta y su franja ofrecen «Siga su pregunta en
   la comunidad», solo si está publicada y con `rel="noreferrer"`, con su
   ajuste del sitio; y cada pregunta publicada de las guías lleva el enlace
   público «Ver en la comunidad» a su copia, con su prueba. Ese enlace se
   enciende con el mismo ajuste: así nunca aparece «Siga su pregunta» sin él.
   Además, «Retirar mi pregunta» en la página de su pregunta, con su llave, con
   su función nueva del sitio y su prueba: no espera el ajuste, porque las
   preguntas ya se publican en las guías. Su migración la aplica la fundadora
   con el conector, como las demás del sitio. Puede ir en paralelo con las
   otras tres.

Y un cambio a la cuarta solicitud de la etapa 2, la copia de las preguntas de
las guías, que todavía no se construye: que también retire, no solo que
agregue. La función del sitio que lee dice qué preguntas dejaron de
publicarse, y la copia las saca de la comunidad con
`comunidad.sacar_de_circulacion`, con su prueba (sección 9).

## 20. Lo que tiene que hacer la fundadora

**Hoy, nada en Supabase, Cloudflare ni Resend.** Esta propuesta no se aplica a
ninguna base real y no contrata nada.

1. **Las decisiones de la sección 2**, y aprobar o corregir esta propuesta con
   el cambio de reglas de la sección 18.
2. **Antes de la tercera solicitud**, si elige Resend en un equipo aparte. La
   sesión que la construya le dará los pasos exactos; son estos:
   - En resend.com, con su misma cuenta y su verificación en dos pasos: crear
     un equipo nuevo, «Comunidad de Coddvisor», desde el selector de arriba a
     la izquierda.
   - En ese equipo, **Domains → Add domain**: `comunidad.coddvisor.com`, con
     la región São Paulo.
   - Agregar los registros que muestra Resend en el DNS de `coddvisor.com`,
     que está en Cloudflare, sin tocar los de Zoho ni los del sitio. Van como
     «Solo DNS», con la nube gris: un registro con la nube naranja rompe la
     verificación. Viven en `send.comunidad` y
     `resend._domainkey.comunidad`, y no chocan con la página de la comunidad.
     Después, **Verify**.
   - En el dominio, comprobar que sigue apagado el seguimiento de aperturas y
     de clics: Resend lo trae apagado.
   - **API Keys → Create API key**, con permiso **Sending access** y solo para
     `comunidad.coddvisor.com`. Resend la muestra una sola vez. Se la da a la
     función por su flujo de GitHub Actions, nunca en un chat ni en un archivo.
   - Inscribir `coddvisor.com` en Google Postmaster Tools, con un registro TXT
     en el mismo DNS. Ahí se ve cuántos correos marcan como no deseados en
     Gmail, que Resend no ve. Google pide que quede bajo el 0,3 %, y recomienda
     bajo el 0,10 %. Conviene mirarlo una vez por semana.

   El dominio ya tiene su registro DMARC, con «poner en cuarentena» (consulta
   del DNS del 28-nov-2026). No tiene una regla aparte para los subdominios, así
   que `comunidad.coddvisor.com` la hereda: si su firma falla, Gmail manda el
   correo a «Spam». Sus informes llegarán también a `equipo@coddvisor.com`.
3. **El plan**: Pro, de 20 USD al mes, cuando el sistema le avise que el tope
   diario se llenó dos días seguidos. No se contrata sin su orden. Al pasar a
   Pro, decide también qué hacer al llegar a 50 000 correos en un mes, porque
   el cobro de lo que pasa viene apagado:
   - **Encender el cobro de lo que pasa** en Resend (**Usage**, «Transactional
     pay-as-you-go»): 0,90 USD por cada mil de más. Es un gasto que autoriza
     usted, y crece con el uso.
   - **Pasar a Pro de 100 000**, de 35 USD al mes, cuando el mes se acerque a
     50 000. Conviene desde unos 66 667 correos al mes.

   Con las dos opciones de la decisión 2, el mes pasa de 50 000 con unos 15 600
   perfiles: hacia el mes 29 o 30 de abrir para escribir, si se crece parejo.
   Si no decide nada, al llegar a 50 000 el correo se detiene hasta el ciclo
   siguiente, y el sistema le avisa.
4. **Con el abogado, antes de abrir para escribir**:
   - que el aviso de privacidad de la comunidad nombre al servicio de correo y
     diga que guarda sus datos en Estados Unidos. Y que nombre a Zoho, que
     guarda el buzón `equipo@coddvisor.com`: ahí llegan las respuestas al
     correo de la comunidad;
   - la base para mandar los datos a Estados Unidos, porque no basta con
     decirlo: el contrato con la persona (ley, art. 15.4), su consentimiento, o
     cláusulas con Resend. Y si la frase con que se pide el correo puede nombrar
     esa transferencia y servir de consentimiento;
   - que la inscripción del banco que corresponda, según responda la pregunta
     P5.1 de las normas (uno nuevo, o el de usuarios), sume ese envío al de
     Brasil;
   - los textos con que se pide el correo, el pie del correo y la página de
     baja, para la tabla de textos de las normas. El primero es la prueba del
     consentimiento;
   - que esa prueba guarde, además de la clave del texto, la versión del aviso
     de privacidad vigente (`aviso_version`), como propone la sección 6;
   - cuánto se guardan los correos del día, las pruebas del consentimiento y
     las recuperaciones, y qué pasa con ellos al olvidar a la persona. Van como
     ajustes con fecha (sección 17);
   - si «Retirar mi pregunta» y la copia de las guías, que corre como mucho una
     vez por hora, cumplen los 10 días hábiles para borrar u oponerse, y qué
     plazo tiene el equipo mientras «Retirar mi pregunta» no exista (sección
     9);
   - si lo que sigue una persona, por ejemplo los espacios de SUNAT o de
     deudas, arma un perfil de sus preocupaciones que deba ir en la evaluación
     de impacto. Esta propuesta lo trata como dato personal, que es lo
     prudente.

   Si todavía no inscribió el banco de datos, conviene inscribirlo una sola
   vez, ya con los dos envíos. Esto también responde un «por confirmar» del
   sitio en [datos-personales.md](datos-personales.md): la región de Resend.
   Su página dice que guarda los datos en Estados Unidos, elija la región que
   elija para mandar.
5. **La identidad**: la decisión 4 de
   [identidad-y-membresia.md](identidad-y-membresia.md) es la misma pregunta
   para las cuentas (sección 14). Si elige Resend, un tercer equipo.

## 21. Lo que no está confirmado

- **Resend**:
  - si cada equipo nuevo puede quedarse en el plan gratis;
  - si un subdominio de `coddvisor.com` se puede verificar en un equipo
    distinto del que ya tiene `coddvisor.com`;
  - si un equipo cuenta como una cuenta aparte para la reputación;
  - dónde guarda el contenido de cada correo: su página dice que los datos de
    la cuenta, los registros y los datos de cada correo quedan en Estados
    Unidos, y del contenido no dice nada;
  - si un correo a una dirección bloqueada cuenta en el cupo;
  - si su firma DKIM cubre los dos encabezados de la baja de un toque, como
    pide la RFC 8058 en su sección 4. Se prueba con un correo a Gmail: en
    «Mostrar original», el `h=` de la firma tiene que nombrar
    `list-unsubscribe` y `list-unsubscribe-post`. Si la firma falla, el DMARC
    del dominio manda el correo a «Spam».
- **Amazon SES**: si una cuenta creada hoy empieza en Essentials (0,16 USD por
  mil) o sin plan (0,10); cuánto tarda de verdad salir del modo de prueba (AWS
  da su primera respuesta en hasta 96 horas, y tarda más si pide datos); dónde
  guarda sus registros.
- **Postmark**: el precio de los tramos de más de 10 000 correos y dónde guarda
  los datos.
- **Los números de la sección 14 son supuestos**: el 40 % que pide el correo,
  los 4 días con novedades, el 25 % que enciende «espera ayuda», el día más
  alto y cómo crecen los perfiles en el primer año. Se miden en el primer mes
  de abrir para escribir.
- **La hora y la forma del correo**: si las 8 de la noche es buena para una
  dueña de bodega, que a esa hora suele estar atendiendo, y si un correo que no
  dice nada se confunde con un engaño. Se prueba con dueños reales, con «Así se
  verá el correo».
- **El tiempo de la función**: que el servicio alcance a mandar cada toma de
  50 en segundo plano dentro de los límites de Supabase: 150 segundos de vida
  en el plan gratis y 400 en los pagados; 2 segundos de cálculo por
  trabajador, sin contar lo que se espera a la red; 150 segundos sin
  responder, después de los cuales la función devuelve el error 504; y 256 MB
  de memoria. Todo detrás del repartidor de conexiones de Supabase. Se prueba
  en el proyecto, sobre todo el cálculo de cada toma de 50 envíos.
- **El ritmo de verdad**: cuántas páginas llegan a las 8 de la noche, y cuánto
  tarda en salir el día más alto (sección 7). Se mide en el ensayo y en el
  primer mes.
- **Lo legal**: si avisar por correo pide un consentimiento aparte, con su
  finalidad, o basta pedirlo en la pantalla (Ley 29733); el reglamento de la
  Ley 28493, que la revisión legal tampoco confirmó; y qué base sirve para
  mandar datos al servicio de correo en Estados Unidos (sección 20).
- **La decisión h** de la etapa 2 cambia qué sale de una persona en «Lo que
  sigo».

**Lo que ya se confirmó** el 28-nov-2026, y antes estaba en esta lista:

- Resend trae apagado el seguimiento de aperturas y de clics en todos los
  dominios. Si se encendiera, pasaría cada enlace por un subdominio de
  seguimiento.
- Resend acepta los encabezados de la baja de un toque: `List-Unsubscribe`, y
  para el correo masivo también `List-Unsubscribe-Post:
  List-Unsubscribe=One-Click`. La dirección tiene que aceptar el pedido POST,
  responder 200 o 202 y dejar de escribir en 48 horas.
- `coddvisor.com` tiene un registro DMARC, con «poner en cuarentena» y sin
  regla aparte para los subdominios, y su DNS está en Cloudflare.

## Fuentes

Leídas el 28 de noviembre de 2026.

- Resend: [precios](https://resend.com/pricing),
  [cupos y límites](https://resend.com/docs/knowledge-base/account-quotas-and-limits),
  [llaves para no repetir un correo](https://resend.com/docs/dashboard/emails/idempotency-keys),
  [regiones](https://resend.com/docs/dashboard/domains/regions),
  [direcciones bloqueadas](https://resend.com/docs/dashboard/emails/email-suppressions),
  [equipos](https://resend.com/docs/guides/account/can-i-merge-accounts-or-teams),
  [varios clientes y subdominios](https://resend.com/docs/knowledge-base/setting-up-resend-for-multi-tenants),
  [mandar un correo](https://resend.com/docs/api-reference/emails/send-email),
  [errores de la API](https://resend.com/docs/api-reference/errors),
  [seguimiento de aperturas y clics](https://resend.com/docs/dashboard/domains/tracking),
  [baja en los correos](https://resend.com/docs/dashboard/emails/add-unsubscribe-to-transactional-emails),
  [ajustes del equipo](https://resend.com/docs/dashboard/settings/team),
  [Supabase con el servidor de correo de Resend](https://resend.com/docs/send-with-supabase-smtp).
- Amazon SES: [precios](https://aws.amazon.com/ses/pricing/),
  [salir del modo de prueba](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html),
  [regiones](https://docs.aws.amazon.com/general/latest/gr/ses.html),
  [el pedido para mandar un correo](https://docs.aws.amazon.com/ses/latest/APIReference-V2/API_SendEmail.html).
- Postmark: [precios](https://postmarkapp.com/pricing).
- Supabase: [límites de las funciones](https://supabase.com/docs/guides/functions/limits),
  [trabajos en segundo plano](https://supabase.com/docs/guides/functions/background-tasks),
  [correo de las cuentas](https://supabase.com/docs/guides/auth/auth-smtp).
- Google: [reglas para quien manda correos](https://support.google.com/a/answer/81126).
- La baja de un toque: [RFC 8058](https://www.rfc-editor.org/rfc/rfc8058.html).
- El DNS público de `coddvisor.com`: su registro DMARC, sus servidores de
  nombres y los registros de Resend del sitio.
- Del repositorio: [comunidad-etapa-2.md](comunidad-etapa-2.md) (secciones 5,
  6, 7, 10, 12, 14 y 21, y las secciones 22 y 23 de las solicitudes #130 y
  #140), la migración
  `sistema/base-de-datos/migraciones/20261128230000_comunidad_conversaciones.sql`,
  [comunidad-riesgos-legales.md](comunidad-riesgos-legales.md) («Los correos
  de aviso y las promociones», «Los datos guardados en Brasil» y «Los derechos
  de cada persona y sus plazos»), [comunidad-normas.md](comunidad-normas.md)
  (pregunta P5.1), [datos-personales.md](datos-personales.md),
  [web/LEEME.md](../../web/LEEME.md) (pasos 5b y 5c), y lo que el sitio deja
  hacer con la llave de una pregunta:
  `web/supabase/migraciones/20261126120000_sitio_preguntas.sql`,
  `web/src/pages/pregunta.astro` y `web/src/pages/privacidad.astro`.
