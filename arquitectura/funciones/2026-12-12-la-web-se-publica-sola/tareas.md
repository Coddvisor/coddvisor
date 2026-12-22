# La web se publica sola

Autor: DR
Fecha: 2026-12-12

Cada tarea empieza por la prueba que falla. T1 a T3 son la solicitud 1 (el camino,
apagado) y no esperan a nadie. T4 a T9 son la solicitud 2a (el servidor): esperan a
la 1 y a la solicitud 1 de «Entrar con Google» en `main`. T10 a T12 son la 2b (la
web en los flujos): esperan a la 2a y a «Entrar con Google» entera. (La 2 se partió
el 14-dic-2026.) T13 a T15 son la solicitud 3 (encender). T14 y T15
esperan además a app.coddvisor.com en el acceso de Google y a la revisión legal del
aviso.

El sistema tiene su propia base desde el 20-dic-2026
(`../../propuestas/bases-por-producto.md`). T4 a T6 no la esperan. T7 y T8 esperan a
que exista, con su entorno de GitHub y su flujo de migraciones (paso 11), y T9 a T15,
además, a que el sistema tenga su propio programa en Cloudflare (paso 10), que corrige
esas tareas antes de que empiecen. (Cambio del 22-dic-2026: antes esperaban a las
rondas R10 y R9 de Talento.)

## Solicitud 1: el camino, apagado

- [x] T1 El interruptor: la dirección de la función `gestion` y su región, dos variables opcionales del Worker. Sin las dos, todo responde como hoy; con una sola, el armado se detiene y dice cuál falta, nunca su valor. El armado se niega si la dirección es del proyecto del sitio o de la base vieja, o si la región no es la de São Paulo. Esos proyectos y esa región se leen de la configuración, no se escriben en el código. Cumple: RF-NEG-01, RNF-SEG-06.
  Hecho cuando: pasan «sin las dos variables, la raíz, `/pronto/`, `/api`, `/privacidad/` y la comunidad responden igual que hoy», «con una sola, el armado dice cuál falta», «la función del sitio o de la base vieja no se acepta» y «otra región no se acepta», y las pruebas de hoy de `sistema/aplicaciones/repartidor/pruebas/` pasan sin tocarlas. (hecha por DR, 2026-12-12)
- [x] T2 Publicar en dos pasos: toda versión del Worker, también la del modo «nuevo» de hoy, sale al 0 % de las visitas, se prueba en app.coddvisor.com con el encabezado de Cloudflare que pide esa versión, y pasa al 100 % o se retira. El Worker dice qué versión respondió, solo cuando el pedido trae ese encabezado, y la prueba exige esa versión. Si responde otra, el flujo publica directo y vuelve atrás solo si falla. Después del 100 % se comprueba otra vez, sin el encabezado, y si falla vuelve sola con `wrangler rollback`. Cumple: RNF-DIS-03.
  Hecho cuando: con Wrangler de ensayo pasan «una versión que falla con el 0 % no llega a nadie», «una que falla después del 100 % vuelve sola», «si responde otra versión que la pedida, no pasa al 100 % por el encabezado: publica directo y comprueba» y «el modo "nuevo" también pasa por el 0 %». Si Wrangler no deja subir una versión con un secreto nuevo sin publicarla, la guía del repartidor lo dice y ese modo sigue publicando directo, con su vuelta atrás. Lo que muestre la primera publicación en `main` lo anota la guía después de unir: es un seguimiento, no una condición de esta tarea. (hecha por DR, 2026-12-12)
- [x] T3 El Worker encendido: la web en la carpeta `/web/` de lo publicado, su `index.html` para toda página del panel que no es de otro, `/pronto` e `/inicio` a la entrada; y `/api` del panel a `gestion`, con la región, la IP, su propio secreto y el freno por IP de hoy. Si la función no responde, la web recibe un error con su clave de texto y una navegación vuelve a la entrada. Necesita: T1. Cumple: RF-NEG-01, RNF-POR-01, RNF-SEG-01, RNF-DIS-03.
  Hecho cuando: pasan «`/`, `/entrar` y una página cualquiera reciben la web», «`/pronto` y `/inicio` llevan a la entrada», «la comunidad no ve la web», «`/privacidad/` y la marca responden igual», «cada respuesta de la web lleva la política de seguridad», «lo que responde `/api` va con `private, no-store`», «lo que manda la persona no reemplaza la IP, la región ni el secreto», y «la función no responde» y «el freno corta», cada una con su clave de texto. (hecha por DR, 2026-12-12)

