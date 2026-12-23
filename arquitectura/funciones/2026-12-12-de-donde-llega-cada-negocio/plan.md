# Plan: de dónde llega cada negocio

Autor: FA
Fecha: 2026-12-12
Aprobó: FA, 2026-12-12

Este plan vive encima de piezas que tienen su plan unido pero todavía no su
código: la invitación al sistema y el nacimiento del negocio por invitación
(«Dar acceso por invitación»: `control.invitacion_al_sistema`,
`identidad.usar_invitacion_al_sistema`, la ruta `POST /api/acceso/{id}/negocio`
y la pestaña de invitaciones del panel), y la web de la dueña («La web
arranca»). Por eso
se construye en dos tramos: primero lo que no depende de nadie (la base, el
módulo y sus rutas, probados con dobles de las puertas de identidad), y después
lo que se engancha en esas piezas cuando estén en `main`.

## En qué base vive

En el registro, que es la base pública `coddvisor-talento-comunidad`: ahí nace cada
negocio, ahí está la invitación y ahí trabaja el panel del equipo. No vive en la
del ERP. (Cambio del 22-dic-2026, paso 8 de
`../../propuestas/bases-por-producto.md`: antes este plan no lo decía.)

| Qué | Carpeta de `paquetes/base/` |
|---|---|
| Las cinco tablas de `control` (`canal_de_llegada`, `opcion_de_como_conocio`, `codigo_de_enlace`, `llegada` y `llegadas_por_mes`) | `migraciones-talento-comunidad/`. Se declaran en `DESTINOS` (`paquetes/base/destinos.ts`) con el dueño `talento-comunidad`, como `control.lectura_del_equipo`: nunca viajan al ERP, y así la comparación entre las dos bases no las espera ahí. Cambian con ellas la prueba que cuenta 13 tablas y la regla 6 de BD-15 (`../../bases/02-base-de-datos.md`) |
| El esquema `llegada`, sus puertas y su rol, `coddvisor_puertas_llegada` | `migraciones-talento-comunidad/`, con la versión pública de `nucleo.rol_de_puertas` que nombra el rol. El esquema va a `DESTINOS` y el rol a `ROLES`, los dos con el mismo dueño, y a la regla 6 |
| La parte `llegada` del rol del equipo y su regla (T7) | `migraciones-talento-comunidad/`: llena y cuida una tabla que está en las dos bases. La regla va como disparador, con su función en `DERIVA_PERMITIDA` (`paquetes/base/deriva.ts`), y no como `check`, que haría distinta la tabla entera |
| Los canales y las opciones del Perú (T4) | Ninguna: son filas de un país y van en su semilla, `sembrarPeru`, en `paquetes/paises/pe/semillas.ts` |

