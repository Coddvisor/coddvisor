# R11 La puerta del negocio solo abre lo suyo: el plan

Autor: FE
Fecha: 2026-12-09
Aprobó: FE, 2026-12-09

Cada dato dice cómo se sabe: **[código]**, leído en `main` (272e256, con la
solicitud 2 de R10 ya unida); **[medido]**, en PostgreSQL 17.12; **[proveedor]**,
lo que hace PostgreSQL o un servicio según su documentación;
**[estimado]**, una cuenta propia.

(Cambio del 20-dic-2026) Son cuatro las aperturas sin negocio, no tres: R13 sumó la cuarta, `empleo.cifras_de_talento`, las cifras del equipo de Coddvisor (RF-TAL-24), que solo devuelve sumas y nunca una fila. Donde este documento dice «tres», era lo cierto cuando se escribió. La lista vigente es `APERTURAS_SIN_NEGOCIO` de `paquetes/base/verificador.ts`.

## Lo que se sabe antes de construir

1. **13 funciones abren la puerta firmada** [código]. 10 lo hacen con un
   negocio firmado: las 9 del negocio y `resolver_revision`, que firma el
   negocio del caso (`foto/empleo.sql:3162`) antes de abrir (`:3172`). 3 abren
   sin negocio: `retirar_postulacion` (abre en `:3332` y vuelve a firmar en
   `:3340`), `olvidar_persona_de` y `trabajo_anonimizar_vencidos`. Los dos
   últimos usan `vaciar_postulacion`, que vuelve a firmar en `:4041`.
2. **Las puertas del negocio tocan seis tablas de la persona** [código]:
   `postulacion`, `mensaje`, `entrevista`, `postulacion_evento`,
   `celular_visto` y, por `negocio_bloqueado`, `bloqueo`. Ninguna lee
   `perfil_postulante`, `silencio` ni `operacion_de_persona`. Sus ayudantes
   (`entrevista_vigente`, `dia_de_cada_postulacion`, `ultima_entrevista`,
   `trabar_postulacion_del_negocio`, `revisar_tope_de_mensajes`) no son
   definer: leen con el rol de la puerta, bajo las mismas políticas.
3. **La aplicación lee directo dos tablas de la persona**
   (`aplicaciones/servidor/src/ensayo.ts:266` y `:314`). `preparar_tabla` le
   da SELECT sobre las 9 [código]. PostgreSQL revisa los permisos de toda tabla
   que nombra una política que le aplica, aunque esa parte no corra: con una
   consulta a `control` en la política, la aplicación recibe 42501 en su
   propia lectura [medido].
4. **El aviso público no dice qué negocio lo publica**, a propósito.
   `empleo.aviso_publicado` no lo guarda, y el único lugar es
   `control.aviso_publicado_de`: clase control, no cambia nunca, y solo la
   leen las puertas de empleo (`foto/control.sql:62`) [código].
5. **R8 suma cuatro puertas del negocio** que abren con `abrir_puerta`
   (`../r8-cerrar-un-aviso/plan.md`, «Lo que se construye»). Las solicitudes
   5 y 6 de R10 reemplazan `retirar_postulacion`,
   `trabajo_anonimizar_vencidos`, `resolver_revision` y las 9 del negocio
   (sus T21, T23 y T24) [código].
6. **`paquetes/base/candado.ts:83` trata como destructivo** un `create policy`
   o un `alter policy` fuera de `preparar_tabla`: la migración lleva
   `-- contraer:`. El código de error CV098 está libre [código].
7. **Las 15 inserciones en las cuatro tablas hijas** (`mensaje`,
   `entrevista`, `postulacion_evento`, `celular_visto`) copian a mano la
   cuenta de la postulación: `v_postulacion.cuenta_id`,
   `v_entrevista.cuenta_id` o la cuenta firmada de la persona. Nada en la
   base ata esa cuenta a la de su postulación. `vaciar_postulacion` vacía la
   cuenta de la postulación (`foto/empleo.sql:4061`) antes que la de su
   historia (`:4064`) [código].

### Lo medido

En una base aparte con la décima parte del volumen de tres años: 180 000
avisos, 3,6 millones de postulaciones, 5,8 millones de mensajes y un aviso de
5 000 postulaciones. Cada negocio tiene ahí lo mismo que tendrá en tres años:
180 avisos y 3 600 postulaciones. Mediana de 7 corridas; los rangos juntan dos
o tres tandas [medido].

