# Propuesta: al unir se publica todo, sin aprobaciones

Estado: **decidida el 2-dic-2026** por la fundadora («con hacer el merge ya debe
hacerse todo sin tener que realizar aprobaciones»). Falta el paso en GitHub que
hace un administrador («El paso en GitHub», abajo).

## En corto

- Unir una solicitud a `main` es la aprobación. Lo que corre después (las
  migraciones a la base real, el servicio, el repartidor y Talento) ya no espera
  a que alguien lo apruebe en GitHub: si sus pruebas pasan, publica solo.
- El entorno `base-real` sigue guardando los secretos, y solo `main` llega a
  ellos. Lo que cambia es que deja de pedir revisores.
- Si una unión trae migraciones y cambios del servicio, los dos flujos arrancan
  a la vez, en cualquier orden. Si el del servicio va primero, aplica él las
  migraciones que falten antes de publicar. Antes se detenía, y había que
  aprobarlos en orden.
- **Costo: S/ 0.**

## Por qué

- **La segunda aprobación no revisaba nada nuevo.** Quien aprobaba un despliegue
  veía el mismo cambio que ya se había revisado y unido. La revisión de verdad
  pasa antes de unir:
  - las 17 reglas de la base;
  - todas las pruebas;
  - el ensayo de las migraciones en una base igual a la de Supabase;
  - y la persona que revisa la solicitud con la lista de `06-antes-de-unir.md`.
- **Cada aprobación cuesta tiempo y abre la puerta a errores.** El 2-dic-2026,
  publicar lo unido ese día pidió cuatro aprobaciones y una corrida lanzada a
  mano. En el camino, una corrida se lanzó con «Solo mostrar qué se aplicaría»
  marcado y otra buena se canceló por error. Las migraciones llegaron a la base
  dos horas después de unir.
- **Para crecer.** Con más personas y más uniones por día, las aprobaciones
  crecen una por cada despliegue y alguien tiene que estar mirando GitHub para
  darlas. Lo que escala es revisar bien antes de unir y que lo demás corra solo.

## Lo que sigue protegiendo

- **Solo `main` llega a los secretos.** El entorno deja pasar solo a `main`, y
  ninguna solicitud de revisión los ve.
- **A `main` solo llega lo que pasa la revisión obligatoria y une un
  administrador.** Las sesiones de Claude no unen ni lanzan flujos: la pared
  (`.claude/`) se los niega.
- **Las migraciones solo agregan, van selladas y se ensayan antes de unir**, en
  una base igual a la de Supabase. Su flujo las vuelve a ensayar antes de
  aplicarlas, salvo cuando el servicio corre primero y las aplica él. Si una
  falla en la base real, su transacción se deshace entera.
- **Una corrida a la vez sobre la base real.** Las migraciones, el servicio y
  las ceremonias comparten la fila: nunca migran dos a la vez.
- **Las pantallas no salen antes que la función que llaman.** Si un mismo cambio
  toca la función y las pantallas, el repartidor espera a que termine
  «Desplegar el servicio» de esa misma versión. Si el servicio falla, el
  repartidor no publica y termina en rojo
  (`sistema/herramientas/desplegar/esperar-al-flujo.mjs`). Antes lo resolvía
  quien aprobaba, en orden.

## Talento, desde el 17-dic-2026

La web real de Talento (`desplegar-talento-real.yml`) quedó a mano hasta su
primera publicación, que esperaba a que su base estuviera lista (decisión 17 de
la ronda R9). Esa primera publicación se hizo el 16-dic-2026. Desde el 17-dic
publica al unir, como el servicio y el repartidor:

- Arranca si el cambio toca la web, las funciones, los módulos, los paquetes o
  el Worker (sus rutas de «push»). Una guía sola no publica.
- Primero espera a «Cimientos del monorepo» de su misma versión
  (`esperar-al-flujo.mjs --en-verde`) y publica solo si terminó en verde. Cuenta
  solo la corrida que dejó la unión a `main`, no la de una solicitud con el
  mismo commit. Si falló, se canceló o no terminó, no publica, termina en rojo
  y dice qué hacer. Por eso publicar tarda unos 15 minutos más que antes, lo que
  tardan los cimientos en `main`: de 5 a 9 minutos un día tranquilo, unos 20
  con muchas uniones (el 21 y el 22-dic) y hasta 84 en una racha. Espera una
  sola corrida a la vez: la más nueva cancela la espera de la anterior, que
  queda en gris, para no ocupar máquinas ni gastar el cupo de pedidos del token,
  que es de todo el repositorio. Para volver a publicar se lanza una corrida
  nueva: volver a correr una vieja cancelaría la espera de la más nueva.
  (Cambio del 22-dic-2026: ese día publicó #598 y #608 con `main` en rojo,
  porque solo esperaba a las migraciones.)
