# Plan de R44 El equipo se invita desde el panel

Autor: FA
Fecha: 2026-12-23
Aprobó: FA, 2026-12-23

Lo preparó el subagente `arquitecto` leyendo el código, sin correr pruebas. Lo
que supone y se comprueba al construir está en «Riesgos».

## Lo que se construye

Todo es del módulo `identidad`. La tabla de dependencias entre módulos no
cambia, y nada baja al teléfono.

| Qué | Dónde | Cumple |
|---|---|---|
| Lo que existe en las dos bases. `control.equipo_coddvisor`: el origen suma `panel`, con `invitacion_id` o `viene_de_id` (la fila anterior), y permiso de cerrar `vigente_hasta`. `control.rol_del_equipo` suma `es_ofrecible_al_invitar`. Se reemplazan `proteger_el_piso`, `equipo_con_rol_activo` y los dos disparadores «sin cadenas» | `paquetes/base/migraciones-comun/` | RF-TAL-52, RF-TAL-06, RF-TAL-25 |
| `control.invitacion_al_equipo`: sistema, correo y nombre `[personal]` solo mientras espera, rol, huella del enlace, número de envío, cuándo vence, situación (pendiente, aceptada, vencida, cancelada), quién invitó y quién aceptó | `paquetes/base/migraciones-talento-comunidad/` | RF-TAL-52 |
| `control.nombre_del_equipo`: cada nombre que se mostró de una persona, con desde y hasta | La misma | RF-TAL-52, RF-TAL-16 |
| `control.cambio_del_equipo`, un libro: qué, quién, a quién, rol de antes y de después, y el nombre por su id | La misma | RF-TAL-52, RF-TAL-25 |
| `control.envio_de_correo`, la bandeja: motivo, invitación, número de envío, situación, intentos y próximo intento. Sin el correo ni el enlace | La misma | RF-TAL-52 |
| Los valores: días que vale (7), invitaciones por día (10), filas de cada lista (10 y 20), y la parte `sumar_al_equipo`, que nace sin ningún rol | La misma | RF-TAL-52 |
| El permiso para que nazca la cuenta del correo invitado, en `control.alta_permitida`, solo mientras la invitación vale. Al cancelar, vencer u olvidar se queda sin el correo | La misma | RF-TAL-52 |
| Las puertas de invitar, reenviar, cancelar, ver y aceptar; las de nombre, rol, quitar y devolver; las tres listas, y la que vence y vacía | La misma, esquema `identidad` | RF-TAL-52 |
| `paquetes/correo`, nuevo: el puerto, Resend, un correo falso para las pruebas, el apagado y `PlantillaDeCorreo` | `paquetes/correo/` | RF-TAL-52, RNF-USA-01 |
| Los trabajos `enviar_correos` y `cuidar_el_equipo` | `modulos/identidad/servidor/`, `aplicaciones/servidor/src/{trabajos,programar-trabajos}.ts` | RF-TAL-52 |
| Las rutas (abajo) | `modulos/identidad/contratos/equipo.ts` y `servidor/rutas-del-equipo.ts` | RF-TAL-52, EX-04 |
| Las pantallas `/equipo/personas` y `/equipo/invitacion` | `aplicaciones/talento/src/rutas/equipo/`, `menu.ts`, `enrutador.ts` | RF-TAL-52, EX-04 |
| La primera persona que administra, con el secreto `TALENTO_CORREO_ADMINISTRA` | `aplicaciones/servidor/src/preparar-talento.ts` y su flujo | RF-TAL-06, RF-TAL-52 |
| Resend en la lista de quién recibe datos y en el inventario | `arquitectura/consultas/{destinatarios,datos-personales}.json` | RNF-PRI-03, RNF-PRI-06 |

**Las rutas.** `GET /api/equipo/personas`, `/personas/invitaciones` y
`/personas/historial`. `POST /api/equipo/personas/invitaciones`,
`/{id}/reenviar` y `/{id}/cancelar`. `POST /api/equipo/personas/{acceso}/nombre`,
`/rol`, `/quitar` y `/devolver`. `POST /api/equipo/invitacion/ver` y `/aceptar`.
Lo que el rol no ve responde 404. `ver` dice sin sesión solo cómo está la
invitación, con un freno por dirección: a quien ya le venció no le nace la
cuenta, y no podría entrar a leerlo.

