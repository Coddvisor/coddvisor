# Plan de R49 Qué puede cada rol se cambia desde el panel

Autor: FA
Fecha: 2026-12-23
Aprobó: FA, 2026-12-23

Lo preparó el subagente `arquitecto` leyendo el código, sin correr pruebas. Lo que
supone y se comprueba al construir está en «Riesgos».

## Lo que se construye

Los permisos y la tabla son del módulo `identidad`; la lista de negocios, de
`empleo`. La tabla de dependencias entre módulos no cambia, y nada baja al teléfono.

| Qué | Dónde | Cumple |
|---|---|---|
| `control.parte_del_rol_del_equipo` suma sellos sin quién y permiso para que las puertas de `identidad` abran una fila y cierren su vigencia. Un disparador siempre encendido niega todo cambio con una cuenta abierta | `paquetes/base/migraciones-comun/` | RF-TAL-57, RF-TAL-25 |
| `control.permiso_del_equipo`, un catálogo: la parte, las claves de su nombre y de lo que explica, su orden, si se mueve, y desde cuándo existe su pantalla | `paquetes/base/migraciones-talento-comunidad/` | RF-TAL-57 |
| Las partes nuevas: `negocios`, a todo rol que hoy tiene `cola`; `ver_equipo` y `configurar`, a quien administra; `mover_permisos`, sin ningún rol | La misma | RF-TAL-57, RF-TAL-25 |
| En Talento, el disparador deja pasar solo lo que el catálogo permite | La misma, con `-- reemplaza:` | RF-TAL-57 |
| La lista de negocios pide `negocios` en vez de `cola` | La misma, y `modulos/empleo/servidor/rutas.ts` | RF-TAL-57, RF-TAL-25 |
| El historial de R44 admite el cambio de un rol: suma el rol y la parte, sin «a quién» | La misma | RF-TAL-57 |
| Las puertas: leer la tabla, mover un permiso y ver a los compañeros | La misma, esquema `identidad` | RF-TAL-57, RF-TAL-52 |
| Las rutas (abajo) | `modulos/identidad/contratos/equipo.ts` y `servidor/rutas-del-equipo.ts`, que crea R44 | RF-TAL-57, EX-04 |
| La pantalla «Configuración» y su fila del menú | `aplicaciones/talento/src/rutas/equipo/configuracion.tsx`, `enrutador.ts`, `menu.ts` | RF-TAL-57, RNF-USA-01 |
| `/equipo/personas` (R44) muestra la lista corta a quien solo tiene `ver_equipo` | `aplicaciones/talento/src/rutas/equipo/` | RF-TAL-57, RF-TAL-52 |
| El menú del equipo sale de cualquier parte del rol. Hoy sale solo de `cola` | `aplicaciones/talento/src/rutas/raiz.tsx`, `menu.ts` | RF-TAL-57 |
| `Casilla` admite su etiqueta oculta, para ir dentro de una tabla | `paquetes/ui-web/src/Campos.tsx` y su historia | RNF-USA-01 |
| Los textos, también los nombres de los tres roles, iguales en R44 y aquí | `paquetes/textos/catalogo/es-PE/` | RNF-USA-01, EX-04 |
| La maqueta: la pantalla nueva y el permiso de ver el equipo | `prototipos/talento-rediseno/` | RF-TAL-57 |
| «Preparar la base de Talento» lo dice y sigue | `aplicaciones/servidor/src/preparar-talento.ts` | RF-TAL-57 |
| Un permiso quitado entra a la lista de accesos retirados de R21 | Migración de Talento | RF-TAL-16 |

**Las rutas.** A quien no tiene la parte, 404, como en todo el panel.

- `GET /api/equipo/configuracion`: la tabla, cuántas personas tiene cada rol, si ya se
  puede mover y, en cada casilla, si se mueve, por qué no, y su versión.
- `POST /api/equipo/configuracion/permisos`: mueve uno. Lleva `opId`, el rol, el
  permiso, si se da, la versión que se vio y, al dar, el código. Responde la tabla
  como quedó.
- `GET /api/equipo/companeros`, por cursor: solo el nombre, el rol y la última vez.

**Los errores** van de CV370 a CV374: no se mueve, ya cambió, es el último permiso,
todavía solo se mira, y su pantalla no está lista.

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
2. **Qué se mueve lo dice un catálogo y lo hace cumplir un disparador.** Se decidió:
   con una cuenta abierta solo se mueve una parte marcada como movible, con pantalla, y
   en un rol que no tenga `configurar`. Lo que no está en el catálogo es fijo. Las
   migraciones corren sin cuenta abierta y sí pueden. Se descartó: revisarlo solo en la
   puerta, y escribir los nombres de los roles en el código. Se rompe si: a otro rol se
   le da `configurar`. Su columna también queda fija, y es lo que se quiere.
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
   mirar desde el primer día, y encender es una fila con fecha. Se descartó: usar
   `sumar_al_equipo`, porque R44 lo encendería aunque esta ronda no esté lista. Se rompe
   si: alguien la da antes. Una prueba exige que ningún rol la tenga hasta la solicitud 4.
