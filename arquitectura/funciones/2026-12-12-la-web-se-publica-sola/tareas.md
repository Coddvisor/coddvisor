# La web se publica sola

Autor: DR
Fecha: 2026-12-12

Cada tarea empieza por la prueba que falla. T1 a T3 son la solicitud 1 (el camino,
apagado) y no esperan a nadie. T4 a T12 son la solicitud 2 (el servidor y los
flujos): esperan a la 1 y a «Entrar con Google» en `main`, su solicitud 1 para el
servidor y la 2 para la web. T13 a T15 son la solicitud 3 (encender). T14 y T15
esperan además a lo que dice el plan: R10, los pasos A1 y A2 de R9, sus tareas T33 a
T35 y T41, app.coddvisor.com en el acceso de Google y la revisión legal del aviso.
R9 T36 a T38 tocan los mismos archivos del Worker: quien llegue segundo trae `main`
antes de empezar.

## Solicitud 1: el camino, apagado

- [ ] T1 El interruptor: la dirección de la función `gestion` y su región, dos variables opcionales del Worker. Sin las dos, todo responde como hoy; con una sola, el armado se detiene y dice cuál falta, nunca su valor. El armado se niega si la dirección es del proyecto del sitio o de la base vieja, o si la región no es la de São Paulo. Cumple: RF-NEG-01, RNF-SEG-06, RNF-PRI-04.
  Hecho cuando: pasan «sin las dos variables, la raíz, `/pronto/`, `/api`, `/privacidad/` y la comunidad responden igual que hoy», «con una sola, el armado dice cuál falta», «la función del sitio o de la base vieja no se acepta» y «otra región no se acepta», y las pruebas de hoy de `sistema/aplicaciones/repartidor/pruebas/` pasan sin tocarlas.
- [ ] T2 Publicar en dos pasos: el Worker de hoy, apagado, sale al 0 % de las visitas, se prueba en app.coddvisor.com con el encabezado de Cloudflare que pide esa versión, y pasa al 100 % o se retira. Después del 100 % se comprueba otra vez, sin el encabezado, y si falla vuelve sola con `wrangler rollback`. Cumple: RNF-DIS-03.
  Hecho cuando: con Wrangler de ensayo pasan «una versión que falla con el 0 % no llega a nadie» y «una que falla después del 100 % vuelve sola»; y la guía del repartidor anota, de la primera publicación en `main`, si el encabezado sirvió en el dominio propio y en los archivos fijos y si el reloj de la comunidad siguió. Si algo no anduvo, el flujo publica directo y vuelve atrás solo, y la guía lo dice.
- [ ] T3 El Worker encendido: la web en la carpeta `/web/` de lo publicado, su `index.html` para toda página del panel que no es de otro, `/pronto` e `/inicio` a la entrada; y `/api` del panel a `gestion`, con la región, la IP, su propio secreto y el freno por IP de hoy. Si la función no responde, la web recibe un error con su clave de texto y una navegación vuelve a la entrada. Necesita: T1. Cumple: RF-NEG-01, RNF-POR-01, RNF-SEG-01, RNF-DIS-03.
  Hecho cuando: pasan «`/`, `/entrar` y una página cualquiera reciben la web», «`/pronto` lleva a la entrada», «la comunidad no ve la web», «`/privacidad/` y la marca responden igual», «lo que responde `/api` va con `private, no-store`», «lo que manda la persona no reemplaza la IP, la región ni el secreto», «la web anda con la política de seguridad puesta», y «la función no responde» y «el freno corta», cada una con su clave de texto.

## Solicitud 2: el servidor y los flujos

- [ ] T4 La función `gestion`: el arranque del servidor del sistema en el motor de Supabase, sus llaves `GESTION_…` y pocas conexiones a la base por copia (`BASE_DE_DATOS_CONEXIONES`). El nombre de la función deja de estar fijo en `servir.ts`, y `talento` sigue igual. Necesita: T3. Cumple: RF-NEG-01, RNF-SEG-02.
  Hecho cuando: en la imagen del motor de Supabase pasa «entrar con el Google falso, del principio al fin», «sin una llave `GESTION_…` no arranca y dice cuál» y las pruebas de la función `talento` pasan sin tocarlas.
- [ ] T5 La puerta acepta el secreto que sigue, además del de hoy. Necesita: T4. Cumple: RNF-SEG-01, RNF-SEG-02.
  Hecho cuando: pasan «con el secreto de hoy o con el que sigue, abre», «con otro, 403» y, en la imagen del motor, «la función llamada directo responde 403, también con encabezados inventados».
- [ ] T6 `GET /api/salud/base`: dice si el servidor llega a la base, sin decir nada más, y guarda su respuesta unos segundos en la memoria. Necesita: T4. Cumple: RNF-DIS-03.
  Hecho cuando: pasan «con la base caída dice que no llega, sin ningún detalle», «cien pedidos seguidos hacen una sola consulta» y «la respuesta no dice la versión, la región ni la base».
