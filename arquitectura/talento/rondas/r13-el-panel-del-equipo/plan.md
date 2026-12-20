# R13 El panel del equipo de Coddvisor: el plan

Autor: FE
Fecha: 2026-12-11
Aprobó: FE, 2026-12-14

Cada dato dice cómo se sabe: **[código]**, leído en la rama de esta ronda, que
parte de `main` (4c4b917) con la solicitud #335; **[decidido]**, lo que
respondió la fundadora al planear; **[estimado]**, una cuenta propia.

## Lo que se sabe antes de construir

1. **El registro de lecturas ya existe, pero no alcanza** [código].
   `control.lectura_del_equipo`
   (`paquetes/base/migraciones/20261208110000_equipo_de_coddvisor.sql:83`)
   acepta solo `puerta` en `cola` o `caso`, su `cuenta_id` es obligatoria y su
   disparador `inmutable` (`:114`) no deja cambiar nada. Las decisiones no se
   anotan ahí: viven en `control.revision_del_equipo.resuelto_por`, que la
   regla `revision_del_equipo_resolucion`
   (`20261208100000_empleo_avisos.sql:382`) exige.
2. **Hoy cualquier rol del equipo pasa por la cola** [código].
   `empleo.cola_del_equipo`, `empleo.leer_caso` y `empleo.resolver_revision`
   usan `empleo.revisar_equipo()`, que no mira el rol. `rol_del_equipo` es una
   regla de valores fijos con un solo valor, `revisor`
   (`20261207130000_cuentas_y_negocio.sql:285`).
3. **La base no guarda la zona horaria de un país** [código]. Está solo como
   constante en `paquetes/paises/pe/semillas.ts:8` (`America/Lima`).
4. **Contar postulaciones pide abrir sin negocio** [código]. `empleo.postulacion`
   es de clase persona, y las puertas que abren sin negocio son una lista
   cerrada: `APERTURAS_SIN_NEGOCIO` (`paquetes/base/verificador.ts:112`).
   Sumar una es un cambio de regla a la vista (06).
5. **El sitio ya resolvió el mismo contador** [código, en `Coddvisor/web`]:
   una fila por día y procedencia con suma (`supabase/migraciones/20261124180000_sitio.sql`)
   y los robots y las recargas en el navegador (`public/contador.js`). Se
   copia la idea, no el código: el sitio vive en otro repositorio y en otro
   proyecto.
6. **La última migración de `main` era `20261216090000_puerta_del_negocio.sql`**
   [código], al escribir esto. Las de esta ronda van después de la última que
   haya en `main` al construir. (Cambio del 20-dic-2026: hoy la última es
   `20270101090000_la_cuenta_sabe_sus_partes_del_equipo.sql`, y la de las
   cifras ya se unió: `20261219130000_contador_de_visitas.sql`. Lo que falta de
   esta ronda es solo web, no suma ninguna migración, salvo que T27 pida traer
   los roles en `quienes_ven_el_panel`.)
7. **R12 trae casi todo el catálogo que hace falta** [código, su plan]: el
   marco, `TarjetaDeCifra`, `Vacio`, la tabla y las píldoras. Faltan dos
   piezas: un gráfico de barras y una lista con barra.

