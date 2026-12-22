# La web se publica sola

Autor: DR
Fecha: 2026-12-12
Cumple: RF-NEG-01, RNF-POR-01, RNF-SEG-01, RNF-SEG-02, RNF-SEG-06, RNF-PRI-04, RNF-DIS-03
Aprobó: DR, 2026-12-12

## Para qué

«Entrar con Google» (`../2026-12-12-entrar-con-google/especificacion.md`)
construye la entrada del sistema nuevo y la prueba con negocios de ensayo. Nadie
la puede usar todavía: app.coddvisor.com sigue mostrando una página de espera
desde que se retiró la entrada vieja
(`../../propuestas/retirar-la-entrada-vieja.md`).

Esta función la lleva a app.coddvisor.com y deja armado el camino: lo que se une
a `main` sale publicado sin que nadie lo suba a mano. Lo usan después «La web
arranca», «Gastos y compras» y cada pantalla nueva.

Va aparte por dos motivos. Espera a la base real del sistema, que tiene la suya
propia (`../../propuestas/bases-por-producto.md`, paso 11), y la entrada no tiene que esperarla para construirse. Y la construye
otra sesión: esta página dice todo lo que esa sesión necesita saber.

Las preguntas de la brújula (20.1) que pesan aquí:

- **¿A qué ventaja suma?** A ninguna por sí sola: es un cimiento.
- **¿Cuánto cuesta en el plan Básico?** No suma nada por negocio. Usa el mismo
  servicio de páginas y la base del sistema, que se contrata aparte, con la aprobación
  de un administrador. Esta función no contrata nada.
- **¿Qué mide?** Si cada publicación salió bien y si la web responde. Nada de las
  personas.
- **¿Qué ve otro negocio?** Nada.

## Quién lo usa

- **Quien construye una pantalla:** la ve publicada cuando se une su solicitud.
- **Quien administra el repositorio:** enciende la web nueva el día que todo está
  listo, y la vuelve atrás si hace falta.
- **La dueña:** no nota nada. Su web no se cae porque el equipo publique.

## Lo que hace

1. **Se publica sola.** Lo que se une a `main` llega a app.coddvisor.com sin que
   nadie lo suba a mano. Sale solo si cambió algo de la web o de su servidor, y
   solo si pasó la verificación.
2. **Primero apagada.** Se une y se prueba sin cambiar lo que ve el público: la
   página de espera sigue. Se enciende con un paso de un administrador, y se
   apaga igual, sin escribir programa.
3. **Si una publicación falla, nadie se queda sin web.** Sigue en línea la versión
   anterior. Si la nueva llegó a salir y no responde bien, vuelve sola a la
   anterior. El equipo lo lee en la solicitud que la causó, en palabras.
4. **El servidor sale antes que las pantallas.** Una pantalla nueva nunca queda
   en línea pidiendo algo que su servidor todavía no sabe hacer.
5. **Comprueba lo publicado, sin ninguna llave.** Después de cada publicación
   mira, desde afuera, que:
   - la entrada abre y su servidor responde, con la base detrás;
   - el servidor no responde a quien lo llama directo, sin pasar por
     app.coddvisor.com;
   - lo que es de un negocio no queda guardado en ningún intermediario;
   - la comunidad y el aviso de privacidad viejo siguen igual.
6. **El día que se enciende.**
   - app.coddvisor.com abre la entrada nueva, y la página de espera lleva a ella.
   - El aviso de privacidad de la entrada vieja sigue publicado en su dirección
     hasta febrero de 2027: todavía hay cuentas viejas que se están olvidando. El
     del sistema nuevo tiene otra dirección, y cada uno enlaza al otro.
   - comunidad.coddvisor.com no cambia.
   - Nadie entra todavía: para eso hace falta «Dar acceso por invitación».
7. **Las llaves no pasan por el repositorio ni por una sesión de inteligencia
   artificial.** Las pone un administrador donde van. Si falta una, la
   publicación se detiene y dice cuál falta, nunca su valor.

## Lo que cumple

- **RF-NEG-01:** la entrada se puede usar en su dirección de verdad.
- **RNF-POR-01:** la web abre en Chrome y Edge desde la computadora del local.
- **RNF-SEG-01:** el servidor solo atiende lo que llega por app.coddvisor.com, y
  nada de un negocio queda guardado en el camino.
