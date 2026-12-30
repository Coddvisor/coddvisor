# R46 Mi negocio como la maqueta: el plan

Autor: FA
Fecha: 2026-12-23
Aprobó: FA, 2026-12-23

Va en tres solicitudes. La primera trae la base y el servidor, y no cambia nada
de lo que ve la persona. La segunda trae las pantallas juntas: la del negocio, el
bloque del aviso y la cola del equipo. Van juntas porque un nombre que espera sin
que el equipo pueda verlo se quedaría esperando. La tercera suma «Uno de sus
avisos, en la lista» y no toca la base ni el servidor (cambio del 30-dic-2026).

## Lo que se construye

El dueño de la ficha es `empleo`. El nombre sigue siendo de `identidad`, que ya
lo escribe al abrir el negocio. Ningún módulo pasa a usar a otro, y nada baja al
teléfono.

| Qué | Dónde | Cumple | Solicitud |
|---|---|---|---|
| Dos catálogos: a qué se dedica un negocio (con `se_muestra`, falso en «Otro») y cuántas personas trabajan. Y los motivos del equipo para no aprobar un nombre o una frase | `empleo.giro_del_negocio`, `empleo.tamano_del_negocio` y `empleo.motivo_de_la_ficha`, en `paquetes/base/migraciones-talento-comunidad/` | RF-TAL-54 | 1 |
| La ficha: una fila por negocio con a qué se dedica, el año, el tamaño y la frase vigente, y su `version` | `empleo.ficha_del_negocio` | RF-TAL-54 | 1 |
| El cambio que espera: el nombre y la frase propuestos, su situación, el motivo, quién y cuándo. Uno solo pendiente por negocio | `control.cambio_de_ficha`, con su fila en `destinos.ts`, en `verificador.ts` y en la regla 6 de BD-15 | RF-TAL-54, RF-TAL-06 | 1 |
| Las copias públicas: a qué se dedica, el año, el tamaño y la frase. Un disparador las llena al publicar o al volver de la pausa | `empleo.aviso_publicado` | RF-TAL-54, RF-TAL-04, RF-TAL-07 | 1 |
| Escribir el nombre del negocio: una sola puerta, que solo ejecuta `empleo` | `identidad.cambiar_nombre_del_negocio`; el permiso de columna va en `migraciones-comun/`, porque la tabla está en las dos bases | RF-TAL-54 | 1 |
| Leer, guardar, cancelar, leer desde el equipo y resolver | `empleo.mi_ficha`, `guardar_ficha`, `cancelar_cambio_de_ficha`, `leer_cambio_de_ficha`, `resolver_cambio_de_ficha`, y `poner_ficha_en_avisos`, interna | RF-TAL-54, RF-TAL-18, RF-TAL-25 | 1 |
| El primer aviso y el reporte muestran la frase, y aprobar un primer aviso dice qué nombre y qué frase se leyeron | `empleo.leer_caso`, `empleo.resolver_revision` | RF-TAL-06, RF-TAL-17 | 1 |
| Vaciar la ficha al olvidar, y lo resuelto a su plazo | `empleo.vaciar_ficha` y el trabajo `anonimizar_vencidos` | RF-TAL-16, RF-TAL-20 | 1 |
| Tres datos con fecha: el largo de la frase (160), el del nombre (120) y los días de lo resuelto (180) | `empleo.politica` | RF-TAL-54, RF-TAL-20 | 1 |
| `GET` y `PUT /api/talento/negocio/ficha`, y `POST …/ficha/cambios/{id}/cancelar` | `modulos/empleo` | RF-TAL-54, RF-TAL-18, RF-TAL-04 | 1 |
| `GET /api/equipo/talento/cambios-de-ficha/{id}` y su `/resolver`; la cola suma `cambiosDeFicha` | `modulos/empleo` | RF-TAL-54, RF-TAL-25 | 1 |
| La ficha pública suma `negocio` y los catálogos públicos, las dos listas. Todo optativo: la web que alguien dejó abierta sigue leyendo | `modulos/empleo/contratos` | RF-TAL-54, RF-TAL-07 | 1 |
| `GET /api/negocio` entrega el RUC solo a quien administra todo el negocio | `modulos/identidad` | RF-TAL-04, RF-TAL-18 | 1 |
| El inventario suma la frase, su copia y los textos propuestos | `arquitectura/consultas/datos-personales.json` | RNF-PRI-06 | 1 |
| La maqueta del rediseño dibuja esta «Mi negocio», el bloque del aviso y el caso del equipo | `prototipos/talento-rediseno/` | EX-08 | 1 |
| El área de texto dice las letras que quedan, y las iniciales de un negocio van en un cuadro, no en un círculo | `paquetes/ui-web`, `paquetes/ui-recetas` | EX-08, EX-18 | 2 |
| «Quién es el negocio»: una sola pieza para el aviso y para la vista previa | `aplicaciones/talento/src/piezas/quien-es-el-negocio.tsx` | RF-TAL-54, RF-TAL-04, RF-TAL-07 | 2 |
| El caso «Cambió su nombre o su frase» y su fila en la cola | `src/rutas/equipo.tsx`, `/equipo/ficha/$id` | RF-TAL-54, RF-TAL-06, RF-TAL-25 | 2 |
| «Mi negocio», en `/negocio`: la ficha, la vista previa, el RUC, los locales y la tabla | `src/rutas/mi-negocio.tsx` | RF-TAL-54, RF-TAL-02, RF-TAL-18, EX-10, EX-22 | 2 |
| El menú de la cuenta suma «Mi negocio». La tarjeta de Mi cuenta deja sus datos y queda con una fila que lleva ahí y su botón a los avisos | `src/menu.ts`, `raiz.tsx`, `cuenta.tsx`, `corregir-ruc.tsx` | EX-22, RF-TAL-02 | 2 |
| «Uno de sus avisos, en la lista»: la tarjeta de la lista, como muestra, con el último aviso a la vista | `src/rutas/mi-negocio.tsx` lo lee y `la-ficha-del-negocio.tsx` lo dibuja, con `src/piezas/tarjeta-de-aviso.tsx` | RF-TAL-54, RF-TAL-07, EX-08 | 3 |
| Los textos | `paquetes/textos/catalogo/es-PE/talento.json`; los de la 3, en `talento-negocio.json` | todos | 1, 2 y 3 |
| «Lo que se decidió en R46» | `arquitectura/modulos/empleo.md` e `identidad.md` | todos | 1, 2 y 3 |