8. **Se enciende con los permisos que ya tengan pantalla.** Se decidió: primero «Revisar
   avisos» y «Ver el equipo»; las cifras y los negocios, cuando R13 una sus pantallas. Se
   descartó: esperar a R13 para encender todo junto, porque todo quedaría detenido por
   otra ronda. Se rompe si: R13 no se construye. Esta ronda sigue abierta, sin cumplir su
   primer «Terminado cuando».
9. **El último permiso se cuenta entre los que tienen pantalla.** Se decidió: así nadie
   queda con un permiso que no muestra nada. Se descartó: contarlos todos. Se rompe si:
   no se hace así. Sin R13, a Lucía le quitan «Revisar avisos», le queda «Ver las cifras»
   y entra a un panel vacío.
10. **Cada casilla lleva la versión que se vio.** Se decidió: si cambió, la segunda
    persona lee cómo quedó. El `opId` se mira antes que el código, para que repetir un
    pedido cortado no falle por «código ya usado». Se descartó: que valga la última en
    llegar. Se rompe si: el servidor rechaza el código repetido antes de llamar a la base,
    como hace hoy.
11. **«Preparar la base de Talento» no nombra a nadie si el rol ya no revisa.** Se
    decidió: invita a las cuentas, dice que no dio el lugar y por qué, y sigue con las
    claves. También se corrige que hoy mira el permiso sin su fecha y diría que la persona
    ya tenía su lugar. Se descartó: darle el lugar igual; sería del piso fijo, y eso solo
    se deshace con una migración. Se rompe si: nadie lee el registro. Los avisos los sigue
    decidiendo quien administra.
12. **Un permiso quitado es un tipo más en los accesos retirados de R21.** Se decidió: al
    restaurar una copia se vuelve a cerrar esa fila antes de abrir la puerta. Se descartó:
    una lista aparte. Se rompe si: se quitó y se volvió a dar después de la copia. Queda
    quitado y se da otra vez, como pide RF-TAL-16.
13. **La parte `apps` de «Estrenar el segundo paso»** (confirmar la app de otra persona)
    va dentro de «Administrar el equipo», fija. Se decidió: da poder sobre otras personas.
    Se descartó: una fila más en la tabla. Se rompe si: se le quiere dar a otro rol. Hace
    falta un cambio revisado.

## Las solicitudes

| # | Qué trae | Qué espera |
|---|---|---|
| S1 | La base: el catálogo, las partes, el disparador, los negocios aparte, y «Preparar la base de Talento» | Nada. No cambia lo que ve nadie |
| S2 | El historial, las puertas y las rutas | Las solicitudes 1 y 2 de R44 |
| S3 | La maqueta y las pantallas. La tabla se mira | La solicitud 3 de R44 |
| S4 | Encender | S3, la primera entrega de «Estrenar el segundo paso», y que R44 haya nombrado a quien administra |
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
| Sin la confirmación se rechaza, y la tabla se ve | Las mismas dos |
| Un permiso fijo o la columna de quien administra | Base `permisos-fijos`, escribiendo directo |
| El último permiso | Base `permisos-fijos`, Web `configuracion-del-equipo` |
| Quien revisa o ve cifras pide la tabla o la cambia | Servidor `permisos-del-equipo` |
| Ver el equipo, sin correo ni historial | Base `companeros-del-equipo`, Servidor `permisos-del-equipo` |
| El flujo, con el rol sin la cola | Servidor `preparar-talento` |
| Un caso sin «Ver los negocios» | Base `roles-del-equipo`, Servidor `panel-del-equipo` |
| Dos personas a la vez | Carreras `mover-permiso-a-la-vez` |
| Decidir un caso mientras se quita | Carreras `quitar-permiso-y-decidir-a-la-vez` |
| El mismo pedido dos veces | Base `mover-permiso`, Carreras `mover-permiso-a-la-vez` |
| Anotado; pasado el plazo, sin quién | Base `mover-permiso`, y la de vaciar de R44 |
| Restaurar una copia | Las de volver a olvidar de R21 |
| El día que se publica, todo igual | Base `permisos-de-fabrica`, la tabla entera, rol por rol |

Además: RF-TAL-25, `panel-del-equipo.test.ts`; RF-TAL-52, las de R44; RF-TAL-16, las de
R21; RNF-USA-01 y EX-04, las de punta a punta, axe y `revisor-de-pantallas`.

**Una prueba cambia a la vista en S1:** `avisos-cola-y-segundo-paso.test.ts` espera que
quien revisa tenga `cifras` y `cola`, y pasa a sumar `negocios`.

## Riesgos

- **Dos personas a la vez:** un candado por rol, y el permiso de quien actúa se mira otra
  vez después de esperar. Se prueba con PostgreSQL de verdad.
- **Decidir un caso mientras se quita el permiso:** la decisión ya mira el permiso otra vez
  después de esperar. Queda entera o no queda.
- **Sin internet:** la casilla vuelve a lo guardado, y reintentar usa el mismo pedido.
- **Una copia restaurada antes de R21:** nada vuelve a quitar un permiso. Hasta entonces
  nadie restaura por ese flujo.
- **La cuenta robada de quien administra:** dar pide un código; quitar, no. Puede dejar a
  quienes revisan sin trabajo, y otra persona que administre lo deshace.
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