## Lo que se construye

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | Los roles del equipo como datos con fecha: `control.rol_del_equipo` y `control.parte_del_rol_del_equipo`, de clase control, con `vigente_desde` y `vigente_hasta`, en la lista de control de BD-16. Sembrados con los tres de la especificación: solo cifras, revisa y administra (cambio del 11-dic-2026, decisión 3) | Migración nueva de `paquetes/base/migraciones/`; `paquetes/base/verificador.ts` | RF-TAL-25 |
| B | `control.equipo_coddvisor.rol_del_equipo` pasa de la regla de valores fijos a una clave foránea hacia el catálogo (`-- reemplaza:`). Las filas `revisor` de hoy siguen valiendo | La misma migración | RF-TAL-25, RF-TAL-06 |
| C | `identidad.equipo_puede(parte)`: la persona del equipo abierta y su rol vigente hoy | La misma migración | RF-TAL-25 |
| D | `empleo.revisar_equipo(parte)` reemplaza a la de hoy. La cola, el caso y resolver piden la parte «cola» | La misma migración, `-- reemplaza:` | RF-TAL-06, RF-TAL-14, RF-TAL-17, RF-TAL-25 |
| E | `control.lectura_del_equipo` suma las puertas `negocios` y `decision`. Su cuenta puede quedar vacía, y el disparador nuevo solo deja vaciar la cuenta. `resolver_revision` anota `decision` solo cuando de verdad resuelve | La misma migración | RF-TAL-25, RF-TAL-06 |
| F | Una fase nueva del trabajo que vacía lo vencido (`empleo.trabajo_anonimizar_vencidos`, RF-TAL-20): pasados 2 años, vacía la cuenta de lo anotado y `resuelto_por` de los casos [decidido] | La misma migración, `aplicaciones/servidor/src/trabajos.ts` | RF-TAL-25 |
| G | La política `talento.anios_con_nombre_en_lo_anotado = 2`, sin país, con fecha y fuente | La misma migración | RF-TAL-25 |
| H | El contador: `control.visita_por_hora`, de clase control. Su clave es el día, la hora, el país, el tipo de página, el origen y el equipo; guarda cuántas entradas [decidido: por hora] | Migración nueva; `paquetes/base/verificador.ts` (la lista de control) | RF-TAL-24 |
| I | Los catálogos de `empleo`: `tipo_de_pagina`, `origen_de_visita` (dominio o marca del enlace, con su orden) y `patron_de_robot` (un texto que se busca en el navegador, con fecha) | La misma migración | RF-TAL-24 |
| J | La zona horaria del país como `nucleo.parametro_legal` `pais.zona_horaria`, de tipo texto, sembrada para el Perú | `paquetes/paises/pe/semillas.ts` | RF-TAL-24 |
| K | Las puertas nuevas: `empleo.anotar_visita` (suma en su fila), `empleo.cifras_de_talento(p_pais, desde, hasta, unidad)` (sin anotar; cambio del 20-dic-2026: la función construida recibe también el país, `p_pais`, que el plan no decía), `empleo.negocios_del_equipo(cursor, limite)` (anota `negocios`), `empleo.quienes_ven_el_panel()` y `empleo.lo_anotado(cursor)` | La migración del contador y la de los roles | RF-TAL-24, RF-TAL-25, RF-TAL-04 |
| L | `empleo.cifras_de_talento` entra a `APERTURAS_SIN_NEGOCIO`, con su porqué: solo devuelve sumas [decidido: en vivo] | `paquetes/base/verificador.ts` | RF-TAL-24 |
| M | Un índice sobre `empleo.postulacion (enviada_en)` para contar por período | La migración del contador | RF-TAL-24 |
| N | Las rutas: `POST /api/talento/visitas`, que responde 204 aunque no cuente, y `GET /api/equipo/talento/cifras?periodo=`, `/negocios`, `/quienes` y `/anotado`. Lo que el rol no ve responde 404 | `modulos/empleo/servidor/rutas.ts`, `modulos/empleo/contratos/equipo.ts` | RF-TAL-24, RF-TAL-25, RF-TAL-04 |
| O | El contador del navegador: manda la visita después de pintar, con `sendBeacon`. No cuenta las recargas, volver atrás, un navegador manejado por un programa ni `/equipo` | `aplicaciones/talento/src/contador.ts`, `rutas/raiz.tsx` | RF-TAL-24 |
| P | Las cuatro pantallas: cifras, negocios, la cola y quién ve el panel, con el menú según el rol | `aplicaciones/talento/src/rutas/equipo.tsx`, partida en `rutas/equipo/` | RF-TAL-24, RF-TAL-25, RF-TAL-06, RF-TAL-14, RF-TAL-17, RF-TAL-04 |
| Q | Dos piezas del catálogo: `GraficoDeBarras`, con un texto que lo reemplaza para quien no ve, y `ListaConBarras` | `paquetes/ui-web/src/` | RF-TAL-24 |
| R | Los textos del panel | `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-24, RF-TAL-25 |
| S | Preparar la base suma el rol de cada persona del equipo | `aplicaciones/servidor/src/preparar-talento.ts` (llega con R9 T40) | RF-TAL-25 |

El dueño del contador, de las cifras y de lo anotado es `empleo`. Los roles y
quién forma el equipo son de `identidad`. La tabla de dependencias de
`../../../bases/05-modulos.md` no cambia: `empleo` ya usa a `identidad`. Al
teléfono no baja nada.

## Decisiones

### 1. El contador suma por hora, en una fila por combinación

- **Se decidió** (la fundadora, el 11-dic-2026: por hora): una fila por día,
  hora, país, tipo de página, origen y equipo, que suma uno en su propia
  transacción corta, con 200 ms de espera por un candado. La ruta responde
  204 aunque falle. La tabla es de clase control: solo la escriben y la leen
  puertas, y no es de un negocio ni de una persona.
- **Se descartó** una fila por visita: un millón de filas al año [estimado] y
  la hora exacta de cada una, que se podría cruzar con los registros del
  servidor. También la clase común: la aplicación la leería directo. Y sumar
  por día: la vista «Día» de la maqueta no tendría sus horas.
- **Se rompe si** la fila más usada (Avisos, entrada directa, celular) frena
  con mucho tráfico. Entonces se suma una porción al azar, de 0 a 7, a la
  clave, y se suman las porciones al leer. Lo último es contar aparte y sumar
  de noche, como dice la propuesta.

### 2. Los robots y las recargas, en dos barreras

- **Se decidió:** en el navegador, el tipo de navegación (una recarga o volver
  atrás no cuentan) y la marca de un navegador manejado por un programa. En el
  servidor, los textos de `patron_de_robot` contra el navegador que dice el
  pedido, y solo el origen de la web real. Ese origen sale del entorno: la
  dirección provisional no entra a un repositorio público. Un freno por
  dirección, en la memoria del servidor, ataja una ráfaga sin guardar ni
  anotar la dirección.
- **Se descartó** una huella del navegador o una cookie: contradicen
  RF-TAL-24.
- **Se rompe si** un robot ejecuta JavaScript y se presenta como un navegador
  común. Las visitas son aproximadas, y la especificación lo acepta.

### 3. Los roles son un catálogo con fecha, en el plano de control

- **Se decidió:** un catálogo de roles y de lo que ve cada uno, con fecha, que
  cambia una migración que aprueba un administrador del repositorio. Así lo
  pide «De fábrica» de RF-TAL-25. Vive en el plano de control
  (`control.rol_del_equipo` y `control.parte_del_rol_del_equipo`), junto a la
  lista del equipo: son datos de Coddvisor, no de un negocio, y la aplicación
  no los lee; los leen las puertas. Entran a la lista cerrada de BD-16, a la
  vista. (Cambio del 11-dic-2026, decidido por la fundadora al implementar:
  antes decía `identidad`, de clase catálogo, y la clave foránea desde
  `control.equipo_coddvisor` chocaba con la regla de fronteras de RF-TAL-10,
  que no deja que una tabla de fuera de `identidad` apunte a una suya.)
- **Se descartó** solo ampliar la regla de valores de `rol_del_equipo`: lo que
  ve cada rol quedaría escrito en el código. También usar los roles de
  `identidad` de los negocios: un negocio podría llegar a dar un rol del
  equipo.
- **Se descartó** también dejar el catálogo en `identidad` y abrir una
  excepción en la regla de fronteras, o quedarse sin clave foránea con los
  tres códigos en una regla de valores: la primera debilita una regla de
  seguridad entre módulos, y la segunda escribe los roles dos veces.
- **Se rompe si** el equipo necesita algo distinto por persona. Hoy no.

### 4. Lo anotado se reusa, y a los 2 años se le quita el nombre

- **Se decidió** (la fundadora, el 11-dic-2026: el registro y el caso): se
  reusa `control.lectura_del_equipo`, sin una segunda tabla. Una fase nueva
  del trabajo que ya vacía lo vencido (RF-TAL-20) vacía la cuenta de lo
  anotado y `resuelto_por` de los casos de hace más de 2 años, sin borrar
  ninguna fila. Hay un precedente: `control.reporte_de_aviso` ya solo se
  anexa y vacía su cuenta. `../../../bases/02-base-de-datos.md` lo dice, en la
  misma solicitud.
- **Se descartó** vaciar solo lo anotado: el caso seguiría diciendo quién lo
  resolvió.
- **Se rompe si** el disparador nuevo deja cambiar otra columna. Su prueba lo
  cierra.

### 5. Las cifras de producto se leen en vivo

- **Se decidió** (la fundadora, el 11-dic-2026: en vivo):
  `empleo.cifras_de_talento` solo devuelve sumas, por hora o por día, en la
  zona del país:
  - las postulaciones, por `enviada_en`, con un índice nuevo;
  - las respondidas a tiempo, con la primera respuesta del negocio antes de su
    `vence_en`, que ya trae los días de RF-TAL-15 vigentes al postular;
  - los negocios verificados, con la última consulta de cada uno;
  - los avisos abiertos y pausados.

  Abre sin negocio, así que entra a `APERTURAS_SIN_NEGOCIO`, con su porqué.
- **Se descartó** sumar cada noche: «Día» mostraría hasta ayer. También
  contar al postular: suma trabajo al momento más usado y se puede desviar.
- **Se rompe si** un mes pasa del millón de postulaciones. Entonces los días
  cerrados se suman de noche, y solo hoy se cuenta en vivo.

### 6. Lo que el rol no ve responde que no existe

- **Se decidió:** el servidor responde 404 a una ruta que el rol no ve, igual
  que a quien no es del equipo, y la base rechaza la puerta aunque la llame
  alguien.
- **Se descartó** responder 403 con «no está en su rol»: dice qué existe. La
  pantalla sí dice «Esta parte no está en su rol», porque quien la mira ya es
  del equipo.
- **Se rompe si** alguien busca el panel por error y no entiende por qué no
  existe. Solo le pasa a quien no es del equipo.

### 7. La maqueta deja de devolver casos a la cola

- **Se decidió:** sale «Volver a la cola» de la maqueta. Contradecía «vale la
  primera» y una anotación que no cambia. Se quitó en la solicitud de este
  plan.

## Las solicitudes

| Solicitud | Qué trae | Espera a |
|---|---|---|
| 0 | El plan y las tareas, con la maqueta corregida | Nada |
| 1 | La base de los roles, lo anotado y el vaciado de los 2 años, con su revisión adversaria | La 0 en `main` |
| 2 | El contador y las cifras: su migración, sus catálogos, la zona del país y la ruta pública, con su revisión adversaria | La 1 |
| 3 | Las rutas del equipo | La 2 |
| 4a | El contador del navegador y las dos piezas del catálogo (T21 a T23) | La 3 |
| 4b | Los textos del panel y las pantallas (T24 a T29) | La 4a y `TarjetaDeCifra` de R12 (su solicitud 4a, #526). El marco de R12 (su solicitud 3) ya está en `main`. Cambio del 20-dic-2026, a aprobar por la fundadora: antes esperaba también a la 6b de R12; vea las Aclaraciones de la especificación |

«Visitas reales» espera además la solicitud 4 de R9, Talento alojado. Si la
tarea T40 de R9 se une antes, la solicitud 1 suma el rol en
`preparar-talento.ts`.

## Pruebas

Primero las que fallan. Cada prueba nombra su código.

| Prueba | Archivo | Cubre |
|---|---|---|
| Solo cifras no recibe la cola ni los negocios, aunque llame la puerta | `paquetes/base/pruebas/roles-del-equipo.test.ts` | RF-TAL-25, RF-TAL-24 |
| Quien revisa no recibe quién ve el panel; quien administra, sí | La misma | RF-TAL-25 |
| Una cuenta sin el segundo paso de esta sesión no recibe cifras | La misma | RF-TAL-24 |
| Aprobar deja quién, cuándo y qué, y nadie lo cambia ni lo borra | `paquetes/base/pruebas/lo-anotado.test.ts` | RF-TAL-25, RF-TAL-06 |
| Mirar las cifras no anota nada | La misma | RF-TAL-25 |
| A los 2 años dice qué y cuándo, sin quién, y el caso tampoco (con la política en 0 años) | La misma | RF-TAL-25 |
| Abrir un caso y la lista de negocios quedan anotados | La misma | RF-TAL-06, RF-TAL-25 |
| Tres visitas a la lista de avisos dan tres en esa hora y esa página, sin datos de nadie | `paquetes/base/pruebas/contador.test.ts` | RF-TAL-24 |
| Dos visitas a dos avisos de dos negocios dan «Un aviso» con 2, sin nombre | La misma | RF-TAL-24 |
| Un día sin visitas muestra cero | La misma | RF-TAL-24 |
| Un robot, una recarga y una página del panel no se cuentan | La misma y `aplicaciones/talento/src/contador.test.ts` | RF-TAL-24 |
| Si contar falla, la página se ve igual | `aplicaciones/talento/src/contador.test.ts` | RF-TAL-24 |
| Cada ruta responde según el rol, y 404 a lo que no ve | `aplicaciones/servidor/pruebas/panel-del-equipo.test.ts` | RF-TAL-25 |
| No existe ninguna ruta que sume a alguien al equipo | La misma | RF-TAL-25 |
| La lista de negocios dice si el RUC figura activo y habido, y desde cuándo | La misma | RF-TAL-04 |
| Un caso de cada tipo se decide desde el panel, con su motivo cuando corresponde | La misma | RF-TAL-06, RF-TAL-14, RF-TAL-17 |
| Dos personas deciden el mismo caso a la vez: vale la primera y queda una sola anotación de decisión | `aplicaciones/servidor/pruebas/carreras/decidir-a-la-vez.test.ts` | RF-TAL-06, RF-TAL-25 |
| El menú según el rol, a 375 y a 1280 px, en claro y en oscuro | `aplicaciones/talento/pruebas-e2e/panel-del-equipo.e2e.ts` | RF-TAL-25, RF-TAL-24 |

## Riesgos

- **Dos personas del equipo a la vez sobre el mismo caso.** El candado del
  caso y `for update` dan CV054; la ruta responde 409 y la pantalla dice que
  ya lo resolvió otra persona. Repetir la misma decisión da lo mismo y no
  anota dos veces.
- **Mucho tráfico.** La fila más usada del contador (decisión 1) y el freno
  por dirección en la memoria (decisión 2).
- **La base caída.** La visita no se cuenta y nadie espera: la página no
  espera al contador. El panel dice que no pudo traer las cifras y ofrece
  reintentar.
- **Una persona sin experiencia.** Ve solo lo de su rol, y lo demás le dice
  «Esta parte no está en su rol». No aceptar o retirar pide un motivo de la
  lista.
- **Cien mil negocios.** La lista de negocios se pagina por cursor y abre
  cada negocio solo dentro de la llamada.
- **Un segundo país.** El país va en la clave del contador, y su zona sale de
  `parametro_legal`.

## Qué no cambia

- Entrar con Google y el código de la app de códigos, y `portero.abrir_equipo`.
- Quién forma el equipo: lo cambia un administrador del repositorio (R9 T40),
  nunca el panel.
- Las listas de motivos de la cola.
- El plazo de la Ficha RUC: esta ronda no lo construye. Llega con su ronda.
- Ningún servicio de afuera.
- `.github/workflows/desplegar-talento.yml` y el prototipo de
  talento.coddvisor.com, que no se cuenta.

## Skills y revisores

- `base-de-datos`, con `revisor-de-base`, en las solicitudes 1 y 2.
- `ruta-de-api` en las solicitudes 2 y 3.
- `pantalla`, `sistema-de-diseno` (`GraficoDeBarras` y `ListaConBarras`) y
  `textos` en la solicitud 4, con `revisor-de-pantallas`.
- `personalizacion`, para los roles y los catálogos con fecha.
- `dinero-y-leyes`, para la zona horaria como dato del país.
- `/revision-adversaria` en la solicitud 1 (permisos y datos personales) y en
  la 2 (una ruta pública que escribe).
- Las reglas que cambian a la vista, en la solicitud que las toca (06): la
  lista de control de BD-16 (los dos catálogos de roles en la solicitud 1, el
  contador en la 2), `APERTURAS_SIN_NEGOCIO` y lo que dice 02 de
  `lectura_del_equipo`.