| Con la puerta de un negocio abierta | Hoy | Negocio en la fila | Consultar el dueño del aviso | Una función por fila |
|---|---|---|---|---|
| Las 20 postulaciones de un aviso | 0,05 a 0,09 ms | 0,05 a 0,07 ms | 0,09 a 0,14 ms | 0,26 ms |
| Primera página de un aviso de 5 000 | 0,07 ms | 0,08 a 0,09 ms | 0,49 ms | sin medir |
| 50 postulaciones de los 180 avisos del negocio | 3,3 a 5,9 ms | 3,5 a 5,6 ms | 5,7 a 10,7 ms | 9,8 ms |
| Los mensajes de una postulación | 0,04 a 0,06 ms | 0,04 a 0,05 ms | 0,13 a 0,15 ms | 0,61 ms |
| Una puerta que olvidó su filtro (50 postulaciones) | 1,3 a 1,9 s | 1,3 a 1,8 s | 1,4 a 1,9 s | 3,9 s |
| Filas de otro negocio que entrega | todas | 0 | 0 | 0 |

## Lo que se construye

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | Las funciones de la puerta. **Nuevas:** `nucleo.hay_puerta()`, `nucleo.puerta_sin_negocio()`, `nucleo.negocio_de_la_puerta()` y `nucleo.abrir_puerta_sin_negocio(text)`. **Reemplazada:** `nucleo.abrir_puerta(text)`, atada al negocio firmado, que responde CV098 si no lo hay. Las definer pasan por `preparar_puerta` | Migración nueva `paquetes/base/migraciones/<fecha>_puerta_del_negocio.sql` | BD-14, RNF-SEG-01 |
| B | `nucleo.preparar_tabla` reemplazada: una tabla de la clase persona nace con `aislamiento` (lo propio, solo sin puerta) y `puerta_sin_negocio` para el rol de puertas de su esquema | La misma migración | BD-14 |
| C | El negocio en la fila: `negocio_id` en `postulacion`, `mensaje`, `entrevista`, `postulacion_evento` y `celular_visto`. Lleva su comentario, sus reglas hacia el dueño del aviso, el disparador que lo pone y el que impide cambiarlo, y se llena en las filas que ya existan. El mismo disparador pone en las cuatro hijas la cuenta de su postulación. Una hija no cambia de postulación, un bloqueo hecho desde una postulación dice el negocio y la cuenta de ella, y un paso nombra una entrevista de su misma postulación (cambio del 9-dic-2026, decisión 13) | La misma migración | RF-TAL-10, RNF-SEG-01 |
| D | Las políticas de la puerta del negocio en esas cinco y en `bloqueo`, una por orden y solo las que usan las diez puertas, todas con `negocio_id = (select nucleo.negocio_de_la_puerta())` (cambio del 9-dic-2026, decisión 12) | La misma migración | RF-TAL-10, RNF-SEG-01 |
| E | `retirar_postulacion`, `olvidar_persona_de` y `trabajo_anonimizar_vencidos` abren con `abrir_puerta_sin_negocio`. `empleo.revisar_persona` responde CV099 si la puerta no empieza vacía; olvidar abre su puerta antes de juntar lo de la persona, y retirar vacía la huella de su operación antes de abrirla (cambio del 9-dic-2026, decisión 14). No cambia nada más de sus cuerpos. `resolver_revision` no se toca: ya es una puerta del negocio | La misma migración, con `-- reemplaza:` | BD-14 |
| F | Se quita `nucleo.puerta_abierta()` | La misma migración, con `-- contraer:` | BD-14 |
| G | El revisor: la lista `APERTURAS_SIN_NEGOCIO`, también en las funciones `begin atomic`, y las políticas de la persona, las de la puerta del negocio con su orden | `paquetes/base/verificador.ts` | BD-14 |
| H | La foto y el candado | `paquetes/base/foto/`, `paquetes/base/migraciones.candado.json` | BD-15 |
| I | Las pruebas | `paquetes/base/pruebas/` y `aplicaciones/servidor/pruebas/aislamiento.test.ts` | RNF-SEG-01, RF-TAL-10, BD-14 |
| J | Lo escrito: la octava clase y BD-14; la sección «Las puertas, con dueño de su área» de empleo; una línea en la skill de base | `arquitectura/bases/02-base-de-datos.md`, `arquitectura/modulos/empleo.md`, `.claude/skills/base-de-datos/SKILL.md` | BD-14 |