- [ ] T7 «Desplegar la gestión»: espera a las migraciones con `esperar-al-flujo.mjs`; un trabajo sin llaves instala, revisa y arma el paquete con su huella; el que publica compara la huella, usa solo Node y Wrangler en la versión exacta de su candado, publica y comprueba. Necesita: T4. Cumple: RF-NEG-01, RNF-SEG-02, RNF-SEG-05, RNF-SEG-06, RNF-PRI-04.
  Hecho cuando: pasan «ningún paso escribe una llave en el registro», «el trabajo que tiene las llaves no instala», «no publica fuera de `main` ni desde una solicitud», «se niega si el proyecto es el del sitio o el de la base vieja, o si la región no es la de São Paulo» y «un paquete con otra huella no se publica».
- [ ] T8 Volver atrás en la función: si la comprobación falla, arma otra vez el commit de la última corrida en verde, con sus mismas dependencias, y lo publica. Necesita: T7. Cumple: RNF-DIS-03.
  Hecho cuando: pasan «una versión que falla la comprobación deja en línea la anterior» y «sin una corrida en verde, no publica nada y lo dice».
- [ ] T9 Cambiar el secreto: «Desplegar la gestión», a mano y con «nuevo», en el entorno `talento`, pone el valor nuevo como el que sigue en la función, después en el Worker, y al final lo deja como único. Necesita: T5, T7. Cumple: RNF-SEG-01, RNF-SEG-02.
  Hecho cuando: pasan «en cada paso, el Worker y la función se entienden» y «el valor nuevo no sale en el registro ni en un archivo del trabajo».
- [ ] T10 El flujo de la web: «Desplegar el repartidor» suma un trabajo sin llaves que arma `aplicaciones/web`, espera a «Desplegar la gestión» y publica en los dos pasos de T2. Sale solo si cambió la web, su servidor o el Worker, y si pasó la verificación. Todo lo que toca el Worker va en la fila `repartidor`. Si una pestaña abierta pide un archivo de la versión anterior, la web se recarga una vez. Necesita: T2, T7. Cumple: RF-NEG-01, RNF-POR-01, RNF-SEG-02.
  Hecho cuando: pasan «el trabajo que publica no instala y compara la huella», «sin cambios en la web ni en su servidor, no publica», «espera a la gestión antes de publicar» y, en el navegador, «una pestaña de ayer se recarga una vez y no pierde lo escrito».
- [ ] T11 La comprobación desde afuera, sin llaves, para los dos flujos: la entrada abre y sus archivos cargan, `/api/salud/base` llega a la base, la función llamada directo responde 403, lo que responde `/api` va con `private, no-store`, y `/privacidad/`, la comunidad y la marca responden como antes. Necesita: T6, T10. Cumple: RNF-SEG-01, RNF-DIS-03.
  Hecho cuando: contra un servidor de ensayo, cada falla da su propio mensaje en palabras, con qué hacer, y una respuesta de Cloudflare que pide probar que es una persona se reconoce como tal.
- [ ] T12 El aviso al equipo: si una publicación falla, un comentario en la solicitud que la causó dice qué pasó, qué quedó en línea y qué hacer. Necesita: T8, T11. Cumple: RNF-DIS-03.
  Hecho cuando: pasan «una versión que falla con el 0 % deja su comentario y no llega a nadie» y «una que falla después vuelve sola y deja el suyo», en los dos flujos.

## Solicitud 3: encender

- [ ] T13 Las guías y lo que cambia en «Desplegar el servicio»: encender en cinco pasos, cada uno con cómo saber que salió bien; apagar; cambiar el secreto; y volver atrás, en `sistema/herramientas/repartidor/LEEME.md` y `aplicaciones/web/LEEME.md`. La comprobación de «Desplegar el servicio» deja de esperar el 410 de `/api` cuando la web está encendida. Necesita: T12. Cumple: RNF-SEG-06, RNF-DIS-03.
  Hecho cuando: pasan «apagada, `/api` del panel tiene que responder 410» y «encendida, no se espera el 410 y `/api` no llega a la función `servicio`», y cada paso de la guía dice cómo saber que salió bien.
- [ ] T14 La comprobación de verdad, encendida: con las dos variables puestas por un administrador en `base-real`, en app.coddvisor.com. Necesita: T13. Cumple: RF-NEG-01, RNF-POR-01, RNF-SEG-01.
  Hecho cuando: pasan, contra app.coddvisor.com, en Chrome y Edge, «un Google sin acceso lee "Ese correo todavía no tiene acceso a Coddvisor" y no queda ninguna cuenta», «la función llamada directo responde 403, también con encabezados inventados» y «nada de `/api` se guarda en el camino»; su resultado queda en la solicitud.
- [ ] T15 Lo que deja de hacer falta: `/privacidad/` enlaza al aviso nuevo, como pide «Entrar con Google», y la guía de la página de espera dice que ya no es la raíz. Necesita: T14. Cumple: RF-NEG-01, RNF-DIS-03.
  Hecho cuando: pasan «`/privacidad/` enlaza al aviso nuevo y el nuevo al viejo» y «una solicitud que cambia un texto de la entrada se ve publicada sin que nadie haga nada después de unirla», y `npm run verificar` en `sistema/` y `pnpm verificar` en la raíz pasan.
