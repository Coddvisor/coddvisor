# Plan de R49 Qué puede cada rol se cambia desde el panel

Autor: FA
Fecha: 2026-12-23
Aprobó: FA, 2026-12-23

Lo preparó el subagente `arquitecto` leyendo el código, sin correr pruebas. Lo que
supone y se comprueba al construir está en «Riesgos». Una revisión independiente halló
16 puntos el mismo día; lo que cambió está en las «Aclaraciones» de la especificación.

## Lo que se construye

Los permisos y la tabla son del módulo `identidad`; la lista de negocios, de
`empleo`. La tabla de dependencias entre módulos no cambia, y nada baja al teléfono.

| Qué | Dónde | Cumple |
|---|---|---|
| `control.parte_del_rol_del_equipo` suma sellos sin quién y permiso para que las puertas de `identidad` abran una fila y cierren su vigencia. Un disparador siempre encendido niega todo cambio con una cuenta abierta | `paquetes/base/migraciones-comun/` | RF-TAL-57, RF-TAL-25 |
| `control.permiso_del_equipo`, un catálogo: el permiso, las partes que reúne, las claves de su nombre y de lo que explica, su orden y desde cuándo existe su pantalla. Aparte, qué casillas (rol y permiso) se mueven y, en las fijas, por qué no | `paquetes/base/migraciones-talento-comunidad/` | RF-TAL-57 |
| Las partes nuevas: `negocios`, a todo rol que hoy tiene `cola`; `ver_equipo` y `configurar`, a quien administra; `mover_permisos`, sin ningún rol | La misma | RF-TAL-57, RF-TAL-25 |
| En Talento, el disparador deja pasar solo las casillas que el catálogo dice que se mueven, y solo de roles de Talento | La misma, con `-- reemplaza:` | RF-TAL-57 |
| `configurar` y `mover_permisos` entran al freno que hoy impide dar `accesos` a un rol que se obtiene por un pedido | Migración común | RF-TAL-57, RF-TAL-25 |
| Las listas cerradas de la base: las tablas de control, las diferencias permitidas entre las dos bases, y las puertas que dan acceso, de «Estrenar el segundo paso», que además recorre la tabla de las partes | `paquetes/base/verificador.ts`, `deriva.ts` y la lista de esa función | RF-TAL-57 |
| La lista de negocios pide `negocios` en vez de `cola` | La misma, y `modulos/empleo/servidor/rutas.ts` | RF-TAL-57, RF-TAL-25 |
| El historial de R44 admite el cambio de un rol: suma el rol y el permiso, sin «a quién». Su ruta y su pantalla lo muestran | La misma, y lo que R44 construye para su historial | RF-TAL-57 |
| Las puertas: leer la tabla, mover un permiso y ver a los compañeros | La misma, esquema `identidad` | RF-TAL-57, RF-TAL-52 |
| Las rutas (abajo) | `modulos/identidad/contratos/equipo.ts` y `servidor/rutas-del-equipo.ts`, que crea R44 | RF-TAL-57, EX-04 |
| La pantalla «Configuración» y su fila del menú | `aplicaciones/talento/src/rutas/equipo/configuracion.tsx`, `enrutador.ts`, `menu.ts` | RF-TAL-57, RNF-USA-01 |
| `/equipo/personas` (R44) muestra la lista corta a quien solo tiene `ver_equipo` | `aplicaciones/talento/src/rutas/equipo/` | RF-TAL-57, RF-TAL-52 |
| El menú del equipo sale de cualquier parte del rol. Hoy sale solo de `cola` | `aplicaciones/talento/src/rutas/raiz.tsx`, `menu.ts` | RF-TAL-57 |
| `Casilla` admite su etiqueta oculta, para ir dentro de una tabla | `paquetes/ui-web/src/Campos.tsx` y su historia | RNF-USA-01 |
| Los textos. Los nombres de los roles son los que ya tiene el catálogo: «Solo cifras», «Revisor» y «Administrador» | `paquetes/textos/catalogo/es-PE/` | RNF-USA-01, EX-04 |
| La maqueta: la pantalla nueva y el permiso de ver el equipo | `prototipos/talento-rediseno/` | RF-TAL-57 |
| Un permiso quitado entra a la lista de accesos retirados de R21 | Migración de Talento | RF-TAL-16 |

