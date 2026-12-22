# El ensayo de salida de Talento (ola 5)

Esta guía dice cómo se hace la prueba de salida de la ola 5 con personas, la
que pide `../../bases/07-primer-alcance.md` en la fila de la ola 5, «Cómo se
prueba», y la decisión D1 de `talento.md`. La hace el equipo. Desde el
repositorio no se contrata, no se compra ni se despliega nada, y
talento.coddvisor.com sigue cerrada (solo entran las cuentas invitadas y la
web lleva `noindex`) hasta que se cumpla toda «La lista para abrir» de
`talento.md`. Cumplir este ensayo no la reemplaza. (Cambio del 20-dic-2026:
antes decía que la dirección seguía mostrando el prototipo; desde el 16-dic-2026
muestra la web real, cerrada.)
El ensayo es el primer uso real de Talento, en su propia base, con una
apertura cerrada: solo entran las cuentas invitadas (cambio del 10-dic-2026,
`talento.md`, «la apertura cerrada (R9)»).

## Lo que se quiere saber

Si cinco dueños y cinco personas que buscan trabajo hacen solos el recorrido
completo, **publicar, postular, revisar y entrevista**, en el aparato de
referencia, sin que nadie les diga dónde tocar. La ola sale si lo terminan
**al menos 4 de 5 de cada lado**.

Las cuatro pruebas automáticas que pide 07 ya corren con cada cambio, y el
ensayo no las repite:

| Lo que pide 07 | Dónde está la prueba |
|---|---|
| Dos negocios no ven nada del otro ni a quien no les postuló | `paquetes/base/pruebas/salida-aislamiento.test.ts` |
| Ninguna lectura de una postulación sale sin su vista anotada | `paquetes/base/pruebas/salida-vista-anotada.test.ts` |
| Olvidar a una persona deja vacío lo suyo en todas las tablas del banco y en las operaciones guardadas | `paquetes/base/pruebas/salida-olvidar.test.ts` |
| Cada RF-TAL tiene su prueba | `herramientas/requerimientos.mjs`, en `pnpm verificar`. El 22-dic-2026 dice «Ola 5 … 31 de 39 con prueba». Faltan RF-TAL-30, que llega con R18; RF-TAL-33, 34 y 35, con R21; RF-TAL-36 y 37, con R22; RF-TAL-38, con R27; y RF-TAL-40, con R31. (Cambio del 22-dic-2026, papel al día: antes decía «26 de 28», del 14-dic-2026; la ola sumó requerimientos) |

Las tres primeras leen las tablas y las funciones del catálogo de la base: una
tabla o una puerta nueva entra sola en la prueba. Corren en PGlite. Falta la
parte de RNF-SEG-01 que pide la base real, por el servidor y lo que baja al
teléfono: llega con la base de Talento de abajo, antes de invitar a nadie.

## Quién participa

- **Cinco dueños o encargados de un negocio** con RUC, de cualquier rubro, que
  hayan buscado personal alguna vez. Al menos dos que no usen computadora para
  su negocio.
- **Cinco personas mayores de 18 que buscan trabajo**, de los oficios de
  Talento (cocina, tienda, mesas, caja, reparto, almacén, limpieza,
  panadería, ventas). Al menos dos que solo usen el celular.
- **Una persona del equipo que facilita** cada sesión: da la tarea, mira y
  anota, y no ayuda salvo que la persona se rinda.
- **Una persona del equipo de Coddvisor en la cola** (`control.equipo_coddvisor`,
  con su segundo paso), para aprobar el primer aviso de cada negocio (D4).
  Quién atiende la cola lo decide un administrador del repositorio.

Nadie del equipo de desarrollo participa como dueño ni como persona. El
equipo hace el otro lado, con sus propias cuentas («El otro lado del
ensayo», abajo), y esas sesiones no cuentan.

## Cuándo se hace

**En dos tiempos** (decidido por la fundadora el 12-dic-2026):

1. **Primero, con las cuentas del equipo.** El equipo hace el recorrido
   completo de los dos lados con sus propias cuentas de Google y sus negocios
   reales, en la base de Talento (ver «El otro lado del ensayo»). Sirve para
   hallar lo que falla antes de invitar a nadie de fuera, y no cuenta para
   «4 de 5». (Cambio del 20-dic-2026: antes decía «cuentas de prueba en el
   entorno de prueba aparte, nunca en la base de Talento»; ese entorno ya no
   existe desde el 10-dic-2026, decisión 14 de R9.)
2. **Después, con unas pocas personas reales de confianza**, con su
   consentimiento firmado antes de empezar, en la base de Talento. Esta es
   la prueba que cuenta, y vale lo que dice el resto de esta sección.

