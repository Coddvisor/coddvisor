# El ensayo de salida de Talento (ola 5)

Esta guía dice cómo se hace la prueba de salida de la ola 5 con personas, la
que pide `../../bases/07-primer-alcance.md` en la fila de la ola 5, «Cómo se
prueba», y la decisión D1 de `talento.md`. La hace el equipo. Desde el
repositorio no se contrata, no se compra ni se despliega nada, y
talento.coddvisor.com sigue mostrando el prototipo hasta que se cumpla toda
«La lista para abrir» de `talento.md`. Cumplir este ensayo no la reemplaza.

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
| Cada RF-TAL tiene su prueba | `herramientas/requerimientos.mjs`, en `pnpm verificar` («Ola 5 … 22 de 22 con prueba»: desde el 8-dic-2026 suma RF-TAL-21 y 22, de la constitución) |

Las tres primeras leen las tablas y las funciones del catálogo de la base: una
tabla o una puerta nueva entra sola en la prueba. Corren en PGlite. Falta la
parte de RNF-SEG-01 que pide un proyecto de prueba de verdad, por el servidor
y lo que baja al teléfono: llega con el entorno de prueba de abajo.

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

Nadie del equipo de desarrollo participa como dueño ni como persona.

## Las dos formas

Cuál toca lo dice el día del ensayo, no una preferencia:

1. **Con personas reales y sus propias cuentas**, solo si para entonces se
   cumplen las tres cosas de D1: el abogado entregó el aviso de privacidad y
   el texto de consentimiento, y el banco de datos de postulantes está
   inscrito en el Registro Nacional de Protección de Datos Personales. Cada
   participante entra con su propia cuenta de Google, y lo que escribe son sus
   datos: se cuidan como los de producción, y al terminar cada persona puede
   pedir que la olviden.
2. **Con cuentas de prueba creadas por el equipo y datos inventados**, si
   falta cualquiera de las tres. El equipo crea diez cuentas de Google de
   prueba, una por participante, y les da a los participantes datos
   inventados para escribir (un nombre, un RUC, un celular de ensayo). Nadie
   escribe sus datos reales. Las credenciales de esas cuentas nunca entran al
   repositorio: van en un archivo `*.local.md` o en el gestor de contraseñas
   del equipo.

En las dos formas, los participantes son personas reales: lo que se prueba es
si entienden y terminan, no sus datos.

## El entorno

El ensayo corre en un **entorno de prueba alojado por el mismo camino que
producción**: el mismo servidor (`aplicaciones/servidor`), la misma base con
las mismas migraciones y el mismo portero, el mismo dominio de entrada con
Google y la misma forma de desplegar, con otra base y otras llaves. No se
ensaya en una computadora del equipo ni en el prototipo.

Hoy ese entorno no existe. Falta, y lo decide y lo pide un administrador del
repositorio:

- Contratar el proyecto de base de datos y el alojamiento del servidor de
  prueba (Supabase y Fly, con su tope de gasto), los mismos de producción.
- Un subdominio de prueba y su cliente de Google para entrar.
- Las llaves del entorno de prueba (`PORTERO_LLAVE`, `AUTENTICACION_SECRETO`,
  `SEGUNDO_PASO_LLAVE` y las demás de `aplicaciones/servidor/src/entorno.ts`),
  fuera del repositorio.
- Marcar la base como de prueba, una sola vez, al crearla:
  `ALTER DATABASE <nombre> SET coddvisor.entorno = 'prueba';`. Sin esa marca,
  el guion de los datos inventados se niega a correr. La base de producción
  nunca la lleva.
- Sembrar el Perú (`sembrarPeru`, de `@coddvisor/pais-pe`) con quien migra.
- Dar de alta, en `control.equipo_coddvisor`, a quien atiende la cola, con su
  app de códigos.
- Dar el alta permitida a las diez cuentas de los participantes.
- **De dónde sale la consulta del RUC.** El servidor de hoy arranca sin
  consulta (`aplicaciones/servidor/src/arranque.ts`), y sin ella publicar
  responde «no disponible» a todo dueño. Además, en la forma 2 los dueños
  escriben un RUC inventado, que una consulta real nunca da por activo y
  habido. Hay que decidir si el entorno de prueba consulta de verdad (y los
  dueños de la forma 2 usan un RUC real de un negocio de prueba) o si usa una
  consulta de ensayo que da por bueno un RUC que empieza con 99.