## Decisiones

1. **Lo que espera va en su propia tabla, no en la cola de avisos.**
   - Se decidió: `control.cambio_de_ficha`. La cola del equipo junta las dos en
     la misma lista de la pantalla.
   - Se descartó: sumar un motivo a `control.revision_del_equipo`. Cada fila de
     ahí exige un aviso, y la cola pierde en silencio la que no lo tiene. R39
     decidió lo mismo para los mensajes.
   - Se rompe si: el equipo quiere un solo orden por gravedad entre avisos,
     reportes y nombres. Hoy cada caso dice cuándo entró.
2. **El nombre es uno solo, y el que espera no lo toca.**
   - Se decidió: `nucleo.tenant.nombre` es siempre el vigente y cambia al
     aprobar, por una puerta de `identidad`. El propuesto vive en el cambio.
   - Se descartó: un nombre público aparte del nombre del negocio. Dejaría al
     sistema de gestión cambiar el suyo sin esperar, pero serían dos nombres.
   - Se rompe si: otra puerta escribe ese nombre. Una prueba falla el día que
     aparezca, para que esa función lo decida («La ficha del negocio» ya lo
     anuncia).
3. **La ficha se copia a cada aviso, como el nombre y la razón social.**
   - Se decidió: guardar actualiza, en la misma transacción y en orden de id, los
     avisos a la vista o pausados. Nunca uno cerrado: su última fecha de cambio
     dice cuándo se vacían sus postulaciones. Un disparador la copia al publicar,
     y así no se reescriben las puertas que otras rondas también tocan.
   - Se descartó: una fila pública por negocio. Dejaría un número que une entre
     sí los avisos de una persona con RUC, que hoy nadie puede unir.
   - Se rompe si: un negocio tiene miles de avisos a la vista. El plan mayor de
     hoy trae 30 publicaciones al mes.
