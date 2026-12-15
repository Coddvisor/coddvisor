# El ensayo de salida de Talento (ola 5)

Esta guía dice cómo se hace la prueba de salida de la ola 5 con personas, la
que pide `../../bases/07-primer-alcance.md` en la fila de la ola 5, «Cómo se
prueba», y la decisión D1 de `talento.md`. La hace el equipo. Desde el
repositorio no se contrata, no se compra ni se despliega nada, y
talento.coddvisor.com sigue mostrando el prototipo hasta que se cumpla toda
«La lista para abrir» de `talento.md`. Cumplir este ensayo no la reemplaza.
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
| Cada RF-TAL tiene su prueba | `herramientas/requerimientos.mjs`, en `pnpm verificar`. El 14-dic-2026 dice «Ola 5 … 26 de 28 con prueba»: tienen prueba RF-TAL-11, 13 y 14, y RF-TAL-21 y 22 (los principios 2 y 6). Faltan RF-TAL-23, que llega con R8, y RNF-SEG-07, que todavía no obliga a nada. Ya no dice «22 de 22»: la ola sumó requerimientos |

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

1. **Primero, con cuentas de prueba del equipo en la base de prueba.** El
   equipo hace el recorrido completo de los dos lados con sus cuentas de
   prueba, en el entorno de prueba aparte (`../rondas/r9-entorno-de-prueba/`),
   nunca en la base de Talento. Sirve para hallar lo que falla antes de
   invitar a nadie de fuera, y no cuenta para «4 de 5».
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

Lo que se prueba es si las personas entienden y terminan, no sus datos.

(Cambio del 10-dic-2026: antes había una segunda forma, con cuentas de prueba
del equipo y datos inventados, para no esperar a lo legal. Se quitó con el
entorno de prueba aparte: en la base de Talento nada se borra, y lo inventado
quedaría para siempre junto a lo real.)

## La base

El ensayo corre en la **base de Talento, por el mismo camino que
producción**: el mismo servidor (`aplicaciones/servidor`), la misma base con
las mismas migraciones y el mismo portero, la misma entrada con Google y la
misma forma de desplegar. Se sirve en una dirección provisional que no se
anuncia, y solo entran las cuentas invitadas. No se ensaya en una computadora
del equipo ni en el prototipo.

Hoy esa base no existe. La monta la ronda R9
(`../rondas/r9-entorno-de-prueba/especificacion.md`), decidida el 8-dic-2026
y cambiada el 10-dic-2026 (`talento.md`, «la apertura cerrada (R9)»). Lo que
hace un administrador del repositorio:

- Crear el proyecto de la base de Talento en la organización de Supabase del
  plan Pro, en São Paulo. Suma unos USD 10 al mes, por confirmar en la
  factura. El servidor y los trabajos de fondo corren en ese mismo proyecto.
- La dirección provisional y su cliente de Google para entrar.
- Las llaves de Talento (`PORTERO_LLAVE`, `AUTENTICACION_SECRETO`,
  `SEGUNDO_PASO_LLAVE` y las demás de `aplicaciones/servidor/src/entorno.ts`),
  fuera del repositorio. Las de Supabase, limitadas a ese proyecto.
- Sembrar el Perú (`sembrarPeru`, de `@coddvisor/pais-pe`) con quien migra.
- Dar de alta, en `control.equipo_coddvisor`, a quien atiende la cola, con su
  app de códigos.
- Invitar a las cuentas del equipo que hacen el otro lado y, cuando esté lo
  legal, a las diez cuentas de los participantes.
- **La consulta del RUC es real** (decidido el 8-dic-2026): Talento coteja el
  RUC con el padrón de SUNAT del día. Cada dueño escribe el RUC de su
  negocio.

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
3. «Cite a la persona que le interesó a una entrevista mañana en su local.»
   Termina cuando la entrevista queda propuesta.
4. «La persona aceptó. Busque su celular para llamarla.» Termina cuando ve el
   celular.

**Persona que busca trabajo** (una sesión de unos 25 minutos):

1. «Entre a Coddvisor Talento con su cuenta de Google y busque un trabajo de
   lo suyo cerca de su casa.»
2. «Postule al que más le guste.» Termina cuando la postulación queda
   enviada, con su perfil y su consentimiento.
3. «Le llegó una invitación a una entrevista. Mire cuándo y dónde es, y
   acéptela.» Termina cuando la acepta y ve la dirección.
4. «Escríbale al negocio que llegará cinco minutos tarde.» Termina cuando el
   mensaje sale.

Para la tarea 3 de la persona, el facilitador le pide postular al aviso del
negocio del equipo, y el equipo propone la entrevista apenas ella postula.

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