- Después espera a toda corrida de «Migraciones de Talento» en `main` que no
  haya terminado, sea de su versión o de otra (`esperar-al-flujo.mjs --todas`),
  para que la función no salga antes que sus tablas. Si la última migración
  falló o se canceló, no publica. La espera va fuera de la fila «talento-real»,
  que comparte con las migraciones: si hiciera fila, se trabaría con ellas.
- No pisa un cambio más nuevo (`sigue-vigente.mjs`): si llegó otro, se cancela
  en gris.
- Su entorno, «talento», no pide revisores: no hace falta ningún paso en
  GitHub.
- El secreto que comparten la función y el Worker es el del entorno
  (`TALENTO_REPARTIDOR_SECRETO`) y no cambia al publicar, así que una
  publicación que falla a medias no cierra /api, salvo en el estreno o el día
  que se cambie. (Cambio del 22-dic-2026:
  antes nacía uno nuevo en cada publicación y ese día /api quedó en 403 por
  21 minutos.)

## Lo que se pierde

- **La última oportunidad de frenar después de unir.** Si un cambio no debe
  salir todavía, no se une. Si ya se unió y salió mal, se corrige con otro
  cambio.
- **Las ceremonias que se lanzan a mano** («Llave del portero», «Contraseña de
  la entrada») corren apenas se lanzan: lanzarlas es la decisión.

Esto reemplaza lo que decía `desarrollo-aumentado.md` (decisión de las dos
paredes) sobre los revisores del entorno `base-real`. Lo demás de esa decisión
sigue igual.

## Lo que queda sin cubrir

- **Cuando un cambio más nuevo reemplaza al servicio.** Si la corrida del
  servicio queda en gris porque llegó otro cambio, el repartidor de la versión
  anterior sigue sin esperar a la corrida nueva. Por unos minutos, sus pantallas
  pueden salir antes que la función. Pasa solo con dos uniones seguidas que
  tocan la función.
- **Una migración que tiene que llegar en un momento preciso** (por ejemplo, la
  que abre la comunidad) llega cuando se une. El momento se elige al unir.
- **Solo Talento espera a que su versión esté en verde.** Las migraciones, el
  servicio y el repartidor todavía corren al unir sin mirar si `main` quedó en
  verde (22-dic-2026).
- **Las máquinas de GitHub son pocas.** La organización tiene 20 a la vez, y
  cada corrida de los cimientos usa 9. Con muchas uniones seguidas, todo hace
  fila: el 21-dic, con veinte uniones en ocho minutos, los cimientos tardaron
  hasta 84 minutos, cerca del límite de 90 de la espera de Talento. Si se pasa,
  Talento no publica y lo dice.
- **En una racha de uniones, Talento no sale.** Cada unión que lo toca cancela
  la espera de la anterior. El 29-dic-2026 se cancelaron 12 publicaciones
  seguidas en una tarde. La salida, aprobada el 30-dic-2026 y sin
  construir todavía, está en `../talento/propuestas/talento-publicar-en-una-racha.md`.

## El paso en GitHub

Lo hace un administrador, una sola vez, después de unir esta solicitud:

1. En `Coddvisor/coddvisor`, entre a **Settings**, luego a **Environments** y
   abra **base-real**.
2. En **Required reviewers**, desmarque la casilla y pulse **Save protection
   rules**.
3. No toque **Deployment branches and tags**: tiene que seguir en `main`.

Mientras no se haga, los flujos siguen esperando una aprobación, como hasta hoy.

## Cuándo revisar esta decisión

- Si un despliegue rompe lo publicado con algo que una persona habría visto al
  aprobar.
- Cuando haya clientes que pagan. La salida no es volver a la aprobación a mano:
  es un entorno de prueba que reciba cada cambio antes que la base real, o
  publicar primero para una parte de los clientes.