4. **Se aprueba lo que se leyó.**
   - Se decidió: el cambio lleva su versión, y el primer aviso, una huella del
     nombre y la frase, como ya lo hace la dirección del local. Si no calza,
     responde 409 y se vuelve a leer. La huella se pide solo si el negocio ya
     guardó una ficha: así la primera solicitud no traba el panel de hoy.
   - Se descartó: congelar la ficha mientras el equipo lee. Un caso abierto y
     olvidado dejaría a la dueña sin poder corregir.
   - Se rompe si: alguien cambia su nombre cada minuto. Su caso no se aprobaría
     nunca, y su aviso tampoco: se perjudica solo.
5. **Una versión para toda la ficha.**
   - Se decidió: guardar, cancelar y resolver suben la misma versión y toman
     primero el candado de publicaciones del negocio, el de publicar y resolver.
   - Se descartó: una versión para la ficha y otra para el cambio, que deja pasar
     dos guardados que se pisan.
   - Se rompe si: el equipo resuelve mientras la dueña escribe. Ella lee que
     cambió y conserva lo escrito.
6. **El RUC de una persona no sale del servidor hacia quien no administra.**
   - Se decidió: `GET /api/negocio` lo entrega solo a quien administra. La ruta
     de la ficha lo entrega a los demás solo si es de una empresa; si todavía no
     se sabe, no. Quién es persona lo dice la regla del país, que ya existe.
   - Se descartó: esconderlo en la pantalla. Cualquiera lo lee en la red.
   - Se rompe si: otra pantalla pide ese número para un encargado. Hoy ninguna.
7. **La vista previa y el aviso son la misma pieza.**
   - Se decidió: un componente que recibe los mismos datos. En «Mi negocio», los
     del formulario; en el aviso, los del servidor.
   - Se descartó: dibujarla dos veces. El día que cambie una, la dueña vería algo
     que nadie más ve.
   - Se rompe si: R36 mueve el nombre a la portada del aviso (su T15). La que se
     una después lleva la pieza al lugar nuevo.
8. **«Mi negocio» va en el menú de la cuenta, no en las pestañas.**
   - Se decidió: como en la maqueta, y solo del lado del negocio. Del lado de
     quien busca trabajo sigue «Ir a mi negocio», que lleva a sus avisos.
   - Se descartó: una pestaña más. R41 suma «Postulantes» y R20 «Sus locales», y
     en el celular no caben.
   - Se rompe si: la persona de la prueba no la encuentra. Queda además en Mi
     cuenta.
9. **La frase se frena con el filtro de contactos que ya existe.**
   - Se decidió: `empleo.puede_viajar`, el que cuida la dirección de cada aviso.
   - Se descartó: las listas de R22, que miran el puesto y las tareas y todavía
     no están. Toda frase la lee una persona antes de verse.
   - Se rompe si: alguien escribe el número en letras. Lo ve el equipo.
10. **El aviso de la muestra sale de la lista de avisos del negocio.** (Cambio del
    30-dic-2026.)
    - Se decidió: `GET /api/talento/avisos?grupo=abiertos&limite=50`, que ya
      existe, y de ahí el último publicado que no venció. Se dibuja con
      `TarjetaDeAviso`, la pieza de la lista pública, en su forma de muestra. Si
      esa lectura falla, la página sale sin el bloque. Esa lista trae solo los
      avisos de los locales donde la cuenta publica o revisa: el vendedor no recibe
      ninguno y no ve el bloque.
    - Se descartó: una ruta nueva, o sumarlo a la de la ficha, que pone en el
      servidor algo que la web ya sabe leer; y buscarlo en la lista pública, que no
      dice de qué negocio es cada aviso.
    - Se rompe si: un negocio tiene más de 50 avisos abiertos creados después del
      que está a la vista. Entonces el bloque no sale. El plan mayor de hoy trae
      30 publicaciones al mes.