**Qué parte de la base hay detrás de cada fila.** La tabla la leen personas; el código
pregunta por la parte.

| Permiso | Partes | Hoy |
|---|---|---|
| Ver las cifras | `cifras` | Existe. Su pantalla es de R13 |
| Ver los negocios | `negocios` | Nace aquí. Su pantalla es de R13 |
| Ver el equipo | `ver_equipo` | Nace aquí. Su pantalla es de R44 |
| Revisar avisos | `cola` | Existe, con su pantalla |
| Administrar el equipo | `quienes`, `accesos` (los pedidos entre sistemas), `sumar_al_equipo` (R44) y `apps` («Estrenar el segundo paso») | Las dos primeras existen |
| Dar acceso al sistema | La que cree «Dar acceso por invitación» | No existe |
| Decidir de quién es un RUC | La que cree R27 | No existe |
| Configurar | `configurar` y `mover_permisos` | Nacen aquí |

Una fila cuya parte no existe se ve y dice que todavía no está lista.

**Las rutas.** A quien no tiene la parte, 404, como en todo el panel.

- `GET /api/equipo/configuracion`: la tabla, cuántas personas tiene cada rol, si ya se
  puede mover y, en cada casilla, si se mueve, por qué no, y su versión.
- `POST /api/equipo/configuracion/permisos`: mueve uno. Lleva `opId`, el rol, el
  permiso, si se da, la versión que se vio y, al dar, el código. Responde la tabla
  como quedó.
- `GET /api/equipo/companeros`, por cursor: solo el nombre, el rol y la última vez.

**Los errores** van de CV370 a CV373: no se mueve, ya cambió, todavía solo se mira, y su
pantalla no está lista. El código que falta, el que ya se usó y la app en espera son los
errores de «Estrenar el segundo paso», con la fecha desde la que podrá.

**El inventario de datos personales no cambia:** lo nuevo no dice nada de una persona,
y el quién ya está en el historial de R44.

## Decisiones

1. **Dar abre una fila; quitar cierra la de hoy.** Se decidió: seguir la forma con
   fechas que ya tiene la tabla, con la hora del reloj tomada después del candado. Al
   dar, empieza en la mayor entre esa hora y el último cierre; al quitar, termina
   después de haber empezado. Se descartó: editar una sola fila, porque se pierde qué
   podía cada rol cada día. Se rompe si: alguien usa la hora en que empezó la
   transacción. Marta espera el candado, otra persona da el permiso, y Marta intenta
   cerrarlo con una hora anterior a su inicio.
2. **Qué se mueve lo dice un catálogo, casilla por casilla, y lo hace cumplir un
   disparador.** Se decidió: con una cuenta abierta solo se mueve una casilla (un rol y un
   permiso) marcada como movible, con pantalla, de un rol del sistema en que se abrió a la
   persona. Lo que no está en el catálogo es fijo. Las migraciones corren sin cuenta abierta
   y sí pueden. Se descartó: marcar el permiso entero, porque «Ver los negocios» se mueve
   para quien revisa y nunca se da a quien solo ve cifras; revisarlo solo en la puerta; y
   escribir los nombres de los roles en el código. Se rompe si: la base de Talento recibe un
   rol de otro sistema. Por eso se mira el sistema del rol: no sale en la tabla ni se mueve.
3. **En la base del sistema de gestión, el disparador lo niega todo.** Se decidió: la
   versión cerrada va en la carpeta común y Talento la reemplaza con la suya, porque una
   migración común no puede nombrar una tabla que existe en una sola base. Se descartó:
   ponerlo solo en Talento; la otra base tendría el permiso de escribir y no el freno. Se
   rompe si: el sistema de gestión quiere su propia tabla. Entonces trae su catálogo.
4. **«Ver los negocios» nace copiando a quien hoy tiene la cola.** Se decidió: la misma
   migración copia las filas y cambia la puerta; el caso sigue pidiendo `cola` y trae
   sus datos. Se descartó: que la puerta acepte cualquiera de las dos, porque quitarla no
   haría nada. Se rompe si: el servidor nuevo llega antes que la base. La lista
   respondería 404 unos minutos; hoy ninguna pantalla la usa.