Nada de esta función cruza las dos bases, y ninguna tarea nueva espera. T17, T19 y
T20 ya esperaban a «Dar acceso por invitación», y esperan con ella: la ruta donde
nace el negocio (su T28) espera a los pasos 9 y 12 de la propuesta.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| Módulo nuevo `llegada`, que usa a `nucleo` e `identidad`, y su página | `modulos/llegada/`, `arquitectura/modulos/llegada.md`, una fila en `arquitectura/bases/05-modulos.md` | RF-NEG-14 |
| Catálogo de canales, con vigencia | `control.canal_de_llegada`, migración | RF-NEG-14, RNF-CFG-01 |
| Opciones de la pregunta por país, con vigencia y textos por clave | `control.opcion_de_como_conocio`, migración; `paquetes/textos/catalogo/es-PE/llegada.json` | RNF-CFG-01, RNF-USA-01 |
| Lista de códigos de enlace de Coddvisor | `control.codigo_de_enlace`, con la forma del código y la pieza sin contacto como `check` | RF-NEG-14 |
| Una ficha por invitación al sistema (la fila de `control.invitacion_al_sistema`, que reenviar no cambia), que al nacer pasa a ser el origen del negocio | `control.llegada`, con situación `esperando`, `nacio` o `se_cerro`; columnas `[personal]` con `STATISTICS 0`; disparadores `llegada_solo_avanza` y `olvidado_no_cambia`; un código anotado obliga a su canal | RF-NEG-14, RNF-PRI-01 |
| Conteo por país, mes, lado y valor, que no se olvida | `control.llegadas_por_mes`, con sellos solo del mes y sin quién | RF-NEG-14, RNF-PRI-01 |
| Las cinco tablas en la lista de control, cada una en la tarea que la crea, y el párrafo de BD-16 con las dos excepciones a BD-09 | `TABLAS_DE_CONTROL` en `paquetes/base/verificador.ts`; `arquitectura/bases/02-base-de-datos.md` (lo aprueba un administrador) | RF-NEG-14, RNF-PRI-01 |
| Puertas de la base | `llegada.canales_y_codigos`, `registrar_codigo`, `anotar_al_invitar`, `corregir_canal`, `canales_de`, `opciones_de_la_pregunta`, `anotar_nacimiento`, `conteos`, `olvidar_llegada_de` | RF-NEG-14, RNF-PRI-01 |
| La parte `llegada` del rol del equipo, de fábrica en `administrador`, y la regla de la base que la deja solo en un rol que también tiene `invitaciones` | Migración de identidad, dueña de los roles de R13 | RF-NEG-14 |
| Rutas del equipo | `GET` y `POST /api/equipo/llegada/codigos`, `GET /api/equipo/llegada/conteos`, `PATCH /api/equipo/invitaciones/{id}/canal`, en `modulos/llegada/servidor/rutas.ts` con contratos Zod | RF-NEG-14, EX-04 |
| Lo que «Dar acceso» acepta: el canal al invitar (`POST /api/equipo/invitaciones`), el canal de las pendientes (`GET /api/equipo/invitaciones`), `preguntarComoConocio` en `GET /api/acceso` y `comoConocio` en `POST /api/acceso/{id}/negocio`. El servidor llama a llegada en la misma transacción que invitar, cancelar, vencer y nacer, que es la del registro | `modulos/identidad/contratos/invitaciones.ts`, `aplicaciones/servidor/src/trabajos.ts` y el servidor que atienda la ruta de nacer (hoy, `aplicaciones/servidor/src/gestion.ts`) | RF-NEG-14 |
| Pantalla «¿Cómo conoció Coddvisor?», entre el nombre y «Su plan» | `/acceso/negocio` en `aplicaciones/web/`, con `Eleccion`, `Boton` y `AvisoDeError` | RF-NEG-14, RNF-USA-01, EX-04, EX-13 |
| El código y el canal al invitar, su corrección en la lista de pendientes, y la lista de códigos | La pestaña de invitaciones en `aplicaciones/talento/src/rutas/equipo/`, con `Selector`, `ListaDeFilas` y `PanelLateral` | RF-NEG-14 |
| Tabla de conteos (canales en filas, meses en columnas) y el componente `TablaDeCifras` | `aplicaciones/talento/src/rutas/equipo/llegada.tsx`; `paquetes/ui-web/src/` | RF-NEG-14, RNF-USA-01 |
| Una línea en el aviso de privacidad del sistema, el que trae la T26 de «Entrar con Google» en `/aviso-de-privacidad`, con su versión nueva. (Cambio del 22-dic-2026: antes nombraba el aviso de la entrada vieja) | `paquetes/textos/catalogo/es-PE/` | RNF-PRI-01 |

## Decisiones

1. **Un módulo propio, `llegada`, encima de identidad.**
   - Se decidió: el origen de cada negocio y sus conteos viven en su propio módulo, que usa a identidad para el permiso del equipo y para saber cómo nació el negocio. Identidad no sabe que existe.
   - Se descartó: ponerlo en identidad, que mezclaría quién entra con cómo se consiguió el negocio, y las piezas 3 a 7 del motor la engordarían. También en configuración, que no puede usar a identidad para el permiso.
   - Se rompe si: un negocio nace por otro camino (encenderlo desde Talento, una alta del contador) y nadie conecta el paso de llegada. Lo atrapa la prueba que compara negocios nacidos contra la suma de los conteos.
2. **Una ficha por invitación al sistema, de clase control.** (A1, decisión de FA.)
   - Se decidió: la ficha nace al invitar, con el id de la invitación (sin clave foránea, porque la tabla es de identidad) y, al nacer el negocio, se le pega. Reenviar no cambia la invitación, así que no cambia la ficha. Si la invitación vence o se cancela, el servidor la pasa a `se_cerro` en la misma transacción. Así se puede contar también cuántas invitaciones de cada canal terminan en negocio.
   - Se descartó: guardarla dentro de cada negocio, porque contar entre negocios pediría abrir una puerta nueva a todos, y lo anotado al invitar igual necesitaría otra tabla. Y columnas en el núcleo, que aprendería de marketing.
   - Se rompe si: «Dar acceso» cambia y reenviar crea otra invitación. Entonces la ruta de reenviar pasa la ficha a la nueva, un camino más que alguien puede olvidar.
3. **El conteo se suma al nacer y no se olvida.** (B1, decisión de FA.)
   - Se decidió: la misma puerta que pasa la ficha a «nació» suma uno en `llegadas_por_mes`, en esa transacción y solo en ese paso. Olvidar a la dueña vacía su ficha y no toca el conteo, que no la nombra.
   - Se descartó: contar en vivo, que al olvidar haría bajar el número o pediría guardar aparte lo olvidado.
   - Sus sellos guardan solo el mes, sin día, hora ni quién (excepción a BD-09, como `control.visita_por_hora`). Con casillas de 1, un sello al instante diría cuándo nació el negocio de una dueña olvidada.
   - Se rompe si: alguien escribe en la ficha sin la puerta. Las tablas no se dan a la aplicación, y una prueba compara fichas nacidas con la suma.