## Pruebas

Cada una se escribe antes que su código y falla.

| Prueba | Cumple |
|---|---|
| Base: dos cambios pendientes, un rechazo sin motivo o un aviso cerrado con frase no se guardan | RF-TAL-54 |
| Base: el inventario nombra cada columna personal nueva, y una sola puerta escribe el nombre | RNF-PRI-06, RF-TAL-54 |
| Base: a qué se dedica, el año y el tamaño llegan a lo visible y a lo pausado, no a lo cerrado, sin gastar publicación ni cambiar vencimiento ni versión; la frase del mismo pedido espera | RF-TAL-54 |
| Base: sin aviso aprobado y con el primero rechazado no espera; con el aprobado cerrado o retirado, sí | RF-TAL-54, RF-TAL-06 |
| Base: reemplazar, cancelar, quitar la frase, volver a lo vigente, solo mayúsculas o tildes, y el mismo pedido dos veces | RF-TAL-54 |
| Base: aprobar un primer aviso con la huella vieja se niega; sin ficha guardada, no se pide | RF-TAL-06 |
| Base: aprobar y no aprobar, con avisos visibles, pausados y cerrados; publicar y volver de la pausa copian la ficha | RF-TAL-54 |
| Base: vaciar al olvidar, y lo resuelto a su plazo, también la huella del pedido | RF-TAL-16, RF-TAL-20 |
| PostgreSQL de verdad: dos guardan a la vez; aprobar contra reemplazar; guardar contra aprobar el primer aviso; postular mientras se copia | RF-TAL-54, RF-TAL-08 |
| Servidor: el año que no llega, el nombre vacío o de 121 letras, la opción que no existe, la frase larga o con un contacto; cada error dice su campo. Un negocio que ya tenía un nombre más largo guarda lo demás sin tocarlo | RF-TAL-54 |
| Servidor: con RUC de persona, ninguna respuesta pública trae nombre ni frase, también con el RUC sin consultar; mandar una frase se rechaza | RF-TAL-04, RF-TAL-54 |
| Servidor: el encargado y el vendedor leen y no guardan (403), y no reciben el RUC de una persona por ninguna ruta; dado de baja, 404; cancelar un cambio ajeno, 404 | RF-TAL-18, RF-TAL-04 |
| Servidor: sin el rol o sin el segundo paso, 404; con ellos, la lectura queda anotada | RF-TAL-25 |
| Servidor: con el nombre en espera, la invitación, la lista de negocios y los demás casos dicen el vigente | RF-TAL-54 |
| Servidor: el caso de un reporte trae la frase | RF-TAL-17 |
| Servidor: la lista pública responde lo mismo que antes | RF-TAL-07 |
| Servidor: quien postula antes y después de aprobar un nombre lee cada uno el suyo (cuando R26 esté unida) | RF-TAL-09 |
| Componentes: las letras que quedan se leen sin interrumpir a quien escribe; las iniciales de un negocio van en su cuadro | EX-08, EX-18 |
| Navegador: Julio cambia el nombre y elige «Ferretería»; el aviso muestra solo lo segundo; el equipo aprueba y se ve el nombre | RF-TAL-54, RF-TAL-06 |
| Navegador: la vista previa y el aviso dicen lo mismo, letra por letra, con RUC de empresa y de persona, con todo lleno y sin nada | RF-TAL-54, RF-TAL-04 |
| Navegador: dos personas guardan, la segunda lee que cambió y conserva lo escrito; sin red, también | RF-TAL-54 |
| Navegador: «Corregir mi RUC» sale en Mi negocio solo a quien puede, y al terminar vuelve ahí | RF-TAL-02 |
| Navegador: 375 px y computadora, claro y oscuro, con el nombre de 120 letras y la frase de 160; un solo botón ámbar; axe sin faltas | EX-08, EX-10, EX-18 |
| Navegador: el último aviso a la vista sale en Mi negocio igual que en la lista, sin enlace y sin el nombre del negocio; con otro más nuevo en borrador o pausado sigue saliendo ese; sin ninguno a la vista, el bloque no está | RF-TAL-54, RF-TAL-07 |
| Navegador: el vendedor abre Mi negocio y no ve el bloque, aunque haya un aviso a la vista | RF-TAL-54, RF-TAL-18 |
| Navegador: si la lista de avisos no llega, Mi negocio abre igual, sin el bloque | RF-TAL-54 |
| Vitest: la ruta nueva dice quién la mira, y «Mi negocio» se llama igual en el menú, el título y Mi cuenta | EX-22 |