El ensayo se hace con personas reales y sus propias cuentas, y solo cuando se
cumplen las tres cosas de D1: el abogado entregó el aviso de privacidad y el
texto de consentimiento, y el banco de datos de postulantes está inscrito en
el Registro Nacional de Protección de Datos Personales. Hasta entonces, nadie
de fuera del equipo entra a Talento. Cada participante entra con su propia
cuenta de Google, y lo que escribe son sus datos: se cuidan como los de
cualquier persona de Talento, y al terminar cada uno puede pedir que lo
olviden.

(Cambio del 22-dic-2026, papel al día: este documento no nombraba lo que se
decidió después.) Antes de la primera persona de fuera del equipo van además
la primera entrega de R21, decidida el 17-dic-2026
(`../rondas/r21-la-apertura/especificacion.md`, «Primera entrega, antes de la
primera persona de fuera del equipo»), y la copia de cada noche encendida con
el plan Team de GitHub, decidida el 21-dic-2026 (`talento.md`, «Lo que se
decidió el 21 de diciembre de 2026: la apertura, primera entrega (R21)»,
punto 1). El segundo tiempo del ensayo espera también a eso. El primero, con
las cuentas del equipo, no.

Lo que se prueba es si las personas entienden y terminan, no sus datos.

(Cambio del 10-dic-2026: antes había una segunda forma, con cuentas de prueba
del equipo y datos inventados, para no esperar a lo legal. Se quitó con el
entorno de prueba aparte: en la base de Talento nada se borra, y lo inventado
quedaría para siempre junto a lo real.)

## La base

El ensayo corre en la **base de Talento, por el mismo camino que
producción**: el mismo servidor (`aplicaciones/servidor`), la misma base con
las mismas migraciones y el mismo portero, la misma entrada con Google y la
misma forma de desplegar. Se sirve en talento.coddvisor.com, la dirección
definitiva (no hay dirección provisional: la quitó la decisión 17 de R9, el
14-dic-2026), y solo entran las cuentas invitadas. La web lleva `noindex`
hasta abrir. No se ensaya en una computadora del equipo ni en la maqueta.

(Cambio del 20-dic-2026, papel al día; la fundadora todavía no lo aprobó.) Esa
base ya existe: el proyecto `coddvisor-talento` está en São Paulo, en la
organización Pro «Coddvisor», y la web real se publica sola al unir a `main`.
Falta lo que solo un administrador puede hacer. Lo dice el plan de R9 en
«Lo que hace un administrador» (`../rondas/r9-entorno-de-prueba/plan.md`), y la
guía de cada paso, con las llaves limitadas al proyecto de Talento, es
`aplicaciones/servidor/supabase/LEEME.md` (tarea T47 de R9, en su propia
solicitud). Los pasos, en orden, con lo que cambió:

1. **El proyecto de la base (A1), hecho.** Creado el 14-dic-2026 en São Paulo y
   transferido a la organización Pro «Coddvisor» el 15-dic-2026, cómputo Micro,
   unos USD 10 al mes, con el Spend cap encendido. El servidor y los trabajos
   de fondo corren en ese mismo proyecto. Sin la integración de GitHub de
   Supabase: las migraciones solo entran por el flujo «Migraciones de
   Talento».
2. **El entorno de GitHub `talento` (A2).** Solo lo abre `main`. Lleva sus
   variables y sus secretos: la llave de Supabase limitada a ese proyecto, la
   conexión para migrar, la llave de Cloudflare, el cliente de Google, el
   correo de la cola, las cuentas invitadas (`TALENTO_CUENTAS_INVITADAS`) y el
   secreto de los trabajos de fondo (`TALENTO_TRABAJOS_SECRETO`), que pide
   «Preparar la base de Talento». Desde el 17-dic-2026 suma dos más, las
   direcciones de los roles del padrón (`BASE_DE_DATOS_URL_PADRON` y
   `BASE_DE_DATOS_URL_TRABAJOS`), cada una con su propia clave. El 20-dic-2026
   el entorno tiene ocho de los diez secretos: faltan esos dos del padrón, y
   por eso «Padrón de la SUNAT» falla cada día. Seguía igual el 22-dic-2026:
   ninguna carga salió bien desde el 17-dic, y sin padrón ningún negocio puede
   publicar, porque publicar responde «No pudimos revisar su RUC».
3. **El cliente de Google (A4)**, publicado, solo con `openid`, `email` y
   `profile`, con su origen y su regreso en talento.coddvisor.com. Ya no hay
   dirección provisional ni un segundo cliente.
4. **Las llaves de Talento** (`PORTERO_LLAVE`, `AUTENTICACION_SECRETO`,
   `SEGUNDO_PASO_LLAVE` y las demás de `aplicaciones/servidor/src/entorno.ts`),
   fuera del repositorio. Las de Supabase, limitadas a ese proyecto. Las crea el
   flujo «Preparar la base de Talento», no una persona a mano.