Una sola solicitud de código. La tabla de dependencias de 05 no cambia: empleo
ya usa el núcleo, y lo nuevo del núcleo no nombra ningún módulo.

## Decisiones

**1. La puerta lleva en su texto firmado su clase y su negocio.**
- **Se decidió:** el texto es `nombre|del_negocio|<negocio>|<marca>|<firma>` o
  `nombre|sin_negocio||<marca>|<firma>`. Lo leen tres funciones:
  - `hay_puerta()`: si hay algo escrito, valga o no. No mira la firma: solo
    sirve para quitar acceso, nunca para darlo.
  - `puerta_sin_negocio()`: exige la clase, la marca de esta transacción y la
    firma.
  - `negocio_de_la_puerta()`: exige además que el negocio sea el firmado en
    ese momento. Si algo no cuadra, devuelve vacío.

  El texto de hoy, de cuatro partes, deja de valer: falla cerrado.
- **Se descartó:** que un negocio vacío signifique «sin negocio», porque un
  error que lo deje vacío abriría todo; dos variables que pueden no coincidir;
  una función que devuelva un registro, porque cada campo la volvería a
  llamar en la política.
- **Se rompe si** alguien usa `hay_puerta()` para dar acceso. El revisor solo
  la acepta negada y en el texto exacto de `aislamiento`.

**2. Dos aperturas con nombre.**
- **Se decidió:** `abrir_puerta(text)` conserva su nombre y abre para el
  negocio firmado; sin negocio firmado, CV098. La excepción es
  `abrir_puerta_sin_negocio(text)`, que solo ejecuta
  `coddvisor_puertas_empleo`. Las 10 puertas con negocio, también
  `resolver_revision`, y las 4 de R8 quedan atadas a su negocio sin tocarlas.
  La prueba `it.fails` de R10 solo cambia a `it`.
- **Se descartó:**
  - Renombrar a `abrir_puerta_del_negocio`: reemplaza 13 cuerpos por una
    palabra y choca con la solicitud 6 de R10.
  - Pasar el negocio como argumento: una segunda fuente del negocio que
    tiene que cuadrar con la firmada.
- **Se rompe si** una puerta futura del equipo firma un negocio y abre con
  `abrir_puerta` creyendo que verá todo. Verá solo ese negocio: falla cerrado
  y su prueba lo muestra.

**3. Tres políticas por tabla de la persona, cada una para quien la usa.**
- **Se decidió:**
  - `aislamiento`, para todos: `not (select nucleo.hay_puerta()) and
    cuenta_id = (select nucleo.cuenta_actual())`. Es la regla de Rosa: lo
    propio se ve solo sin ninguna puerta escrita.
  - `puerta_sin_negocio`, solo para `coddvisor_puertas_empleo`:
    `(select nucleo.puerta_sin_negocio())`.
  - las de la puerta del negocio, solo para `coddvisor_puertas_empleo`, solo
    en las seis tablas y una por orden: decisiones 4 y 12.
- **Se descartó:** una sola política con las tres ramas para todos. La
  aplicación nombraría las funciones de la puerta y, con otra forma de la
  regla, tablas de `control`. Así, con una puerta olvidada abierta, la
  aplicación no ve nada.
- **Se rompe si** empleo parte sus puertas en dos roles, o una puerta de
  identidad necesita filas de la persona: el otro rol ve cero filas. Falla
  cerrado y se ve en las pruebas.

**4. Cada fila guarda su negocio, y la regla compara ese dato.**
- **Se decidió:** `negocio_id` en `postulacion` y en las cuatro tablas que
  cuelgan de ella y usan las puertas del negocio. `bloqueo` ya lo tiene. Las
  políticas de la puerta del negocio comparan `negocio_id = (select
  nucleo.negocio_de_la_puerta())`, igual en las seis (decisión 12). Lo decidió la
  fundadora el 9-dic-2026, con el análisis de escala.
  - **Lo medido:** cuesta lo mismo que hoy («Lo medido», arriba).
  - **Integridad:** todas las reglas del sistema comparan un dato de la
    propia fila. Ninguna depende de la política de otra tabla, así que no
    hay recursión.
  - **Lo que deja posible:** una bandeja con todas las conversaciones del
    negocio, que sería una búsqueda por índice; la sincronización, que reparte
    mejor con la clave en la fila [proveedor: PowerSync, «Reducing bucket
    count»]; partir una tabla por negocio.