## Riesgos

- **Dos personas a la vez.** La segunda recibe 409 y no pierde lo escrito. Quien
  postula mientras se copia la ficha espera milisegundos y sigue.
- **Sin internet.** Lo escrito queda en la pantalla, y reintentar manda el mismo
  número de operación. Si falla leer la ficha, la página lo dice y no muestra un
  formulario vacío, que borraría lo guardado al enviarlo.
- **Una persona sin ayuda.** Hay que comprobar que entiende que su nombre nuevo
  todavía no se ve. Se prueba con alguien que nunca usó Talento.
- **El equipo no mira.** El cambio espera y lo público no se rompe: sigue lo de
  antes. La cola dice desde cuándo.
- **Un segundo país.** Las listas son códigos con su texto por idioma. Si un país
  necesita otra lista, se suma una tabla que las relacione.
- **El peso de la web** (RF-TAL-27). La pantalla suma JavaScript a todos. Se mide
  antes y después, y si pasa del techo se carga aparte.
- **Los plazos de lo personal** los confirma el abogado antes de abrir. Son datos.
- **La muestra y la lista se separan.** Las dos usan la misma pieza: si R59 cambia
  la tarjeta de la lista, la muestra cambia con ella, y la prueba las compara.
- **Otras rondas en lo mismo.** R34 reescribe `resolver_revision`, `leer_caso` y
  el trabajo de vaciado; R36, la página del aviso; R24, el menú y Mi cuenta. La
  segunda en unirse parte de lo último de `main`.
  - **R26** guarda el nombre por versión del aviso. Un nombre aprobado tiene que
    sumar otra foto de esa versión, y la postulación lee la última anterior a su
    envío. Queda anotado en R26: lo hace la que se construya después.
  - **R27,** al pasar un negocio, cancela también el cambio en espera.
  - **R21** llama a `empleo.vaciar_ficha` al borrar la dirección y al volver a
    olvidar después de restaurar una copia (sus T35 y T38).
  - **R37** cuenta el cambio de ficha entre los casos que entran a la cola.

## Qué no cambia

- La lista pública, la búsqueda, publicar, renovar y cerrar un aviso.
- Qué RUC puede publicar y quién puede corregirlo.
- Los locales: se suman donde hoy, hasta que R20 traiga «Sus locales».
- Registrar un negocio: no pide nada nuevo.
- Los permisos de cada rol. Guardar la ficha usa el de administrar el negocio.
- `sistema/`, el sistema de gestión y la app del teléfono.

## Skills y revisores

`base-de-datos`, `ruta-de-api`, `personalizacion`, `sistema-de-diseno`,
`pantalla`, `design-taste-frontend` y `textos`. Las dos solicitudes pasan por
`/revision-adversaria`: la primera, por la tabla de control, los permisos y los
datos personales, con `revisor-de-base` y `revisor-privacidad`; la segunda, con
`revisor-de-pantallas`. El plan de base y servidor lo propuso el subagente
`arquitecto`. La tercera pasa por `revisor-de-pantallas`: no trae datos, permisos
ni rutas nuevas.
