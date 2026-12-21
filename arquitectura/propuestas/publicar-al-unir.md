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
- Espera a toda corrida de «Migraciones de Talento» en `main` que no haya
  terminado, sea de su versión o de otra (`esperar-al-flujo.mjs --todas`), para
  que la función no salga antes que sus tablas. Si la última migración falló o
  se canceló, no publica. La espera va fuera de la fila «talento-real», que
  comparte con las migraciones: si hiciera fila, se trabaría con ellas.
- No pisa un cambio más nuevo (`sigue-vigente.mjs`): si llegó otro, se cancela
  en gris.
- Su entorno, «talento», no pide revisores: no hace falta ningún paso en
  GitHub.
- Cada publicación cambia el secreto que comparten la función y el Worker, así
  que /api responde 403 desde que se guarda hasta que sale el Worker: unos
  minutos, porque en medio se arman las funciones. Con publicaciones más
  seguidas, eso pasa más veces.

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