- **RNF-SEG-02:** ninguna llave en el repositorio ni en el registro, y solo
  publica lo que está en `main`.
- **RNF-SEG-06 y RNF-PRI-04:** la base del sistema no es la del sitio ni la de
  Talento, y vive en São Paulo. RNF-PRI-04 se acredita con su constancia, no con una prueba: aquí
  solo se asegura que la publicación se niegue a otra región.
- **RNF-DIS-03:** dice qué pasa si falla el servicio de páginas, el servidor o la
  base.

## Fuera de alcance

- **Las pantallas y el servidor de la entrada:** «Entrar con Google».
- **Crear la base real y llevarle los cambios:** el paso 11 de
  `../../propuestas/bases-por-producto.md`. Aquí se usa.
- **Darle al sistema su propio programa en Cloudflare:** el paso 10 de esa propuesta.
- **Publicar Talento:** tiene su propio camino, sus propias llaves y su propia base
  (`../../talento/rondas/r9-entorno-de-prueba/`).
- **Una dirección de prueba para cada solicitud:** su propia función, si hace
  falta.
- **La app del teléfono.**
- **Que ningún asistente pueda cambiar la base real (RNF-SEG-05):** la llave de
  solo lectura del conector la pone la ronda R9, en su paso A6, para la base de
  Talento, y el paso 11 de `../../propuestas/bases-por-producto.md`, para la del
  sistema.

## Terminado cuando

Apagada, al unirse:

- app.coddvisor.com, la comunidad y los dos avisos de privacidad responden igual
  que el día anterior.
- En una prueba, una publicación que falla deja en línea la versión anterior, y
  la solicitud lo dice.

Encendida:

- app.coddvisor.com muestra la entrada nueva, y un Google sin acceso lee «Ese
  correo todavía no tiene acceso a Coddvisor», sin que quede ninguna cuenta.
- Una solicitud que cambia un texto de la entrada se ve publicada sin que nadie
  haga nada después de unirla.
- El servidor rechaza a quien lo llama directo.
- Cada código de «Cumple» tiene su prueba, que corrió y pasó, salvo RNF-PRI-04,
  que se acredita con su constancia.

Antes de encenderla hacen falta cinco cosas. Las da un administrador, o dependen
de otra ronda:

1. La base real del sistema nuevo, `coddvisor-gestion` (paso 11 de
   `../../propuestas/bases-por-producto.md`), y su propio programa en Cloudflare (paso
   10).
2. Sus llaves, puestas donde van.
3. La dirección app.coddvisor.com agregada al acceso de Google.
4. La revisión legal del aviso de privacidad nuevo.
5. «Entrar con Google» unida a `main`.

## Dudas

Ninguna.

## Aclaraciones

- ¿Por qué no va con «Entrar con Google»? Porque espera a la base real y la
  entrada no, y porque la construye otra sesión. DR, 2026-12-12.
- ¿Por qué sale RNF-SEG-05, y RNF-PRI-04 no tiene prueba? El único caso de
  RNF-SEG-05 es la llave de solo lectura del conector, que pone R9. RNF-PRI-04 se
  acredita con una constancia, y una prueba que lo nombre hace fallar el informe
  por ola. Lo escribió la sesión, 2026-12-12, por la revisión de las reglas del
  proyecto.
- ¿El servidor espera a la web de «Entrar con Google»? No. La solicitud 2 se parte
  en 2a (la función `gestion`, sus rutas, su publicación y el cambio del secreto, T4
  a T9), que solo necesita la solicitud 1 de «Entrar con Google», ya en `main`, y 2b
  (el flujo de la web, la comprobación desde afuera y el aviso al equipo, T10 a T12),
  que sigue esperando la web. Lo que hace la función no cambia; cambian el plan y las
  tareas. DR, 2026-12-14 (al implementar, en modo cambio).
- ¿Dónde se publica el sistema, ahora que tiene su propia base
  (`../../propuestas/bases-por-producto.md`)? En su propio proyecto de Supabase, con
  sus propias llaves y su propio entorno de GitHub, y en su propio programa de
  Cloudflare, para que un error de Talento o de la comunidad no lo tumbe. Antes iba con
  las llaves de Talento y en el programa de la comunidad. Lo que la función hace no
  cambia; cambian a qué espera y con qué se publica. FA, 2026-12-22 (modo cambio; se le
  avisa a DR, que lo escribió).