- **Se descartó:**
  - Consultar `control.aviso_publicado_de` en cada lectura (lo que proponía
    el arquitecto). No cambia tablas, pero cuesta de 0,05 a 5 ms más por
    lectura [medido]. Sería la única regla del sistema que cruza tablas, y la
    de `mensaje` dependería en silencio de la de `postulacion` (con un ciclo,
    42P17). Cambiar de idea con los 280 millones de filas de R8 cuesta horas
    de relleno por tandas [estimado]; hoy, una migración.
  - Una función definer por fila: de 3 a 15 veces más lenta [medido].
- **Se rompe si** una fila dice un negocio que no es el de su aviso. Lo
  impide la decisión 5.

**5. Las reglas de la base atan el negocio de la fila al dueño del aviso.**
- **Se decidió:**
  - `control.aviso_publicado_de` suma `unique (aviso_publicado_id,
    negocio_id)`, y `postulacion` suma la clave `(aviso_publicado_id,
    negocio_id)` hacia ella.
  - `postulacion` suma `unique (id, negocio_id)`, y cada hija suma la clave
    `(postulacion_id, negocio_id)` hacia ella, `on delete restrict`.
  - Un disparador `negocio`, antes de insertar, pone el negocio desde el
    padre, siempre, aunque la puerta mande otro. Corre con el rol de quien
    inserta: si la puerta no ve la postulación, queda vacío y la base rechaza
    la fila (23502).
  - El disparador `identidad` de cada tabla suma `negocio_id`: cambiarlo da
    CV001, como cambiar `id` o `cuenta_id`. Se reemplaza después del relleno.
  - Todas las inserciones de hoy nombran sus columnas, y las puertas leen la
    fila entera en variables del tipo de la tabla (`select p.* into`): la
    columna nueva no cambia ninguna respuesta [código].
  - Las claves simples de hoy (`postulacion_id` hacia `postulacion`) se
    quedan: quitarlas es destructivo y no ahorra nada que importe.
- **Se descartó:** que cada puerta escriba el negocio al insertar. Cambia los
  cuerpos de más de diez funciones, choca con la solicitud 6 de R10 y deja dos
  fuentes del mismo dato.
- **Se rompe si** una puerta inserta una fila hija de una postulación que su
  puerta no ve. La base la rechaza: falla cerrado, a la vista.

**6. La aplicación puede leer `negocio_id`, como el resto de la fila.**
- **Se decidió:** la clase persona sigue dando a la aplicación SELECT de toda
  la tabla. Ninguna respuesta a la persona trae `negocio_id`: las puertas
  arman su respuesta campo por campo.
- **Se descartó:** ocultarle la columna con permisos por columna. Cambia dos
  reglas del revisor: los permisos de cada clase, y la que prohíbe dar a la
  aplicación permisos por columna (`verificador.ts`, «da permisos a PUBLIC o
  por columna»). Y cuida poco: el id no dice el nombre del negocio, y la
  persona solo lo tiene de los negocios a los que postuló, cuyo nombre
  público ya ve, salvo en el RUC de persona natural.
- **Se rompe si** una pantalla de la persona agrupa sus postulaciones por
  negocio: dos avisos de un RUC de persona natural, que no dicen su nombre,
  se verían como del mismo dueño. Esa pantalla pide su propia decisión.

**7. La puerta sin negocio no se ata al contexto; la del negocio, sí.**
- **Se decidió:** la puerta del negocio vale mientras el negocio firmado sea el
  de la apertura. Si cambia de A a B, no ve nada; si vuelve a A, vuelve a
  valer. La puerta sin negocio solo exige la marca de la transacción, porque
  `retirar_postulacion` y `vaciar_postulacion` vuelven a firmar con ella
  abierta. Si se abre dos veces, manda la última: es una sola variable.
- **Se descartó:** atar también la puerta sin negocio al contexto. Rompería
  retirar, olvidar y anonimizar.
- **Se rompe si** una función abre y cierra la puerta dentro de otra puerta
  del negocio: la de afuera queda sin puerta. Hoy ninguna lo hace [código].

