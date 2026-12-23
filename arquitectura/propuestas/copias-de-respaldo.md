# Propuesta: las copias de respaldo de las dos bases

Estado: **construida y apagada por decisión de la fundadora** (29-nov-2026,
«Copias apagadas»). Primero eligió la opción B (repositorio privado de
GitHub). Después se encontró que el acuerdo de protección de datos de GitHub
cubre su plan Team y no el gratuito, y sin esa garantía el envío a Estados
Unidos no está permitido (arts. 18.2 y 20.1). Mientras tanto se usan las
copias diarias de Supabase. Para encenderla: pasar la organización al plan
Team (US$ 16 al mes con 4 integrantes), sumar GitHub a los bancos de datos
(guía de la #161, sección 3, «GitHub, si se encienden las copias») y al aviso
de privacidad, y seguir `sistema/herramientas/copias/LEEME.md`.

Los datos de proveedores, precios y límites se revisaron el 29 de noviembre de
2026 contra la documentación oficial y la cuenta de Supabase de Coddvisor (solo
leyendo los datos de la cuenta, sin tocar ninguna base). Los que no se pudieron
confirmar dicen «por confirmar». Los soles salen de US$ 1 = S/ 3,48 (tipo de
cambio SBS de venta del 26-nov-2026, 3,484, en la serie del BCRP).

## En corto

- **La ley ya obliga.** Desde que una base guarda datos personales, hay que
  sacar copias al menos cada semana, cuidarlas y **comprobar que se pueden
  recuperar**. Las dos bases ya los guardan: correos de cuentas, nombres y
  WhatsApp de pedidos, el libro de reclamaciones.
- **Hoy hay copias, pero nadie las comprueba y viven con la base.** El plan Pro
  que ya se paga hace una copia diaria de cada base y guarda siete días. No se
  puede bajar, vive en la misma cuenta, y si se borra el proyecto se borra con
  él.
- **Se recomienda sumar una copia propia cada domingo**, que se restaura en una
  base de prueba antes de guardarse, se cifra con llaves que solo tiene la
  fundadora y se guarda en un repositorio privado de GitHub. **Costo: S/ 0 al
  mes.** Ya está construida y apagada.
- **Lo que hay que hacer antes de encenderla, además de los pasos técnicos:**
  la copia lleva todos los datos a GitHub, en Estados Unidos. Es un envío al
  extranjero nuevo, y hay que comunicarlo como el de Brasil (sección
  «Lo que cambia en los datos personales»).

## Qué pide la ley

El reglamento de la Ley 29733 (D.S. 016-2024-JUS, vigente desde el 30 de marzo
de 2025, 120 días después de su publicación) lo dice en tres artículos. Se
leyeron en su texto oficial:

| Artículo | Qué pide | Cómo lo cumple la opción recomendada |
|---|---|---|
| 48.1, numeral 3 | Controles para que las copias de respaldo sean seguras, continuas y con su integridad verificada | Las tres partes de abajo |
| 51.1 | Copias al menos cada semana, salvo que en esa semana no haya cambiado ningún dato personal, con medidas de seguridad para guardarlas, transferirlas y destruirlas | Cada domingo. Cifrada antes de salir del runner. Se destruye pasados 56 días (a lo más 63) |
| 51.2 | Verificar la integridad de lo guardado, incluida, cuando corresponda, la recuperación completa al estado de antes del daño | Cada copia se restaura entera antes de guardarse, y se comparan filas, dueños y permisos. Cada trimestre, la fundadora la abre con su llave |
| 52 | Sacar datos fuera de las instalaciones solo con autorización del titular del banco y con cifrado y verificación de suma (checksum) | La aprueba la fundadora al encenderla. Cifrado con age y dos huellas SHA-256 por copia |
| 21.2 | Todo flujo transfronterizo se comunica a la Dirección de Protección de Datos para su registro. No comunicarlo es una infracción (lista de infracciones, numeral 8) | **Falta**: es un paso de la fundadora, antes de encenderla (abajo, «Lo que cambia en los datos personales») |

## Los números

**Lo que da Supabase hoy.** Las dos bases (`coddvisor-web` y
`coddvisor-sistema`) están en la organización `Coddvisor`, en el plan **Pro**,
en São Paulo, con PostgreSQL 17.12.

| Plan | Copias | ¿Se pueden bajar? | Costo |
|---|---|---|---|
| Free | **Ninguna.** Supabase recomienda que cada uno saque las suyas con su herramienta | No hay qué bajar | US$ 0 |
| Pro (el de hoy) | Una diaria, se guardan **7 días** | **No.** Desde PostgreSQL 15.8.1.079 las copias son «físicas», y Supabase no las deja bajar. Se restauran ahí mismo, a todo el proyecto (que queda fuera de servicio mientras dura), o a un proyecto nuevo | Incluido en los US$ 25 que ya se pagan |
| Pro + recuperación a cualquier momento (PITR) | Pérdida máxima de unos 2 minutos, 7 días | No | ~US$ 100 al mes **por proyecto** (S/ 348), más pasar cada base al menos a cómputo Small. Para las dos: ~US$ 200 (S/ 696) al mes o más |

Tres cosas de la documentación de Supabase que deciden esta propuesta:

1. Al borrar un proyecto se borran también todas sus copias, y no se recuperan.
2. Si una factura queda impaga, Supabase pausa los proyectos y baja la
   organización al plan Free, que no tiene copias.
3. Restaurar en un proyecto nuevo se cobra por hora de cómputo: un proyecto
   Micro cuesta US$ 0,01344 la hora, así que una prueba de dos horas cuesta
   centavos (más si la base es más grande, porque copia su tamaño).

**Lo que da GitHub, sin pagar.** Un repositorio privado en la organización.
Cada archivo de una publicación («release») puede pesar hasta 2 GiB, y no hay
límite para el total ni para bajarlos. Los minutos de Actions son gratis en un
repositorio público como este. Un repositorio público que pasa 60 días sin
cambios se queda sin sus relojes: GitHub apaga los flujos programados.

**Cloudflare R2.** 10 GB al mes gratis en su almacenamiento estándar y bajar no
cuesta; después, US$ 0,015 por GB al mes. Tiene bloqueo contra borrado: una
copia no se puede borrar antes de su plazo, ni con la llave. Hay que encender
R2 en la cuenta de Cloudflare; su página dice que no pide tarjeta, pero eso
**está por confirmar** en el panel.

**Cuánto pesa.** Hoy las dos bases pesan unos pocos megas: la copia cabe con
holgura en todo. En tres años, con mil negocios de 50 000 filas cada uno, de
unos 300 bytes, el sistema tendría unos 15 GB, y su copia comprimida, unos 3 o
4 GB (estimación propia, de orden de magnitud). Eso pasa el tope de 2 GiB por
archivo de GitHub y el disco de 14 GB del runner que la restaura: ese día hay
que cambiar (abajo, «Se rompe si»).

**Con el presupuesto de la fundadora** (29-nov-2026: hasta unos US$ 60 al mes
para abrir la comunidad, con los US$ 5 de Workers adentro): el plan Pro **es
de la organización, no de cada proyecto**. Los US$ 25 al mes que ya se pagan
cubren las dos bases, cada una con su copia diaria de 7 días, sin costo
aparte. Lo que sí se cobra por proyecto es el cómputo (~US$ 10 al mes cada
uno en Micro; los US$ 10 de crédito del plan cubren uno), y eso ya se paga
hoy. La recuperación a cualquier momento es por proyecto, US$ 100 al mes cada
uno: ni una sola base cabe en lo que queda del presupuesto (unos US$ 55).
No hay nada pagado de Supabase que agregar: lo más robusto que cabe es lo que
ya se paga más la copia propia, que cuesta S/ 0.

## Las opciones

| | Ganas | Pagas | Costo al mes |
|---|---|---|---|
| **A. Solo las de Supabase**, y una restauración de prueba cada trimestre en un proyecto nuevo | Nada que construir. Es diaria, más que semanal. Restaurar es un botón | No se baja. Vive en la misma cuenta y el mismo proveedor: un proyecto borrado, una cuenta perdida o una factura impaga se lleva la base **y** sus copias. Nadie comprueba la copia de cada semana: la del trimestre es a mano y paga horas de un proyecto | S/ 0 (cada prueba, unos centavos de dólar) |
| **B. Las de Supabase y una copia propia cada domingo, comprobada y cifrada, en un repositorio privado de GitHub** (recomendada, ya construida) | Una copia fuera de Supabase. Cada una se restaura y se compara antes de guardarse, sola, cada semana. Solo la abre quien tiene la llave: ni GitHub ni el token pueden leerla. Todo el código se revisa aquí | GitHub pasa a tratar datos personales: los ve en claro unos minutos en su runner y los guarda cifrados, en EE. UU. (hay que comunicarlo). Un token que vence cada año. Si se pierden las dos llaves, ninguna copia sirve. Quien tenga el token puede **borrar** copias (no leerlas). Tope de 2 GiB por copia | S/ 0 |
| **C. Como B, pero guardada en Cloudflare R2 con bloqueo contra borrado** | Lo de B, y además nadie puede borrar una copia antes de su plazo, ni con la llave robada. Sin el tope de 2 GiB. Cloudflare ya trata datos de Coddvisor | Encender un producto nuevo en la cuenta de Cloudflare (es contratar, aunque sea gratis, y quizá pida tarjeta: por confirmar). Un token más que cuidar. Cambia solo `guardar.mjs` | S/ 0 hasta 10 GB; después, S/ 0,05 por GB |

**Recomendación: B ahora, y pasar a C cuando llegue el primer cliente que paga
o cuando una copia pase de 1,5 GiB, lo que pase primero.** B cumple la ley hoy
sin gastar y sin contratar, y es la única que comprueba cada copia sin que nadie
se acuerde. C es mejor contra un ataque, pero hoy no hay nada que pague el
trabajo de encender otro producto. Cuando haya clientes que pagan, D31 ya
pide la recuperación a cualquier momento (PITR) desde el primero: esa decisión
llega con su presupuesto.

DECIDÍ: una copia propia de cada base cada domingo, con la herramienta oficial
de Supabase, restaurada y comparada en una base de prueba antes de guardarse,
cifrada con age para dos llaves que solo tiene la fundadora, y guardada en un
repositorio privado de GitHub, que se comprueba privado antes de cada subida.

DESCARTÉ: quedarse solo con las copias diarias de Supabase (A), porque viven en
la misma cuenta que la base y la ley pide verificarlas: verificar exigiría
restaurar a mano un proyecto cada trimestre, y lo que depende de que alguien se
acuerde se rompe en seis meses (principio 10). Descarté también la recuperación
a cualquier momento por ~S/ 696 al mes (D31 la pide con el primer cliente que
paga, no antes), una copia en la computadora de la fundadora (depende de que
esté prendida), y guardarla como artefacto de este repositorio, que es público.

SE ROMPE SI: una copia comprimida pasa de 2 GiB (GitHub no acepta el archivo y
la corrida falla en rojo) o la base pasa de unos 10 GB (el runner no tiene
disco para restaurarla). Lo primero llegará, con la estimación de arriba, al
pasar de unos 500 negocios. Y se rompe en silencio si el repositorio pasa 60 días
sin cambios: GitHub apaga el reloj y no hay corrida que falle. Para eso es el
chequeo del primer lunes de cada mes.

## Qué pasa si la copia falla

Se diseña como si GitHub o Supabase estuvieran caídos ahora mismo. La regla:
**una copia que no se pudo comprobar no se guarda, y nunca se destruye una
copia vieja si la nueva no quedó entera.**

| Si falla... | Qué pasa | Qué no se pierde |
|---|---|---|
| Supabase no responde | La corrida falla en rojo y GitHub manda un correo a quien cambió por última vez la línea del reloj. El domingo siguiente lo intenta otra vez | Las copias anteriores, y las diarias de Supabase |
| La copia no trae una tabla, o al restaurarla no quedan las mismas filas, dueños o permisos | No se cifra ni se guarda. Falla en rojo y dice qué tabla u objeto, nunca sus datos | Lo mismo |
| GitHub no responde al subir, o lo subido no es idéntico al bajarlo | Borra esa publicación nueva y se detiene antes de destruir ninguna vieja | Todas las copias guardadas |
| El token venció | Falla en rojo al subir | Lo mismo. Se renueva con el paso 3 de la guía |
| Alguien volvió público el repositorio de las copias | No sube nada | Lo mismo |
| Una migración llega justo mientras copia | La comparación de la forma falla y no se guarda | La copia del domingo siguiente |
| GitHub apagó el reloj (60 días sin cambios) | No corre ni avisa | Las copias que ya estaban, que no se destruyen solas: se destruyen solo cuando entra una nueva. El chequeo mensual lo ve |
| Se pierde una de las dos llaves | Las copias se abren con la otra | Por eso son dos, guardadas en lugares distintos |

Cuánto se guarda: cada copia se destruye en la primera corrida buena después de
cumplir 56 días, así que dura a lo más 63 días si todo corre; siempre quedan las
4 más nuevas, y si las copias dejan de salir, las que ya están se quedan hasta
que salga una buena. Una persona que pidió que la borren sigue en las copias
hasta que salen; ese plazo se le dice en el aviso de privacidad.

## La prueba de restauración

Una copia que nunca se restauró no cuenta. Hay dos pruebas, y miran cosas
distintas:

1. **Cada domingo, sola, antes de guardar.** La copia se restaura en una base
   desechable igual a la de Supabase (la misma imagen que el ensayo de las
   migraciones, PostgreSQL 17.12), con el rol `postgres`, que no es
   superusuario, como en un proyecto nuevo. Después se comparan las filas de
   cada tabla entre la copia y lo restaurado, por lo que dicen y no solo por
   cuántas son (cambio del 22-dic-2026) (y se exige que la copia traiga
   todas las tablas de la base real, y que quien copia vea todas las filas). Y
   se compara con la base real su forma: de cada esquema, tabla, función y tipo
   propio, su dueño y sus permisos; la seguridad por fila y sus políticas; el
   texto de cada función, cada disparador, restricción e índice; y los roles de
   Coddvisor. Si algo no coincide, no se guarda. La base de prueba arranca sin
   registro: GitHub publica lo que anota un «servicio» del flujo.
2. **Cada trimestre, la fundadora con su llave.** Baja la copia guardada, la abre
   con su llave y comprueba sus dos huellas. Eso es lo que la prueba del domingo
   no puede ver: que lo guardado se abre con la llave de verdad. Lo anota en el
   repositorio de las copias, como evidencia ante la autoridad.

Y el ensayo de cada solicitud que toca las copias hace las dos, de principio a
fin, con las migraciones de verdad y un Supabase Auth más nuevo que el de la
imagen (como el de la base real).

**Lo que se encontró al construirla.** La primera versión restauraba como dice
la guía de Supabase, y no habría servido: en Supabase `postgres` no es
superusuario, y las funciones de Coddvisor son de sus propios roles
(`coddvisor_portero`, `coddvisor_identidad`...). pg_dump cambia el dueño de cada
función y enseguida le pone sus permisos, que solo puede poner el dueño. Como
`postgres` ya no lo es, **Postgres no pone el permiso y solo avisa, sin error**:
la base restaurada se vería entera y el servicio no podría entrar. Por eso
`restaurar.mjs` deja los cambios de dueño para el final, y por eso se compara la
forma además de las filas.

Lo segundo es de seguridad. Un proyecto nuevo de Supabase les da permisos por
defecto a `anon` (cualquiera en internet), `authenticated` y `service_role` sobre
todo lo que postgres crea en `public`. Las migraciones del sitio se los quitan a
funciones como `public.sitio_equipo_dar_acceso`, la que da acceso al panel del
equipo. pg_dump no puede reproducir eso: escribe los permisos contra los de
fábrica de Postgres. Restaurada como dice la guía, **esa función habría quedado
abierta a cualquiera**. `restaurar.mjs` apaga esos permisos por defecto mientras
restaura, y los de la base copiada vuelven al final. Las dos cosas tienen su
prueba, con la versión que falla y la que no
(`sistema/herramientas/copias/pruebas/roles.test.mjs`).

El ensayo en GitHub encontró tres más, y quedaron arregladas antes de pedir esta
revisión:

- **Una tabla sin columnas** (`portero.marca`, que el portero solo traba) no
  tiene bloque en la copia. La copia se detenía porque faltaba; ahora se exige
  que esté vacía.
- **Un permiso que el dueño le da a postgres mismo** (`portero.contexto`) se
  perdía al cambiar el dueño al final: Postgres se lo pasa al dueño nuevo. Ahora
  los permisos de cada objeto se vuelven a dar actuando como su dueño.
- **El dueño nuevo tiene que poder usar el esquema** para volver a dar esos
  permisos: la restauración se lo presta y se lo devuelve.

Después la revisión independiente encontró once problemas más, el más grave
que GitHub publicaba lo que anotaba la base de prueba (están en la solicitud
de revisión, con su arreglo). En la última vuelta las dos bases se copiaron,
se restauraron con `postgres` (62 tablas del sistema y 38 del sitio, con 908 y
531 objetos cuya forma se comparó), se cifraron, se abrieron y pasaron la
prueba de cada trimestre.

## Lo que cambia en los datos personales

**La conclusión legal** (la fundadora delegó la lectura de la ley; el visto
bueno final es del contador): la copia en GitHub **es un flujo transfronterizo**
aunque vaya cifrada. El reglamento lo define como la transferencia de datos a
un destinatario en otro país «sin importar el soporte en que estos se
encuentren, los medios por los cuales se efectuó la transferencia ni el
tratamiento que reciban» (Título Preliminar, art. III, numeral 15). Además,
GitHub los ve en claro en su runner mientras arma la copia. Por eso:

- se comunica (art. 21.2), en el mismo trámite que los otros envíos a Estados
  Unidos que ya prepara la guía del banco de datos;
- el nivel adecuado de un país lo declara la Dirección con una resolución
  (art. 19.1), y no se encontró una para Estados Unidos. Sin ella hacen falta
  garantías (arts. 18.2 y 20.1), como cláusulas contractuales: el acuerdo de
  protección de datos de GitHub, que trae las cláusulas contractuales tipo.
  **Ese acuerdo cubre el plan Team y no el gratuito** (github.com/customer-terms,
  revisado el 29-nov-2026). La organización tiene 4 integrantes: el plan Team
  cuesta 4 × US$ 4 = **US$ 16 al mes (S/ 56)**, dentro del presupuesto. Sin
  él, la copia propia no se enciende, y quedan solo las copias diarias de
  Supabase. Pasar a Team es contratar: lo hace la fundadora;
- sacarla de la base lo autoriza el titular del banco, que es Coddvisor (art.
  52): es la aprobación de la fundadora al encenderla.

Hasta hoy, GitHub figura en
[datos-personales.md](datos-personales.md) entre los que **no** reciben datos
personales. Con la copia encendida, sí: la ve en claro unos minutos en el
runner, mientras la restaura y la cifra, y la guarda cifrada sin poder abrirla.
Esta solicitud lo cambia en el inventario. Antes de encender las copias faltan
dos cosas que no son código:

1. **Comunicar el envío a Estados Unidos** (art. 21.2), junto con el de Brasil
   que ya está pendiente (punto 3 de «Lo que tiene que estar antes de abrir para
   leer», [comunidad-etapa-2.md](comunidad-etapa-2.md), sección 3). La guía para
   inscribir los bancos y comunicar los envíos está en revisión
   (`banco-de-datos-personales.md`, solicitud 161): si se aprueba esta
   propuesta, cada banco suma en su punto VI «Estados Unidos: GitHub, Inc., que
   guarda las copias de respaldo cifradas». El visto bueno final es del
   contador.
2. **Decirlo en el aviso de privacidad del sitio** (`web/src/pages/privacidad.astro`):
   que hay copias cifradas en GitHub y cuánto duran. Es un cambio aparte, en
   `web/`.

## Lo que queda para después

1. **La ceremonia de restaurar de verdad en un proyecto nuevo**, con su flujo y
   la aprobación de la fundadora, y el simulacro de D31 en un proyecto nuevo.
   `restaurar.mjs` ya sabe restaurar como `postgres`; hoy, a propósito, solo
   acepta una base de prueba.
2. **Un rol que solo lee** para la copia, en vez de `postgres`. Tiene que poder
   saltarse la seguridad por fila para ver todos los negocios; falta confirmar
   si en Supabase `postgres` puede crear un rol así.
3. **Un vigía**: algo que avise si pasan 8 días sin copia nueva, sin depender del
   calendario de la fundadora.
4. **Partir la copia o pasar a R2** antes de que una copia llegue a 1,5 GiB.

## Lo que le toca a la fundadora

1. **Elegir la opción.** Hecho: eligió B el 29-nov-2026.
2. **Unir esta solicitud** y hacer los pasos de
   `sistema/herramientas/copias/LEEME.md`, en orden. El primero que encienda la
   copia es el paso 5; antes de él, el envío a Estados Unidos va en la
   comunicación del banco de datos y el aviso de privacidad lo dice.
3. **La primera prueba con su llave**, con la primera copia (paso 6 de la guía),
   y después una cada trimestre.
