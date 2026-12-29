# R21 La apertura de Talento: el plan

Autor: FA
Fecha: 2026-12-21
Aprobó: FA, 2026-12-22

(Cambio del 23-dic-2026, FA: donde este plan dice «versión 2 del consentimiento»,
ahora es la 3. La 2 es la del perfil a toques, R45,
`../r45-mi-perfil-como-la-maqueta/`. Los términos no cambian.)

Este plan es la **primera entrega** de la ronda: los puntos 1 a 4 de «Lo que
hace» de `especificacion.md`, junto a este archivo. La segunda entrega (puntos
5 a 7: pausar un negocio, abrir y cerrar, los buscadores) se suma a este mismo
plan como un cambio en modo cambio, en su propia solicitud (decisión 23).

Lo que este plan necesitó cambiar en la especificación y en los requerimientos
va en la misma solicitud que el plan, en modo cambio, y está anotado en las
«Aclaraciones» de la especificación:

- **RNF-PRI-06**, nuevo: el inventario de datos personales al día, en la ola 0.
  Su regla dice lo que comprueba la máquina y lo que queda para la pregunta de
  `06-antes-de-unir.md`, y uno de sus casos es el cruce con la lista de quién
  recibe datos. Está propuesto: lo aprueba un administrador, porque la ola 0
  está abierta. Esta misma solicitud recalcula la estimación de la ola 0 y
  suma RNF-PRI-06 a la fila de los habilitadores
  (`../../../bases/07-primer-alcance.md`).
- **RF-TAL-34**: los textos salen del catálogo de textos como documentos con
  versión, y la versión se lleva por parte y por país.
- **RF-TAL-16**: qué se vacía del local, qué queda (en las copias de cada
  noche, dicho como de verdad se destruyen) y que ninguna pantalla muestra la
  dirección guardada del local. Suma también lo que este plan hace y no estaba
  escrito: borrar la dirección pide haber pedido antes que la olviden; las
  invitaciones pendientes y las citas en el local se cancelan; las palabras
  del enlace de los avisos del negocio se vacían (FA, 2026-12-21); el local
  olvidado entra en la lista para volver a olvidar; volver a olvidar cierra el
  rol vigente del equipo; restaurar vuelve a quitar todo acceso que se quitó
  después de la copia (FA, 2026-12-21: las bajas de integrantes y los roles
  del equipo cerrados; la revisión del plan suma, por la misma decisión, las
  suspensiones, los cambios de rol, las postulaciones retiradas, las
  entrevistas canceladas y los bloqueos); y restaurar cierra todas las
  sesiones y cancela las invitaciones pendientes.
- **RF-TAL-31**: la dirección de un aviso no cambia mientras exista, salvo
  sus palabras cuando se borra la dirección del local; el enlace sigue
  abriendo por su código (FA, 2026-12-21).
- **RF-TAL-32**: un negocio queda sin locales en un solo caso, cuando su única
  persona los borra al pedir que la olviden.
- **«Cumple»** suma RF-TAL-08, RF-TAL-31, RF-TAL-32, RNF-PRI-03 y RNF-PRI-06.

EX-02 (`../../../bases/04-experiencia.md`, las frases cortas) cambia más
adelante, en la solicitud de las páginas legales, que es la que trae la
excepción del texto del abogado (decisión 1, T80).

Quien apruebe este plan, FA o DR (FE está inactivo,
`../../../funciones/equipo.json`), aprueba con él esos cambios. La skill
`especificar` no pide otra marca para el modo cambio, así que la línea
«Aprobó:» de la especificación queda como está. Al aprobar, la sesión anota
las iniciales de quien aprobó y el día en las dos aclaraciones que lo esperan:
la de los textos del abogado y la del modo cambio.

El recorrido del código lo hicieron el 21-dic-2026 cinco lectores (privacidad
y términos, inventario, olvido, dirección y el cruce con las solicitudes) y el
subagente `arquitecto`. Los hallazgos que mandan en el plan:

1. **`main` avanzó mientras se leía.** Los lectores leyeron e107c118 (#580).
   La rama de este plan parte de 8ba902cc, y `main` ya va en 228ad561. El
   21-dic se unieron, entre otras, #576 y #582 (paso 7, primera parte y su
   ajuste), #587 (consentimiento congelado), #589 (la web sin Zod, techo de 570
   KiB), #597 (el mapa de las bases), #601 (la copia de cada noche de
   Talento), #603 (distritos), #604 (la guía del administrador) y #617 (las
   dos pruebas de punta a punta que tenían `main` en rojo). Siguen abiertas
   #578 y #579 (paso 7), #526 (R12), #588 (los errores en un lugar), #592 y
   #593 (Talento), #594 (R8), #600 (la maqueta), #615 (la aplicación ya no
   escribe el local) y #616 (el consentimiento congelado por la base). También
   tres planes que cruzan este: #585 (R28) suma un disparador en
   `empleo.postulacion` que tiene que dejar pasar el olvido, también el de
   volver a olvidar (T50); #586 (R31) supone que olvidar el local vacía el
   distrito y su código, como la decisión 17; y #590 (R23) cambia la fila de
   Zod de la especificación con el mismo texto que el modo cambio de esta
   solicitud. Cada solicitud de R21 sale de `main` al día. [`gh pr view`, una
   por número, 21-dic-2026, 16:10 UTC] Al aprobarse el plan, el 22-dic-2026,
   ya estaban unidas además #594 (R8, a las 14:28 UTC), #578 (el paso 7: las
   carpetas por base, a las 14:33), #526, #588, #590, #592, #595, #598, #600
   y #616. Siguen abiertas #579 (el paso 7, tercera parte), #593 y #615. Las
   nueve migraciones de #594 quedaron en `paquetes/base/migraciones/`, porque
   #594 se unió antes que #578; la solicitud del paso 7 dice si se mueven. La
   rama de este plan ya parte de ese `main` (aa75e648). [`gh pr view`,
   22-dic-2026, 14:45 UTC]
2. **De RF-TAL-34 no hay nada.** Ni páginas, ni versiones, ni registro de
   quién aceptó, ni freno. El molde es el consentimiento de cada postulación:
   `empleo.consentimiento_version` con fecha
   (`20261209100000_empleo_postulaciones.sql:85-96`), la versión aceptada en
   la postulación y CV062. #616 suma la prueba que lee esa tabla en la base
   migrada y exige la huella congelada de toda clave que nombra, se llame como
   se llame (`modulos/empleo/pruebas/consentimiento-en-la-base.test.ts`): la
   versión 2 del consentimiento la va a pedir. Hoy la pantalla de postular no
   dice qué versión se acepta; se dejó para después de #526. [código; #616]
3. **El texto del abogado no está en el repositorio** (Aclaraciones) y se
   escribió antes de las copias de cada noche. El LEEME de las copias pide que
   el aviso de Talento diga que una persona olvidada sigue en ellas hasta que
   salen antes de invitar a nadie de fuera, y dice que hoy no lo dice
   (`sistema/herramientas/copias/LEEME.md:69-79`). Salen a los 57 días solo si
   se copia cada noche: las 4 más nuevas se quedan siempre, y si las copias
   dejan de salir no se destruye ninguna hasta que salga una buena
   (`sistema/herramientas/copias/configuracion.mjs:148-157`). No se pudo
   comprobar qué dicen los textos. [no comprobado]
4. **La lista de olvidados vive solo dentro de la base,** aunque su
   comentario diga lo contrario (`20261209100000_empleo_postulaciones.sql:299`;
   `../../../modulos/empleo.md:98`). Restaurar tiene dos caminos, la copia
   diaria de Supabase en su lugar y la de cada noche en un proyecto nuevo, y
   ninguno vuelve a olvidar (`sistema/herramientas/copias/LEEME.md:335-350`).
   [código]
5. **Las copias en GitHub siguen apagadas.** El acuerdo de protección de datos
   de GitHub cubre el plan Team y no el gratuito, y por eso la fundadora las
   apagó el 29-nov-2026 (`../../../propuestas/copias-de-respaldo.md:3-11`). El
   21-dic-2026 decidió pasar al plan Team (decisión 13); falta que un
   administrador lo contrate (A2). El paso 2 de la guía del administrador (A7)
   no nombra esa condición (`aplicaciones/servidor/supabase/LEEME.md:146-158`).
   [código]
6. **No había requerimiento con prueba para el inventario.** RNF-PRI-04 se
   cumple con constancia (`../../../requerimientos/RNF-PRI.md:48-61`), y una
   prueba que lo nombra frena `pnpm verificar`
   (`herramientas/requerimientos.ts:893-896`). Por eso nace RNF-PRI-06.
   [código]
7. **La lista de quién recibe datos está vieja:** nombra a Fly.io, que no se
   usa, y le faltan GitHub y Zoho (`../../../consultas/destinatarios.json`).
   [código]
8. **El local no admite estar olvidado:** `nombre` y `direccion` son `not
   null`, y las reglas `establecimiento_nombre_presente` y
   `establecimiento_lugar_presente` exigen el nombre y el distrito o su código
   (`paquetes/base/foto/nucleo.sql:81-82` y `:99-100`). Desde #603, el
   disparador `nucleo.distrito_de_la_lista` repone el distrito desde el
   código. [código]
9. **Hay datos de una persona sin marca:** el nombre del local (marcado en
   `sistema/`, `../../../propuestas/datos-personales.md:51`) y las dos huellas
   de operación de empleo, SHA-256 sin secreto de lo pedido (`foto/empleo.sql`).
   La huella de la lista de olvidados (`control.olvido.resumen`) tampoco la
   tiene, y una integrante olvidada conserva su cuenta con su nombre y su
   correo (`foto/identidad.sql:1862`): su huella todavía la nombra.
   La regla que pide la marca por el nombre de la columna existe solo en
   `sistema/` (`sistema/base-de-datos/verificador/reglas.mjs:880-886`).
   [código]
10. **Cada objeto tiene su base, y #578 lo hace cumplir.** Su
    `paquetes/base/destinos.ts` (abierta, 567edd1b al 21-dic-2026) da `nucleo`
    e `identidad` a las cuentas, y `control.olvido` y
    `control.direccion_verificada` a Talento. D8 dice de una migración común:
    crea o llena solo tablas comunes y las filas de permisos; puede cambiar la
    forma de una tabla de las cuentas y crear o reemplazar sus funciones; y no
    nombra nada que exista en una sola base. `revisarDestinos` lee también el
    cuerpo de cada función: una función común que inserta o actualiza en una
    tabla de las cuentas (`nucleo.establecimiento`, `identidad.operacion`,
    `identidad.invitacion`, las sesiones) se frena con «una común llena solo
    tablas de las dos bases», y va a `migraciones-talento-comunidad/` con su
    línea en `DERIVA_PERMITIDA` (`adondeVa`, en su `deriva.ts`). Redefinir
    `nucleo.distrito_de_la_lista` en una común también se frena: nombra
    `nucleo.division_territorial`, que #578 deja en la carpeta de Talento. La
    deriva compara las dos fotos en lo de las cuentas, y un disparador cuenta
    como diferencia salvo que su función esté en la lista cerrada, como el de
    los distritos. Lo decidieron D7 y D8 del plan del paso 7 (#571, ajustado en
    #577 y #582), y #578 lo escribe en la regla 6 de
    `../../../bases/02-base-de-datos.md`. [código de #578, 567edd1b:
    `destinos.ts` y `deriva.ts`]
11. **Una restauración devuelve también el acceso que se quitó.** Dar de baja
    a una integrante archiva sus roles, pasa su membresía a `de_baja` y
    cancela, sin correo, las invitaciones pendientes que mandó; suspender hace
    lo mismo sin archivar los roles (`identidad.cambiar_situacion`,
    `20261212090000_integrantes.sql:883-960`, la baja en `:934-955`; en la
    foto, `foto/identidad.sql:913-990`, la baja en `:964-985`). Es la única
    función que da de baja o suspende. Cambiar de rol archiva el rol de antes y
    crea otro (`identidad.cambiar_rol`, `foto/identidad.sql:897-901`). Volver
    a invitar a quien está de baja reusa la misma membresía
    (`foto/identidad.sql:476-483`), así que una membresía puede darse de baja
    más de una vez, también el mismo día. Una invitación pendiente se acepta
    durante 7 días (`20261212090000_integrantes.sql:225`). Un rol del equipo
    se cierra poniéndole `vigente_hasta` o sacándolo de `activo`
    (`control.equipo_coddvisor`, `foto/control.sql:225-261`). Hoy ninguna
    función lo cierra: el piso cambia solo por migración
    (`control.proteger_el_piso`, `foto/control.sql:1329-1345`), la
    preparación de Talento no retira a nadie
    (`aplicaciones/servidor/src/preparar-talento.ts:420-440`), y «Suspender en
    todos» de RF-NEG-12 no está construido. Del lado de quien postula, tres
    puertas le quitan al negocio lo que ya le dio: retirar una postulación
    vacía la copia del CV, el celular y la conversación
    (`empleo.retirar_postulacion`, `foto/empleo.sql:4363-4443`); cancelar una
    entrevista corta la entrega del celular (`empleo.cancelar_mi_entrevista`,
    `:1439`, y las del negocio y del equipo); y bloquear al negocio cancela su
    entrevista y le impide escribirle o proponerle otra
    (`empleo.bloquear_negocio`, `:1310-1369`; el bloqueo guarda la
    postulación desde la que se hizo). Nada de esto queda en una lista: una
    copia anterior devuelve la membresía activa, el rol, la copia del CV, el
    celular y la conversación, y el negocio vuelve a poder escribirle.
    [código]
12. **Qué más guarda las palabras del enlace de un aviso.** Ninguna huella de
    `empleo` las lleva: `empleo.poner_direccion` las arma
    (`foto/empleo.sql:3427-3461`) y solo las guarda
    `empleo.direccion_de_aviso.palabras`, que se busca solo por su código
    (`modulos/empleo/servidor/rutas.ts:88-106`). Las visitas por hora no
    guardan qué aviso (`foto/control.sql:1091`), y Talento no tiene mapa del
    sitio para los buscadores (el único, `sistema/aplicaciones/servicio/comunidad/mapa.ts`,
    es de la comunidad). Sí las llevan, fuera de la tabla: la dirección de
    cada pedido, que el registro de la pasarela y de las funciones de Supabase
    guarda (`/api/talento/publico/cabeceras/{referencia}`, `rutas.ts:160`; la
    página `/aviso/$direccion`, `aplicaciones/talento/src/rutas/trabajos.tsx:351`),
    por un plazo que el inventario anota «por confirmar»; el registro del
    Worker, solo cuando falla (`sistema/herramientas/repartidor/despliegue.ts:130-142`;
    si Cloudflare suma la dirección, no se comprobó); la caché del borde, un
    minuto como mucho (RF-TAL-31); la copia diaria de Supabase y las de cada
    noche; lo impreso o compartido (el cartel lleva la dirección en letras y
    en su código); y, con Talento abierto, los buscadores. [código; registro
    de Supabase y de Cloudflare sin comprobar]

## El orden de la ronda

1. **Antes de la primera migración:** la rama, al día con `main`, y #579
   unida: #578 ya lo está desde el 22-dic-2026, así que cada migración nace
   en su carpeta (decisión 22).
2. **El inventario va primero** (filas 13 a 19), en su propia solicitud: así
   cada migración que sigue ya pasa por su comprobación. Lleva también el paso
   2 de la guía del administrador (fila 27), que vive en `aplicaciones/` y el
   candado lo cuenta como código (`.claude/hooks/plan-reglas.ts:35`): no puede
   ir con los flujos. No espera a #578, pero se cruza con ella: hoy las dos
   bases reciben la misma carpeta (`paquetes/base/bases.ts:20-23`), así que
   toda columna de `empleo` existe también en `coddvisor-gestion`. La segunda
   de las dos en unirse pone al día, en el mismo cambio, en qué bases existe
   cada columna del inventario (decisión 22), y la solicitud 1 lo avisa en
   #578 al abrirse.
3. **La base de los términos** (filas 4 a 6, 8 y 9, y la función del freno de
   la fila 7, sin que nadie la llame) después de #616, que da el molde de la
   prueba por la base, y de #588, donde se traduce el código nuevo.
4. **El local olvidado** (filas 20, 28 a 32, 34 y 35) después de #615 (la
   aplicación ya no escribe el local) y, si es posible, de #594 (el cierre de
   R8).
5. **Volver a olvidar en la base** (filas 21, 22, 24, 37 y 38) después del
   local olvidado, porque la lista lleva también locales. Trae además los
   accesos retirados: las bajas, suspensiones y cambios de rol de integrantes,
   los roles del equipo cerrados, y las postulaciones retiradas, las
   entrevistas canceladas y los bloqueos de quien postula (decisión 25).
   Después, en su propia solicitud y **antes de los flujos**, los avisos que el
   equipo retiró y las direcciones que dejó de dar por verificadas (filas 39 a 41,
   decisiones 26 y 27; T109 a T120): los flujos ya nacen sabiendo de ellos.
   (Cambio del 29-dic-2026.)
6. **Los flujos, las copias y las guías** (filas 23 y 25 a 27) en una
   solicitud aparte: `.github/workflows/` está protegido y no va con código
   (`herramientas/plan-en-la-solicitud.ts:69-77`). Se construyen y se ensayan
   en la base desechable de las copias; encenderlos espera a que un
   administrador contrate el plan Team y cargue lo suyo (A2 y A3). Cuando la
   lista ya vive afuera, una solicitud de código reescribe el comentario de
   `control.olvido` (fila 20) y la fila «Supabase no responde» de la guía del
   administrador (fila 27).
7. **Las páginas legales** (filas 1 y 2) se construyen y se prueban con un
   documento de prueba que vive solo en las pruebas.
8. **La maqueta** (fila 12) después de #600; **las pantallas** (filas 10,
   33 y 34) después de la maqueta aprobada, de #526 y de las tareas de R12
   que rehacen Entrar, Postular y Publicar (T42, T43, T64 a T66). #592, #593,
   #595 y #598 tocan los mismos archivos (`trabajos.tsx`, `editar-aviso.tsx`,
   `entrar.tsx`, `cuenta.tsx`, `talento.json`), #595 y #598 también
   `integrantes.tsx` (donde vive `SumarLocal`), y #526 `raiz.tsx` (donde vive
   `enlacesDelPie`): R21 va después.
9. **Los textos del abogado,** al final (fila 1 con sus documentos, filas 3,
   7 y 11): después de A1 y de todo lo anterior del punto 1 (decisión 8).