5. **Migrar y preparar.** «Migraciones de Talento» migra y siembra el Perú
   (`sembrarPeru`, de `@coddvisor/pais-pe`). «Preparar la base de Talento»,
   que corre a mano desde `main`, deja las cuentas invitadas, a quien atiende
   la cola (con su app de códigos, en `control.equipo_coddvisor`), las claves
   de los roles de entrada y la llave del portero. No se siembra ninguna cuenta
   inventada: nada se borra, y quedaría junto a lo real.
6. **Quién atiende la cola y las cuentas del equipo (A5).** Los decide un
   administrador y no entran al repositorio. Con ellas entra el equipo, hace el
   otro lado del ensayo y, cuando esté lo legal, se invita a las diez cuentas de
   los participantes.
7. **La llave del asistente de IA (A6).** Solo lee y va limitada al proyecto
   de Talento. Pregunta abierta: si Supabase no deja limitar una llave de
   cuenta a un proyecto, alcanzaría también las bases de la web y del sistema, y
   la fundadora decide. Hasta que lo decida, no se da por resuelto.
8. **La copia de cada noche (A7 y T44).** La conexión de la copia va en el
   entorno `copias`. Con el plan Pro Supabase guarda además una copia diaria
   por 7 días; la nuestra se comprueba restaurándola en una base desechable, sin
   los datos del padrón.
9. **El armado automático de Cloudflare (A9).** Confirmar que el Worker
   `coddvisor-talento` ya no lo tiene conectado: si lo tuviera, pondría la
   maqueta encima de la web real con cualquier cambio de esa carpeta.
10. **La primera publicación (A10), hecha el 16-dic-2026.** Después de migrar y
    preparar. Desde el 17-dic-2026 las siguientes salen solas al unir a `main`
    un cambio de la web, las funciones o el Worker, y el botón a mano sigue.
    Si la comprobación falla, se vuelve a la versión anterior en el panel de
    Cloudflare.
11. **El mes siguiente (A8).** Revisar que el Spend cap siga encendido, que el
    cómputo sea Micro y que el cobro sea el esperado, unos USD 10.

Todo esto se comprueba junto en la tarea T49 de R9, antes de invitar a nadie.

- **La consulta del RUC es real** (decidido el 8-dic-2026): Talento coteja el
  RUC con el padrón de SUNAT del día, que carga «Padrón de la SUNAT» cada día.
  Cada dueño escribe el RUC de su negocio.

**Las invitaciones y el SQL a mano.** CLAUDE.md, regla 5, dice que nadie
ejecuta SQL a mano en una base real. La base de Talento lo es desde el primer
día: las invitaciones y quien atiende la cola van por un flujo revisado (un
guion con su prueba), que construye R9. Hasta entonces, nadie las pone.

## El otro lado del ensayo

Para que cada sesión funcione sola, aunque los dueños y las personas vengan
en días distintos, el equipo hace el otro lado con sus propias cuentas de
Google y sus negocios reales. Nada es inventado:

- Un negocio del equipo publica un aviso para el ensayo, con su RUC, y el
  aviso dice en su texto que es del ensayo. Las personas que participan
  postulan ahí, y el equipo les propone la entrevista apenas postulan.
- Integrantes del equipo postulan a los avisos de los dueños que participan,
  después de su primera sesión. Así el dueño que vuelve a revisar tiene
  postulaciones aunque las personas vengan otro día. Cada postulación que el
  dueño abre le gasta una de sus lecturas del día: el facilitador se lo dice
  antes.
- Quien atiende la cola aprueba el primer aviso de cada negocio antes de la
  sesión que lo necesita, y así ensaya también D4.
- Al cerrar el ensayo, el aviso del equipo se cierra y cada integrante que
  postuló pide que lo olviden (RF-TAL-16). Así se comprueba olvidar en la
  base real.

(Cambio del 10-dic-2026: antes, un guion sembraba cinco negocios y cinco
personas inventados, con RUC que empezaban con 99. Ese guion se borra en R9.)

## El aparato de referencia

El de `../../requerimientos/RNF-POR.md` (RNF-POR-01, propuesto): un Galaxy A16
con Android, en el navegador Chrome al día, con datos móviles de un plan
prepago y no con el wifi de la oficina. Talento va primero en el celular, en
el navegador (07). El mismo aparato para todas las sesiones, con la batería
cargada. Antes de cada sesión se cierra la sesión de Talento y se borran los
datos del navegador.

## Las tareas

Cada participante recibe su tarea en una tarjeta, en palabras de la calle, sin
nombres de botones. El facilitador no dice dónde tocar.

**Dueño o encargado** (una sesión de unos 30 minutos y, otro día o una hora
después, una vuelta de 15):