5. **«Ver el equipo» tiene su propia puerta y su propia ruta.** Se decidió: la función no
   lee la columna del correo y el contrato no tiene ese campo. Lo que no se lee no se
   escapa. Se descartó: la lista de R44 con el correo tapado, porque un descuido lo
   muestra. Se rompe si: alguien suma un campo «para la pantalla». La prueba exige tres
   campos exactos y busca correos en toda la respuesta.
6. **Un solo historial, el de R44.** Se decidió: el rol y la parte van en sus columnas y
   el quién se vacía a los 2 años con el mismo trabajo. La fila del permiso no guarda
   quién: quedaría para siempre. Se descartó: otra tabla, que obliga a unir dos listas en
   una pantalla. Se rompe si: R44 exige siempre «a quién». Se le avisa antes de que lo
   construya.
7. **Se enciende con su propia parte, `mover_permisos`.** Se decidió: `configurar` deja
   mirar desde el primer día, y encender es una fila con fecha. Las dos llevan el freno que
   impide darlas a un rol que se obtiene por un pedido. Se descartó: usar `sumar_al_equipo`,
   porque R44 lo encendería aunque esta ronda no esté lista. Se rompe si: alguien la da
   antes. Una prueba exige que ningún rol la tenga hasta la solicitud 4.
8. **Se enciende con las casillas que ya tengan pantalla.** Se decidió: primero «Ver el
   equipo»; las cifras y los negocios, cuando R13 una sus pantallas. Se descartó: esperar a
   R13 para encender todo junto, porque todo quedaría detenido por otra ronda. Se rompe si:
   R13 no se construye. Esta ronda sigue abierta, sin cumplir su primer «Terminado cuando».
9. **Cada rol conserva lo que le da nombre** (FA, 23-dic-2026). Se decidió: «Revisar avisos»
   es fijo por rol, y las cifras de «Solo cifras» también. Se descartó: moverlos, que daba
   datos de negocios y de personas a quien solo ve cifras, y pedía una regla aparte para «el
   último permiso». Se rompe si: un día hace falta alguien que vea los negocios sin revisar.
   Es un rol nuevo, con su cambio revisado.
10. **Cada casilla lleva la versión que se vio.** Se decidió: si cambió, la segunda
    persona lee cómo quedó. El `opId` se mira antes que el código, para que repetir un
    pedido cortado no falle por «código ya usado». Se descartó: que valga la última en
    llegar. Se rompe si: el servidor rechaza el código repetido antes de llamar a la base,
    como hace hoy.
11. **Un permiso quitado es un tipo más en los accesos retirados de R21.** Se decidió: al
    restaurar una copia se vuelve a cerrar esa fila antes de abrir la puerta. Se descartó:
    una lista aparte. Se rompe si: se quitó y se volvió a dar después de la copia. Queda
    quitado y se da otra vez, como pide RF-TAL-16.
12. **La puerta que da un permiso usa la función del código de «Estrenar el segundo paso»,**
    la misma de R44. Se decidió: entra a su lista cerrada de puertas que dan acceso, y la
    prueba que las recorre mira también la tabla de las partes. Se descartó: revisar el código
    por separado. Se rompe si: la puerta no está en esa lista. Podría olvidar el código o la
    espera de 48 horas y ninguna revisión lo vería.

## Las solicitudes

| # | Qué trae | Qué espera |
|---|---|---|
| S1 | La base: el catálogo, las partes, el disparador y los negocios aparte | Nada. No cambia lo que ve nadie |
| S2 | El historial, las puertas y las rutas | Las solicitudes 1 y 2 de R44, y la función del código, que crea quien llegue primero |
| S3 | La maqueta y las pantallas. La tabla se mira | La solicitud 3 de R44 |
| S4 | Encender | S3, las solicitudes 1 a 5 de «Estrenar el segundo paso», y que R44 haya nombrado a quien administra |
| S5 | Restaurar una copia | S2 y la lista de accesos retirados de R21. Si R21 llega después, la hace R21 |

R13 no frena ninguna: quien llegue segundo pone la fecha en que existe la pantalla.

## Pruebas

Cada una nombra RF-TAL-57. «Base» es `paquetes/base/pruebas/`; «Servidor»,
`aplicaciones/servidor/pruebas/`; «Carreras», su carpeta `carreras/`; «Web»,
`aplicaciones/talento/pruebas-e2e/`.