## Decisiones

1. **La invitación tiene su tabla; la bandeja y el paquete de correo se
   comparten.** Se decidió: `control.envio_de_correo` y `paquetes/correo` nacen
   aquí con forma para dos usos, y «Dar acceso por invitación» les suma lo suyo:
   su columna, su texto, los rebotes y la firma de los avisos de Resend. Se
   descartó: usar el pedido de acceso, que pide una cuenta; la invitación a un
   negocio, que pide un negocio; y una sola tabla con la del sistema, que lleva
   país, nota y plan. Se rompe si: «Dar acceso» llega primero. Entonces esta
   ronda suma su columna y no crea ni la bandeja ni el paquete. R47 («Entrar con
   el correo y un código») también crea `paquetes/correo` si llega primero, sin
   la bandeja: entonces T21 y T22 solo suman lo que falte.
2. **Cada cambio cierra una fila del equipo y abre otra.** Se decidió: cambiar
   el rol o devolver el acceso abre una fila que dice de cuál viene. La fila que
   vio la pantalla sirve de versión: si ya se cerró, la segunda persona lee que
   cambió. Se descartó: editar la fila, porque se pierde qué rol tenía cada día;
   y una tabla aparte, porque el portero y el segundo paso ya leen esta. Se rompe
   si: se restaura una copia vieja. Un cambio posterior a ella deja a la persona
   sin acceso, y se le devuelve a mano.
3. **Nace apagada porque ningún rol tiene la parte `sumar_al_equipo`.** Se
   decidió: invitar, reenviar, cambiar un rol y devolver la piden; encender es una
   fila con fecha. Ver, corregir nombres y quitar ya funcionan. Cambiar un rol
   también espera, porque daría «Administra» antes de cerrar el hueco. Se
   descartó: un valor en 0, que la base no admite; y una variable del servidor,
   que no frena a quien llama a la base. Se rompe si: alguien la enciende antes
   de tiempo. Una prueba exige que ningún rol la tenga hasta la cuarta solicitud.
4. **El enlace se calcula y no se guarda.** Se decidió: sale de una firma sobre
   la invitación y su número de envío, como en la invitación a un negocio, y la
   base guarda solo su huella. Repetir el mismo pedido devuelve el mismo enlace
   mientras siga vigente. Se descartó: guardarlo cifrado, porque quedaría en la
   base y en las copias. Se rompe si: cambia el secreto de la base. Entonces se
   envían otra vez las pendientes.
5. **El correo se anota en la bandeja y un reloj la mira cada minuto.** Se
   decidió: invitar lo anota en su misma transacción. La función de los trabajos
   pasa de despertar cada cinco minutos a cada minuto, solo si hay pendientes, y
   el correo sale en dos o tres minutos [HIPÓTESIS]. Al invitar, la pantalla dice si el correo está apagado; la
   lista dice después si salió. Se descartó: mandarlo dentro del pedido, porque si
   se corta se pierde o sale doble; darle al servidor permiso sobre la cola; y
   mandarlo desde la base como hace el sitio, porque no reintenta. Se rompe si:
   otro módulo también manda correos (R37). Entonces la bandeja pasa a un módulo
   propio, como ya prevé «Dar acceso».
6. **El nombre que se muestra vive aparte del libro.** Se decidió: nace al
   aceptar, con lo que escribió quien invitó, y corregirlo deja el anterior en el
   historial. Al olvidar la cuenta, y a los 2 años, se vacía. Se descartó:
   escribirlo en el libro, porque un libro no se vacía. Se rompe si: alguien lee
   el nombre directo de la cuenta.
7. **Un solo lugar revisa el código de la app.** Se decidió: toda puerta que da
   acceso gasta un código nuevo con la misma función, que «Estrenar el segundo
   paso» ampliará. Se descartó: que baste con el código dado al entrar, que vale
   12 horas. Se rompe si: una puerta nueva no la llama. Lo cuida una prueba que
   las recorre todas.
8. **Los candados se toman siempre en el mismo orden,** y sumar a alguien por
   otro camino deja sin efecto su invitación pendiente. Se decidió: lo hace un
   disparador, venga del flujo o de un pedido. Se descartó: revisarlo en cada
   puerta. Se rompe si: una puerta toma los candados en otro orden y dos pedidos
   se traban. Lo buscan las pruebas de carreras.