**8. Una tabla nueva de la persona nace cerrada a las puertas del negocio.**
- **Se decidió:** `preparar_tabla` pone `aislamiento`, y `puerta_sin_negocio`
  si el esquema tiene rol de puertas. Para que una puerta del negocio la lea,
  la tabla lleva `negocio_id` con sus reglas, y la migración de su módulo
  agrega las políticas de la puerta del negocio que usan sus puertas
  (decisión 12), que se leen en la foto.
- **Se descartó:** que `preparar_tabla` reciba el alcance como texto. El
  núcleo no conoce las tablas de los módulos.
- **Se rompe si** una tabla nueva que una puerta del negocio necesita llega
  sin su política. La puerta ve cero filas sin error. Por eso su prueba exige
  que vea algo.

**9. La lista de aperturas sin negocio vive en el revisor.**
- **Se decidió:** `export const APERTURAS_SIN_NEGOCIO`, con tres nombres y un
  comentario cada uno. El revisor busca `\mabrir_puerta_sin_negocio\M` en el
  cuerpo de las funciones propias: `prosrc` y, en las escritas con
  `begin atomic`, `prosqlbody` (cambio del 9-dic-2026). Una función que la contiene y no está en
  la lista es una falta, y un nombre de la lista que ya no la contiene
  también: así se nota si R10 reemplaza una de ellas con el cuerpo viejo.
  Revisa además:
  - `aislamiento` y `puerta_sin_negocio`, con su texto exacto;
  - las de la puerta del negocio, cada una con su orden (decisión 12), solo
    para el rol de puertas de su esquema y con el texto exacto de la
    decisión 4;
  - que no haya otras políticas.
- **Se descartó:** una tabla con la lista, porque no es un dato del negocio
  (aclaración), y mirar quién llama en tiempo de ejecución, que es frágil.
- **Se rompe si** alguien arma el nombre con SQL dinámico. Lo cubren la foto
  y la revisión adversaria.

**10. Una sola migración.**
- **Se decidió:** en un solo archivo van las funciones, `preparar_tabla`, las
  columnas, el relleno de las filas que existan, las reglas, los disparadores,
  las políticas, los permisos por columna, las tres aperturas sin negocio y la
  eliminación de `puerta_abierta()`. Entran o no entran juntas. El relleno
  pasa por el disparador de sellos: la fila cambió, y su `version` sube.
  La migración fija `lock_timeout = '1s'` y `statement_timeout = '30s'`, y
  traba al empezar, con `lock table`, las diez tablas que toca (cambio del
  9-dic-2026, decisión 15).
- **Se descartó:** quitar `puerta_abierta()` en una segunda migración. Ningún
  código del servidor la llama: solo las políticas y `preparar_tabla`, que se
  reemplazan en el mismo archivo [código].
- **Se rompe si** con tráfico el cambio de las tablas supera `lock_timeout =
  '1s'`. La migración se deshace entera y se reintenta; nunca queda a medias.

**11. La cuenta de cada hija la pone la base, desde su postulación.**
- **Se decidió:** en las cuatro tablas hijas, el disparador de la decisión 5
  copia también `cuenta_id` de la postulación, siempre, aunque la puerta
  mande otra. El disparador `identidad` ya impide cambiarla salvo para
  vaciarla. Así una hija tiene la cuenta de su postulación o ninguna. El
  disparador lee la postulación `for share`, y `identidad` impide también
  cambiar `postulacion_id` (cambio del 9-dic-2026, decisión 13). La
  migración revisa las filas que ya existan: si una hija tiene otra cuenta
  que su postulación, se detiene entera y lo dice. Las puertas siguen
  mandando la cuenta y la base la reemplaza; quitarla de sus cuerpos queda
  para cuando cada una cambie por otra razón. Lo decidió FE el 9-dic-2026.
- **Se descartó:**
  - Una clave `(postulacion_id, cuenta_id)` hacia la postulación:
    `vaciar_postulacion` vacía primero la postulación y después su historia,
    y la clave rechazaría el primer paso. Con `on update cascade`, la base
    vaciaría las hijas por su cuenta, a escondidas de quien lee la función.
  - Una ronda propia: otra migración que traba las mismas tablas.
- **Se rompe si** alguien vacía la cuenta de la postulación y olvida la de
  sus hijas. La persona sigue viendo esas filas, que son suyas: no le llegan
  a otra persona.