1. «Usted necesita a alguien para su local, de lo que su negocio pide (por
   ejemplo, un ayudante de cocina o un vendedor). Publique el aviso con el
   sueldo que pagaría.» Termina cuando el aviso queda enviado; el equipo lo
   aprueba en la cola.
2. «Ya le llegaron postulaciones. Revíselas y diga cuál le interesa y a cuál
   no esta vez.» Termina cuando respondió al menos dos.
3. «Cite a la persona que le interesó a una entrevista para mañana.»
   Termina cuando la entrevista queda propuesta.
4. «La persona aceptó. Busque su celular para llamarla.» Termina cuando ve el
   celular.

**Persona que busca trabajo** (una sesión de unos 25 minutos):

1. «Entre a Coddvisor Talento con su cuenta de Google y busque un trabajo de
   lo suyo cerca de su casa.»
2. «Postule al que más le guste.» Termina cuando la postulación queda
   enviada, con su perfil y su consentimiento.
3. «Le llegó una invitación a una entrevista. Mire cuándo es y cómo será, y
   acéptela.» Termina cuando la acepta y ve el día, la hora y que será por
   llamada.
4. «Escríbale al negocio que a esa hora estará pendiente de su llamada.»
   Termina cuando el mensaje sale.

Para la tarea 3 de la persona, el facilitador le pide postular al aviso del
negocio del equipo, y el equipo le propone la entrevista por llamada apenas
ella postula.

(Cambio del 22-dic-2026, papel al día: la tarea 3 del dueño pedía la
entrevista «en su local», la tarea 3 de la persona terminaba al ver la
dirección y la 4 le avisaba al negocio que llegaría tarde. Desde el
12-dic-2026, RF-TAL-14 pide que la primera entrevista sea por llamada o
videollamada, salvo en el local verificado de una persona jurídica activa y
habida, y la base lo hace cumplir. Un negocio de persona natural, o con la
dirección de su local sin revisar por el equipo, no puede citar la primera
vez en su local, así que las tarjetas ya no nombran el lugar y sirven para
cualquier negocio.)

## Cómo se mide «lo terminan al menos 4 de 5»

- **Un participante termina** si hace todas las tareas de su lado, sin que el
  facilitador le diga qué tocar, en el aparato de referencia. Pedir ayuda y
  seguir solo cuenta como terminado; que el facilitador toque o diga el botón,
  no.
- **Un lado pasa** si terminan al menos 4 de sus 5. Los dos lados tienen que
  pasar.
- Una sesión que se cae por algo ajeno a Talento (se acabó la batería, se fue
  la señal, el participante tuvo que irse) no cuenta: se repite con otra
  persona, y se anota por qué.
- Si el sistema falla (un error, una pantalla que no carga), la tarea no se
  terminó: cuenta como no terminada y se anota el error.

## Qué se anota de cada sesión

En el repositorio solo va lo que no dice quién es la persona. Una nota por
sesión, en `arquitectura/reports/ensayo-de-salida-talento/`, con:

- el lado (dueño o persona) y un número de participante (D1 a D5, P1 a P5);
- cada tarea: terminada o no, cuántos minutos tomó y dónde se detuvo;
- lo que dijo en voz alta que muestra una duda, sin su nombre ni nada que lo
  reconozca;
- los errores del sistema, con la hora, para buscarlos en el registro del
  servidor;
- lo que el facilitador cambiaría.

**Nunca en el repositorio**: nombres, correos, celulares, fotos, videos, el
nombre de su negocio, su RUC ni su barrio. Eso, si hace falta guardarlo, va en
un archivo `*.local.md`, que el repositorio ignora, o en la carpeta privada
del equipo, y se borra al cerrar el ensayo. A cada participante se le dice
antes qué se anota y para qué, y puede irse en cualquier momento.

Al final, una nota de cierre en la misma carpeta suma los dos lados («dueños:
4 de 5; personas: 5 de 5»), la lista de lo que hay que corregir y si la ola
pasa.

## Qué pasa si no se llega

- **Si un lado termina 3 de 5 o menos**, la ola no sale. Lo que se encontró
  se vuelve requerimientos o arreglos en una solicitud de revisión, con sus
  pruebas, y el ensayo se repite **completo, con otras cinco personas de ese
  lado**: quien ya lo vio no cuenta dos veces.
- **Si un error del sistema impidió terminar**, se corrige primero, con su
  prueba, y se repite.
- **Si pasan los dos lados**, un administrador del repositorio decide cerrar
  la ola: cambia su estado a «cerrada» en
  `../../requerimientos/olas.json`, en una solicitud de revisión con la nota de
  cierre. Cerrarla no abre Talento al público: eso sigue esperando «La lista
  para abrir» de `talento.md`.