4. **La lista de códigos la escribe el equipo, con una forma que no admite contactos.**
   - Se decidió: el código es de 1 o 2 letras y hasta 4 dígitos (`V12`). La puerta lo pasa a mayúsculas y le quita guiones, así «v-12» choca con «V12». En esa forma no cabe un correo, ni un teléfono de 9 dígitos, ni un nombre. El código y su canal no cambian después; la pieza sí.
   - Se descartó: registrar cada código por migración (una solicitud por video) y tener la lista en el sitio (dos fuentes de verdad).
   - Si viene un código, el canal anotado es el de ese código: la base impide un código de un canal con otro canal anotado.
   - **Son dos listas, a propósito, la de Talento y esta** (decisión de FA). `empleo.origen_de_visita` cuenta visitas de personas a Talento; esta cuenta negocios que nacen en el sistema, y sus enlaces llevan a páginas distintas. La marca de Talento admite palabras («rosamery» cabe en su forma); este código no, y es lo que hace imposible guardar un nombre.
   - Se rompe si: hacen falta más de 2 letras para distinguir canales. Se amplía la forma con una migración, sin tocar los códigos que ya existen. O si un mismo enlace del sitio tiene que contar a la vez para Talento y para el sistema: entonces se unen las dos listas en su propia función.
5. **El nacimiento se engancha en la ruta de nacer, en la misma transacción.**
   - Se decidió: `POST /api/acceso/{id}/negocio` llama a `llegada.anotar_nacimiento` en la misma transacción que `identidad.usar_invitacion_al_sistema`, las dos en el registro. La siembra del ERP (`alEntrarAlNegocio`) ya no va en esa transacción: corre después, en la otra base, y si falla no deshace ni el negocio ni su origen (cambio del 22-dic-2026). Identidad no sabe que llegada existe. La respuesta de la dueña viaja en el mismo pedido de nacer.
   - Se descartó: que identidad llame a llegada (círculo con el motor) y un segundo pedido después de nacer (rompe «nace entero»).
   - Se rompe si: «Dar acceso» guarda un borrador en el servidor antes de nacer. Entonces la respuesta va en ese borrador.
6. **La tabla de conteos muestra las casillas de 1.** (Decisión de FA.)
   - Se decidió: se muestran igual, porque hoy la ve solo quien administra, que ya invitó a cada negocio.
   - Se descartó: esconder bajo 3, que con unos 16 negocios al mes dejaría casi todo en «menos de 3».
   - La base lo cuida: la parte `llegada` solo puede estar en un rol que también tiene `invitaciones`, el de invitar.
   - Se rompe si: alguien quiere darle la parte a un rol que no invita. La base no lo deja; para hacerlo, primero se suma el mínimo de casillas como dato.
7. **Los sellos de la ficha van sin persona.**
   - Se decidió: `creado_por` y `actualizado_por` quedan vacíos, porque repetirían a la dueña o a quien la invitó después de olvidarla. Quién corrigió el canal se anota en `control.lectura_del_equipo`, que ya guarda cada decisión del equipo con su plazo (R13), y no en una columna de la ficha. Es la excepción a BD-09 que ya tiene `control.lectura_del_equipo`.
   - Se descartó: los sellos de siempre, que dejarían una huella imposible de olvidar.
   - Se rompe si: una auditoría pide saber quién creó cada ficha. Lo dice la invitación, en identidad.

## Pruebas

Primero en la base (`paquetes/base/pruebas/llegada.test.ts`):

- RF-NEG-14: un código con correo, teléfono o nombre no se guarda («ROSA@x», «987654321», «RosaMery»), y «v-12» choca con «V12».
- RF-NEG-14: una invitación pendiente se corrige y anota quién; una usada no.
- RF-NEG-14: el negocio nace con el canal del equipo y la respuesta de la dueña.
- RF-NEG-14: equipo «contador» y dueña «internet» quedan los dos, cada uno en su lado.
- RF-NEG-14: Saltar deja nacer el negocio con lo del equipo.
- RF-NEG-14: un segundo negocio no pregunta y queda «ya usaba».
- RF-NEG-14: un negocio de Talento al que se le enciende el sistema en marzo responde y cuenta en marzo.
- RF-NEG-14: un código de un canal no se anota con otro canal.
- RF-NEG-14: `canales_de` pide la parte y no devuelve nada de una invitación usada, vencida o cancelada; ninguna puerta devuelve el canal de un negocio.
- RF-NEG-14: una invitación vencida o cancelada deja su ficha en `se_cerro`.
- RF-NEG-14: dos negocios por video y uno por contador en marzo dan 2 y 1, sin ids; uno nacido el 31 de marzo a las 23:30 de Lima cuenta en marzo.
- RF-NEG-14: anotar el nacimiento dos veces suma una vez.
- RF-NEG-14: olvidar vacía el canal, el código y la respuesta, deja la ficha eliminada, y los conteos del mes no cambian.
- RF-NEG-14: después de olvidar, ningún sello de `llegadas_por_mes` coincide con el nacimiento de un negocio.
- RF-NEG-14: la aplicación no lee las tablas de llegada; un rol sin la parte no ve conteos.
- RF-NEG-14: las fichas nacidas suman lo mismo que los conteos.
- RNF-PRI-01: las columnas de la ficha están marcadas `[personal]` y con `STATISTICS 0`.
- RNF-CFG-01: retirar una opción no cambia lo ya respondido; una opción de otro país no vale.