### Lo que cambió con la revisión adversaria (9-dic-2026)

La revisión de T12 encontró nueve defectos que las pruebas confirmaron:
siete de R11 y dos de antes. Cuatro cambian lo decidido arriba. Se corrigen en
la solicitud de código, cada uno con su prueba permanente.

**12. Una política de la puerta del negocio por orden.**
- **Se decidió:** `puerta_del_negocio_lee` (`for select`, con `using`) en
  las seis tablas; `puerta_del_negocio_anota` (`for insert`, con
  `with check`) en `mensaje`, `entrevista`, `postulacion_evento` y
  `celular_visto`; `puerta_del_negocio_cambia` (`for update`, con los dos) en
  `postulacion` y `entrevista`. Son las órdenes que usan las diez puertas
  [código]. Un bloqueo solo se lee y una postulación no se crea por esta
  puerta. El revisor exige esa forma; cuáles lleva cada tabla lo decide su
  migración.
- **Se descartó:** una sola para todo (la decisión 4 de antes). Una puerta
  de A con un error levantaba el bloqueo que la persona le puso a A, o creaba
  una postulación a nombre de quien nunca postuló [medido: la prueba de la
  revisión]. Los permisos del rol no lo impiden: las puertas de la persona
  usan el mismo rol para postular y bloquear.
- **Se rompe si** una puerta del negocio nueva usa otra orden en una de estas
  tablas: ve cero filas o recibe 42501 hasta que su migración agregue la
  política. Falla cerrado, y su prueba lo muestra.

**13. Cada fila queda atada a su postulación.**
- **Se decidió:** el disparador `identidad` de las cuatro hijas mira también
  `postulacion_id`: una hija no cambia de postulación (CV001). Un bloqueo
  hecho desde una postulación lleva la clave `(postulacion_id, negocio_id)`
  hacia ella y un disparador que rechaza otra cuenta (23514); su postulación
  solo cambia a vacía. Un paso lleva la clave `(entrevista_id,
  postulacion_id)` hacia la entrevista. El disparador de la decisión 11 lee
  la postulación `for share`.
- **Se descartó:** confiar en que cada puerta trabe la postulación antes de
  escribir: hoy lo hacen, pero la promesa de la base dependería de que cada
  puerta futura lo recuerde.
- **Se rompe si** una puerta mueve a propósito una fila de una postulación a
  otra. Hoy ninguna lo hace [código], y la base lo rechaza.

**14. Una puerta de la persona empieza sin nada escrito en la puerta.**
- **Se decidió:** `empleo.revisar_persona`, que llaman al empezar las 16
  puertas de la persona, responde CV099 si hay algo escrito en la puerta, y
  nada cambia. `olvidar_persona_de` abre su puerta antes de juntar lo de la
  persona. `retirar_postulacion` vacía la huella de su operación antes de
  abrir la puerta.
- **Se descartó:** revisar al abrir la puerta. `trabajo_anonimizar_vencidos`
  llama a `olvidar_persona_de` con su propia puerta abierta, y se rompería.
- **Se rompe si** una puerta de la persona nueva no empieza con
  `revisar_persona`: con una puerta abierta y no cerrada, olvidar no vería lo
  de la persona y respondería «olvidada» con lo suyo a la vista del negocio.

**15. La migración traba todo lo suyo al empezar.**
- **Se decidió:** `lock table` de las diez tablas que toca, antes del primer
  cambio, y `statement_timeout = '30s'`, como cada migración desde
  `20261207170000`.
- **Se descartó:** pedir cada candado cuando hace falta. Quien postulaba
  durante el relleno quedaba en un bloqueo mutuo con la migración y perdía su
  postulación (503) [medido: la prueba de la revisión en PostgreSQL 17].
- **Se rompe si** una tabla está ocupada más de un segundo al empezar: la
  migración se deshace y se reintenta, como dice la decisión 10.

## Pruebas