## Solicitud 2a: el servidor

- [ ] T4 La función `gestion`: el arranque del servidor del sistema en el motor de Supabase, sus llaves `GESTION_…` y pocas conexiones a la base por copia (`BASE_DE_DATOS_CONEXIONES`). El nombre de la función deja de estar fijo en `servir.ts`, y `talento` sigue igual. Necesita: T3. Cumple: RF-NEG-01, RNF-SEG-02.
  Hecho cuando: en la imagen del motor de Supabase pasa «entrar con el Google falso, del principio al fin», «sin una llave `GESTION_…` no arranca y dice cuál» y las pruebas de la función `talento` pasan sin tocarlas.
- [ ] T5 La puerta acepta el secreto que sigue, además del de hoy. Necesita: T4. Cumple: RNF-SEG-01, RNF-SEG-02.
  Hecho cuando: pasan «con el secreto de hoy o con el que sigue, abre», «con otro, 403» y, en la imagen del motor, «la función llamada directo responde 403, también con encabezados inventados».
- [ ] T6 `GET /api/salud/base`: dice si el servidor llega a la base, sin decir nada más, y guarda su respuesta unos segundos en la memoria. Necesita: T4. Cumple: RNF-DIS-03.
  Hecho cuando: pasan «con la base caída dice que no llega, sin ningún detalle», «cien pedidos seguidos hacen una sola consulta» y «la respuesta no dice la versión, la región ni la base».
- [ ] T7 «Desplegar la gestión»: espera a las migraciones de la base del ERP con `esperar-al-flujo.mjs`; un trabajo sin llaves instala, revisa y arma el paquete con su huella; el que publica compara la huella, usa solo Node y Wrangler en la versión exacta de su candado, publica y comprueba que la función arranca y que, llamada directo, responde 403 (T11 lo amplía). No pone una versión vieja encima de una nueva (`sigue-vigente.mjs`). Sin las llaves de su entorno, que llegan con el paso 11, no publica, termina en gris y lo dice, sin comentar ninguna solicitud. El armado de la función y el del Worker (T1) rechazan también el proyecto de Talento, leído de la configuración. Necesita: T4. Cumple: RF-NEG-01, RNF-SEG-02, RNF-SEG-06.
  Hecho cuando: pasan «ningún paso escribe una llave en el registro», «el trabajo que tiene las llaves no instala», «no publica fuera de `main` ni desde una solicitud», «se niega si el proyecto es el del sitio, el de la base vieja o el de Talento, o si la región no es la de São Paulo, leídos de la configuración», «un paquete con otra huella no se publica», «una versión más vieja que la que está en línea no se publica», «sin las llaves del entorno, termina en gris» y «una función que no arranca, o que responde sin el secreto, no pasa la comprobación».
- [ ] T8 Volver atrás en la función: si la comprobación falla, arma otra vez el commit de la última corrida en verde, con sus mismas dependencias, y lo publica. Necesita: T7. Cumple: RNF-DIS-03.
  Hecho cuando: pasan «una versión que falla la comprobación deja en línea la anterior», «sin una corrida en verde, no publica nada y lo dice» y «si ya salió una versión más nueva, no vuelve atrás encima de ella».
- [ ] T9 Cambiar el secreto: «Desplegar la gestión», a mano y con «nuevo», en el entorno del ERP, pone el valor nuevo como el que sigue en la función, después en el Worker, y al final lo deja como único. El paso que toca el Worker va en la fila `repartidor` y sube su versión en los dos pasos de T2. Necesita: T2, T5, T7. Cumple: RNF-SEG-01, RNF-SEG-02.
  Hecho cuando: pasan «en cada paso, el Worker y la función se entienden», «el Worker con el secreto nuevo pasa por el 0 % antes del 100 %» y «el valor nuevo no sale en el registro ni en un archivo del trabajo».

## Solicitud 2b: la web en los flujos