En el servidor (`aplicaciones/servidor/pruebas/llegada.test.ts`): las rutas, con 404 para quien no tiene la parte, 422 y 409 (EX-04: cada error dice qué hacer). Carreras (`aplicaciones/servidor/pruebas/carreras/llegada-a-la-vez.test.ts`): corregir el canal mientras el negocio nace, y dos nacimientos a la vez.

Con «Dar acceso» conectado: RF-NEG-14: todo negocio que nace por invitación, o que se enciende desde Talento, tiene su ficha nacida.

De punta a punta, cuando existan las pantallas de «Dar acceso». Las del panel del equipo viven en `aplicaciones/talento/` y nombran también RF-TAL-25, el panel del equipo, porque la verificación pide un RF-TAL a toda prueba de esa carpeta:

- RF-NEG-14: cerrar la página en la pregunta no deja negocio, y al volver sigue la pregunta.
- RNF-USA-01 y EX-04: «Seguir» sin elegir dice «Elija una opción o toque Saltar».
- EX-13: «Saltar» está a la vista y deja seguir.

## Riesgos

- **Dos toques o dos equipos a la vez.** El `op_id` de la invitación da un solo negocio. `anotar_nacimiento` traba la ficha y suma solo al pasar de «esperando» a «nació». Los candados van siempre en el mismo orden: invitación, ficha, conteo.
- **Corregir mientras nace.** `corregir_canal` traba primero la invitación; si ya no está pendiente, responde que ya se usó y no cambia nada.
- **Cerrar la página a mitad.** Antes de nacer no se guarda nada en el servidor. La respuesta queda en el navegador de esa invitación y viaja en el pedido de nacer.
- **Servicio caído.** No hay servicios de fuera. Si la base no responde, el negocio no nace, y con él no se pierde la respuesta: la dueña vuelve con su invitación.
- **Una persona sin ayuda.** Una pregunta, siete opciones y «Saltar» a la vista. Se prueba con las cinco dueñas de «Dar acceso».
- **Olvidar.** La puerta `olvidar_llegada_de` vacía el canal del equipo, el código, la respuesta y el canal de la dueña, y deja la ficha `eliminado` (BD-18); `llegada_solo_avanza` deja ese paso y `olvidado_no_cambia` impide tocarla después. Hoy ningún camino del monorepo olvida a la dueña de un negocio: el caso se cumple el día que ese camino exista y la llame.
- **Crecer.** Cien mil negocios son cien mil fichas; los conteos son unos cientos de filas (países por meses por unos 40 valores), y se lee siempre el conteo. El cuello de botella es la invitación hecha a mano, no esto.
- **Un segundo país.** Opciones por país, zona horaria de `pais.zona_horaria`, textos por clave. Los códigos son de todo Coddvisor y se cuentan por el país del negocio.

## Qué no cambia

- Cómo entra Talento: allí no hay invitación ni pregunta.
- `identidad.invitacion`, la de la gente del negocio: no lleva canal.
- Los negocios que ya existen: no reciben ficha ni cuentan.
- El sitio (`Coddvisor/web`): poner el código en cada enlace es un cambio de ese repositorio.
- El tablero del motor (15.7), el botón para recomendar y la medición del primer día: siguen fuera.
- Nada baja al teléfono.

## Skills y revisores

- `base-de-datos` para las tablas, la migración y las puertas; `modulo` para `llegada` y sus fronteras; `ruta-de-api` para las rutas; `pantalla`, `sistema-de-diseno` (por `TablaDeCifras`) y `textos` para lo que ve la persona; `personalizacion` para las opciones y los códigos como datos.
- Pide `/revision-adversaria`: tablas nuevas, permisos del equipo y datos personales. Con el revisor de base, el de privacidad, el de concurrencia y el de pantallas.
- Antes de unir: las cinco tablas en `TABLAS_DE_CONTROL` las aprueba un administrador.