| Caso | Prueba |
|---|---|
| Quitar, con el panel abierto | Servidor `permisos-del-equipo`, Web `configuracion-del-equipo` |
| Dar con un código nuevo: esa parte y nada más | Base `mover-permiso`, Servidor `permisos-del-equipo` |
| El código falta o ya se usó; quitar no lo pide | Las mismas dos |
| La app en espera: no se da y dice desde cuándo | Las mismas dos |
| Sin la confirmación se rechaza, y la tabla se ve | Las mismas dos |
| Una casilla fija | Base `permisos-fijos`, casilla por casilla, escribiendo directo; también con un rol de otro sistema |
| Un permiso sin pantalla | Base `permisos-fijos`, Web `configuracion-del-equipo` |
| Quien revisa o ve cifras pide la tabla o la cambia | Servidor `permisos-del-equipo` |
| Ver el equipo, sin correo ni historial | Base `companeros-del-equipo`, Servidor `permisos-del-equipo` |
| Un caso sin «Ver los negocios» | Base `roles-del-equipo`, Servidor `panel-del-equipo` |
| Dos personas a la vez | Carreras `mover-permiso-a-la-vez` |
| El mismo pedido dos veces | Base `mover-permiso`, Carreras `mover-permiso-a-la-vez` |
| Anotado y a la vista en el historial; pasado el plazo, sin quién | Base `mover-permiso`, la de vaciar de R44, y Web `configuracion-del-equipo` |
| Restaurar una copia | Las de volver a olvidar de R21 |
| El día que se publica, todo igual | Base `permisos-de-fabrica`, la tabla entera, rol por rol |

Además: RF-TAL-25, `panel-del-equipo.test.ts`; RF-TAL-52, las de R44; RF-TAL-16, las de
R21; RNF-USA-01 y EX-04, las de punta a punta, axe y `revisor-de-pantallas`.

**Una prueba cambia a la vista en S1:** `avisos-cola-y-segundo-paso.test.ts` espera que
quien revisa tenga `cifras` y `cola`, y pasa a sumar `negocios`.

## Riesgos

- **Dos personas a la vez:** un candado por rol, y el permiso de quien actúa se mira otra
  vez después de esperar. Se prueba con PostgreSQL de verdad.
- **Sin internet:** la casilla vuelve a lo guardado, y reintentar usa el mismo pedido.
- **Una copia restaurada antes de R21:** nada vuelve a quitar un permiso. Hasta entonces
  nadie restaura por ese flujo.
- **La cuenta robada de quien administra:** dar pide un código; quitar, no. Lo más que
  logra es quitar algo de lo que se ve, nunca la revisión de avisos, y otra persona que
  administre lo deshace.
- **La base ya filtra los roles sin partes** al listar al equipo. Aquí ningún rol se queda sin
  ninguna, tampoco al restaurar una copia: las que le dan nombre no se mueven.
- **Una persona que nunca usó algo así:** cada permiso dice en una línea qué deja ver, y
  antes de guardar se lee a cuántas personas alcanza.
- **Los números de las migraciones** chocan con otras rondas: R44 empieza en `20270118` y
  «Estrenar el segundo paso» aparta `20270116`, `20270117` y desde `20270125`. La base solo
  acepta fechas que avanzan. La fecha se elige al construir, y la segunda en unirse rehace
  sellos y fotos.
- **Hoy nadie administra en la base real,** según R44. Hasta que su primera solicitud nombre
  a alguien, nadie puede abrir «Configuración».
- **Lo que se supone y se comprueba al construir:** los nombres que R44 y «Estrenar el segundo
  paso» dan a sus funciones y a sus tablas, porque ninguna está construida.

## Qué no cambia

Los tres roles, el piso fijo, la cola y sus casos, el segundo paso, los roles de un negocio,
el panel del sitio y `sistema/`. Un negocio no configura nada de esto.

## Skills y revisores

- **Skills:** `base-de-datos`, `personalizacion`, `ruta-de-api`, `textos`, `pantalla`, y
  `sistema-de-diseno` con `design-taste-frontend`.
- **Revisores:** `revisor-de-base`, `revisor-concurrencia`, `revisor-estados-imposibles`,
  `revisor-privacidad`, `revisor-de-pantallas` y `revisor-reglas-del-proyecto`.
- **`/revision-adversaria`** en S1, S2 y S4: toca permisos y migraciones.