- [ ] T10 El flujo de la web: «Desplegar el repartidor» suma un trabajo sin llaves que arma `aplicaciones/web`, espera a «Desplegar la gestión» y publica en los dos pasos de T2. Sale solo si cambió la web, su servidor o el Worker, y si pasó la verificación. La fila `repartidor` es del trabajo que publica el Worker, no de todo el flujo: así, esperar a la gestión no frena a otra publicación. El Worker que sube el cambio de secreto (T9) se arma con la misma web. Si una pestaña abierta pide un archivo de la versión anterior, la web se recarga una vez. Las dos claves de error que pone el Worker entran al catálogo, con su frase de usted, y la web las muestra. Necesita: T2, T7. Cumple: RF-NEG-01, RNF-POR-01, RNF-SEG-02, RNF-DIS-03.
  Hecho cuando: pasan «el trabajo que publica no instala y compara la huella», «ningún paso escribe una llave en el registro», «no publica fuera de `main` ni desde una solicitud», «sin la verificación en verde, no publica», «sin cambios en la web ni en su servidor, no publica», «espera a la gestión antes de publicar», «con la gestión en gris, publica igual», «cambiar el secreto no deja en línea un Worker sin la web» y, en el navegador, «la web armada con el Worker anda con la política de seguridad, en Chrome y Edge», «las dos claves de error salen con su frase» y «una pestaña de ayer se recarga una vez y no pierde lo escrito».
- [ ] T11 La comprobación desde afuera, sin llaves, para los dos flujos: la entrada abre y sus archivos cargan, `/api/salud/base` llega a la base, la función llamada directo responde 403, lo que responde `/api` va con `private, no-store`, y `/privacidad/`, la comunidad y la marca responden como antes. Necesita: T6, T10. Cumple: RNF-SEG-01, RNF-DIS-03.
  Hecho cuando: contra un servidor de ensayo, cada falla da su propio mensaje en palabras, con qué hacer, y una respuesta de Cloudflare que pide probar que es una persona se reconoce como tal.
- [ ] T12 El aviso al equipo: si una publicación falla, un comentario en la solicitud que la causó dice qué pasó, qué quedó en línea y qué hacer. Necesita: T8, T11. Cumple: RNF-DIS-03.
  Hecho cuando: pasan «una versión del Worker que falla con el 0 % deja su comentario y no llega a nadie», «un Worker o una función que falla después de publicar vuelve solo y deja el suyo» y «la gestión en gris, sin llaves, no comenta».

## Solicitud 3: encender

- [ ] T13 Las guías y lo que cambia en «Desplegar el servicio»: encender en cinco pasos, cada uno con cómo saber que salió bien; apagar; cambiar el secreto; y volver atrás, en `sistema/herramientas/repartidor/LEEME.md` y `aplicaciones/web/LEEME.md`. La comprobación de «Desplegar el servicio» deja de esperar el 410 de `/api` cuando la web está encendida. Necesita: T12. Cumple: RF-NEG-01.
  Hecho cuando: pasan «apagada, `/api` del panel tiene que responder 410» y «encendida, no se espera el 410 y `/api` no llega a la función `servicio`», y cada paso de la guía dice cómo saber que salió bien.
- [ ] T14 La comprobación de verdad, encendida: con las dos variables puestas por un administrador en el entorno que diga el paso 10, en app.coddvisor.com. Necesita: T13. Cumple: RF-NEG-01, RNF-POR-01, RNF-SEG-01.
  Hecho cuando: pasan, contra app.coddvisor.com y sin llaves, «la entrada abre en Chrome y Edge», «la función llamada directo responde 403, también con encabezados inventados», «nada de `/api` se guarda en el camino» y «lo que manda la persona no reemplaza la IP, la región ni el secreto». Además, una persona del equipo entra a mano con un Google que no tiene acceso, lee «Ese correo todavía no tiene acceso a Coddvisor» y lo anota en la solicitud; que no quede ninguna cuenta lo prueba «Entrar con Google» (su T10).
- [ ] T15 Lo que deja de hacer falta: `/privacidad/` enlaza al aviso nuevo, como pide «Entrar con Google», y la guía de la página de espera dice que ya no es la raíz. Necesita: T14. Cumple: RF-NEG-01.
  Hecho cuando: pasan «`/privacidad/` enlaza al aviso nuevo y el nuevo al viejo» y, con el flujo de ensayo, «al unir un cambio de un texto de la entrada, se publica sin que nadie haga nada», y `npm run verificar` en `sistema/` y `pnpm verificar` en la raíz pasan.