## Lo que se construye

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| 1 | Los documentos legales: un archivo por versión de la privacidad y de cada parte de los términos (`documentos/es-PE/privacidad/1.md`, `terminos-persona/1.md`, `terminos-negocio/1.md`) y su registro (`documentos/registro.json`: documento, país, número, desde cuándo rige, si es de fondo, huella y la clave de «qué cambió»). Un convertidor propio de títulos, párrafos y listas, sin librería nueva | `paquetes/textos` | RF-TAL-34 |
| 2 | Las páginas `/privacidad/` y `/terminos/` (dos secciones, persona y negocio, cada una con su versión y su fecha), en HTML fijo armado al compilar, sin JavaScript, con `MarcoDeEntrada`. No suman peso a las demás páginas (RF-TAL-27) | `aplicaciones/talento/vite.config.ts` (junto a `delCatalogo`), `paquetes/ui-web` | RF-TAL-34 |
| 3 | Los enlaces: en el pie de cada página (`raiz.tsx`, `enlacesDelPie`), en la entrada antes del botón de Google (`entrar.tsx`) y en la `/cv` de R17 cuando exista | `aplicaciones/talento/src/rutas/`, `talento.json` | RF-TAL-34 |
| 4 | Las versiones en la base: `empleo.terminos_version` (catálogo: parte, país, número, desde cuándo rige, si es de fondo, huella), sembrada desde el registro por migración. Reglas: la versión 1 de cada parte y país es de fondo; una versión nueva de una serie rige después de todas las anteriores de esa serie (un disparador al insertar, con un candado por parte y país), así el número y la fecha van en el mismo orden; y una versión no cambia después de nacer, salvo su `estado` (un disparador, como el de `control.olvido`) | migración de Talento | RF-TAL-34 |
| 5 | Las aceptaciones: `empleo.terminos_aceptados` (clase `persona`: cuenta, versión, cuándo, `olvidado_en`; una por cuenta y versión) y `empleo.terminos_aceptados_por_negocio` (libro: negocio, versión, cuándo; quién, en `creado_por`; una por negocio y versión). Cada una apunta a su versión con una llave de tres columnas (id, parte y desde cuándo rige), con la parte fija en cada tabla, y una regla exige que se aceptó cuando ya regía | migración de Talento | RF-TAL-34 |
| 6 | Aceptar: `empleo.aceptar_terminos_de_persona(op_id, pais, numero)`, que empieza con el candado de la persona (`empleo.trabar_persona_viva`, como postular), y `empleo.aceptar_terminos_del_negocio(op_id, pais, numero)`, que pide `talento.publicar_avisos`. Buscan el `op_id` antes de revisar si la versión rige, y solo aceptan la versión que rige; repetidas, dejan una fila y responden la misma aceptación | migración de Talento | RF-TAL-34 |
| 7 | El freno: `empleo.exigir_terminos(parte, pais)` nace con la base de los términos, sin que nadie la llame, para que las rutas y las pantallas conozcan su código (un CV nuevo, con la versión vigente en el detalle). «Rige» y «posterior» se miden por la fecha desde la que rige cada versión. Desde la solicitud de los textos, `empleo.postular` y `empleo.publicar_aviso` la llaman en todos sus caminos (publicar, renovar, volver de la pausa del RUC), siempre después de buscar su `op_id`: sin una aceptación igual o posterior a la última versión de fondo que rige, no siguen | migración de Talento; la que redefine postular y publicar, con `-- reemplaza:`, va con los textos (decisión 8) | RF-TAL-34 |
| 8 | Olvidar a la persona vacía la cuenta de sus aceptaciones y las deja `eliminado` | `empleo.olvidar_persona_de` | RF-TAL-34, RF-TAL-16 |
| 9 | Rutas y contratos: lo que rige, en los catálogos públicos (con caché; el contrato `Catalogos` de `modulos/empleo/contratos/aviso.ts:198-210` lo suma por parte); una lectura privada, sin caché, de si la cuenta o el negocio ya aceptó; aceptar, con `op_id`; el código nuevo, traducido donde #588 reúne los errores | `modulos/empleo/contratos/`, `modulos/empleo/servidor/` | RF-TAL-34 |
| 10 | Las pantallas: una casilla propia sin marcar, aparte del consentimiento, en postular y en los dos caminos de publicar (`guardar` y `publicarOtraVez` de `editar-aviso.tsx`), solo si falta aceptar. Manda solo la versión que pintó, sin el `Math.max` de `trabajos.tsx:238-239`. Ante un cambio de fondo, una línea dice qué cambió. Postular muestra la versión del consentimiento y de los términos que la persona acepta, y su postulación, la que aceptó: hoy no la muestra, y espera a #526 | `aplicaciones/talento/src/` (la pieza de postular que deje #526), `talento.json` | RF-TAL-34, RF-TAL-08 |
| 11 | El consentimiento del abogado como versión 2: fila nueva de `empleo.consentimiento_version`, su clave en `talento.json` y su huella en `paquetes/textos/pruebas/consentimientos-congelados.ts`, que la prueba de #616 pide a toda clave de esa tabla. La versión 1 no cambia | migración de Talento, `paquetes/textos` | RF-TAL-08, RF-TAL-34 |
| 12 | La maqueta: el pie, la entrada (sin «Al entrar acepta los Términos…», `persona.js:675`), la casilla en postular y en publicar, y la segunda pregunta de olvidar (fila 33) | `prototipos/talento-rediseno/` | RF-TAL-34, RF-TAL-16 |
| 13 | El inventario, `datos-personales.json`, junto a `destinatarios.json`. `tablas`: cada columna marcada, en qué bases existe, de quién es, para qué, cuánto tiempo (una clave de la política o una regla escrita) y qué pasa al olvidar. `lugares`: qué, para qué, cuánto tiempo, país, empresa, encendido o apagado (con su condición) y el archivo que lo prueba. La copia de cada noche figura apagada hasta el plan Team, y su plazo dice cómo se destruyen de verdad las copias (las 4 más nuevas se quedan siempre). Lo que el repositorio no confirma dice «por confirmar» | `arquitectura/consultas/` | RNF-PRI-06, RNF-PRI-04 |
| 14 | Las columnas, por base: las marcadas `[personal]` o `[sensible]` de cada base de `BASES`, comparadas en los dos sentidos con `tablas`. La falla nombra la columna y la base | `paquetes/base/pruebas/inventario-de-datos-personales.test.ts` | RNF-PRI-06 |
| 15 | Los lugares: campos completos; cada empresa, en `destinatarios.json`, y al revés; un lugar encendido, con una empresa que la lista nombra; la región de la base, igual a `REGIONES_DE_LOS_DATOS` (`aplicaciones/servidor/src/despliegue/region.ts:24`); todo flujo con conexión a una base real, nombrado; el registro del servidor (`modulos/identidad/servidor/registro.ts`), nombrado; cada plazo que cita una política, sembrado en `empleo.politica` | `herramientas/inventario-de-datos-personales.test.ts` | RNF-PRI-06 |
| 16 | `destinatarios.json` al día: sale Fly.io (también de su prueba, `herramientas/destinatarios.test.ts:20-23`); entran GitHub, con lo que ya recibe hoy (las máquinas de sus flujos que ven datos de la base real: el aislamiento, la carga del padrón, las migraciones; decisión 11), y Zoho (el buzón del equipo). La copia de cada noche y la lista de afuera se suman a lo que recibe GitHub cuando se encienden (T76) | `arquitectura/consultas/`, `herramientas/` | RNF-PRI-03 |
| 17 | La regla de BD-13 en el verificador del monorepo: un nombre que sugiere un dato de una persona pide `[personal]`, `[sensible]` o `[no personal]`. La lista de nombres es un dato, como en `sistema/` | `paquetes/base/verificador.ts` | RNF-PRI-06 |
| 18 | Las marcas que faltan (decisión 12): `[personal]` y estadísticas 0 en el nombre del local, en `empleo.operacion.huella` y `empleo.operacion_de_persona.huella`, y en `control.olvido.resumen`. Las cuatro columnas ya existen en la base real, y `SET STATISTICS 0` no borra el resumen que ya hay: cada migración lo vacía antes de apagarlo (BD-17), con una forma comprobada en la imagen `supabase/postgres` 17. Los dos sueldos de un aviso, `empleo.aviso_opcion.sueldo` y `empleo.opcion_publicada.sueldo`, que señaló la regla de la fila 17, llevan `[no personal]` y no llevan estadísticas 0: una migración de Talento cambia solo sus comentarios (decisión 12) | migración común (el nombre del local) y de Talento (lo demás) | RNF-PRI-06 |
| 19 | Los papeles: la pregunta en `06-antes-de-unir.md` («¿guarda o manda un dato personal a un lugar nuevo? El inventario lo dice en el mismo cambio»), copiada en `.github/pull_request_template.md`; `empleo.md:239-250` enlaza el inventario; `empleo.md:282` y `:286` dejan de nombrar a Fly. RNF-PRI-06 ya nace con este plan | `arquitectura/`, `.github/pull_request_template.md` | RNF-PRI-06 |
| 20 | `control.olvido` suma su tipo (`cuenta` o `local`), `not null` y sin valor por omisión: la migración pone `cuenta` a las filas que ya hay y quita el valor por omisión en el mismo cambio, así una fila nueva sin tipo se rechaza. En la misma migración toma la forma de una tabla de control que solo se anexa, como `control.acceso_retirado` (fila 37): `estado` siempre `activo` por una regla, los candados `inmutable` e `inmutable_al_vaciar` siempre encendidos y su nombre en `TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN`. Lo usa el local olvidado (fila 30). Su comentario se reescribe con otra migración cuando la lista ya vive afuera (fila 23). Los accesos retirados no van aquí: van en su propia tabla (fila 37, decisión 25) | migración de Talento | RF-TAL-16 |
| 21 | Un rol que solo ejecuta la función que lee `control.olvido` y `control.acceso_retirado` (id, tipo, huella, cómo quedó y día), para el flujo que exporta, y las de la fila 22. Se anota con su dueño en `ROLES` de `destinos.ts` | migración de Talento, `paquetes/base/destinos.ts` | RF-TAL-16, RNF-PRO-05 |
| 22 | `empleo.volver_a_olvidar(lista)`: primero revisa la lista entera y la rechaza entera si una entrada no tiene id, tipo conocido, huella de 64 letras, día válido o, en los accesos, un «cómo quedó» de su tipo. Después vuelve a aplicar, en el orden de su id, cada acceso retirado que `control.acceso_retirado` no tiene: si la fila de la copia todavía da más acceso que el que dice la entrada, con el núcleo de su tipo (fila 38); y anota la entrada con su mismo id, la haya aplicado o no (decisión 25). Después, por cada huella de `control.olvido` que la tabla no tiene, la cuenta o el local cuya huella coincide, con el mismo núcleo que olvidar (`empleo.olvidar_persona_de` y el del local, fila 29), y la anota con su mismo id y el día que trae la lista, también si ya estaba olvidado o no existía; devuelve, por tipo, cuántas aplicó, cuántas ya estaban y cuántas no existían; repetible (cambio del 28-dic-2026: el orden es por tipo, y se puede llamar por partes; «Lo que cambió al construir la solicitud 4», a, i y j). `empleo.olvidos_pendientes(lista)` (cambio del 28-dic-2026: recibe además las dos últimas entradas de la copia; e): una cuenta está pendiente si algún dato de `empleo` todavía la nombra (perfil, postulaciones, operaciones, aceptaciones), no por `control.cuenta`, que sigue activa en una integrante olvidada (`identidad.olvidar_cuenta` conserva su nombre y su correo); un local, si no tiene `olvidado_en`; y toda entrada de la lista que su tabla no tiene, sea del tipo que sea. Dice además lo de `control.olvido` y de `control.acceso_retirado` que la lista perdió, y las entradas de la lista anotadas, por el tiempo de su id, más de un día antes de la última que la copia tiene en su tabla, medida en la copia como llegó, antes de migrar, y que esa tabla no tiene: como esas tablas solo se anexan, son un archivo alterado o equivocado, y el flujo se detiene y lo dice en vez de aplicarlas. Dos funciones de las cuentas: una cierra todas las sesiones (decisión 16) y otra cancela, sin correo, todas las invitaciones pendientes (decisión 25). Solo las ejecuta el rol del flujo | migración de Talento, también la de las sesiones y las invitaciones: llena tablas de las cuentas y #578 no la deja en una común (hallazgo 10), así que suma su línea a `DERIVA_PERMITIDA` | RF-TAL-16 |
| 23 | La lista afuera: un archivo de entradas con su id, su tipo (`cuenta` y `local` de los olvidos; `membresia`, `equipo`, `postulacion`, `entrevista`, `bloqueo` y, desde el 29-dic-2026, `aviso` y `direccion` de los accesos), su huella, cómo quedó (en los accesos) y su día, en `coddvisor-copias` (decisión 13). Un flujo revisado la exporta cada hora y al empezar toda restauración, y la copia de cada noche la lleva. Se niega a escribir si la lista nueva no contiene la anterior, medida por id en los accesos y por huella y tipo en los olvidos, o si una entrada no tiene la forma de la fila 22. Escribe solo si el archivo sigue en la versión que leyó (si cambió, vuelve a leer y a unir), y los flujos que la escriben comparten un grupo de concurrencia (decisión 14) | `.github/workflows/`, `sistema/herramientas/copias/` | RF-TAL-16, RNF-PRO-05 |
| 24 | La puerta fuera de la base: un secreto de las funciones con el que `/api` responde 503 con un texto del catálogo. La puerta lo lee en cada pedido, no al armar la app (decisión 15) | `aplicaciones/servidor/`, `talento.json` | RF-TAL-16 |
| 25 | El flujo «Restaurar la base de Talento», en dos partes con el botón de Supabase en medio. Parte 1: cerrar la puerta (el secreto, volver a desplegar la función y varios 503 seguidos), exportar si la base responde, y exportar otra vez pasado el tiempo máximo de un pedido. Parte 2, en el entorno `talento`: anotar la última entrada de `control.olvido` y de `control.acceso_retirado` en la copia como llegó, migrar a `main`, leer la lista (si no puede, sigue cerrado y dice por qué), volver a olvidar, vencer lo vencido, cerrar las sesiones y cancelar las invitaciones pendientes, comprobar y abrir. «Preparar la base de Talento» se niega mientras queden olvidos pendientes; fuera de una restauración, exporta antes de comprobar | `.github/workflows/` (nuevo y `preparar-talento.yml`) | RF-TAL-16, RNF-PRO-05 |
| 26 | El ensayo: en la base desechable de las copias, después de copiar, olvidar a B, dar de baja a una integrante C, cerrar el rol del equipo de D como hoy se cierra, con una migración (una de prueba, que la parte 2 vuelve a correr al migrar), que E retire su postulación, que el equipo retire un aviso y que deje de dar por verificada una dirección (cambio del 29-dic-2026); restaurar y volver a olvidar: B queda olvidada, C de baja, el rol de D cerrado, la postulación de E retirada y vacía, el aviso retirado, la dirección sin verificar, y la invitación pendiente de la copia cancelada. Y una entrada vieja que la copia no tiene detiene el flujo. Corre en cada solicitud que toca las copias o las migraciones, como el trabajo «ensayo» de `copias-de-respaldo.yml`; una corrida queda anotada en la solicitud | `sistema/herramientas/copias/` | RF-TAL-16 |
| 27 | Las guías: «Si hay que restaurar de verdad» de las copias (`sistema/herramientas/copias/LEEME.md`); en la guía del administrador (`aplicaciones/servidor/supabase/LEEME.md`), el paso 2, que dice que A7 espera al plan Team y al registro abierto de Supabase Auth apagado, y la fila «Supabase no responde», que manda al flujo de restaurar; `empleo.md:98` y `:250`; `bases-por-producto.md`, paso 4; `talento-primer-lanzamiento.md:91` deja volver a olvidar en RF-TAL-16 y no en RNF-SEG-04 | documentos. La guía del administrador vive en `aplicaciones/` y no va con los flujos (orden, pasos 2 y 6) | RF-TAL-16 |
| 28 | El local olvidado: `nucleo.establecimiento` suma `olvidado_en`; el nombre y la dirección aceptan vacío solo si está olvidado; reglas «olvidado: calle, distrito, código y nombre vacíos, y `eliminado`» y «vacío solo si olvidado»; un disparador `enable always` impide quitar la fecha, volver a llenarlo o reactivarlo (decisión 20). Es la forma de la tabla, sin llenar nada: #578 la deja en una común | migración común, `-- contraer:` acotada | RF-TAL-16, RF-TAL-32 |
| 29 | La puerta `identidad.olvidar_locales(op_id)` y su núcleo `identidad.olvidar_local_de(negocio, local)`: con el candado `identidad.integrantes\|negocio`, solo si es la única persona; cancela las invitaciones pendientes; vacía la calle, el distrito, su código y el nombre de cada local y lo deja `eliminado` con su fecha de olvido; rehace la huella de `agregar_local` sin el nombre, la dirección, el distrito ni su código, como la de invitar deja la suya sin el correo (y la de `corregir_local`, si R20 ya la unió). No nombra nada de `empleo` ni de las tablas de control de Talento: eso lo hace la fila 30, porque `identidad` no lee `empleo` | migración de Talento: llena tablas de las cuentas y #578 no la deja en una común (hallazgo 10); suma su línea a `DERIVA_PERMITIDA` | RF-TAL-16 |
| 30 | Lo de Talento, por un disparador de empleo sobre el local olvidado (como en R20). Rechaza el olvido que pide una cuenta cuya huella no está en `control.olvido` con tipo `cuenta`: borrar la dirección pide haber pedido antes que la olviden (el sistema, que vuelve a olvidar sin cuenta, pasa). Cierra todo aviso del negocio que no esté cerrado (borrador, en revisión, publicado, pausado o rechazado) y su cara pública, y retira su caso de la cola; cancela por el negocio las citas en el local que no pasaron (las llamadas siguen). Para eso usa un núcleo sin puerta, que no pide contexto ni `op_id` y toma el candado `empleo.publicaciones\|negocio`, y que la puerta de cerrar (o el cierre de R8) y la de cancelar llaman también. Vacía la huella de `control.direccion_verificada` del local y le pone su `olvidado_en` (decisión 20), y anota el local en `control.olvido` con tipo `local`. Vacía las palabras de la dirección de todo aviso del negocio (`empleo.direccion_de_aviso.palabras`): el enlace sigue abriendo por su código, y la dirección que da el servidor sale sin palabras (decisión 17). Un disparador nuevo de `empleo.direccion_de_aviso` deja cambiar solo eso, y solo a vacío; el código y el aviso no cambian nunca. El dueño de la función del disparador recibe permiso de cambiar solo esa columna (`grant update (palabras)`), no la tabla; el comentario de la tabla deja de decir que «no cambia», con su nota, y `../../../bases/02-base-de-datos.md` suma esta excepción a «Olvidar a una persona es vaciar». Es el lugar donde la segunda entrega pone el veto de negocio pausado | migración de Talento, con su `-- contraer:` para la huella de `control.direccion_verificada`; su función suma su línea a `DERIVA_PERMITIDA` (decisión 22) | RF-TAL-16, RF-TAL-31 |
| 31 | Vetos en lo que ya existe: proponer o aceptar una cita en un local olvidado, verificar su dirección; `empleo.mi_entrevista` sin dirección; `empleo.guardar_aviso` lee el local con `for share` (hoy lo lee sin candado después de insertar el aviso, `foto/empleo.sql:2202-2210`), así espera al olvido que tiene la fila tomada y después lo ve eliminado, o el olvido espera a que el aviso se guarde y lo cierra; el contrato del caso del equipo acepta el nombre y la dirección vacíos (`modulos/empleo/contratos/equipo.ts:73-74`). Los vetos toman el mismo candado que el núcleo del olvido (el del local de R20, si llega antes; si no, `empleo.publicaciones\|negocio`) | migración de Talento, `modulos/empleo/contratos/` | RF-TAL-16 |
| 32 | La ruta `POST /api/negocio/locales/olvidar` y lo que cierra: `empleo.uso_del_local` con el contrato que planea R20 (avisos abiertos, citas pendientes); si R20 ya la unió, se usa la suya | `modulos/identidad/servidor/`, `modulos/empleo/servidor/` | RF-TAL-16 |
| 33 | La pantalla: en Mi cuenta, después de olvidar, la segunda pregunta, aparte, solo a la única persona. Nombra los locales, cuántos avisos se cierran y cuántas citas se cancelan, lo que queda (el nombre del negocio, su razón social y su RUC; la dirección en las copias de cada noche, unos {dias} días mientras las copias salgan cada noche y más si dejan de salir, y en lo ya impreso o compartido) y que no se deshace. `{dias}` es un parámetro del texto, no un número escrito en él: su valor vive en un solo lugar del monorepo, y una prueba falla si no es el plazo de las copias (`LIMITES.diasQueSeGuarda`, `sistema/herramientas/copias/configuracion.mjs:154`, más una noche) | `aplicaciones/talento/src/rutas/cuenta.tsx`, `talento.json` | RF-TAL-16 |
| 34 | Un negocio sin locales: `GET /api/negocio` con la lista vacía, Mi cuenta dice que sume un local para publicar (ya existe «sumar local», `SumarLocal` en `integrantes.tsx:477`), y publicar lo pide: `empleo.publicar_aviso`, con `-- reemplaza:`, rechaza con un código propio el aviso cuyo local no está activo, en sus tres caminos (publicar, renovar y volver de la pausa del RUC); si R20 ya unió su veto, se usa el suyo. «Sumar local» todavía no traduce CV192, el error del distrito (nota en #603): si ese arreglo no llegó, se coordina con quien lo tenga, sin hacerlo dos veces | `modulos/identidad`, `aplicaciones/talento`, migración de Talento | RF-TAL-32 |
| 35 | El contrato para el paso 12 de las bases: un local olvidado viaja en la ficha como olvidado, el ERP vacía su copia y nunca lo devuelve; el ERP no ofrece borrar la dirección hasta entonces | `../../../propuestas/bases-por-producto.md` | RF-TAL-16 |
| 36 | La segunda entrega: pausar un negocio, abrir y cerrar Talento, los buscadores | Segunda parte de este plan, en su propia solicitud (decisión 23) | RF-TAL-01, RF-TAL-28, RF-TAL-33, RF-TAL-35 |
| 37 | Los accesos retirados (decisión 25): `control.acceso_retirado`, de clase `control`, que solo se anexa. Cada entrada es una fila que dejó de dar acceso a datos de quienes postulan, o de dejar que un negocio les escriba: su id (UUIDv7, que la lista de afuera lleva y volver a olvidar reusa); su tipo (`membresia`, `equipo`, `postulacion`, `entrevista` o `bloqueo`); en `resumen`, el SHA-256 del id de la fila que una restauración busca en la copia (la membresía, la fila del equipo, la postulación o la entrevista; en un bloqueo, la postulación desde la que se bloqueó; cambio del 28-dic-2026: cada postulación de la persona a ese negocio), `[personal]` y estadísticas 0 por lo mismo que la decisión 12; cómo quedó, de una lista cerrada por tipo (`membresia`: `suspendida`, `de_baja` o `sin_rol`; `equipo`: `cerrado`; `postulacion`: `retirada`; `entrevista`: `cancelada_por_persona`, `cancelada_por_negocio` o `cancelada_por_coddvisor`; `bloqueo`: `bloqueado`); el día, en UTC, en que el acceso deja de valer; cuándo se anotó; y `estado`, siempre `activo` por una regla. La misma fila puede tener varias entradas: dos bajas el mismo día son dos. Lleva los candados `inmutable` e `inmutable_al_vaciar` siempre encendidos, y entra a `TABLAS_DE_CONTROL` y a `TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN` del verificador, con su porqué en BD-16 de `../../../bases/02-base-de-datos.md`, que aprueba un administrador; al inventario; y, con #578, a `DESTINOS` como de Talento. La anota un disparador de cada módulo sobre sus propias tablas, en la misma transacción que el cambio, como `identidad.copiar_membresia` escribe `control.membresia_de_cuenta`: de `identidad`, sobre `identidad.membresia` (pasa a `suspendida` o a `de_baja` por cualquier camino) y sobre `identidad.asignacion` (un rol activo se archiva: `sin_rol`, con la huella de su membresía); de `control`, sobre `control.equipo_coddvisor` (una fila que daba acceso deja de darlo; el día es el de su `vigente_hasta`, o el de hoy si sale de `activo`); de `empleo`, sobre `empleo.postulacion` (pasa a `retirada` o, desde el 28-dic-2026, sale de su lista), `empleo.entrevista` (pasa a `cancelada`, con el lado que canceló) y `empleo.bloqueo` (nace). Un disparador no anota si ya hay una entrada del mismo tipo, huella y cómo quedó con `creado_en` igual a `now()`, el comienzo de su transacción: así volver a olvidar, que anota antes de aplicar, no deja dos. Nunca se usa una variable de la sesión para eso | migración de Talento; los disparadores de `identidad` y de `control` están sobre tablas de las cuentas y sus funciones suman su línea a `DERIVA_PERMITIDA` (decisión 22) | RF-TAL-16, RNF-PRI-06 |
| 38 | Los núcleos que vuelven a quitar cada acceso, uno por tipo, sin contexto, sesión ni `op_id`. Cada uno sale de la puerta de hoy, que pasa a llamarlo con `-- reemplaza:`: un solo lugar dice qué es quitar cada acceso. Cada uno firma el negocio de la fila con `nucleo.firmar_contexto(negocio, null)` (cambio del 28-dic-2026: no todos sin cuenta; c) y vuelve al contexto de quien llamó, como `identidad.olvidar_cuenta` (las tablas de `identidad` tienen la seguridad por fila forzada y ningún rol la salta), y comprueba cuántas filas cambió. `membresia`: `identidad.quitar_acceso_de(negocio, membresia, hacia)`, con el candado `identidad.integrantes\|negocio`, hace lo que hoy hace `identidad.cambiar_situacion` al suspender o dar de baja (archiva los roles si es de baja, cambia la situación y cancela sin correo las invitaciones pendientes que mandó, hallazgo 11) y, con `sin_rol`, archiva los roles activos; nunca toca al dueño principal, que cuenta aparte; el negocio de la membresía sale de `control.membresia_de_cuenta`, que no tiene seguridad por fila. `equipo`: el cierre de la decisión 16, con `vigente_hasta` al empezar el día de la entrada si la fila valía más allá. `postulacion`: lo que hoy hace `empleo.retirar_postulacion` después de revisar quién pide. `entrevista`: el núcleo sin puerta de la fila 30, que cancela con el lado de la entrada. `bloqueo`: lo que hoy hace `empleo.bloquear_negocio` después de revisar quién pide, con la cuenta de la postulación. Y `identidad.cancelar_invitaciones_pendientes()`, negocio por negocio, con lo que hoy hace `identidad.cancelar_invitacion` después de revisar quién pide, sin correo | migración de Talento: llenan tablas de las cuentas (hallazgo 10); las de `identidad` suman su línea a `DERIVA_PERMITIDA` | RF-TAL-16 |
| 39 | El aviso retirado, un tipo más de los accesos retirados (decisión 26; cambio del 29-dic-2026). `control.acceso_retirado` y la lista de afuera aceptan el tipo `aviso`, con la huella del id del aviso y `como_quedo` siempre `retirado`, sin el motivo. Lo anota un disparador de `empleo` cuando un caso de `control.revision_del_equipo` pasa a `retirada_por_el_equipo`. Lo conocen también `empleo.leer_la_lista_de_olvidados`, `empleo.filas_de_la_lista`, `empleo.volver_a_olvidar` y `empleo.olvidos_pendientes`. La fila que se busca en la copia es la del aviso con cara pública (`control.aviso_publicado_de`) o la del que esperaba al equipo (un caso `primer_aviso` o `aviso_retirado` pendiente): ninguna de las dos tablas tiene seguridad por fila. Un aviso que está en las dos sale una sola vez (`union`, no `union all`). Dentro de su tipo va por su id, como los demás, y su tipo va después de `bloqueo` y antes de `membresia` | migraciones de Talento, la primera con `-- contraer:` (cambia la regla de `como_quedo`) | RF-TAL-16, RF-TAL-17 |
| 40 | El núcleo que retira un aviso, `empleo.retirar_aviso_de(negocio, aviso, cuenta, motivo)`, sacado de `empleo.resolver_revision`, que pasa a llamarlo con `-- reemplaza:` (decisión 26; cambio del 29-dic-2026). Al restaurar corre sin cuenta y con un motivo propio, `retirado_al_restaurar`, que nace `inactivo` en `empleo.motivo_del_equipo`: el equipo no lo puede elegir y el negocio lee su texto. `empleo.resolver_dice_quien` acepta resolver un caso sin quién solo con ese motivo, con una entrada `aviso` de ese aviso en `control.acceso_retirado` y desde `pendiente`; un caso ya resuelto no toma ni deja ese motivo; y una regla exige que un caso con ese motivo no diga quién. `empleo.publicar_aviso` manda a la cola, como `primer_aviso`, un aviso sin cara pública que tiene una entrada `aviso` | migraciones de Talento, `talento.json` | RF-TAL-16, RF-TAL-17 |
| 41 | La dirección que el equipo deja de dar por verificada, otro tipo de los accesos retirados (decisión 27; cambio del 29-dic-2026). `control.acceso_retirado` y la lista de afuera aceptan el tipo `direccion`, con la huella del id del local y `como_quedo` siempre `revocada`. Lo anota un disparador de `empleo` cuando nace una marca de `control.direccion_verificada` que dice que no está verificada. Lo conocen las mismas cuatro funciones que el tipo `aviso`; el local se busca en las marcas activas de `control.direccion_verificada`, que no tiene seguridad por fila, una vez por local. El núcleo `empleo.quitar_la_verificacion_de(negocio, local)`, sin cuenta, toma el candado de su puerta (`empleo.direccion\|negocio\|local`) y, si la última marca activa dice que está verificada, anexa otra que dice que no, con la huella de esa marca, la fuente nueva `al_restaurar` y la hora del reloj, no el día de la entrada (manda la más reciente: con el día, la buena de ese mismo día ganaría); si no, responde que ya estaba. Dos reglas de la tabla: la fuente es `equipo` o `al_restaurar`, y una marca `al_restaurar` nunca verifica ni dice quién. `empleo.direccion_solo_vacia_quien` acepta que nazca sin quién solo con esa fuente y con una entrada `direccion` de ese local en `control.acceso_retirado`. Su tipo va después de `aviso` y antes de `membresia` | migraciones de Talento, la de la tabla con `-- contraer:` | RF-TAL-14, RF-TAL-16 |

**Módulos.** `empleo` es dueño de los términos, las aceptaciones, el freno,
volver a olvidar, lo que se cierra y se anota cuando se olvida un local, y de
los núcleos y los disparadores de sus accesos (postulación, entrevista,
bloqueo y, desde el 29-dic-2026, aviso y dirección verificada). `identidad` es dueña del local, de la puerta que lo olvida y de los
núcleos y los disparadores de sus accesos (membresía, rol e invitación); no
lee tablas de `empleo` ni las de control de Talento, y lo único que escribe
en estas es `control.acceso_retirado`, desde los disparadores de sus propias
tablas, como ya escribe `control.membresia_de_cuenta`. Cada módulo anota lo
suyo: ninguno pone un disparador sobre la tabla de otro para eso. `empleo`
cuida lo suyo del local con disparadores, como en R20
(`../r20-los-locales-del-negocio/plan.md:11-13`). No cambia la tabla de
dependencias de `../../../bases/05-modulos.md`. Al teléfono no baja nada. El
negocio no personaliza nada: las versiones y sus fechas son datos de
Coddvisor, por país, y el plazo de aviso previo es un dato con fecha.

**Las dos bases.** Llega también a `coddvisor-gestion`, por
`migraciones-comun/`, la forma de lo de las cuentas que esta entrega cambia:
la marca del nombre del local (fila 18) y el local olvidado, con su fecha, sus
reglas y su disparador (fila 28). Así el ERP tiene un local que sabe estar
olvidado. No llegan las funciones de las cuentas que llenan tablas de las
cuentas, porque #578 no las deja en una común (hallazgo 10): la puerta y el
núcleo del local (fila 29), la que cierra las sesiones y cancela las
invitaciones (fila 22), los núcleos de `identidad` con las puertas que los
llaman (`cambiar_situacion` y `cancelar_invitacion`, fila 38)
y los disparadores de `identidad` y de `control` que anotan en
`control.acceso_retirado` (fila 37) van en la carpeta de Talento, cada una
con su línea en `DERIVA_PERMITIDA`. El ERP sigue con las puertas de hoy, que
hacen lo mismo sin llamar a los núcleos ni anotar, hasta que las necesite.
Tampoco llega nada de `empleo` ni de las tablas de control de Talento: ni los
términos, ni volver a olvidar, ni el tipo de `control.olvido` (fila 20), ni
`control.acceso_retirado` (fila 37), ni el disparador de la fila 30. La puerta llega a la base del ERP
cuando el paso 12 la necesite (fila 35). Lo reparte `destinos.ts` (decisión
22).

### Lo que hace un administrador

- **A1. Cargar los textos del abogado, cotejados antes.** Se cotejan con lo
  que hace `main` y con el inventario. No se cargan si falta algo de esto:
  - que el aviso de privacidad diga que lo olvidado sigue en las copias de
    cada noche hasta que salen (unos 57 días mientras las copias salgan cada
    noche; más si dejan de salir), y que esas copias van a GitHub, en Estados Unidos. Hoy no
    lo dice (hallazgo 3), y la especificación lo pide en «Terminado cuando»;
  - que digan el envío a Brasil y a Estados Unidos, quién recibe los datos, y
    que se puede borrar la dirección del local, con lo que queda;
  - que el aviso de privacidad nombre los mensajes de «Escríbanos» (RF-TAL-47),
    sus plazos y el buzón desde el que se responde, con cuánto guarda la copia;
  - que no prometan lo que Talento no hace (correo de avisos, puntaje,
    permisos aparte);
  - que traigan la razón social, el RUC y el domicilio, vacíos el 30-nov
    («Antes de abrir» de la especificación);
  - que el consentimiento de cada postulación quepa en su casilla (decisión 1).

  Si algo no calza, vuelve al abogado: la sesión no reescribe su texto. Las
  notas para el abogado van en un `*.local.md`.
- **A2. El plan Team de GitHub (decisión 13).** Lo decidió la fundadora el
  21-dic-2026. Pasar la organización al plan Team (US$ 16 al mes con 4
  integrantes, US$ 4 por integrante) es contratar: lo hace un administrador;
  ninguna sesión contrata. Con él, como pide
  `../../../propuestas/copias-de-respaldo.md:3-11`, GitHub se suma a los
  bancos de datos y al aviso de privacidad (A1). El plan Team cubre también
  lo que GitHub ya recibe hoy: las máquinas de los flujos que ven datos de la
  base real (decisión 11). Hasta entonces, la copia de cada noche y la lista de
  afuera siguen apagadas, no se invita a nadie de fuera del equipo y
  `aislamiento-talento.yml` no se lanza a mano contra la base real. Esto
  último no es una regla nueva: es la condición del 29-nov-2026 para mandar
  datos a GitHub, que vale igual para ese flujo, y la fundadora aprobó el
  plan Team el 21-dic-2026. Queda decidido por este plan; el inventario lo
  anota como condición del lugar (T9) y Riesgos lo repite.
- **A3.** Antes de A7, apagar el registro abierto de Supabase Auth (paso 2 de
  `../../../propuestas/bases-por-producto.md`): con él encendido, cualquiera
  con la llave pública suma su correo a `auth.users`, y la copia de cada noche
  lo lleva. Cargar en el entorno `copias` la conexión del rol de la fila 21,
  para el flujo que exporta cada hora; en el entorno `talento`, donde corre la
  parte 2 de restaurar, la misma conexión, lo que lee la lista en
  `coddvisor-copias` y la que toma el rol `coddvisor_trabajos`
  (`BASE_DE_DATOS_URL_TRABAJOS`, la de `coddvisor_entrada_vigia`, que está
  desde el 23-dic-2026: paso 2 de `bases-por-producto.md`). A7
  (`CODDVISOR_COPIA_TALENTO_CONEXION`), cuando A2 esté hecho.
- **A4. Las preguntas al abogado:** si un encargado puede aceptar por el
  negocio (decisión 9); si publicar la versión nueva con fecha futura basta
  como aviso previo, y con qué plazo (decisión 7); si se puede borrar la
  dirección con el negocio pausado (decisión 21). Si la huella de la lista de
  olvidados es un dato personal ya no se pregunta: se trata como tal
  (decisión 12).
- **A5.** El ensayo con un proyecto real de Supabase (T49 de R9) solo si un
  administrador lo aprueba, porque crear un proyecto es contratar. El de esta
  ronda corre en la base desechable (fila 26).
- **La lista cerrada del plano de control (BD-16).** Sin número, para no
  confundirse con los de la guía del administrador. La solicitud que la crea suma su nombre a
  `TABLAS_DE_CONTROL` y a `TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN`, y
  `control.olvido` a la segunda, con su porqué en
  `../../../bases/02-base-de-datos.md`, y un administrador lo aprueba al
  revisarla (fila 37).

## Decisiones

**1. Los textos del abogado viven en el catálogo de textos como documentos,
uno por versión.**

- Se decidió: cada versión de la privacidad y de cada parte de los términos
  es un archivo en `paquetes/textos/documentos/`, con su huella en el
  registro. El catálogo plano guarda solo lo corto: los enlaces, la casilla,
  «Versión {numero}, rige desde {fecha}», qué cambió y los errores. Las reglas
  de frases cortas no se aplican al texto del abogado, que no se reescribe:
  la excepción vale solo para esa carpeta. Como la regla vive en las bases,
  se escribe en EX-02 de `../../../bases/04-experiencia.md`, con su nota de
  cambio, en la misma solicitud que trae la excepción (T80); la skill `textos`
  y su prueba repiten lo que dice la base. El consentimiento de cada
  postulación sigue en el catálogo plano, una clave por versión, porque es la
  frase de su casilla y
  la prueba de #616 lo lee así. RF-TAL-34 ya lo dice, con su cambio del
  21-dic-2026. Es la opción que recomendó el recorrido; no se le preguntó a
  la fundadora, y se aprueba con este plan («Aclaraciones» de la
  especificación).
- Se descartó: un espacio plano aparte (`talento-legal.json`, como
  `talento-cv.json`), con una clave por párrafo. Cada versión copia cientos
  de claves, el abogado revisa un JSON y cuatro pruebas del catálogo
  necesitan excepciones (`reglas-del-catalogo.test.ts`,
  `nadie-pide-la-clave-ni-el-dni.test.ts`, `promesas-de-talento.test.ts`,
  `palabras.test.ts`). Dentro de `talento.json` pesaría en toda página
  (RF-TAL-27).
- Se rompe si: el abogado arma los textos con cláusulas que se repiten entre
  documentos y cambian juntas: ahí el catálogo plano las reparte mejor. O si
  su consentimiento no cabe en la casilla (una frase de más de 25 palabras,
  `reglas-del-catalogo.test.ts`): A1 lo ve antes de cargarlo, y se decide a la
  vista si va como documento, sin reescribirlo.

**2. Las páginas legales son HTML fijo, armado al compilar.**

- Se decidió: `/privacidad/` y `/terminos/` salen del registro y de los
  documentos al compilar, sin JavaScript, con `MarcoDeEntrada` de
  `paquetes/ui-web` pintado en ese momento. El Worker ya sirve archivos fijos
  y pone noindex en todo mientras Talento esté cerrado
  (`sistema/aplicaciones/repartidor/repartidor.ts:58-65`). Se leen aunque la
  base o las funciones estén caídas.
- Se descartó: una entrada aparte con React, como la `/cv` de R17, que suma
  JavaScript a una página que solo se lee; y una ruta más de la web, que se
  comería los unos 54 KiB de margen bajo el techo de 570 (#589).
- Se rompe si: `MarcoDeEntrada` necesita el navegador para pintarse. No se
  comprobó. La primera tarea de las páginas lo comprueba; si falla, la salida
  es la entrada aparte con React.

**3. Una serie de versiones por parte y por país; la privacidad se informa.**

- Se decidió: la privacidad, la parte de la persona y la del negocio llevan
  cada una su número y su fecha, y dicen su país, como `empleo.politica`
  (`20261209100000_empleo_postulaciones.sql:34-52`). La persona acepta la de
  su parte del país del aviso; el negocio, la del país de su empresa. La
  privacidad no se acepta ni se guarda por cuenta: qué versión regía al nacer
  una cuenta se deduce de las fechas.
- Se descartó: un solo número para el documento, porque corregir la
  cláusula de encargo del negocio obligaría a decidir en cada cambio a quién
  se le vuelve a pedir; versiones sin país, que con una segunda ley serían
  una tabla nueva y mudar filas (BD-15); y guardar la versión de la
  privacidad en cada cuenta, como `sistema/` (`sistema/aplicaciones/servicio/aviso.ts:1-17`).
- Se rompe si: el abogado exige que los términos se acepten enteros de los
  dos lados, o alguien reclama qué privacidad vio y la web se publicó tarde
  respecto a la fecha de su versión. Las dos se arreglan con una columna.

**4. La lista de versiones vive en el repositorio y se siembra en la base, con
su huella.**

- Se decidió: el registro es la fuente. Cada versión de los términos entra a
  `empleo.terminos_version` por una migración que solo agrega, con su huella.
  Una prueba con el molde de `consentimiento-en-la-base.test.ts` (#616) lee
  esa tabla en la base migrada, con cualquier estado, y exige que cada fila
  (parte, país y número) esté en el registro con la misma huella, la misma
  fecha desde la que rige y la misma marca de fondo, y que su documento dé esa
  huella. Una versión no cambia después de nacer, salvo su `estado` (fila 4):
  mover su fecha cambiaría lo que ya aceptaron. No depende del nombre de un
  archivo ni de una clave: es el hueco que #616 cierra para el consentimiento.
  Otra prueba, en `paquetes/textos`, congela la huella de cada documento ya
  publicado. La privacidad no entra a la base, porque nadie la acepta: su
  huella la congela solo esa segunda prueba.
- Se descartó: solo en la base (la página dejaría de leerse si el servidor
  cae) y solo en el repositorio (el freno quedaría en el programa y no
  sabríamos qué texto exacto se aceptó).
- Se rompe si: alguien suma una versión y olvida su migración, o la suma con
  otro nombre de archivo. La prueba lo frena igual.

**5. Aceptar es una puerta aparte; postular y publicar solo comprueban.**

- Se decidió: aceptar es un hecho propio («esta cuenta aceptó la versión 2
  el 5-ene»), con su `op_id`. Si se acepta y la postulación falla, lo
  aceptado sigue siendo cierto. Las firmas y los contratos de `postular` y
  `publicar_aviso` no cambian, y la app (RF-TAL-28) hereda el freno porque
  vive en la base.
- Se descartó: que postular y publicar reciban la versión y anoten la
  aceptación en la misma transacción. Mezcla dos hechos para ahorrar un viaje
  que ocurre la primera vez, y cambia contratos que hoy mueven #526, #594 y
  #588.
- Se rompe si: la pantalla manda una versión que no pintó, el error de
  `trabajos.tsx:238-239` (hallazgo 4 de #587). La pantalla manda solo la
  pintada y la puerta solo acepta la que rige.

**6. El freno vive dentro de las dos puertas, no en un disparador.**

- Se decidió: `empleo.exigir_terminos` en `postular` y `publicar_aviso`, en
  todos sus caminos, siempre después de buscar su `op_id`: el mismo pedido
  repetido después de que empieza a regir una versión de fondo devuelve lo
  que ya se hizo, no el código del freno. En `postular` va después del
  candado de la persona y de `operacion_de_persona_hecha`; en
  `publicar_aviso`, después del permiso y del `op_id` ya hecho, y antes del
  RUC. Aceptar, por lo mismo, busca su `op_id` antes de revisar si la versión
  rige. La segunda entrega pone delante el de negocio pausado (RF-TAL-35): un
  negocio pausado lee que está pausado, no que le faltan los términos.
- Se descartó: un disparador. Del lado de la persona alcanzaría, pero del
  lado del negocio no hay una fila que escriba todo camino de publicar
  (volver de la pausa del RUC no anexa en `empleo.publicacion_usada`), y un
  disparador al mostrar el aviso frenaría al equipo cuando aprueba en la cola.
- Se rompe si: otra ronda redefine `postular` o `publicar_aviso` (R8, R20 y
  R26 lo hacen) y deja fuera la llamada. Las pruebas de RF-TAL-34 corren
  sobre la base con todas las migraciones y fallan.

**7. Qué pide aceptar otra vez: la marca de fondo, con fecha futura para
avisar.**

- Se decidió: toda corrección es una versión nueva con su huella, y cada
  versión dice si es de fondo. Se exige haber aceptado una versión igual o
  posterior a la última de fondo que ya rige, de la propia parte; solo se
  acepta la que rige. «Rige» y «posterior» se miden por la fecha desde la que
  rige cada versión, y una regla de la tabla obliga a que cada versión nueva
  de una serie rija después de todas las anteriores (fila 4): así el número y
  la fecha van en el mismo orden, y una corrección cargada mientras espera un
  cambio de fondo no lo tapa ni cuenta como haberlo aceptado. Un cambio de
  fondo se carga con fecha futura: la página lo muestra como «rige desde…» y
  las pantallas de postular y publicar lo dicen. El plazo mínimo lo confirma
  el abogado (A4) y queda como dato.
- Se descartó: que toda versión pida aceptar, que lo pediría por una coma;
  esperar a que Talento tenga correo, porque hoy no avisa por ningún canal
  (`promesas-de-talento.test.ts`); y regir por el número más alto ya vigente,
  como `empleo.consentimiento_version` (`foto/empleo.sql:241`), con el que una
  corrección de número mayor y fecha anterior tapa para siempre al cambio de
  fondo que espera.
- Se rompe si: el abogado dice que publicarlo en la página no basta como
  aviso previo (Ley 29571, `../../propuestas/talento-terminos-privacidad-y-libro.md:105`).
  La salida sin costo ya existe: sin aceptar, la persona sigue viendo y
  retirando lo suyo, y puede pedir que la olviden. También si hay que
  corregir el texto vigente mientras espera un cambio de fondo: la corrección
  rige recién después de él, o se vuelve a cargar el cambio de fondo como una
  versión nueva que la incluye.

**8. El freno llega con los textos.**

- Se decidió: las tablas, las puertas, las rutas, las páginas y las pantallas
  se construyen y se prueban con versiones sembradas dentro de las pruebas.
  La solicitud de los textos del abogado siembra la versión 1 de cada serie,
  carga el consentimiento como versión 2, pone los enlaces y redefine
  `postular` y `publicar_aviso` con el freno. Nunca hay freno sin una versión
  que rija.
- Se descartó: unir el freno antes, que frenaría todo postular y publicar del
  ensayo hasta que llegue el texto; y un freno que no exige nada mientras no
  haya versión, que es un caso especial que deja pasar a quien llegue el día
  en que falte una fila.
- Se rompe si: los textos se demoran y el equipo invita a alguien de fuera
  igual. RF-TAL-34 lo prohíbe («De fábrica»), y la lista para abrir también.

**9. Quién acepta por el negocio, y los negocios que ya publicaron.**

- Se decidió: cualquier integrante con `talento.publicar_avisos`, como dice
  RF-TAL-34, y queda quién en `creado_por`. Los negocios del ensayo los
  aceptan al publicar o renovar, y sus avisos de hoy siguen. Si al invitar la
  primera tanda hay negocios de fuera del equipo con avisos publicados, su
  lista sale de una consulta y se les piden fuera del sistema.
- Se descartó: solo la dueña principal, que frena a un encargado que quiere
  publicar hoy; y frenar la lectura de postulaciones hasta aceptar, que
  RF-TAL-34 no pide.
- Se rompe si: el abogado dice que un encargado no representa al negocio para
  aceptar el encargo de datos (A4). Se arregla con una condición en la
  puerta, no con una tabla.

**10. El inventario es un archivo de datos que la máquina compara con las dos
bases.**

- Se decidió: `arquitectura/consultas/datos-personales.json`, junto a
  `destinatarios.json` y cruzado con él. Abarca las dos bases de `BASES` y lo
  que está fuera de ellas; `sistema/` y el sitio siguen en sus documentos,
  nombrados fuera de alcance. Su prueba nombra RNF-PRI-06, el requerimiento
  nuevo; RNF-PRI-04 sigue con su constancia, que cita el inventario. La regla
  de RNF-PRI-06 promete solo lo que la máquina comprueba (las columnas
  marcadas, los nombres que sugieren un dato personal, los flujos con conexión
  a una base real, el registro del servidor y el cruce con la lista de quién
  recibe datos) y deja lo demás a la pregunta nueva de `06-antes-de-unir.md`.
- Se descartó: sacarlo solo de las marcas `[personal]`, que no dicen país,
  plazo ni empresa de lo de fuera (la mitad de lo que pide R21); una tabla en
  `empleo.md`, que sirve solo a Talento; un caso nuevo en RNF-PRI-03, que
  esconde el inventario en «la lista de quién recibe datos»; y pasar
  RNF-PRI-04 a prueba, porque un trámite ante la autoridad no se prueba.
- Se rompe si: alguien guarda un dato personal en una columna sin marca y con
  un nombre que la regla de la fila 17 no conoce. Lo cubre la pregunta nueva
  de `06-antes-de-unir.md`.

**11. Lo que la máquina revisa fuera de la base.**

- Se decidió: que cada lugar tenga todos sus campos; el cruce con
  `destinatarios.json` en los dos sentidos; que la región sea
  `REGIONES_DE_LOS_DATOS` y no una copia de ella; y que todo flujo de
  `.github/workflows/` que usa una conexión a una base real figure como lugar
  y diga si ve datos personales. Es por donde hoy salen datos a Estados Unidos
  sin que nadie lo anote: `aislamiento-talento.yml`, lanzado a mano desde
  `main`, lee los dos primeros negocios reales en una máquina de GitHub
  (`.github/workflows/aislamiento-talento.yml:7` y `:117-121`), y la carga del
  padrón también corre ahí (`../../../modulos/empleo.md:247`). Por eso GitHub
  entra a `destinatarios.json` encendido, con lo que ya recibe (fila 16), y un
  lugar encendido tiene que tener su empresa en la lista. También son lugares
  el registro del servidor y de la base, que guarda Supabase y al que olvidar
  no llega (`modulos/identidad/servidor/registro.ts:1-6`); el esquema `auth`,
  que la copia de cada noche lleva (`sistema/herramientas/copias/LEEME.md:43`)
  y que queda vacío solo con el registro abierto de Supabase Auth apagado (A3);
  y el registro de los flujos de GitHub.
- Se descartó: revisar también los enlaces del Worker y su registro por
  pedido, que ya fijan las pruebas de su despliegue
  (`sistema/herramientas/repartidor/despliegue.ts:142`); y anotar GitHub
  apagado hasta el plan Team, que contradice lo que ya corre.
- Se rompe si: un servicio nuevo recibe datos sin flujo ni dependencia (una
  integración que se prende en un panel). Lo cubre la pregunta de 06.

**12. Las columnas sin marca.**

- Se decidió: `[personal]` y estadísticas 0 en el nombre del local, en las
  dos huellas de operación de empleo (SHA-256 sin secreto de lo pedido, con
  el celular, la fecha de nacimiento o un mensaje) y en
  `control.olvido.resumen`. Esa huella es el SHA-256 sin secreto del id de la
  cuenta, y una integrante olvidada conserva su cuenta con su nombre y su
  correo (`identidad.olvidar_cuenta`, `foto/identidad.sql:1862`): quien lee
  `control.olvido` y `control.cuenta`, o tiene una copia, calcula la huella de
  cada cuenta y sabe quién pidió que la olviden y cuándo. Es un dato personal
  seudónimo. La prueba de olvidar exceptúa `control.olvido` a la vista, con
  ese porqué, y el inventario anota la lista de afuera como dato personal en
  GitHub, que el plan Team cubre (decisión 13). Las cuatro columnas ya existen
  en la base real: cada migración vacía su resumen antes de apagarlo (BD-17),
  con una forma que se comprueba en la imagen `supabase/postgres` 17 (por
  ejemplo, cambiar la columna a su mismo tipo, que borra su fila de
  `pg_statistic`), y una prueba lo exige. Firmar las huellas de empleo con el
  secreto de la base, como la de identidad, queda para su propia solicitud.
  Los dos sueldos de un aviso, `empleo.aviso_opcion.sueldo` y
  `empleo.opcion_publicada.sueldo`, que la regla de la fila 17 señaló al
  implementar T14, llevan `[no personal]`, sin estadísticas 0: son la oferta
  del negocio para el puesto, que fija antes de saber a quién contrata, se
  publican y no dicen lo que cobra una persona. La prueba de la cara pública
  (`aviso-publicado-personal.test.ts`) exige a cada columna copiada la misma
  marca que su origen, también a los sueldos. (Modo cambio del 22-dic-2026.)
- Se descartó: dejarlas como están, con lo que el inventario mentiría; y
  `[no personal]` en `control.olvido.resumen` porque «tras olvidar apunta a
  una cuenta sin datos», que no es cierto para quien es o fue integrante de un
  negocio. En los sueldos se descartó `[personal]`, que metería un dato
  personal en el libro `empleo.aviso_version.contenido`, que copia los
  sueldos y solo se anexa (BD-10, RNF-PRI-01); y sacar «sueldo» de la lista
  de nombres de la regla, con lo que la planilla del ERP se quedaría sin
  aviso.
- Se rompe si: la forma de vaciar el resumen no sirve en la base real (otra
  versión de PostgreSQL, un permiso que falta). La prueba lo dice antes de
  unir, y la migración no se aplica hasta tener otra. En los sueldos, si
  alguna tabla anota a quién se contrató o un sueldo acordado: entonces el
  sueldo de esa opción dice lo que cobra una persona.

**13. La lista de olvidados, fuera de la base: en el repositorio privado de
copias, con el plan Team de GitHub.**

- Se decidió: lo decidió la fundadora el 21-dic-2026 («Aclaraciones» de la
  especificación; `../../propuestas/talento.md`, «Lo que se decidió el 21 de
  diciembre de 2026»). Un archivo en `coddvisor-copias` (GitHub), que escribe
  un flujo revisado con el rol de la fila 21. La organización pasa al plan
  Team (US$ 16 al mes con 4 integrantes, US$ 4 por integrante,
  `../../../propuestas/copias-de-respaldo.md:3-11`), que
  cumple la condición del 29-nov-2026 y enciende también la copia de cada
  noche que #601 ya construyó. Lo contrata un administrador (A2); ninguna
  sesión contrata. Sin eso no se invita a nadie de fuera del equipo.
- Se descartó: GitHub gratis, que dependía de que el abogado dijera que la
  huella de la lista no es un dato personal y dejaba apagada la copia de cada
  noche; otra base de Supabase de la misma organización, que se pierde con la
  cuenta o con una factura impaga, justo cuando hace falta restaurar; y
  Cloudflare, que ya recibe datos como encargado, pero suma una llave en los
  flujos y no se comprobó si su almacén pide contratar.
- Se rompe si: el día de invitar a la primera persona de fuera el plan Team
  no está contratado o las copias siguen apagadas. Entonces el punto 3 no se
  cumple y no se invita («Antes de abrir» de la especificación).

**14. Qué guarda la lista y cada cuánto se exporta.**

- Se decidió: por entrada, su id (el de su fila en `control.olvido` o en
  `control.acceso_retirado`, un UUIDv7 que dice cuándo se anotó), el tipo
  (`cuenta` o `local` de los olvidos; `membresia`, `equipo`, `postulacion`,
  `entrevista` o `bloqueo` de los accesos retirados, decisión 25; y `aviso` y
  `direccion`, desde el 29-dic-2026, decisiones 26 y 27), el SHA-256
  del id de la fila (igual que `control.olvido`), en los accesos cómo quedó,
  y el día en UTC (`(now() at time zone 'UTC')::date`), que es el mismo en
  toda máquina sin depender de la zona del servidor. Se exporta cada hora, al
  empezar toda restauración si la base responde, y con la copia de cada
  noche. El flujo se niega a escribir si la lista nueva no contiene la
  anterior (por id en los accesos; por huella y tipo en los olvidos, que son
  únicos por huella), o si una entrada no tiene la forma de la fila 22:
  volver a olvidar anota con el mismo id y el mismo día que trae la lista, y
  una entrada no cambia. Medir por id deja que la misma membresía tenga dos
  bajas el mismo día: son dos entradas. Dos flujos escriben el mismo archivo
  (el de cada hora y la parte 1 de restaurar): cada uno escribe solo si el
  archivo sigue en la versión que leyó (la API de contenidos de GitHub lo
  rechaza si cambió, y un envío sin forzar también); si cambió, vuelve a leer
  y a unir. Además comparten un grupo de concurrencia. El tipo deja lugar a
  lo que la segunda entrega necesite que una restauración no deshaga (un
  negocio pausado), sin construirlo ahora.
- Los números: con 100 000 personas y un 5 % que pide olvido al año son unas
  5 000 entradas de olvido al año [estimado]. Los accesos retirados son más:
  con 1 000 negocios, unas 50 000 postulaciones al año, de las que se retira
  una de cada diez, y unas 20 000 entrevistas, de las que se cancela una de
  cada tres, más unas 2 000 bajas, suspensiones y cambios de rol, suman unas
  14 000 entradas al año, unas 2 por hora [estimado]. Cada entrada ocupa unos
  200 bytes: con 1 000 negocios, unos 3 MB al año; con 100 000 negocios,
  unos 300 MB al año, y GitHub no acepta un archivo de más de 100 MB.
- Se descartó: exportar solo con la copia de cada noche, que pierde a quien
  se olvidó entre la copia y la caída (el caso nuevo de RF-TAL-16); escribir
  por la cola en cada olvido, que mete una llave de fuera en la base para
  ganar menos de una hora; un HMAC, que suma una llave que se puede perder
  sin proteger nada; medir por huella, tipo y día, que junta en una sola
  entrada dos bajas de la misma membresía el mismo día y deja la segunda sin
  volver a aplicar; y medir por la versión de la fila, que después de
  restaurar vuelve a empezar desde la de la copia: una entrada de antes de
  esa restauración, con una versión alta, parecería posterior a lo que la
  copia siguiente ya tiene bien.
- Se rompe si: se pierde el proyecto entero dentro de la hora en que alguien
  pidió que lo olviden. Se pasa a la cola cuando ese número crezca. O si la
  lista llega a unos 50 MB, que con unos 15 000 negocios pasa en un año
  [estimado]: antes de eso se parte en un archivo por mes, que la
  restauración lee entero, y la prueba de la exportación mide el tamaño.
  Hay otro tope, más lejos: `empleo.olvidos_pendientes` recibe la lista entera
  en un solo valor, y la base no acepta uno de más de 256 MB, cerca de un
  millón de entradas [estimado]. (Sumado el 28-dic-2026.)

**15. La puerta cerrada mientras se restaura.**

- Se decidió: un secreto de las funciones de Supabase que el flujo pone antes
  de restaurar; con él, `/api` responde 503 con un texto del catálogo, y la
  función `trabajos` no corre (sumado el 28-dic-2026). Se quita solo cuando la
  comprobación pasa. Hoy el servidor lee su entorno una
  sola vez, al arrancar cada copia de la función
  (`aplicaciones/servidor/src/edge/servir.ts:47-51` y `:86`): una copia ya
  encendida no vería un secreto nuevo. Por eso la puerta lo lee en cada
  pedido, y además el flujo vuelve a desplegar la función después de ponerlo
  y no sigue hasta ver varios 503 seguidos. Como un pedido que ya había
  entrado puede terminar después, la parte 1 exporta la lista otra vez pasado
  el tiempo máximo de un pedido: un olvido que confirmó una copia vieja
  mientras se exportaba queda en esa segunda exportación. En un proyecto
  nuevo la copia no trae contraseñas y el servidor no entra hasta «Preparar
  la base de Talento», que se niega mientras queden olvidos pendientes.
- Se descartó: que la base se niegue sola (la copia física trae los roles y
  sus contraseñas, y Vault se restaura con la base); una variable del Worker,
  que pide publicarlo; restaurar siempre en un proyecto nuevo, más caro y
  más lento; y fiarse del primer 503, que puede venir de una copia nueva
  mientras otra, ya encendida, sigue atendiendo sin puerta.
- Se rompe si: alguien aprieta «Restore» en el panel sin la parte 1 del
  flujo. Solo lo frena la guía. O si el proveedor no hace llegar un secreto
  nuevo a una copia encendida aunque se lea en cada pedido [proveedor, sin
  confirmar]: lo cubren el nuevo despliegue y la segunda exportación.

**16. Restaurar además vence lo vencido, cierra las sesiones y no se detiene
por el equipo.**

- Se decidió: antes de abrir, el flujo corre
  `empleo.trabajo_anonimizar_vencidos` (los perfiles sin uso no se anotan en
  `control.olvido`, `20261211110000_empleo_trabajos.sql:354-360`). Devuelve
  cuántas filas vació en cada fase y un cursor (`foto/empleo.sql:4856` y
  `:5081-5090`): se llama otra vez con el cursor que devolvió hasta que vuelve
  vacío, como el trabajador de `aplicaciones/servidor/src/trabajos.ts`. La
  ejecuta solo `coddvisor_trabajos`,
  que se toma con la conexión de la vigía (`BASE_DE_DATOS_URL_TRABAJOS`,
  como en `preparar-talento.yml:127`), así que la parte 2 corre en el entorno
  `talento`, donde vive esa conexión (A3). Después cierra todas las sesiones
  y cancela todas las invitaciones pendientes con la función de la fila 22
  (la copia devuelve las sesiones que se cerraron después, y una invitación
  pendiente en la copia pudo aceptarse después, decisión 25). Volver a
  olvidar aplica primero los accesos retirados de la lista (decisión 25) y
  después los olvidos: así un rol que se cerró
  después de la copia ya está cerrado cuando se vuelve a olvidar a su
  persona. Si igual una persona olvidada tiene en la copia un rol vigente del
  equipo (CV072), porque su cierre no está en la lista (se cerró antes de que
  existiera el disparador de la fila 37), volver a olvidar cierra el
  rol, la olvida y lo anota: el rol ya se había cerrado antes de olvidarla.
- Se descartó: esperar la próxima vuelta del reloj, con la que un negocio
  vuelve a leer lo que la ley ya pedía vaciar; y detenerse ante CV072, que
  deja Talento cerrado por un caso ya resuelto.
- Se rompe si: hay muchas cuentas por vencer y la corrida se alarga. Con la
  puerta cerrada no se ve, solo tarda.

**17. Borrar la dirección: qué se borra y qué queda.**

- Se decidió: lo decidió la fundadora el 21-dic-2026 («Aclaraciones» de la
  especificación; RF-TAL-16, RF-TAL-31 y RF-TAL-32 lo dicen). Se vacían la
  calle, el distrito, el código del distrito y el nombre de cada local, que
  queda `eliminado` con su fecha de olvido, y las palabras de la dirección de
  todo aviso del negocio (`empleo.direccion_de_aviso.palabras`, `[personal]`,
  con el puesto y el distrito; FA, 2026-12-21). El enlace se busca solo por
  su código (`modulos/empleo/servidor/rutas.ts:88-106`): el viejo, con sus
  palabras, sigue abriendo, y la dirección que da el servidor sale sin
  palabras (`rutas.ts:88-89`). Los avisos ya cerrados guardan su distrito
  solo para quien postuló, que lo ve en su postulación; el público no lo ve,
  porque un aviso que dejó de estar a la vista no muestra ningún dato suyo en
  su enlace (RF-TAL-31, `rutas.ts:659-670`). RF-TAL-31 dice que la dirección
  no cambia mientras el aviso exista: suma la excepción de las palabras, con
  su nota y su caso, y la tabla suma un disparador que deja cambiar solo las
  palabras y solo a vacío (fila 30). El negocio sigue activo y sin locales;
  para volver a publicar, suma uno. El nombre, la razón social y el RUC del
  negocio no se tocan, y la persona lo lee antes de confirmar.
- Lo que queda de las palabras fuera de la tabla (hallazgo 12): la dirección
  de cada pedido en el registro de la pasarela y de las funciones de
  Supabase, por un plazo que el inventario anota «por confirmar» (T9); el
  registro del Worker cuando algo falla, si Cloudflare le suma la dirección
  (sin comprobar); la caché del borde, un minuto como mucho; la copia diaria
  de Supabase y las de cada noche; lo impreso o compartido (el cartel, un
  enlace pegado en un chat); y, con Talento abierto, lo que un buscador ya
  guardó. Ninguna huella, ni las visitas por hora, ni un mapa del sitio las
  lleva. La segunda pregunta de olvidar ya dice las copias y lo impreso o
  compartido (fila 33).
- Se descartó: solo la calle, porque el distrito, con el nombre del negocio,
  dice dónde vive, y el disparador de #603 lo repone desde el código; vaciar
  también el distrito de los avisos y de las postulaciones, con lo que quien
  postuló pierde dónde postuló; y dejar las palabras, como decía antes este
  plan. Su porqué era que vaciarlas hacía que los enlaces dejaran de abrir, y
  no era cierto: el enlace se busca solo por su código, y la dirección ya
  admite palabras vacías (`direccion_de_aviso_palabras_validas`,
  `foto/empleo.sql:277`). Dejarlas guardaba el distrito del local olvidado en
  una columna que no le sirve a quien postuló ni al público. (Corrección del
  21-dic-2026, al revisar el plan, y respuesta de la fundadora del mismo día.)
- Se rompe si: el distrito es tan chico que, junto con el nombre del negocio,
  ubica a la persona en un aviso cerrado que alguien guardó o en un cartel ya
  impreso. O si una función futura (un mapa del sitio de la segunda entrega)
  guarda las palabras en otro lado: tiene que leerlas de la tabla, donde ya
  están vacías.

**18. Olvidar a la persona y borrar los locales son dos operaciones.**

- Se decidió: dos puertas, cada una con su `op_id`, ofrecidas una tras otra
  en la misma pantalla. La segunda es de `identidad`, dueña del local; lo de
  Talento (cerrar, cancelar, vaciar la huella y las palabras de la dirección
  de los avisos, y anotar el local en la lista para volver a olvidar) lo hace
  el disparador de `empleo` sobre el local
  olvidado (fila 30), en la misma transacción. Volver a olvidar un local usa
  el mismo núcleo, así que restaurar repite todo. La segunda pide la primera:
  como la ruta se puede llamar sola (una pantalla vieja, un cliente que
  repite) y borrar no se deshace, el disparador de `empleo`, que sí lee
  `control.olvido`, rechaza el olvido del local cuando lo pide una cuenta que
  no está ahí con tipo `cuenta`. El sistema, que vuelve a olvidar sin cuenta,
  pasa.
- Se descartó: una sola transacción para las dos. Si el borrado falla porque
  entró otra persona, el olvido igual tiene que hacerse. RF-TAL-16 ya pide que
  se confirme aparte. Y que solo la pantalla ordene las dos: la puerta de
  `identidad` no puede leer `control.olvido`, que es de Talento.
- Se rompe si: una función futura olvida un local sin `olvidado_en`. No
  puede: la regla de la tabla ata lo vacío a la fecha, y el disparador de
  empleo se dispara con ella.

**19. Quién es otra persona, y qué pasa con las invitaciones, las citas y los
avisos.**

- Se decidió: cuentan las membresías activas y suspendidas; las de baja no.
  Las invitaciones pendientes se cancelan en la misma operación y la
  pantalla lo dice antes. Todo se revisa con el candado
  `identidad.integrantes|negocio`. Las citas en el local que no pasaron se
  cancelan por el negocio y cuentan como cualquier cancelación (RF-TAL-14,
  como al corregir un local en RF-TAL-32); las de llamada siguen. RF-TAL-16
  lo dice desde esta solicitud, con su caso. Se cierra todo aviso del negocio
  que no esté cerrado, en cualquier situación (borrador, en revisión,
  publicado, pausado o rechazado): uno pausado por el RUC volvería a la vista
  con el distrito del local olvidado, porque volver de la pausa no lee el
  local (`foto/empleo.sql:3817-3825`). Cerrar y cancelar no pueden usar las
  puertas que hoy existen: `empleo.cerrar_aviso` y
  `empleo.cancelar_entrevista_del_negocio` piden una cuenta y un negocio
  abiertos por el portero (CV042, `foto/empleo.sql:4502-4511`), un permiso y
  un `op_id`, y volver a olvidar corre sin cuenta. Lo hace un núcleo sin
  puerta, que hace lo mismo (cerrar el aviso y su cara pública, retirar su
  caso de la cola, cancelar la cita y contarla) con el candado
  `empleo.publicaciones|negocio`; las puertas, y el cierre de R8 si #594 ya
  se unió, lo llaman. Una prueba vuelve a correr cuando llegue R8. Proponer y
  aceptar una cita toman el mismo candado que el núcleo (el del local de R20,
  si llega antes), así una cita que nace mientras se olvida el local no queda
  pendiente en un local vacío.
- Se descartó: que una invitación pendiente impida borrar (en el plan gratis
  no puede haberla: el tope cuenta las pendientes, `../../../modulos/identidad.md:317-320`),
  y obligar a cancelar cada cita antes, que agrega pasos a quien se está
  yendo.
- Se rompe si: la dueña pide borrar en el mismo instante en que otra persona
  acepta su invitación. Gana la primera en tomar el candado: o se borra y la
  invitación ya no vale, o se rechaza porque ya no es la única.

**20. El local olvidado no vuelve, y sus huellas tampoco.**

- Se decidió: `olvidado_en` en `nucleo.establecimiento`, con las reglas en la
  forma de las tablas de empleo (`_presente` y `_olvido`, `foto/empleo.sql`)
  y un disparador `enable always` que no deja quitar la fecha, volver a
  llenar ni reactivar. `establecimiento_nombre_presente` y
  `establecimiento_lugar_presente` pasan a valer solo para un local no
  olvidado. La migración lleva `-- contraer:` acotada a los dos `not null`
  (`nombre` y `direccion`), como `20261207170000_distrito_por_nombre.sql:6`.
  La huella de `control.direccion_verificada` hoy no acepta vacío (`not null`
  y una regla de 64 letras, `foto/control.sql:164-194`) y su disparador solo
  deja cambiar quién marcó. No es un libro, así que la excepción de los libros
  de BD-10 no le sirve: la tabla suma `olvidado_en`, la huella acepta vacío
  solo con esa fecha (con su `-- contraer:` acotada, en la migración de
  Talento), y el disparador deja vaciarla y ponerle la fecha una sola vez. La
  huella de `agregar_local` en `identidad.operacion` se rehace sin el nombre,
  la dirección, el distrito ni su código, como la de invitar
  (`20261212090000_integrantes.sql:161`), y lo mismo la de `corregir_local`
  si R20 ya la unió.
- Se descartó: un valor de relleno, que «Dar acceso por invitación» ya
  descartó (`../../../funciones/2026-12-12-dar-acceso-por-invitacion/plan.md:346`);
  un vacío sin fecha, que se confundiría con «falta la dirección» de una sede
  del ERP que esa función planea; y dejar las huellas, que con el secreto de
  la base confirman una dirección adivinada.
- Se rompe si: alguien escribe en la tabla con el dueño de la base fuera de
  una migración. Con #615, la aplicación ya no puede; hoy `coddvisor_app`
  todavía tiene `INSERT` y `UPDATE` (`foto/nucleo.sql:111`), y el disparador
  `enable always` lo frena igual.

**21. Negocio que usa el sistema de gestión, y negocio pausado.**

- Se decidió: hoy no hay negocios en el sistema de gestión (la base no
  existe) ni pausas (RF-TAL-35 es de la segunda entrega), así que no se
  construye su condición. El veto vive en el disparador de la fila 30: la
  segunda entrega le suma «no si el negocio está pausado», y el paso 12, «no
  si usa el sistema de gestión» (fila 35).
- Se descartó: construir ahora una fecha de «usa el sistema de gestión» que
  siempre diría que no.
- Se rompe si: el ERP tiene su primer negocio antes de que el paso 12 sume su
  condición.

**22. Cada migración va a la carpeta que diga `main`, con una fecha
posterior a la última.**

- Se decidió: si #578 ya está en `main`, cada migración va a la carpeta que
  `paquetes/base/destinos.ts` le dé a lo que crea, cambia o nombra. Con el de
  #578 al 21-dic-2026 (hallazgo 10):
  - a `paquetes/base/migraciones-talento-comunidad/`: todo lo de `empleo`
    (filas 4 a 8, 11, 22, 30, 31 y 34, también las palabras de la dirección
    de los avisos y su disparador), las tablas de control de Talento (el
    tipo de `control.olvido`, fila 20; la fecha y la excepción de
    `control.direccion_verificada`, fila 30; `control.acceso_retirado`, fila
    37, que suma su línea en `DESTINOS` junto a `control.olvido` y su nombre
    en la regla 6 de `../../../bases/02-base-de-datos.md`), el rol del flujo
    (fila 21), las marcas de las huellas de empleo, de
    `control.olvido.resumen` y de los dos sueldos de un aviso (fila 18), y
    las funciones de las cuentas que
    llenan tablas de las cuentas: la puerta y el núcleo del local (fila 29),
    la que cierra las sesiones y cancela las invitaciones (fila 22), los
    núcleos de `identidad` con `cambiar_situacion` y `cancelar_invitacion`,
    que los llaman (fila 38), y las funciones de los disparadores de
    `identidad` y de `control` que anotan en `control.acceso_retirado` (fila
    37). Cada una de esas funciones, y la del disparador de `empleo` sobre
    `nucleo.establecimiento` (fila 30), que #578 deja en las cuentas, suma su
    línea, con su porqué, a `DERIVA_PERMITIDA`, como
    `nucleo.distrito_de_la_lista`, que #578 tuvo que mover a la carpeta de
    Talento por lo mismo;
  - a `migraciones-comun/`: solo la forma de lo de las cuentas que las dos
    bases comparten: el local olvidado, con su fecha, sus reglas y su
    disparador (fila 28), y la marca del nombre del local (fila 18).

  La puerta de la fila 29 no anota en `control.olvido`: lo hace el disparador
  de empleo (fila 30), porque `identidad` no lee `empleo`. Si #578 no está en
  `main`, todo va a `paquetes/base/migraciones/`, y la que llegue segunda
  mueve sus archivos con `git mv` y vuelve a sellar. La fecha va después de la
  última de `main` al implementar (CT-01): hoy, `20270104090000` (los
  distritos, #603). #615 trae `20270104100000` y #594, de `20270105090000` a
  `20270105170000`: si se unen antes, la de R21 va después de esas.
- Se descartó: la puerta y el núcleo del local en `migraciones-comun/`, que
  la revisión de destinos de #578 rechaza: busca en todo el código, también
  dentro de las funciones, y una común que llena una tabla de las cuentas
  falla con «una común llena solo tablas de las dos bases» (lo mismo pasa con
  los núcleos de `identidad` y con las puertas que los llaman); escribir también
  el local olvidado (la tabla) en la carpeta de Talento, que dejaría de
  comparar el local entre las dos fotos y dejaría al ERP con un local que no
  sabe estar olvidado cuando llegue el paso 12; y una puerta común que anote
  en `control.olvido`, que la revisión de destinos rechaza porque una común
  no nombra nada de una sola base.
- Se rompe si: #578 se une a mitad de una solicitud de R21 ya revisada: hay
  que mover, volver a sellar y volver a revisar. O si su `destinos.ts` o su
  deriva cambian antes de unirse (un mensaje de su deriva ya sugiere que una
  tabla de las cuentas cambie solo en la base pública): manda lo que esté en
  `main`, y esta lista se corrige a la vista. Cuando el ERP necesite la
  puerta (paso 12), la suma a su base con su propia migración.

**23. Este plan va en dos partes.**

- Se decidió: este plan es la primera entrega. La segunda (fila 36) se
  escribe como «Segunda parte» de este mismo plan, en su propia solicitud,
  antes de sus tareas, como un cambio del plan en modo cambio
  (`../../../funciones/LEEME.md`): quien la aprueba pone al día la única línea
  «Aprobó:» del plan con sus iniciales y la fecha nueva. No hay un segundo
  «Aprobó», que `herramientas/funciones.ts` no leería: lee solo la primera
  línea que empieza así. La especificación sigue siendo una, como la aprobó FE
  («La ronda va en dos entregas»), con los cambios del 21-dic-2026 que se
  aprueban con este plan.
- Se descartó: partir la ronda en dos, que obliga a volver a aprobar la
  especificación para lo mismo; planear las dos ahora, cuando la segunda
  depende de R12 y de lo que deje esta entrega; y un «Aprobó» por parte, que
  pide cambiar el formato común y `funciones.ts` en su propia solicitud.
- Se rompe si: la segunda parte no llega antes de abrir. Las tareas de esta
  parte no cubren RF-TAL-01, 28, 33 y 35, y `pnpm funciones` no lo frena: lo
  dice la fila 36, a la vista. Lo que una restauración deshace además de los
  olvidos ya no espera a la segunda parte: los accesos retirados después de
  la copia se vuelven a aplicar en esta entrega (decisión 25; FA,
  2026-12-21), así que invitar a la primera persona de fuera con la copia
  encendida no depende de la segunda parte. Las pausas de negocio sí son de
  ella, que les suma su tipo (fila 36). (Cambio del 29-dic-2026: los avisos que
  el equipo retiró y las direcciones que dejó de dar por verificadas no la
  esperan; van en esta entrega, decisiones 26 y 27.)

**24. Los disparadores de R20 no frenan el olvido de un local.**

- Se decidió: R20 (aprobada, sin unir) planea en `empleo` vetos sobre el
  local (no quitarlo con un aviso abierto o una cita pendiente, no corregir la
  dirección con una cita pendiente) y un traspaso del distrito nuevo al aviso
  publicado y a las postulaciones en curso. Olvidar un local lo quita
  (`eliminado`) y le vacía el distrito, justo lo que esos disparadores miran:
  el veto correría antes que el cierre de la fila 30, y el traspaso copiaría
  un vacío a una columna que no lo acepta, o dejaría el distrito «de antes» en
  las postulaciones. Por eso los vetos y el traspaso de R20 no actúan sobre un
  local que se olvida (`new.olvidado_en is not null` en su condición): el
  cierre de los avisos y la cancelación de las citas los hace el disparador
  de la fila 30 en la misma transacción. La solicitud que se una segunda, R20
  o la del local olvidado, suma esa condición, con su caso.
- Se descartó: ordenar los disparadores por su nombre, que se rompe en
  cuanto alguien suma o renombra uno; y que el olvido cierre los avisos antes
  de tocar el local desde `identidad`, que no puede leer `empleo`.
- Se rompe si: R20 cambia sus vetos antes de unirse y su condición ya no mira
  el local que se actualiza. `olvidar-locales.test.ts` corre con un aviso
  abierto y una cita pendiente, con R20 en `main` y sin ella, y lo dice.

**25. Lo que una restauración deshace además: todo acceso que se quitó se
anota en una tabla y se vuelve a quitar con una sola regla.**

- Se decidió: lo decidió la fundadora el 21-dic-2026: una restauración no
  devuelve el acceso que se quitó después de la copia, y se cierra en esta
  entrega («Aclaraciones» de la especificación; RF-TAL-16). La revisión del
  plan mostró que la baja y el rol del equipo no son los únicos caminos:
  suspender, cambiar de rol, aceptar una invitación que la copia tiene
  pendiente y, del lado de quien postula, retirar una postulación, cancelar
  una entrevista y bloquear al negocio también quitan acceso, y una copia
  anterior lo devuelve (hallazgo 11). La decisión se aplica igual a todos,
  con una sola forma:
  - Una tabla, `control.acceso_retirado` (fila 37). Cada entrada es una fila
    que dejó de dar acceso, con su id, su tipo, la huella de la fila, cómo
    quedó y el día. Cinco tipos cubren los caminos: `membresia` (baja,
    suspensión y cambio de rol, que deja `sin_rol` a la membresía del rol de
    antes), `equipo`, `postulacion` (retirarla), `entrevista` (cancelarla,
    por cualquiera de los tres lados) y `bloqueo`.
  - Lo anota un disparador de cada módulo sobre sus propias tablas, no las
    puertas: así entra todo retiro, también el que llegue por un camino que
    hoy no existe (RF-NEG-12, «Suspender en todos»), y ningún módulo pone un
    disparador sobre la tabla de otro (como `identidad.copiar_membresia`).
    Para no anotar dos veces lo que volver a olvidar ya anotó, el disparador
    mira si hay una entrada igual con `creado_en = now()`, el comienzo de su
    transacción; una variable de la sesión podría quedar puesta para la
    transacción siguiente.
  - Un núcleo por tipo (fila 38), el mismo que usa la puerta de hoy. Sale de
    la puerta en un commit que solo ordena, y el que lo usa para volver a
    olvidar va después (`CLAUDE.md`, «Pruebas primero»: un commit ordena o
    cambia lo que hace, nunca los dos).
  - Una regla para volver a aplicar. Al restaurar, volver a olvidar recorre,
    en el orden de su id, cada entrada de la lista que
    `control.acceso_retirado` no tiene; si la fila de la copia todavía da más
    acceso que el que dice la entrada, la quita con su núcleo; y anota la
    entrada con su mismo id, la haya aplicado o no. Al terminar, la tabla
    tiene todo lo que tiene la lista, y «olvidos pendientes» hace una sola
    pregunta para todos los tipos: ¿hay en la lista una entrada que la tabla
    no tenga? Una entrada que la copia ya tiene pasó antes de la copia, y lo
    que la copia diga después (volver a invitarla, por ejemplo) vale. Una
    fila que la copia no tiene cuenta como «no existía». Una migración que se
    vuelve a correr al restaurar y cierra un rol deja otra entrada, con el
    día de hoy: no hace daño, porque volver a aplicar no cambia lo que ya no
    da acceso, y la medida de lo alterado se toma en la copia como llegó,
    antes de migrar (fila 25).
  - Las invitaciones no se anotan: restaurar cancela, sin correo, toda
    invitación pendiente, junto con cerrar las sesiones (decisión 16). Una
    invitación pendiente es una llave para entrar, y la copia no sabe si se
    usó después: si se aceptó después de la copia y a esa integrante se la
    dio de baja, la copia la tiene pendiente, y aceptarla otra vez
    devolvería el acceso que la baja quitó.
  - Lo que pasó después de la copia y daba acceso (reactivar a una
    suspendida, volver a invitar, darle un rol nuevo) se pierde, como todo
    lo demás de esas horas, y se pierde hacia el lado seguro: sin acceso.
    Quien administra el negocio lo vuelve a dar.
  - La lista de afuera lleva estas entradas con las de `control.olvido`, en
    el mismo archivo y con la misma forma (decisión 14). `control.olvido`
    pasa a tener la forma de una tabla que solo se anexa, como esta, en la
    misma migración que le suma el tipo (fila 20). El ensayo lo prueba
    (fila 26).
- Los números: unas 14 000 entradas al año con 1 000 negocios (decisión 14).
  Volver a aplicar busca cada fila por la huella de su id, una vez por tipo
  y solo si hay entradas que la tabla no tiene: con 5 millones de
  postulaciones son 5 millones de huellas calculadas una vez por
  restauración, unos segundos [estimado]. Las membresías se buscan en
  `control.membresia_de_cuenta` y las filas del equipo en su tabla, que no
  tienen seguridad por fila, sin abrir cada negocio. Cancelar las
  invitaciones recorre los negocios: con 100 000, una firma de contexto por
  negocio, menos de un minuto [estimado].
- Se descartó:
  - anotarlas en `control.olvido` con su tipo, como el local.
    `control.olvido.resumen` es único, porque a una cuenta se la olvida una
    sola vez (`foto/control.sql:416-432`); una membresía, en cambio, se da de
    baja, se la vuelve a invitar con la misma fila y se la da de baja otra
    vez. `control.olvido` es la lista que pide la ley, de quienes pidieron
    que los olviden; mezclarle decisiones de un negocio sobre su equipo hace
    que su comentario, su fila del inventario y la excepción de la prueba de
    olvidar digan dos cosas a la vez. Y no ahorra nada de base: las dos
    tablas viven solo en la de Talento con #578.
  - un tipo y una regla de restaurar por cada camino (baja, suspensión, rol
    cerrado, retiro), que suma reglas sueltas: cada retiro nuevo pediría su
    propia lógica al restaurar. Con una forma general, un retiro nuevo es un
    tipo, un núcleo y un disparador, y la regla no cambia.
  - anotar también las invitaciones, que pide encontrarlas negocio por
    negocio entre tablas con la seguridad por fila forzada para hacer lo
    mismo que restaurar ya puede hacer entero: cancelarlas.
  - la opción (b), esperar a la segunda parte y no invitar a nadie de fuera
    hasta que llegue, porque las tandas de invitados empiezan antes.
- Se rompe si:
  - una restauración deshace una decisión que no quedó anotada como acceso
    retirado: un aviso que la revisión del RUC pausó
    (`empleo.anotar_verificacion_de`) después de la copia vuelve a la vista. La
    pausa la vuelve a poner la revisión del RUC en su vuelta siguiente, que con
    4 800 negocios tarda hasta un día. (Cambio del 29-dic-2026: aquí estaba
    también el aviso que el equipo retiró, como pregunta a la fundadora. FA
    decidió sumarlo antes de abrir: decisión 26.)
  - llega una puerta que cede el dueño principal (RF-TAL-38). El núcleo de
    `membresia` nunca le quita el acceso al principal de la copia, porque
    dejaría al negocio sin dueño (CV034): lo cuenta aparte y la restauración
    lo dice. La ronda que traiga esa puerta decide.
  - quien cambió de rol después de la copia queda sin rol al restaurar: el
    rol nuevo nació después y se perdió con la copia. Entra al negocio sin
    leer nada hasta que se lo vuelvan a dar.
  - un rol del equipo con fecha de cierre futura se cierra al empezar el día
    de su `vigente_hasta`, en UTC: unas horas antes que la fecha exacta,
    hacia el lado seguro.
  - la lista crece más de lo estimado (decisión 14).

**26. Un aviso que el equipo retiró después de la copia se vuelve a retirar al
restaurar, y la lista no dice por qué se retiró.** (Cambio del 29-dic-2026.)

- Se decidió: lo decidió FA el 29-dic-2026, antes de abrir y no con las pausas
  de la segunda entrega. Sin esto, el aviso vuelve a la vista, el negocio vuelve
  a leer a quienes postularon y a escribirles, y ninguna comprobación lo dice.
  Con la forma de la decisión 25, es un tipo, un disparador y un núcleo más:
  - **Qué se anota.** Cada vez que un caso pasa a `retirada_por_el_equipo`, un
    disparador `after update of situacion` anota una entrada `aviso` con la
    huella del id del aviso, `retirado` y el día. No es `enable always`: la copia
    se carga con los disparadores apagados y uno así correría igual.
  - **Sin el motivo.** El id de un aviso es público (sale en la lista de
    trabajos), así que aquí la huella no esconde nada: quien tenga la lista de
    afuera sabe qué aviso se retiró. Con el motivo sabría además que ese negocio
    «cobra a quien postula» o «discrimina», también si es una persona natural, y
    la lista no se borra nunca. Al restaurar, el caso y el aviso llevan un motivo
    propio, `retirado_al_restaurar`, con un texto que dice que el equipo ya lo
    había retirado (por ejemplo: «Ya lo habíamos retirado. Revise el puesto, las
    tareas y el sueldo.»). No nombra los reportes: RF-TAL-17 no deja que el
    negocio sepa que lo reportaron.
  - **Sin quién.** La base no deja resolver un caso sin decir quién
    (`empleo.resolver_dice_quien`), y eso se perdió con la copia. No se inventa a
    nadie ni se guarda en la lista. El motivo `retirado_al_restaurar` es la única
    excepción, y va atado por los dos lados: un caso con ese motivo no puede
    decir quién, y solo se acepta si `control.acceso_retirado` tiene una entrada
    de ese aviso, y solo al pasar de `pendiente` a `rechazada` o a
    `retirada_por_el_equipo`. Un caso nunca nace con ese motivo, y uno ya resuelto,
    también uno al que se le vació quién pasados los años, ni lo toma ni lo deja.
    Ninguna puerta lo puede usar: nace `inactivo`, y el equipo solo
    elige motivos activos. Tampoco se anota `control.lectura_del_equipo`.
  - **Un solo núcleo.** `empleo.retirar_aviso_de` sale de `resolver_revision` en
    un commit que solo ordena, con sus pasos en el orden de hoy: el candado
    `empleo.publicaciones|negocio`; el caso, trabado; los casos que esperaban,
    rechazados; el aviso, `rechazado`; la cara pública, trabada; sus
    postulaciones, trabadas en orden de id; la cara pública, cerrada con la hora
    de después de esperar; el caso, retirado; y las entrevistas vigentes,
    canceladas por Coddvisor. Al restaurar, el núcleo abre un reporte, antes de
    cerrar la cara pública, solo si el aviso tiene cara pública, su versión no está
    ya retirada y no hay uno pendiente; y lo resuelve por el mismo camino: nunca
    nace un caso ya resuelto. Si no, solo rechaza lo que esperaba
    (`empleo.retiro_sin_pendientes` no deja abrir un reporte de un aviso ya
    retirado).
  - **Lo que en la copia esperaba al equipo se rechaza,** aunque el aviso no
    tenga cara pública o su versión ya estuviera retirada. Si no, otra persona del
    equipo lo aprobaría sin saber que ya se había retirado. El núcleo responde
    «ya estaba» solo si no había nada que retirar ni nada que rechazar.
  - **Lo que en la copia era un borrador no vuelve solo.** Nadie sabe de qué
    negocio es (la huella no lo dice y `empleo.aviso` pide su negocio firmado),
    así que cuenta como «no existía»; pero `empleo.publicar_aviso`, cuando el
    negocio lo publica, busca su huella: si está y el aviso no tiene cara
    pública, va a la cola aunque el negocio ya esté aprobado. Entra como
    `primer_aviso` y no como `aviso_retirado`: esa puerta compara cuántos retiros
    hay con cuántas vueltas se aprobaron, y una vuelta sin su retiro haría que el
    retiro siguiente se saltara la cola.
- Los números: el retiro es raro (un aviso de cada mil [estimado]: con 100 000
  negocios, unos cientos al año), así que la lista no crece por esto. Al
  restaurar se calcula la huella de cada aviso publicado una vez, y solo si hay
  entradas nuevas de este tipo. Publicar suma una huella y una búsqueda por
  índice (`acceso_retirado_resumen`), y solo si el aviso no tiene cara pública.
- Se descartó:
  - guardar el motivo dentro de «cómo quedó» o en su propia columna: sirve solo
    para los retiros entre la copia y la caída, y a cambio saca de la base los
    motivos de todos los retiros, para siempre.
  - una marca `resuelto_al_restaurar` en el caso: es un sí o no que cualquier
    puerta puede poner, y un descuido se volvería una decisión anónima válida. El
    motivo ya lo dice, y la entrada de la lista lo respalda.
  - mandar el aviso a la cola en vez de retirarlo: el negocio seguiría leyendo a
    quienes postularon, porque eso solo lo corta el retiro.
  - que cada lectura consulte la lista: suma una huella a lecturas frecuentes, y
    la cara pública seguiría a la vista.
  - meterlo en la solicitud 4, que ya está construida y revisada.
- Se rompe si:
  - después de retirarlo el negocio lo corrigió y el equipo aprobó la vuelta: al
    restaurar queda retirado, porque la corrección se perdió con la copia y lo
    que hay es el texto de antes. El negocio lo corrige y lo publica otra vez.
  - se restaura una copia de antes de esta solicitud: los retiros de antes de que
    el disparador existiera no están anotados. Con Talento cerrado no hay a
    quién le importe; desde que abra, toda copia es posterior.
  - se pierde el proyecto entero dentro de la hora del retiro, antes de que la
    lista salga (decisión 14).
  - quien lee el caso espera los reportes: los de después de la copia, y quién
    decidió, se perdieron con ella. El motivo del caso dice en la base que fue al
    restaurar; la pantalla no lo muestra.
  - un borrador que vuelve por la cola dice «Primer aviso del negocio»: el equipo
    no ve que ya se había retirado y decide por el texto. Es tan raro que no
    justifica cambiar el contrato ni la pantalla.

**27. Una dirección que el equipo dejó de dar por verificada después de la copia
vuelve a quedar sin verificar al restaurar.** (Cambio del 29-dic-2026.)

- Se decidió: lo decidió FA el 29-dic-2026. Sin esto, el negocio puede citar en
  ese local a quien postula por primera vez, que es justo lo que RF-TAL-14 impide,
  y solo lo evitaba una revisión a mano. Va con la forma de la decisión 25 y en la
  misma solicitud que los avisos, porque cambia las mismas cuatro funciones: en
  otra se reescribirían dos veces.
  - **Qué se anota.** Quitar la marca siempre anexa una fila en
    `control.direccion_verificada` que dice que no está verificada. Un disparador
    `after insert` anota ahí la entrada `direccion`, con la huella del id del
    local, `revocada` y el día. No es `enable always`, por lo mismo que en la
    decisión 26. Verificar no anota nada.
  - **Qué se hace al restaurar.** Se anexa otra marca que dice que no está
    verificada, y nada más. Proponer, aceptar y mostrar una entrevista miran la
    última marca cada vez (`empleo.motivo_sin_en_local`): una primera entrevista en
    el local que la copia traiga propuesta no se puede aceptar, y una que traiga
    aceptada deja de mostrar la dirección, sin cancelarlas aparte, igual que cuando
    el equipo la quita hoy.
  - **Sin quién.** La marca pide decir quién la puso, y eso se perdió con la copia.
    No se inventa a nadie. La fuente `al_restaurar` es la única que nace sin quién,
    solo quita, y solo se acepta si `control.acceso_retirado` tiene una entrada de
    ese local.
  - **Qué dice la huella.** El id de un local no es público: lo ve su propio
    negocio, el equipo y quien tenga la base o una copia. La entrada `direccion`
    lleva la misma huella que la entrada `local` si después se olvida: dice que es
    el mismo local, no cuál. Por eso `empleo.olvidos_pendientes` pasa a comparar
    tipo y huella al contar lo perdido: hoy compara solo la huella, y la entrada
    `direccion` taparía un olvido `local` que la lista perdió.
- Los números: es más raro que retirar un aviso. Al restaurar se calcula la huella
  de cada local con una marca, una vez, y solo si hay entradas nuevas de este tipo.
  Ninguna lectura de hoy suma nada.
- Se descartó:
  - dejarlo como revisión a mano en la guía: la lista de lo que se quitó después
    de la copia es justo lo que se perdió con ella.
  - sacar el núcleo de `empleo.verificar_direccion_del_local`, como en los demás:
    esa puerta solo anexa una fila, y compara la dirección que vio el equipo con la
    de hoy, que al restaurar nadie vio. Partirla tocaría una puerta que funciona
    sin ahorrar nada.
  - cambiar la marca que ya está: la tabla solo se anexa (BD-10).
  - una marca `equipo` sin quién: se confundiría con una a la que se le vació quién
    pasados los años.
- Se rompe si:
  - el equipo la quitó y la volvió a verificar, las dos después de la copia: queda
    sin verificar, hacia el lado seguro, hasta que la verifique otra vez.
  - el equipo quitó la marca de otra dirección que ese local tuvo después de la
    copia: la entrada dice el local, no la dirección, así que la de antes también
    queda sin verificar hasta que la verifique otra vez.
  - la marca dejó de valer sola después de la copia, sin que el equipo la quitara.
    Si el negocio cambió la dirección, vuelve la de antes con su marca, y el negocio
    la corrige otra vez (T74 lo dice en la guía). Si una consulta del RUC dijo que
    ya no es una persona jurídica activa y habida, la revisión del RUC lo vuelve a
    decir en su vuelta siguiente, que tarda hasta un día (decisión 25); salvo que
    para entonces ya haya vuelto a estar activo y habido: ahí la marca de antes vale
    sin que el equipo la mire otra vez.
  - se restaura una copia de antes de esta solicitud, o se pierde el proyecto
    dentro de la hora: lo mismo que en la decisión 26.

## Lo que cambió al construir la solicitud 4 (28-dic-2026)

Diferencias con las filas 21, 22, 24, 37 y 38, la decisión 25 y las tareas T49 a
T63, cada una con su motivo. El código ya está escrito así, en la solicitud 812 de
GitHub, que va detrás de esta. Las aprueba quien une este cambio del plan.

- **a. El orden es por tipo.** Entrevistas, postulaciones, bloqueos, membresías y
  equipo; dentro de cada tipo, por su id; las cuentas y los locales, al final.
  Retirar o bloquear da por hecha una entrevista aceptada cuya hora ya pasó: si
  esa entrevista se había cancelado, tiene que cancelarse antes (T58).
- **b. Un bloqueo se anota con cada postulación de la persona a ese negocio,** no
  solo con la que usó para bloquearlo: esa puede ser posterior a la copia, y el
  bloqueo se perdería (T55).
- **c. Con qué cuenta actúa cada núcleo.** Retirar y bloquear actúan como la
  persona, porque sus tablas lo piden; `quitar_acceso_de` firma el negocio con la
  cuenta de quien llamó, para que los sellos digan quién lo hizo (T56 y T57).
- **d. Quitar de su lista una postulación ya cerrada también se anota como
  `retirada`,** porque también le quita al negocio lo que leía (T55).
- **e. `olvidos_pendientes(lista, último olvido, último acceso)`.** La medida de lo
  perdido y de lo alterado sale de la copia como llegó, antes de migrar, y esa
  copia ya no está cuando se compara: quien restaura guarda las dos últimas
  entradas y se las pasa (T59).
- **f. Un lugar del equipo que empezó ese día o después queda `inactivo`:** no
  puede terminar antes de empezar. Pidió una migración común, porque la tabla está
  en las dos bases (T50).
- **g. Los núcleos se prueban con el rol de las puertas** y no con el del flujo,
  que no los ejecuta: solo ejecuta sus cinco funciones (T56 y T57).
- **h. Las sesiones se cierran, y solo las vigentes.** Tocar una vencida cambiaría
  su última hora, que dice cuándo entró la persona por última vez, y alargaría el
  plazo de un perfil sin uso (RF-TAL-20) (T60).
- **i. Volver a olvidar se llama por partes,** de hasta 500 entradas y en el orden
  de la letra a. Cada entrada toma hasta cinco candados que duran hasta confirmar,
  y la tabla de candados tiene un tope para toda la base. Por lo mismo, cancelar
  las invitaciones no toma el candado de cada negocio (T58 y T60).
- **j. Por partes, un acceso puede quedar anotado dos veces** (una baja archiva
  también los roles). No cambia nada: una entrada de más se vuelve a aplicar sin
  efecto.
- **k. La puerta cerrada detiene también la función `trabajos`.** Si no, el reloj
  vaciaría postulaciones sobre una copia que todavía no está lista. Lo que hay en
  la cola espera (T62 y T63).
- **l. Lo que alguien guardó mientras se olvidaba no queda pendiente.** «Antes de
  olvidarla» se mide por el id, que nace al guardar, y no por `creado_en`, que es
  la hora en que empezó la transacción (T59).

**Lo que estaba por decidir, y ya se decidió (29-dic-2026, FA).** La solicitud 4 no
trae los avisos que el equipo retiró después de la copia: al restaurar volverían a
la vista. Tampoco las direcciones que dejó de dar por verificadas. Se suman antes
de abrir, en su propia solicitud (filas 39 a 41, decisiones 26 y 27, T109 a T120),
después de la 4 y antes de los flujos.

**Lo que queda anotado para otras rondas.**

- Dos tipos más de acceso retirado tienen dueño y todavía no existen: la app de
  códigos quitada y su caso (`../../../funciones/2026-12-23-estrenar-el-segundo-paso/`,
  T64) y el permiso quitado a un rol (`../r49-que-puede-cada-rol/`, T25). Los
  suma quien llegue segundo, como dicen esos planes. Mientras no estén, una
  restauración los devuelve.
- Un pedido de acceso al equipo que la copia devuelve en `pendiente_persona` se
  puede volver a aceptar (`identidad.responder_pedido`). Hoy ninguna ruta la usa.
  Es de quien traiga esa ruta (R44).
- `control.olvido` guarda una sola entrada por persona: a una integrante que se
  olvidó, volvió a usar Talento y se olvidó otra vez, una copia de entre los dos
  olvidos no la vuelve a olvidar.

## Pruebas

Cada prueba nombra su código y su caso. Las de la base corren en PGlite 0.4
(PostgreSQL 17); las carreras, en la imagen `supabase/postgres` 17 con
Testcontainers; el ensayo de restaurar, en la base desechable de las copias.

| Código | Caso | Prueba |
|---|---|---|
| RF-TAL-34 | Cada página de Talento enlaza la privacidad y los términos, que se leen sin cuenta | `aplicaciones/talento/pruebas-e2e/marco-en-todas-las-rutas.e2e.ts` y `paginas-legales.e2e.ts` |
| RF-TAL-34 | La entrada enlaza la privacidad antes del botón de Google | `aplicaciones/talento/pruebas-e2e/paginas-legales.e2e.ts` |
| RF-TAL-34 | Las páginas legales no traen JavaScript, dicen su versión y su fecha, y llevan noindex mientras Talento esté cerrado | `paginas-legales.e2e.ts` y `sistema/herramientas/repartidor/pruebas/talento.test.ts` |
| RF-TAL-34 | Una persona que no aceptó, también si ya postuló antes: la postulación no sale hasta que acepta, y quedan la versión y la fecha | `paquetes/base/pruebas/terminos.test.ts` |
| RF-TAL-34 | Un negocio que no aceptó: el aviso no se publica, tampoco al renovar ni al volver de la pausa del RUC, y queda quién aceptó | `terminos.test.ts` |
| RF-TAL-34 | Un negocio que ya aceptó: otro integrante con permiso publica sin que se le pida | `terminos.test.ts` |
| RF-TAL-34 | Un integrante sin `talento.publicar_avisos` no acepta por el negocio | `terminos.test.ts` |
| RF-TAL-34 | Una versión nueva de fondo pide aceptar otra vez; una corrección que no es de fondo, no; una con fecha futura todavía no | `terminos.test.ts` |
| RF-TAL-34 | Un cambio de fondo solo en la parte del negocio: la persona vuelve a postular sin que se le pida; el negocio, al volver a publicar, sí | `terminos.test.ts` |
| RF-TAL-34 | Aceptar una versión que no rige se rechaza; aceptar dos veces deja una fila y responde la misma aceptación | `terminos.test.ts` |
| RF-TAL-34 | El mismo `op_id` antes y después de que empieza a regir una versión de fondo: postular, publicar y aceptar responden lo mismo | `terminos.test.ts` |
| RF-TAL-34 | Una corrección cargada mientras espera un cambio de fondo no lo tapa, y aceptarla no cuenta como haber aceptado el de fondo | `terminos.test.ts` |
| RF-TAL-34 | Un texto que cambió sin subir su versión hace fallar la prueba. Cada fila de `empleo.terminos_version`, con cualquier estado y se llame como se llame su documento, está en el registro con la misma huella, la misma fecha y la misma marca de fondo, y su documento da esa huella | `paquetes/textos/pruebas/documentos-congelados.test.ts` y `modulos/empleo/pruebas/terminos-en-la-base.test.ts` (con el molde de `consentimiento-en-la-base.test.ts`, de #616) |
| RF-TAL-34 | No pueden existir: una versión 1 que no es de fondo, una versión nueva que rige antes que una anterior de su serie, una versión que cambia después de nacer (salvo su estado), una aceptación de una versión que no existe o de otra parte, una aceptación anterior a la fecha de su versión, una aceptación sin cuenta que no está olvidada | `paquetes/base/pruebas/terminos-estados-imposibles.test.ts` |
| RF-TAL-34 | Dos integrantes aceptan a la vez por el negocio, o la misma persona dos veces: queda una fila y las dos respuestas son 200 y nombran la misma aceptación | `aplicaciones/servidor/pruebas/carreras/aceptar-terminos-a-la-vez.test.ts` |
| RF-TAL-34 | Una persona acepta mientras pide que la olviden: o acepta antes y su aceptación se vacía, o recibe el código de olvidada | `aplicaciones/servidor/pruebas/carreras/aceptar-terminos-y-olvidar-a-la-vez.test.ts` |
| RF-TAL-34 | Las rutas: respuesta tipada, 400 con un cuerpo inválido, 403 sin permiso, el mismo `op_id` dos veces | `aplicaciones/servidor/pruebas/terminos.test.ts` |
| RF-TAL-34 | Una persona sin ayuda acepta y postula: la casilla no viene marcada, y la pantalla manda la versión que pintó; si esa versión dejó de regir, el rechazo vuelve a pintar la casilla con la nueva | `aplicaciones/talento/pruebas-e2e/aceptar-terminos.e2e.ts` |
| RF-TAL-27 | La web no sube de peso con las páginas legales | `aplicaciones/talento/pruebas-e2e/peso.e2e.ts`, la que ya existe, sin cambiar el techo |
| RF-TAL-08 | El consentimiento del abogado, versión 2: su clave tiene su huella congelada y el mismo texto en el catálogo, leída desde la base | `modulos/empleo/pruebas/consentimiento-en-la-base.test.ts` (de #616) y `paquetes/textos/pruebas/consentimiento-congelado.test.ts` |
| RF-TAL-08 | Con la versión 2 vigente, una postulación nueva la guarda, y la pantalla de postular dice qué versión acepta la persona | `paquetes/base/pruebas/postular.test.ts` y `aceptar-terminos.e2e.ts` |
| RF-TAL-16 | Olvidar vacía la cuenta en las aceptaciones y las deja `eliminado` | `paquetes/base/pruebas/olvidar.test.ts` |
| RNF-PRI-06 | Una columna `[personal]` nueva que el inventario no nombra hace fallar la prueba, que dice la columna y la base | `paquetes/base/pruebas/inventario-de-datos-personales.test.ts` |
| RNF-PRI-06 | El inventario nombra una columna que ya no existe o ya no está marcada: falla | `inventario-de-datos-personales.test.ts` |
| RNF-PRI-06 | Una columna de las dos bases se nombra con las dos; una que vive solo en la base de Talento no se exige en `coddvisor-gestion`. El caso se arma con dos inventarios y dos listas de columnas de prueba, sin depender de la carpeta real de las migraciones | `inventario-de-datos-personales.test.ts` |
| RNF-PRI-06 | Las cuatro columnas que se marcan después de nacer (fila 18): con la tabla analizada y con datos, después de la migración `pg_stats` no tiene fila de ninguna | `paquetes/base/pruebas/marcas-sin-resumen.test.ts`, en la imagen `supabase/postgres` 17 |
| RNF-PRI-06 | Un lugar sin para qué, plazo, país, empresa o estado falla; un plazo que cita una política que no existe, también | `herramientas/inventario-de-datos-personales.test.ts` |
| RNF-PRI-06 | La región de la base es la de `REGIONES_DE_LOS_DATOS` | `herramientas/inventario-de-datos-personales.test.ts` |
| RNF-PRI-06 | Un flujo con conexión a una base real que el inventario no nombra hace fallar la prueba; el registro del servidor (`modulos/identidad/servidor/registro.ts`) tiene que estar como lugar | `herramientas/inventario-de-datos-personales.test.ts` |
| RNF-PRI-06 | Una columna cuyo nombre sugiere un dato personal, sin marca: el verificador la señala | `paquetes/base/pruebas/marca-por-el-nombre.test.ts` |
| RNF-PRI-06 | Una empresa de un lugar que no está en `destinatarios.json`, o una de la lista sin lugar, hace fallar la verificación; un lugar encendido cuya empresa la lista no nombra, también | `herramientas/inventario-de-datos-personales.test.ts` |
| RNF-PRI-03 | La lista de quién recibe datos sigue al día: sale Fly.io y entran GitHub y Zoho | `herramientas/destinatarios.test.ts` |
| RF-TAL-16 | Una persona olvidada deja su huella en la lista para volver a olvidar, y también en la de afuera | `olvidar.test.ts` y `sistema/herramientas/copias/pruebas/lista-de-olvidados.test.mjs` |
| RF-TAL-16 | Una persona olvidada después de la última copia: al restaurar, queda olvidada otra vez antes de que alguien pueda entrar | `paquetes/base/pruebas/volver-a-olvidar.test.ts` y `sistema/herramientas/copias/pruebas/volver-a-olvidar.test.mjs` |
| RF-TAL-16 | La lista de afuera no se puede leer: nadie entra, y la restauración dice por qué | `volver-a-olvidar.test.mjs` y `aplicaciones/servidor/pruebas/puerta-cerrada.test.ts` |
| RF-TAL-16 | Volver a olvidar dos veces, o sobre alguien ya olvidado, no cambia nada, y cuenta las que no existían en la copia; toda entrada que la tabla no tenía queda anotada con su mismo id, también la que ya estaba aplicada o no existía | `volver-a-olvidar.test.ts` |
| RF-TAL-16 | Una lista con una entrada sin tipo, con un tipo o un «cómo quedó» que no existe, con una huella que no tiene 64 letras o con un día que no es fecha: se rechaza entera y no aplica nada | `volver-a-olvidar.test.ts` y `lista-de-olvidados.test.mjs` |
| RF-TAL-16 | La lista nueva no contiene la anterior, medida por id en los accesos y por huella y tipo en los olvidos: el flujo no escribe. Dos exportaciones a la vez: ninguna entrada se pierde. Una integrante dada de baja dos veces el mismo día deja dos entradas | `lista-de-olvidados.test.mjs` |
| RF-TAL-16 | Restaurar, volver a olvidar y exportar: `control.olvido` y `control.acceso_retirado` guardan el id y el día de la lista, y la exportación siguiente no se niega | `volver-a-olvidar.test.mjs` |
| RF-TAL-16 | Una entrada de la lista anotada más de un día antes de la última que tiene la copia, y que la copia no tiene en `control.olvido` o en `control.acceso_retirado`: el flujo se detiene y no aplica nada. La medida se toma en la copia como llegó: una migración que al restaurar cierra un rol y anota una entrada nueva no la cambia | `volver-a-olvidar.test.ts`, `volver-a-olvidar.test.mjs` y el ensayo (fila 26) |
| RF-TAL-16 | Una persona del equipo con su rol vigente en la copia: se cierra el rol y se la olvida | `volver-a-olvidar.test.ts` |
| RF-TAL-16 | Cada camino que quita acceso deja su entrada en `control.acceso_retirado`, con su tipo, su huella, cómo quedó y el día en UTC: dar de baja, suspender, cambiar de rol (`sin_rol`), cerrar un rol del equipo (el día de su `vigente_hasta`), retirar una postulación, cancelar una entrevista por cada lado y bloquear al negocio (con la huella de la postulación). Volver a invitarla no borra la entrada; dos bajas el mismo día dejan dos; dentro de volver a olvidar no se anota dos veces. No pueden existir: un tipo o un «cómo quedó» fuera de su lista, una huella que no tiene 64 letras, un `estado` que no es `activo`, una entrada que cambia, se borra o se vacía, también con los disparadores de la tabla apagados por quien no es su dueño | `paquetes/base/pruebas/accesos-retirados.test.ts` |
| RF-TAL-16 | Cada núcleo deja lo mismo que su puerta, con el rol del flujo y sin contexto, y vuelve al contexto de quien llamó: la baja (roles archivados, la membresía de baja, sus invitaciones canceladas sin correo), la suspensión, `sin_rol`, retirar (la copia, el celular y la conversación vacíos), cancelar una entrevista por cada lado y bloquear; ninguno toca al dueño principal; cada puerta sigue igual | `paquetes/base/pruebas/integrantes.test.ts`, `postular.test.ts`, `entrevista.test.ts` y `bloqueo-y-su-postulacion.test.ts` |
| RF-TAL-16 | Después de la copia: una integrante dada de baja sigue de baja, sin roles ni invitaciones pendientes, y su sesión no lee nada del negocio; una suspendida sigue suspendida; una que cambió de rol queda sin rol; un rol del equipo cerrado sigue cerrado; una postulación retirada queda retirada y vacía; una entrevista cancelada sigue cancelada por el mismo lado; un bloqueo vuelve a estar. Una dada de baja y vuelta a invitar antes de la copia sigue activa. Una invitación pendiente en la copia queda cancelada, también la que se aceptó después de la copia y cuya integrante se dio de baja | `volver-a-olvidar.test.ts`, `volver-a-olvidar.test.mjs` y el ensayo (fila 26) |
| RF-TAL-16 | Cada aviso que el equipo retira deja una entrada `aviso`, con la huella de su id, `retirado` y el día en UTC, sin el motivo; rechazar un primer aviso, aprobar y desestimar no dejan ninguna; dentro de volver a olvidar no se anota dos veces. No puede existir una entrada `aviso` con otro «cómo quedó», ni en la tabla ni en la lista | `volver-a-olvidar.test.ts` y `accesos-retirados.test.ts` |
| RF-TAL-16 | Un aviso retirado después de la copia, que en ella estaba a la vista, pausado, vencido, cerrado por el negocio o en corrección, con un reporte pendiente y sin él: queda retirado, el negocio no lee a quienes postularon ni les escribe, sus entrevistas vigentes quedan canceladas por Coddvisor, el negocio lee que ya se había retirado, y volver a publicarlo espera al equipo. Dos retiros del mismo aviso en partes distintas de la lista dan lo mismo que juntos; repetir no cambia nada | `volver-a-olvidar.test.ts` |
| RF-TAL-16 | Un aviso retirado después de la copia que en ella esperaba al equipo, sin cara pública o con una versión anterior ya retirada: su caso queda rechazado y nadie lo puede aprobar; y uno que era un borrador, de un negocio ya aprobado: al publicarlo va a la cola, y después de aprobarlo, un retiro nuevo vuelve a pedir su vuelta | `volver-a-olvidar.test.ts` |
| RF-TAL-17 | Un caso no se resuelve sin quién, salvo con `retirado_al_restaurar` y una entrada de ese aviso; no nace así ni dice quién con ese motivo; uno ya resuelto, también uno vaciado por los años, no toma ese motivo ni lo cambia; y el vaciado por los años sigue igual. El equipo no puede elegir ese motivo, el catálogo que lee la pantalla no lo ofrece, y cada motivo del equipo, también el inactivo, tiene su texto | `paquetes/base/pruebas/caso-retirado-al-restaurar.test.ts`, `aplicaciones/servidor/pruebas/avisos.test.ts` y `modulos/empleo/pruebas/` |
| RF-TAL-16, RF-TAL-14 | Dejar de dar por verificada una dirección deja una entrada `direccion`, con la huella del id del local, `revocada` y el día en UTC; verificarla no deja ninguna; repetirlo no deja otra; dentro de volver a olvidar no se anota dos veces. No puede existir una entrada `direccion` con otro «cómo quedó», ni en la tabla ni en la lista | `accesos-retirados.test.ts` |
| RF-TAL-16, RF-TAL-14 | Una dirección quitada después de la copia, que en ella estaba verificada: queda sin verificar, la primera entrevista en ese local no se propone, una que la copia traía propuesta no se acepta, y una que traía aceptada queda sin la dirección; desde la segunda, como siempre. También si se había verificado el mismo día. El equipo la puede verificar otra vez. Si la copia ya la tenía sin verificar, cuenta «ya estaba»; si nunca tuvo marca, «no existía»; una quitada y vuelta a verificar antes de la copia sigue verificada; y si después se olvidó el local, queda olvidado con todas sus huellas vacías. Una lista que perdió la entrada `local` y conserva la `direccion` del mismo local dice un `local` perdido | `volver-a-olvidar.test.ts` |
| RF-TAL-14 | Una marca no nace sin quién, salvo con la fuente `al_restaurar` y una entrada `direccion` de ese local; con esa fuente no verifica ni dice quién; vaciar quién pasados los años y vaciar la huella de un local olvidado siguen igual | `paquetes/base/pruebas/direccion-quitada-al-restaurar.test.ts` |
| RF-TAL-17 | Retirar por la puerta hace lo mismo que hoy: las pruebas de `resolver_revision` y sus carreras pasan sin cambiar una línea | `retirar-lo-que-ya-se-cerro.test.ts`, las demás de la cola y `aplicaciones/servidor/pruebas/carreras/` |
| RF-TAL-16 | Una entrada de acceso de la lista que la tabla no tiene: la comprobación falla y «Preparar» se niega; una integrante vuelta a invitar después de su baja, sin restaurar nada, la pasa | `volver-a-olvidar.test.ts` |
| RF-TAL-16 | Con huellas de cuentas vivas, la comprobación falla y «Preparar» se niega. Una integrante olvidada, con su cuenta activa, la pasa; una persona sin perfil pero con una postulación no la pasa | `volver-a-olvidar.test.ts` |
| RF-TAL-16 | Un local olvidado después de la copia: al restaurar vuelve a quedar vacío, con sus avisos cerrados y sus citas canceladas, con el rol del flujo y sin cuenta ni negocio abiertos | `volver-a-olvidar.test.ts` |
| RF-TAL-16 | Con la puerta cerrada, una app armada antes de poner el secreto también responde 503 | `aplicaciones/servidor/pruebas/puerta-cerrada.test.ts` |
| RF-TAL-16 | Restaurar cierra todas las sesiones y cancela todas las invitaciones pendientes, sin correo: una sesión abierta antes de restaurar ya no entra, y el enlace de una invitación ya no sirve | `volver-a-olvidar.test.ts` |
| RF-TAL-16 | Los casos que ya existen siguen: cada tabla sin un dato suyo, los libros iguales, la membresía sigue, repetir da lo mismo, todo queda eliminado | `olvidar.test.ts`, `olvidar-ninguna-columna.test.ts`, `salida-olvidar.test.ts`, `olvidar-integrantes-y-equipo.test.ts` |
| RNF-PRO-05 | Los flujos de exportar y de restaurar no ejecutan SQL suelto: solo llaman funciones de la base | `herramientas/flujos-de-olvido.test.ts` |
| RF-TAL-16 | La única persona de un negocio borra la dirección: los avisos se cierran, en cualquier situación que no sea cerrado (un caso por cada una: borrador, en revisión, publicado, pausado y rechazado); la calle, el distrito, su código y el nombre de cada local quedan vacíos; el local queda eliminado con su día de olvido y anotado en la lista; ninguna pantalla muestra la dirección guardada del local | `paquetes/base/pruebas/olvidar-locales.test.ts` y `aplicaciones/talento/pruebas-e2e/olvidar-locales.e2e.ts` |
| RF-TAL-16 | La única persona que no pidió antes que la olviden: borrar se rechaza y todo sigue igual | `olvidar-locales.test.ts` |
| RF-TAL-16 | Las invitaciones pendientes del negocio quedan canceladas | `olvidar-locales.test.ts` |
| RF-TAL-16 | Un aviso ya cerrado de un local olvidado: su enlace abre como el de todo aviso que dejó de estar a la vista, quien postuló ve el distrito en su postulación y el público no | `olvidar-locales.test.ts` y `olvidar-locales.e2e.ts` |
| RF-TAL-31 | Un aviso de un local olvidado: las palabras de su dirección quedan vacías; el enlace viejo, con sus palabras, sigue abriendo por su código, y la dirección que da el servidor sale sin palabras | `olvidar-locales.test.ts` y `olvidar-locales.e2e.ts` |
| RF-TAL-31 | Las palabras de la dirección de un aviso solo cambian a vacío; el código y el aviso no cambian nunca | `paquetes/base/pruebas/locales-estados-imposibles.test.ts` |
| RF-TAL-16 | Un negocio con otra persona: no se ofrece borrar, la puerta lo rechaza y los locales siguen igual | `olvidar-locales.test.ts` |
| RF-TAL-16 | El mismo `op_id` dos veces da lo mismo; la membresía y la cuenta siguen, y el negocio sigue suyo | `olvidar-locales.test.ts` |
| RF-TAL-16 | Un nombre, una calle y un distrito únicos sembrados: después de borrar, ni su texto, ni las palabras de la dirección de los avisos del negocio, ni una huella de `identidad.operacion` del negocio que coincida con la de un pedido que lleve alguno de ellos quedan en la base, salvo el distrito de los avisos cerrados y de las postulaciones; `pg_stats` no tiene fila del nombre ni de la calle | `paquetes/base/pruebas/olvidar-locales-sin-rastro.test.ts` |
| RF-TAL-16 | Una cita en el local pendiente queda cancelada y quien postuló lo lee; una por llamada sigue | `olvidar-locales.test.ts` |
| RF-TAL-16 | Con un aviso abierto y una cita pendiente en el local, el olvido pasa con R20 en `main` y sin ella (decisión 24) | `olvidar-locales.test.ts` |
| RF-TAL-16 | Quien tuvo entrevista en ese local no ve la dirección; el caso del equipo se lee sin nombre ni dirección, y verificarla se rechaza | `olvidar-locales.test.ts` |
| RF-TAL-16 | Un local olvidado no se vuelve a llenar ni a activar, tampoco por una puerta; una marca de dirección verificada con la huella vacía y sin fecha de olvido, o con fecha y huella, no puede existir | `paquetes/base/pruebas/locales-estados-imposibles.test.ts` |
| RF-TAL-16 | La dueña borra mientras otra persona acepta su invitación: gana la primera | `aplicaciones/servidor/pruebas/carreras/olvidar-locales-e-invitacion.test.ts` |
| RF-TAL-16 | Se borra el local mientras alguien propone una cita en él: la cita queda cancelada o la propuesta se rechaza, nunca pendiente en un local vacío | `aplicaciones/servidor/pruebas/carreras/olvidar-locales-y-proponer.test.ts` |
| RF-TAL-16 | Se borra el local mientras alguien guarda un aviso en él: el aviso se rechaza, o se guarda antes y queda cerrado y con las palabras de su dirección vacías | `aplicaciones/servidor/pruebas/carreras/olvidar-locales-y-guardar-aviso.test.ts` |
| RF-TAL-32 | Un negocio sin locales puede sumar uno y no publica hasta tenerlo: publicar, renovar y volver de la pausa del RUC con su local olvidado responden el código propio de la fila 34, no cualquier error | `olvidar-locales.test.ts` y `aplicaciones/servidor/pruebas/negocio.test.ts` |

Además:

- La prueba de la fila 2 comprueba primero que `MarcoDeEntrada` se pinta al
  compilar (decisión 2).
- `olvidar-locales.test.ts` corre con el cierre que haya en `main`, y se
  vuelve a correr sin cambios cuando llegue R8.
- La corrida del ensayo (fila 26) queda anotada en la solicitud de los
  flujos: cuándo, con qué copia y qué contó volver a olvidar.
- RNF-PRI-04 se acredita con su constancia, que cita el inventario. Ninguna
  prueba lo nombra: `herramientas/requerimientos.ts:893-896` la frenaría.
- Que el aviso de privacidad diga lo de las copias de cada noche (unos 57
  días mientras las copias salgan cada noche, más si dejan de salir; GitHub;
  Estados Unidos) no
  lo comprueba una máquina: lo coteja A1, y la solicitud de los textos cita el
  párrafo que lo dice. El número de la pantalla sí: una prueba falla si
  `{dias}` no es `LIMITES.diasQueSeGuarda` más una noche (fila 33).
- Con la deriva de #578 en `main`, la prueba de las dos fotos
  (`paquetes/base/pruebas/deriva.test.ts`) pasa con el local olvidado igual
  en las dos y con las líneas de las filas 22, 29, 30, 37 y 38 en
  `DERIVA_PERMITIDA`.
- Si #585 (R28) está en `main`, su disparador sobre `empleo.postulacion` deja
  pasar el olvido, y `volver-a-olvidar.test.ts` lo cubre.

## Riesgos

- **Dos a la vez.** Empieza a regir una versión nueva mientras alguien
  postula: el freno lee la hora dentro de la transacción de postular, así que
  quien aceptó la vieja un segundo antes recibe el código nuevo y acepta otra
  vez; el mismo pedido repetido con su `op_id` devuelve lo que ya hizo,
  porque el freno va después de buscarlo (decisión 6). Dos integrantes
  aceptan a la vez: una fila, por la clave única, y las dos reciben la misma
  aceptación. Una persona acepta mientras la olvidan: las dos toman el
  candado de la persona (fila 6). La dueña borra mientras alguien acepta su
  invitación: el candado ordena (decisión 19). Se borra el local mientras
  alguien propone una cita en él: los dos toman el mismo candado (fila 31).
  Se borra el local mientras alguien guarda un aviso en él:
  `empleo.guardar_aviso` lee el local con `for share` y espera al olvido, que
  tiene su fila tomada, o el olvido espera y lo cierra (fila 31). Alguien se olvida, o se quita un acceso,
  mientras corre la exportación: entra en la siguiente, porque la lista solo
  crece. Se da de baja a una integrante mientras otra persona la vuelve a
  invitar: las dos toman el candado `identidad.integrantes|negocio`, y el
  disparador anota la baja en la misma transacción que la hace (decisión
  25); dos retiros de la misma fila a la vez dejan dos entradas, cada una con
  su id, y volver a aplicar la segunda no cambia nada. Dos flujos escriben la lista a la vez: cada uno
  escribe solo sobre la versión que leyó, y comparten un grupo de
  concurrencia (decisión 14). Alguien entra mientras se restaura: la puerta
  está cerrada desde la parte 1, se comprueba con varios 503 seguidos después
  de volver a desplegar la función, y la lista se exporta otra vez pasado el
  tiempo máximo de un pedido (decisión 15).
- **Un servicio caído.** Si GitHub no responde al restaurar, Talento sigue
  cerrado y la restauración dice por qué: no se pierde ningún olvido. Si no
  responde en la exportación de la hora, se repite a la siguiente: la lista
  se atrasa, no se pierde, porque `control.olvido` y
  `control.acceso_retirado` la tienen. Si la base no
  responde, no se acepta ni se postula, y se repite con el mismo `op_id`. Las
  páginas legales son archivos fijos y se leen con la base caída. Sin el
  texto del abogado, el freno no se enciende y no se invita a nadie de fuera.
- **Una persona sin ayuda.** La casilla dice qué acepta y enlaza el texto; un
  cambio de fondo se dice en una línea. Borrar la dirección se pregunta
  aparte, solo a quien puede, y dice antes qué se cierra, qué queda (el nombre
  del negocio, su razón social y su RUC, que en una persona natural llevan su
  nombre y su DNI, `20261207150000_revision_de_r1.sql:229-231`), las copias de
  cada noche (unos 57 días mientras salgan cada noche; más si dejan de
  salir) y que no se deshace. Se prueba en el ensayo de salida.
- **Escala.** Con 100 000 personas y hasta 3 versiones de fondo en tres
  años, `empleo.terminos_aceptados` llega a unas 300 000 filas; con 10 000
  negocios, la del negocio a unas 30 000 [estimado]. El freno es una lectura
  por clave. La lista de afuera crece unos 3 MB al año con 1 000 negocios, y
  se parte por mes antes de llegar a 50 MB, con unos 15 000 negocios
  (decisión 14). La comprobación del
  inventario recorre unas decenas de columnas por base.
- **Un segundo país.** Suma sus versiones (con su país), su carpeta de
  documentos y sus filas del inventario. Nada dice «Perú» en el código.
- **Lo que una restauración deshace además.** No solo devuelve a los
  olvidados: también todo acceso que se quitó después de la copia, y con la
  segunda entrega, las pausas. Cerrar las sesiones no alcanza: quien vuelve a
  tener su membresía activa entra otra vez con Google y lee los celulares de
  quienes postularon al negocio, y un negocio vuelve a leer la copia del CV de
  quien retiró su postulación. Lo decidió la fundadora el 21-dic-2026: lo que
  se quitó no vuelve, y se cierra en esta entrega. El plan lo aplica igual a
  todo camino que quita acceso, con una sola forma (decisión 25, filas 37 y
  38): bajas, suspensiones y cambios de rol de integrantes, roles del equipo,
  postulaciones retiradas, entrevistas canceladas y bloqueos, y las
  invitaciones pendientes se cancelan al restaurar. Desde el 29-dic-2026, también
  los avisos que el equipo retiró y las direcciones que dejó de dar por
  verificadas (decisiones 26 y 27).
- **Las copias de cada noche no tienen un tope firme.** La herramienta
  guarda siempre las 4 copias más nuevas, aunque sean viejas, y si las copias
  dejan de salir no destruye ninguna hasta que sale una buena
  (`sistema/herramientas/copias/configuracion.mjs:148-157`). Lo olvidado sale
  de las copias a los 57 días solo si el flujo corre cada noche. Por eso los
  textos dicen «unos 57 días mientras las copias salgan cada noche; más si
  dejan de salir» y no «hasta 57 días». No se pone un tope firme, y queda
  decidido por este plan: las 4 copias más nuevas son la red de seguridad si
  el flujo deja de correr, y destruirlas por fecha dejaría sin copia justo
  cuando más falta hace.
- **Los textos pueden no describir lo que pasa.** Se escribieron antes de las
  copias de cada noche. A1 los coteja antes de cargarlos.
- **La copia de cada noche en GitHub.** Si alguien carga A7 antes de que la
  organización esté en el plan Team (A2), los datos de quienes buscan trabajo
  viajan a Estados Unidos sin garantía. La fila 27 escribe la condición en la
  guía, y el inventario anota la copia como apagada hasta el plan Team. Lo
  mismo vale para lo que GitHub ya recibe hoy: `aislamiento-talento.yml` no
  se lanza a mano contra la base real hasta que un administrador contrate el
  plan Team. Es la condición del 29-nov-2026, y queda decidido por este plan
  (decisión 11, A2); el inventario la anota en la fila del flujo (T9).
- **Un costo fijo nuevo.** Abrir suma US$ 16 al mes por el plan Team con 4
  integrantes (US$ 4 por integrante,
  `../../../propuestas/copias-de-respaldo.md:9`), desde que un administrador
  lo contrate (pregunta 3 de la brújula, en la especificación). Sube si el
  equipo crece.

## Qué no cambia

- **La segunda entrega** (pausar un negocio, abrir y cerrar, los buscadores;
  RF-TAL-01, 28, 33 y 35) no es de este plan: va en su segunda parte, en otra
  solicitud (decisión 23). Este plan le deja el lugar: el freno de los
  términos va después del de negocio pausado, el disparador del local
  olvidado recibe su veto, la lista de afuera y `control.acceso_retirado`
  llevan tipo (las pausas suman el suyo), y las páginas legales ya son fijas
  y legibles para los buscadores cuando se abra.
- Talento sigue cerrado y la lista de invitados sigue como hoy (RF-TAL-01).
- El consentimiento de cada postulación sigue igual (RF-TAL-08); solo suma su
  versión 2, y la versión 1 sigue diciendo lo que aceptó quien postuló con
  ella.
- Olvidar a la persona vacía lo mismo que hoy, más sus aceptaciones.
- Dar de baja, suspender, cambiar de rol, cancelar una invitación, retirar
  una postulación, cancelar una entrevista, bloquear, retirar un aviso y dejar de
  dar por verificada una dirección hacen lo mismo que hoy, por la misma puerta;
  solo quedan anotados (decisiones 25 a 27).
- No se vacían el nombre del negocio, su razón social ni su RUC.
- Hoy no existe quitar un local: no hay puerta ni ruta para eso (la única
  ruta de locales es `POST /api/negocio/locales`), y llega con R20. Cuando
  llegue, quitar el último local activo sigue prohibido fuera del olvido
  (RF-TAL-32), y su prueba es de R20.
- No se avisa por correo ni por WhatsApp.
- El libro de reclamaciones sigue en www.coddvisor.com.
- RNF-PRI-04 sigue cumpliéndose con constancia. El banco inscrito, el trámite
  ante la autoridad y la recuperación al minuto no son de esta ronda.
- Nada baja al teléfono y el negocio no personaliza nada.
- En `sistema/` solo cambian las herramientas de copias; el sitio no cambia.

## Skills y revisores

- Skills: `base-de-datos` (cada migración y su carpeta), `ruta-de-api`
  (aceptar, la lectura privada y borrar los locales), `textos` (lo corto en el
  catálogo y la excepción de los documentos), `pantalla` y `sistema-de-diseno`
  (las páginas legales, la casilla y la segunda pregunta),
  `design-taste-frontend` junto a `sistema-de-diseno` (la maqueta, antes de
  las pantallas) y `personalizacion` (solo para dejar escrito que nada de esto
  es del negocio). No hacen falta `dinero-y-leyes` ni `sin-conexion`.
- Subagentes: `revisor-de-base` en cada migración, `revisor-de-pantallas` en
  la web, `revisor-privacidad` (olvido, dirección, inventario y copias),
  `revisor-concurrencia` (aceptar mientras cambia la versión, borrar mientras
  entra otra persona, guardar un aviso mientras se borra su local, restaurar
  mientras alguien entra, dar de baja mientras se vuelve a invitar),
  `revisor-estados-imposibles` (un local vacío sin
  fecha de olvido, una aceptación de una versión que no existe, una entrada
  de acceso retirado que cambia, unas palabras de dirección que cambian a
  otra cosa que vacío) y, al final,
  `revisor-reglas-del-proyecto` y `verificador`. Los de migraciones y
  seguridad corren con el modelo opus. En un Workflow, los agentes del
  repositorio no cargan: corren como agentes generales que leen su ficha, y
  la solicitud lo dice.
- `/revision-adversaria` en la solicitud de la base de los términos, en la del
  local olvidado, en la de volver a olvidar y en la de los flujos: tocan datos
  personales, migraciones, permisos y la puerta de entrada.