| Código | Caso | Archivo |
|---|---|---|
| BD-14, RF-TAL-10 | `it.fails` pasa a `it`: la puerta que olvida el filtro no deja ver a la postulante de B | `paquetes/base/pruebas/puertas-sin-datos-de-mas.test.ts` |
| RF-TAL-10 | Una puerta de A sin filtro lee de `postulacion`, `mensaje`, `entrevista`, `postulacion_evento` y `celular_visto` solo lo de A. Una postulación olvidada de A sigue a la vista | `paquetes/base/pruebas/puerta-del-negocio.test.ts` (nueva) |
| RF-TAL-10 | Rosa es integrante de A y postuló a B: una puerta de A no le muestra su postulación a B ni su conversación con B | ídem |
| RNF-SEG-01 | Una puerta de A no ve el perfil, los silencios ni las operaciones de nadie, ni el bloqueo de la persona a B; sí su bloqueo a A | ídem |
| RNF-SEG-01 | Con la puerta de A abierta se firma B: no ve nada. Otra apertura con B: solo lo de B. Sin negocio y después con A: solo lo de A | ídem |
| RNF-SEG-01 | Abrir para un negocio sin negocio firmado da CV098 y no deja nada abierto | ídem |
| BD-14 | No abren nada: el texto de una puerta de otra transacción, el contexto puesto como puerta ni el formato de antes | ídem |
| RNF-SEG-01 | La base rechaza una postulación con un negocio que no es el dueño del aviso, y una hija con un negocio distinto del de su postulación. El disparador pone el negocio aunque la puerta mande otro. Cambiar `negocio_id` se rechaza | ídem |
| RNF-SEG-01, BD-14 | Una puerta que no se cierra no le deja ver nada a la aplicación en una lectura directa | ídem |
| RNF-SEG-01 | El disparador pone en cada hija la cuenta de su postulación aunque la puerta mande otra; cambiarla da CV001 y vaciarla se puede; olvidar a una persona deja todo vacío, como hoy | `paquetes/base/pruebas/puerta-del-negocio.test.ts` |
| RNF-SEG-01 | `resolver_revision` cancela solo entrevistas del negocio reportado | `paquetes/base/pruebas/puerta-del-negocio.test.ts` |
| BD-14 | Una tabla nueva de la persona nace con `aislamiento` y `puerta_sin_negocio`: una puerta del negocio no ve sus filas; una sin negocio, sí | `paquetes/base/pruebas/clase-persona.test.ts` |
| BD-14 | Solo `coddvisor_puertas_empleo` ejecuta `abrir_puerta_sin_negocio`, `puerta_sin_negocio` y `negocio_de_la_puerta`; la aplicación, solo `hay_puerta` | `paquetes/base/pruebas/puertas-sin-datos-de-mas.test.ts` |
| BD-14 | El revisor señala una cuarta apertura sin negocio y un nombre de la lista que ya no abre | `paquetes/base/pruebas/adversaria.test.ts` |
| BD-14 | El revisor señala una `puerta_del_negocio` para todos, una con otro texto, otro nombre de política y una `aislamiento` cambiada | ídem |
| RNF-SEG-01 | En PostgreSQL 17 de verdad, la puerta sin filtro de A no entrega lo de B, y la aplicación no recibe 42501 en su lectura de siempre | `aplicaciones/servidor/pruebas/aislamiento.test.ts` |
| RF-TAL-10 y los demás de Talento | Las puertas entregan lo mismo, y las sin negocio siguen viendo todo. Pasan sin cambios: las pruebas de `paquetes/base` (`leer-postulaciones`, `responder`, `conversacion`, `contacto`, `entrevista`, `decisiones-de-la-entrevista`, `revision-adversaria-r4/r5/r6`, `olvidar`, `trabajos`, `reportar`, `salida-aislamiento`, `salida-vista-anotada`) y las del servidor (`postulaciones`, `postulaciones-entre-personas`, `conversacion`, `entrevistas`, `entrevistas-entre-negocios`, `olvidarme`, `reportes`, `carreras/*`) | existentes |

Se escriben primero las nuevas, que fallan; después la migración; al final,
`it.fails` pasa a `it`.

## Riesgos

- **Dos integrantes a la vez.** Cada transacción tiene su propia puerta. La
  política compara un dato de la fila y no traba nada. La clave hacia la
  postulación traba su fila padre en modo compartido al insertar, igual que
  la clave simple de hoy: no aparece ninguna espera nueva. Las carreras de
  hoy siguen.
- **El portero y las sesiones.** `firmar_contexto` con la puerta del negocio
  abierta la apaga mientras el negocio sea otro. Las aperturas sin negocio no
  dependen del contexto (decisión 7). La puerta es local a la transacción:
  sirve igual con conexiones compartidas.