9. **La pantalla se llama «Equipo de Coddvisor», en `/equipo/personas`.** Se
   decidió: es otra fila del menú, junto a «Revisión de avisos», que no cambia.
   El negocio conserva «Su equipo». R13 T27 le suma ahí lo que leyó y decidió
   cada persona. Se descartó: «Quién lo ve», el nombre de la maqueta, porque ya
   no solo se ve. Se rompe si: R13 arma otra pantalla.
10. **La primera persona que administra es del piso fijo.** Se decidió: si ya
    revisaba, el flujo cierra ese lugar y abre el de administrar, en una sola
    operación. Quien entró por el flujo no se mueve desde la pantalla, así que
    desde ahora el flujo se usa solo para el piso. Se descartó: que la primera se
    nombre desde la pantalla, porque hoy nadie puede abrirla. Se rompe si: se
    sigue sumando gente por el flujo. Quedaría fija hasta una migración.
11. **Un solo rol de administrar** (FA, 23-dic-2026). Se decidió: quien lo
    recibe por invitación también decide los reclamos de un RUC y los accesos al
    sistema. Se descartó: un cuarto rol sin esos poderes, más seguro y con más
    que explicar. Se rompe si: le roban la cuenta a quien administra: puede sumar
    a un cómplice con todo. Lo frenan el código, el tope, el historial y el piso.
12. **Los correos salen de un subdominio propio de Talento** (FA, 23-dic-2026).
    Se decidió: con su propio equipo de Resend. Se descartó: la dirección del
    sitio, que comparte el tope y la reputación con el sitio. Se rompe si: nadie agrega
    los registros al dominio. No sale ningún correo y se usa el enlace.
13. **A quien es del equipo no se le olvida hasta quitarle el acceso** (FA,
    23-dic-2026). Se decidió: queda como hoy. Se descartó: que salga solo al
    pedirlo, que obliga a cambiar una función que otras solicitudes abiertas
    también cambian. Se rompe si: nadie atiende su pedido. Sigue en la base.
14. **Las tres listas se recorren con «Ver más»,** no con números de página como
    en el sitio. Se decidió: es lo que piden las bases para una lista que crece.
    Se descartó: copiar «Página 2 de 5». Se rompe si: alguien busca un cambio muy
    viejo; tiene que bajar hasta él.

## Las solicitudes

| # | Qué trae | Qué se puede usar al unirla |
|---|---|---|
| S1 | La base y el primer administrador | Un administrador del repositorio nombra a quien administra |
| S2 | El correo y las rutas | Nada a la vista: se prueba sola |
| S3 | Las pantallas | La lista, el historial y corregir nombres. Quitar sirve para quien entró por un pedido: hoy todos son del piso, que no se mueve desde aquí |
| S4 | Encender | Invitar, cambiar roles y devolver el acceso. Espera las solicitudes 1 a 5 de «Estrenar el segundo paso» en `main` |

## Pruebas

Cada una nombra RF-TAL-52. «Base» es `paquetes/base/pruebas/`; «Servidor»,
`aplicaciones/servidor/pruebas/`; «Carreras», su carpeta `carreras/`; «Web»,
`aplicaciones/talento/pruebas-e2e/`.

