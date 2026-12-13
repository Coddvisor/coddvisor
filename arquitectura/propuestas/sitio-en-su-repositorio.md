# Propuesta: el sitio en su propio repositorio

Estado: **decidida el 2-dic-2026** («separemos la página ahora»). Ese mismo día
`www.coddvisor.com` pasó al proyecto nuevo de Cloudflare Pages. Faltan unir esta
solicitud y, una semana después, borrar el proyecto viejo («La mudanza, en
orden»).

## En corto

- El sitio público (www.coddvisor.com) sale de la carpeta `web/` de este
  repositorio y pasa a **`Coddvisor/web`**, público, con toda su historia (261
  cambios).
- **Por qué:** el sitio y el sistema casi no comparten nada, así que separarlos
  cuesta poco.
  - El sitio tiene su propia base (otro proyecto de Supabase) y no usa las
    cuentas ni los negocios del sistema.
  - Se arma con otra herramienta (Astro) y se publica por otro camino.
  - Lo que tienen en común cabe en seis pruebas («Los acuerdos»).

  Además, lo cambian otras personas, a otro ritmo: guías y artículos varias
  veces por semana.
  - Juntos, cada cambio del sitio corría todas las pruebas del sistema, y cada
    rama del sistema armaba una vista previa del sitio.
  - Separados, quien escribe guías no necesita una cuenta en el repositorio del
    sistema.

  Está pensado para un equipo que va a crecer mucho, no para el de hoy.
- **Lo que no alcanza como razón:** que GitHub dé los permisos por repositorio.
  Con dueños por carpeta (`CODEOWNERS`) y una aprobación obligatoria en `main`,
  un mismo repositorio también deja que cada equipo apruebe solo lo suyo. Por eso
  esta decisión no manda separar cada parte nueva: eso lo decide «Cuándo separar
  un repositorio».
- **Lo que se pierde:** un cambio que toca los dos ya no entra de una sola vez.
  Se cubre con acuerdos probados a los dos lados («Los acuerdos»).
- **Costo: S/ 0.** Los repositorios públicos de GitHub y Cloudflare Pages son
  gratis.

## Qué se comparte y quién manda

| Pieza | Dónde manda | Quién la lee |
|-------|-------------|--------------|
| Las letras | `marca/fuentes/` (aquí) | El sistema (`sistema/diseno/fuentes/`) y el sitio (`public/fuentes/`), con copias fieles; Talento las lee directo |
| Los colores | `marca/colores.css` (aquí) | El sistema y Talento lo leen directo; el sitio lleva una copia |
| Los tiempos y la curva de movimiento | `sistema/diseno/medidas.css` (aquí) | El sistema los lee directo; el sitio lleva una copia, y un acuerdo la compara (cambio del 13-dic-2026) |
| La firma de quien pregunta, los temas, las guías y el responsable ante la ley | `Coddvisor/web` (`servidor/firma.js`, `src/datos/temas.ts`, `src/articulos/`, `src/datos/herramientas.ts`, `servidor/titular.js`) | La comunidad y el aviso de privacidad del sistema |
| Las migraciones de la base del sitio | `Coddvisor/web` (`supabase/migraciones/`) | Las copias de respaldo del sistema |

## Los acuerdos

- Las pruebas del sistema que leen el sitio están en una lista:
  `sistema/herramientas/acuerdos-con-el-sitio.mjs`. Leen la copia del sitio por
  un solo camino, `sistema/herramientas/sitio.mjs` (la carpeta `web/` en la raíz,
  que git ignora, o la variable `CODDVISOR_SITIO`). Sin la copia fallan diciendo
  qué hacer: nunca pasan en verde sin haber mirado.
- **Aquí**, la revisión obligatoria «Reglas de la base, valores fijos y pruebas»
  baja el `main` de `Coddvisor/web` en `web/` y corre todas las pruebas, también
  las de los acuerdos.
- **Allá**, la revisión «Acuerdos con el sistema» baja el `main` de aquí y corre
  `npm run verificar:acuerdos-con-el-sitio` contra el cambio del sitio.
- Una prueba exige que la lista esté completa: toda prueba que llega a
  `sitio.mjs`, aunque sea por otro archivo, tiene que estar en ella.
- Un cambio que toca un acuerdo se hace en dos solicitudes: primero se une el
  lado que acepta la forma vieja y la nueva, después el otro.