- **Un servicio de afuera caído.** No hay ninguno: todo pasa dentro de la base.
- **El ensayo en la imagen de Supabase, donde migra `postgres`.** `postgres`
  es dueño de las tablas y miembro de los tres roles de puertas (R10): puede
  cambiar políticas, columnas y funciones. Se salta la seguridad por fila, así
  que el relleno ve todas las filas.
- **Con R8 y R10.** La fecha de la migración la fija CT-01. Quien se una
  segundo entre R11, R8 y las solicitudes 5 y 6 de R10 copia de la foto de
  `main` los cuerpos de `retirar_postulacion` (R8 le cambia la firma) y
  `trabajo_anonimizar_vencidos`. Si copia el viejo, se nota: CV098 y la lista
  que envejece. Las 4 de R8 abren con su negocio firmado, y sus inserciones
  reciben el negocio del disparador.
- **Una persona sin ayuda.** No cambia nada a la vista. Si una puerta falla
  cerrado, responde CV064, «la postulación no existe», y las pruebas de hoy lo
  cubren.
- **Escala.** La regla cuesta lo mismo con 100 000 negocios: compara un dato
  de la fila. Las consultas ya tienen tope: 50 filas por página, 20 lecturas,
  un lote de 1 000. Guardar el negocio son unos 16 bytes por fila: cerca de
  4,5 GB con los 280 millones de filas de R8, un 6 % del total [estimado].
  Esta ronda no agrega índices por negocio: los pone la ronda que construya
  una consulta por negocio. Un segundo país no cambia nada. Nada baja al
  teléfono.

### Qué se mide al construir

Con la función real, antes (`main`) y después, en 200 corridas, p50 y p95:

- `postulaciones_del_aviso` en avisos de 50, 500 y 5 000;
- `leer_postulaciones` con 20;
- `mensajes_del_negocio` en una conversación de 200;
- `seguimiento_de_postulacion` con 30 eventos;
- una vuelta de `trabajo_anonimizar_vencidos` de 1 000;
- `mis_postulaciones`.

Mide también cuántas veces corren `nucleo.firma_del_contexto` y
`nucleo.marca_de_transaccion` por llamada (`pg_stat_xact_user_functions`):
tienen que quedar iguales o bajar. Si una crece con las filas, la firma se
lee por fila, y se arregla antes de unir. «Cuesta lo mismo» es que el p95 no
suba más de 10 % ni de 2 ms. Lo medido va en la descripción de la solicitud.

## Qué no cambia

- Los cuerpos de las 10 puertas del negocio y sus filtros por negocio, que
  siguen siendo la primera barrera y el camino del índice.
- Las respuestas, los contratos, las rutas, las pantallas y los textos.
- Lo que ve la persona sin puerta. La persona olvidada sigue a la vista del
  negocio, como hoy.
- Lo que ven las tres aperturas sin negocio.
- Los permisos de la aplicación sobre las tablas. Deja de ejecutar
  `puerta_abierta` y pasa a ejecutar `hay_puerta`.
- Los atributos de los roles, las tablas de `control` (siguen sin seguridad
  por fila, salvo la regla única nueva de `aviso_publicado_de`) y RF-TAL-06.
- Ninguna migración unida se edita.
- `sistema/` no se toca.

## Skills y revisores

- **Skills:** `base-de-datos`, para la migración, las columnas, las reglas y
  las políticas; `modulo`, para la página de empleo (la tabla de 05 no
  cambia). No aplican `textos` (CV098 nunca llega a la persona),
  `ruta-de-api`, `sin-conexion`, `dinero-y-leyes` ni `personalizacion`: la
  lista y el alcance son seguridad, no un dato del negocio.
- **Revisores:** el subagente `revisor-de-base`, que lee en la foto las
  políticas, los permisos, las reglas y las funciones; y
  `/revision-adversaria`, obligatoria, con `revisor-privacidad` buscando el
  negocio de un aviso desde la persona, y `revisor-estados-imposibles`
  buscando una fila con el negocio equivocado. `revisor-concurrencia` entra
  por las claves nuevas.
- **Aprobaciones:** los cambios de 02 (la octava clase y BD-14), del revisor y
  de la skill van en la misma solicitud y los aprueba un administrador (06).