| Caso | Prueba |
|---|---|
| Invita: sale un correo y el enlace se ve una vez | Base `equipo-invitar`, Servidor `correo-del-equipo`, Web `equipo-de-coddvisor` |
| Acepta, otra persona confirma y ve lo de su rol; antes, solo lo que R50 abre con Google | Base `equipo-aceptar`, Servidor `equipo-encendido` (S4) |
| Sin la confirmación, invitar se rechaza | Base `equipo-invitar`, Servidor `equipo-personas` |
| Vencida o cancelada no guarda el correo ni el nombre | Base `equipo-vaciar` |
| Con otra cuenta no entra ni lee el correo | Base `equipo-aceptar`, Servidor `equipo-invitacion`, Web `invitacion-al-equipo` |
| Vencida, cancelada o usada dice qué hacer | Las mismas tres |
| Una pendiente: no nace otra | Base `equipo-invitar`, Web `equipo-de-coddvisor` |
| Enviada otra vez: el enlace anterior no sirve | Base `equipo-invitar` |
| Corregir un nombre, también el propio | Base `equipo-administrar`, Web `equipo-de-coddvisor` |
| Un código que falta o ya se usó | Base `equipo-invitar` y `equipo-administrar`, Servidor `equipo-personas` |
| Quitar con el panel abierto | Servidor `equipo-personas` |
| Devolver: el mismo rol, sin invitación, y abre lo que pide el código cuando confirman su app | Base `equipo-administrar`, Servidor `equipo-encendido` (S4) |
| Quien no tiene cuenta entra con su invitación; vencida, no | Base `equipo-aceptar`, Servidor `equipo-invitacion` |
| Al restaurar una copia, las pendientes se cancelan | Base `equipo-vaciar` |
| Uno mismo y el piso: la base lo impide | Base `equipo-administrar`, escribiendo directo |
| Quien revisa o ve cifras no pide la lista ni invita | Servidor `equipo-personas` |
| El tope, con desde cuándo | Base `equipo-invitar`, Carreras `equipo-a-la-vez` |
| El correo no responde | Servidor `correo-del-equipo`, Web `equipo-de-coddvisor` |
| Aceptar y cancelar a la vez | Carreras `equipo-a-la-vez` |
| El mismo pedido dos veces | Base `equipo-invitar`, Carreras `equipo-a-la-vez` |
| Todo anotado; pasado el plazo, sin nombres | Base `equipo-administrar` y `equipo-vaciar` |

Además: RF-TAL-06, el ensayo de «Preparar la base de Talento»; RF-TAL-16, las
pruebas de olvidar; RF-TAL-25, `panel-del-equipo.test.ts`; RNF-PRI-03 y
RNF-PRI-06, las pruebas de sus dos listas; RNF-USA-01 y EX-04, las de punta a
punta y `revisor-de-pantallas`.

**Una prueba cambia a la vista:** `panel-del-equipo.test.ts` dice hoy «ninguna
ruta suma a alguien al equipo». Pasa a decir que por `/api/equipo/talento/quienes`
no se suma a nadie.

## Riesgos

- **Dos personas a la vez sobre lo mismo:** la segunda lee cómo quedó. Se prueba
  con PostgreSQL de verdad.
- **Resend caído:** se reintenta con esperas cada vez más largas hasta que la
  invitación vence. No se pierde la invitación, y el enlace sirve igual.
- **La cuenta robada de quien administra:** decisión 11.
- **Alguien invitado con una variante de su Gmail** (con puntos, por ejemplo): el
  correo se compara exacto y no podrá aceptar. La pantalla lo advierte antes.
- **Quien acaba de entrar como administrador** espera 48 horas para invitar, si
  «Estrenar el segundo paso» queda con ese plazo.
- **Se restaura una copia:** las invitaciones pendientes se cancelan, como manda
  RF-TAL-16. R21 las cancela negocio por negocio y no vería estas: T15 le da la
  función, y su flujo la llama.
- **Sin internet:** todo es en línea. La invitación sigue esperando.
- **Una persona que nunca usó algo así:** el correo dice quién invita, para qué y
  hasta cuándo, con un solo botón.
- **Otras solicitudes abiertas** suman migraciones a la misma base. Las de esta
  ronda empiezan en `20270118`, sus errores van de CV350 a CV359, y la que se una
  segunda rehace los sellos y las fotos.
- **Lo que se supone y se comprueba al construir:** que el reloj de la base puede
  llamar a la función que mira la bandeja (T27); que el plan de Resend admite un
  equipo aparte con su dominio (lo confirma quien lo contrate), y que Resend
  rechaza la misma llave con otro contenido (T21).

## Qué no cambia

La puerta de entrada al panel, la cola de avisos, el segundo paso de hoy, la
invitación a un negocio, la cola de trabajos, el módulo `empleo`, el sitio y lo
que ve cada rol. El negocio no configura nada de esto.

## Skills y revisores

- **Skills:** `base-de-datos`, `personalizacion`, `ruta-de-api`, `modulo`,
  `textos`, `pantalla`, y `sistema-de-diseno` con `design-taste-frontend`.
- **Revisores:** `revisor-de-base`, `revisor-concurrencia`,
  `revisor-estados-imposibles`, `revisor-privacidad`, `revisor-de-pantallas` y
  `revisor-reglas-del-proyecto`.
- **`/revision-adversaria`** en S1, S2 y S4: toca permisos, migraciones y datos
  personales.