## Lo que cambia para quien trabaja aquí

- Una vez, dentro de `sistema/`: `npm run traer-sitio`. Con eso, `npm run
  verificar` corre igual que antes.
- Las letras se cambian en `marca/fuentes/` y se copian a las otras dos partes.
- La revisión «Sitio: pruebas y armado» ya no corre aquí: corre en
  `Coddvisor/web`.

## Lo que queda sin cubrir

- **El ensayo de la copia de respaldo del sitio** ya no corre cuando cambia una
  migración del sitio: corre en las solicitudes de aquí que tocan las copias, y
  baja las migraciones del `main` del sitio. Las copias están apagadas. Antes de
  encenderlas, sumar ese ensayo a la revisión del sitio.
- **Los colores del sitio ya eran distintos** de `marca/colores.css` antes de
  separarlo: a su copia le faltan `--blanco` y los dos colores del código QR.
  Ninguna prueba los compara. Se deja como estaba; conviene compararlos cuando
  el sitio copie el archivo nuevo.
- **El sitio publicado no tiene sus dos secretos**, `RESEND_API_KEY` ni
  `SITIO_SELLO`, y el proyecto viejo tampoco los tenía. Los pedidos, las
  preguntas y las hojas del libro de reclamaciones se guardan y se ven en
  `/equipo/`, pero el equipo no recibe el aviso por correo y quien deja una hoja
  no recibe su copia. Se ponen en `coddvisor-web`, como dice el `LEEME.md` del
  sitio (pasos 5 y «Libro de reclamaciones»).
- **Los documentos de arquitectura que nombran `web/`** quedan como están:
  cuentan lo que pasó.

## La mudanza, en orden

1. Crear `Coddvisor/web` con la historia del sitio. **Hecho el 2-dic-2026**, con
   su solicitud Coddvisor/web#1 (revisión, reglas y guía).
2. Unir Coddvisor/web#1. **Hecho el 2-dic-2026.**
3. Crear el proyecto `coddvisor-web` de Cloudflare Pages desde `Coddvisor/web`
   y probarlo en `coddvisor-web.pages.dev` (`LEEME.md` del sitio, paso 2b).
   **Hecho el 2-dic-2026**, igual que el viejo: sin variables ni vinculaciones,
   y con la fecha de compatibilidad 2026-11-17, que equivale al 2026-11-18 del
   viejo (Cloudflare no cambió nada entre esos dos días).
4. Apagar los despliegues del proyecto viejo `coddvisor` y pasar
   `www.coddvisor.com` al nuevo. Todo se hace en Cloudflare, que lleva el DNS de
   `coddvisor.com` desde antes del 2-dic-2026 (GoDaddy solo lo registra): el
   dominio en el proyecto y el registro `www`, `CNAME` a
   `coddvisor-web.pages.dev`. Sin tocar los registros del correo. **Hecho el
   2-dic-2026**: las 42 páginas, las tres funciones y `/equipo/` responden desde
   el proyecto nuevo; `coddvisor.com` sigue llevando a `www` y el correo sigue
   en Zoho.
5. Unir la solicitud de aquí que quita `web/`.
6. Una semana después (desde el 9-dic-2026), si todo anda, borrar el proyecto
   viejo de Pages.

Mientras dura, no se unen cambios del sitio.

## Cuándo separar un repositorio

Sirve para la próxima parte que se quiera separar, no solo para el sitio.

- **Se separa** cuando las dos partes casi no comparten datos ni piezas, y las
  trabajan personas distintas a distinto ritmo. Es el caso del sitio.
- **Se mantiene junto** cuando comparten datos y piezas que cambian a la vez.
  Por ejemplo, un módulo nuevo que usa las mismas cuentas y negocios del
  sistema. Partirlo haría que casi cada cambio pase por dos repositorios.
- **La base de datos y la publicación se deciden aparte del repositorio.** Se
  separan cuando el riesgo, la carga o quien las opera son distintos, aunque el
  código siga junto. Un mismo proyecto de Supabase da acceso a toda su base, y
  una llave para publicar Workers de Cloudflare vale para toda la cuenta: quien
  opera una parte con esas llaves puede tocar las demás.

## Cuándo revisar esta decisión

Si los acuerdos crecen o cambian cada semana, es señal de que una pieza está en
el lado equivocado. La salida es mover esa pieza a un solo dueño, no volver a
juntar los repositorios.