**La marca, las altas y el SQL a mano.** CLAUDE.md, regla 5, dice que nadie
ejecuta SQL a mano en una base real. La base de prueba está alojada y
contratada como la de producción, así que un administrador decide, antes del
ensayo, si para esta regla cuenta como real. Si cuenta, la marca y las altas
van por un flujo revisado (una migración o un guion con su prueba) y la regla
se cambia a la vista. Hasta que lo decida, nadie las pone.

## Los datos inventados del entorno

Para que cada sesión funcione sola, aunque los dueños y las personas vengan
en días distintos, el entorno tiene un «otro lado» ya sembrado: cinco negocios
de ensayo, cada uno con su primer aviso, y cinco personas de ensayo con su
perfil. Todo es inventado: los correos son de `example.com`, los RUC empiezan
con 99 (ningún RUC del Perú lo hace) y los celulares con 900 0000. Están en
`aplicaciones/servidor/src/ensayo-datos.json`.

Los siembra un guion, por las puertas de la aplicación y con el portero, como
lo haría el servidor:

```sh
BASE_DE_DATOS_URL_DEL_ENSAYO=… PORTERO_LLAVE=… pnpm --filter @coddvisor/servidor sembrar-ensayo
```

- Solo corre contra una base marcada de prueba, con la marca puesta en la base
  y no en la sesión. Ante cualquier otra se niega antes de escribir nada
  (`aplicaciones/servidor/pruebas/ensayo.test.ts`).
- Se puede repetir: no siembra nada dos veces, y salta a quien ya pidió que
  lo olviden.
- Con `CORREOS_DE_LOS_DUENOS_DEL_ENSAYO` (cinco correos separados por comas,
  de cinco cuentas de Google de prueba del equipo), cada dueño de ensayo toma
  el suyo y el equipo puede entrar como él. Sin esa variable, los dueños de
  ensayo tienen correos de `example.com` y nadie puede entrar como ellos.
- Los cinco avisos quedan esperando al equipo. Quien atiende la cola los
  aprueba desde la cola antes de la primera sesión, y así ensaya también D4.
- Con `--postular`, cada persona de ensayo postula a cada aviso a la vista,
  también a los que publicaron los dueños que participan. Se corre después de
  cada sesión de dueños, para que el dueño que vuelve a revisar tenga
  postulaciones aunque las personas vengan otro día. Solo salta lo que la
  regla rechaza (el cupo lleno, la edad); cualquier otro error lo detiene. En
  la forma 1, cada postulación inventada que el dueño real abre le gasta una
  de sus lecturas del día: el facilitador se lo dice antes.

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

1. «Entre a Coddvisor Talento con la cuenta que le dimos y busque un trabajo
   de lo suyo cerca de su casa.»
2. «Postule al que más le guste.» Termina cuando la postulación queda
   enviada, con su perfil y su consentimiento.
3. «Le llegó una invitación a una entrevista. Mire cuándo y dónde es, y
   acéptela.» Termina cuando la acepta y ve la dirección.
4. «Escríbale al negocio que llegará cinco minutos tarde.» Termina cuando el
   mensaje sale.

Para la tarea 3 de la persona, el facilitador le pide postular a un aviso de
los negocios de ensayo, y el equipo, que entra como ese dueño de ensayo con
su cuenta de Google de prueba (`CORREOS_DE_LOS_DUENOS_DEL_ENSAYO`), propone la
entrevista apenas ella postula.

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

- el lado (dueño o persona), un número de participante (D1 a D5, P1 a P5) y
  la forma del ensayo (cuentas propias o de prueba);
- cada tarea: terminada o no, cuántos minutos tomó y dónde se detuvo;
- lo que dijo en voz alta que muestra una duda, sin su nombre ni nada que lo
  reconozca;
- los errores del sistema, con la hora, para buscarlos en el registro del
  servidor;
- lo que el facilitador cambiaría.

**Nunca en el repositorio**: nombres, correos, celulares, fotos, videos, el
nombre de su negocio, su RUC ni su barrio. Eso, si hace falta guardarlo, va en
un archivo `*.local.md`, que el repositorio ignora, o en la carpeta privada
del equipo, y se borra al cerrar el ensayo. Con personas reales, se les dice
antes qué se anota y para qué, y pueden irse en cualquier momento.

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
