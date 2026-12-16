# R18 Plan: indispensable, suma o se enseña aquí

Autor: FA
Fecha: 2026-12-16
Aprobó: FA, 2026-12-16

Todo es del módulo `empleo`. El catálogo del Perú va en `paquetes/paises/pe`.
No hay dependencias nuevas y nada baja al teléfono.

## Lo que se construye

| Qué se toca | Cómo | Cubre (RF-TAL-30) |
|---|---|---|
| Tablas `empleo.requisito` y `empleo.requisito_de_oficio` | Catálogo por país: textos, grupos permitidos, si sirve a todo oficio, orden y estado | Solo su oficio y país; grupo no permitido; requisito retirado |
| Tabla `empleo.aviso_requisito` | Lo marcado, del negocio: requisito y grupo (`indispensable`, `suma`, `ensena`) | Repetido en dos grupos |
| Columna `empleo.aviso.esta_sin_requisitos` | La respuesta «No pido nada en especial» | La respuesta se lee y se quita al marcar |
| Política `talento.indispensables_por_aviso` (3, con fecha y fuente) | La leen `guardar_aviso` y `publicar_aviso` | Máximo 3 |
| `empleo.aviso_version.contenido` y columna `empleo.aviso_publicado.requisitos` | La versión guarda lo marcado; lo público lo copia al exponer. Nulo es sin respuesta, lista vacía es «no pide» | Los tres grupos a la vista; versión nueva; publicado antes, sin cambio |
| Puertas `guardar_aviso`, `publicar_aviso`, `exponer_aviso`, `leer_caso` y nueva `lo_que_pedia` | Validan catálogo, grupo, tope y respuesta; entregan lo marcado | Todos los de base; lo aceptado; el equipo los ve |
| Semilla del Perú y textos `talento.requisitos.<codigo>.nombre` y `.deja_fuera` | La lista de abajo | A quién deja fuera |
| `.github/workflows/migraciones-talento.yml` | Se agrega `paquetes/paises/pe/**` a sus rutas, para que un cambio de catálogo llegue a la base | Requisito retirado |
| Ruta pública `GET /api/talento/publico/requisitos?pais=` | El catálogo y el tope, con caché | Solo su oficio y país |
| Contratos (`modulos/empleo/contratos/`) y errores (`servidor/problema.ts`) | Campos optativos nuevos y CV180 a CV183; nada se quita | Cada rechazo dice qué falta |
| Editor del aviso | Un selector por requisito («No lo pido» y los grupos permitidos), una casilla «No pido nada en especial», tope, cambio de oficio y errores | Máximo 3; a quién deja fuera; marcar quita «No pido»; cambiar de oficio |
| Ficha pública y paso de postular | Los tres grupos, o «No pide requisitos en especial» | La persona los ve y puede postular |
| Mis postulaciones | Lo que el aviso pedía cuando postuló | Lo aceptado |
| Pantalla del equipo | Los requisitos en el caso del primer aviso | El equipo los ve |
| Lista de postulantes y ficha de la persona | Sin código: solo una prueba | No cambia (también RF-TAL-21) |
| Maqueta `prototipos/talento-rediseno/` | Editor y ficha como en producción; salen las marcas de la persona, «Ya completó» y el requisito por postulante | Un solo diseño; RF-TAL-21 |
| `arquitectura/modulos/empleo.md` | Tablas, puertas y ruta | |

### La primera lista del Perú

I: indispensable. S: suma. E: se enseña aquí. Cada frase empieza con «Deja
fuera a quien». **(abogado)**: se confirma antes de abrir. El negocio ve los
comunes y los de su oficio; «Otro» ve solo los comunes.

| Oficios | Requisito (código) | Grupos | Deja fuera a quien… |
|---|---|---|---|
| Todos | Trabajar sábados, domingos y feriados (`fines_de_semana`) **(abogado)** | I S | no puede trabajar esos días |
| Todos | Atender a los clientes (`atender_clientes`) | I S E | nunca ha atendido público |
| Todos | Sacar cuentas y dar el vuelto (`sacar_cuentas`) | I S E | todavía no se maneja con las cuentas |
| Todos | Usar un celular para anotar pedidos o registros (`anotar_en_celular`) | I S E | no está acostumbrado a anotar en un celular |
| tienda, mesas, caja, reparto, ventas | Cobrar con billeteras del celular (`cobrar_billeteras`) | S E | no ha cobrado así antes |
| cocina, mesas, panaderia | Carné de sanidad vigente (`carne_de_sanidad`) **(abogado)** | I S | todavía no lo saca |
| cocina, panaderia | Conocer las reglas de higiene al preparar comida (`higiene_al_preparar`) | I S E | no conoce esas reglas |
| cocina, panaderia | Preparar las recetas y salsas de la casa (`recetas_de_la_casa`) | E | no las conoce todavía |
| tienda | Ordenar y reponer los productos (`reponer_productos`) | I S E | nunca lo ha hecho |
| tienda | Revisar las fechas de vencimiento (`revisar_vencimientos`) | I S E | no está acostumbrado a revisarlas |
| cocina | Saber usar freidora o plancha (`usar_freidora_o_plancha`) | I S E | nunca las ha usado |
| mesas | Servir en las mesas (`servir_mesas`) | I S E | nunca lo ha hecho |
| mesas | Tomar pedidos y llevar la cuenta de cada mesa (`pedidos_por_mesa`) | I S E | no lo ha hecho antes |
| mesas | Conocer la carta del local (`conocer_la_carta`) | E | no la conoce todavía |
| caja | Cobrar con un programa de ventas o una máquina registradora (`programa_de_ventas`) | I S E | no ha usado uno |
| caja | Entregar boletas y facturas (`boletas_y_facturas`) | I S E | nunca las ha hecho |
| caja | Cuadrar la caja al final del turno (`cuadrar_la_caja`) | I S E | nunca ha cuadrado una caja |
| reparto | Licencia para manejar moto, vigente (`licencia_de_moto`) | I S | no tiene esa licencia |
| reparto | Licencia para manejar auto o furgoneta, vigente (`licencia_de_auto`) | I S | no tiene esa licencia |
| reparto | Usar el mapa del celular para llegar (`usar_mapa_del_celular`) | I S E | no lo ha usado |
| almacen | Contar y registrar la mercadería (`contar_mercaderia`) | I S E | nunca lo ha hecho |
| almacen | Comparar lo que llega con la guía o la factura (`revisar_lo_que_llega`) | I S E | no conoce esos papeles |
| almacen | Ordenar la mercadería para que salga primero la más antigua (`ordenar_por_fecha`) | S E | no conoce esa forma de ordenar |
| almacen | Usar hojas de cálculo (`hojas_de_calculo`) | I S E | no sabe usarlas |
| limpieza | Usar productos de limpieza con cuidado (`productos_de_limpieza`) | I S E | no los conoce |
| limpieza | Limpiar baños y cocinas (`limpiar_banos_y_cocinas`) | I S E | nunca lo ha hecho en un local |
| limpieza | Usar lustradora o aspiradora de local (`maquinas_de_limpieza`) | I S E | nunca las ha usado |
| panaderia | Preparar masas y hornear (`masas_y_horno`) | I S E | todavía no sabe hacerlo |
| ventas | Ofrecer productos y cerrar una venta (`ofrecer_y_cerrar_ventas`) | I S E | nunca ha vendido |
| ventas | Responder pedidos por mensajes (`pedidos_por_mensaje`) | I S E | no lo ha hecho antes |
| ventas | Anotar a los clientes y volver a buscarlos (`volver_a_contactar`) | I S E | no lo ha hecho antes |
| ventas | Conocer los productos del local (`conocer_los_productos`) | S E | no los conoce todavía |

Quedaron fuera a propósito: cargar peso (salud, discapacidad, embarazo),
conocer las calles de un distrito o llegar temprano (dónde vive), secundaria
completa, moto propia y trabajo de noche.

## Decisiones

### El catálogo, en dos tablas que siembra el paquete del país

- **Se decidió:** un requisito por país y código, y aparte en qué oficios sale.
  Las filas del Perú las siembra `sembrarPeru`, porque ninguna fila de un país
  vive en una migración (`05-modulos.md`, regla 5). Retirar es poner la fila
  `inactivo` desde la semilla.
- **Se descartó:** insertar en la migración, como se hizo con `empleo.oficio`,
  y una fila por requisito y oficio con los textos repetidos.
- **Se rompe si:** un cambio del catálogo se une y la semilla no corre porque
  el flujo de migraciones no mira esa carpeta. Por eso se agrega a sus rutas.

### Lo marcado, en su propia tabla y con «No pido» aparte

- **Se decidió:** `aviso_requisito`, con una fila por requisito marcado y un
  índice único entre las activas; desmarcar la deja `eliminado`. «No pido nada
  en especial» es una columna del aviso. Quedan tres estados: hay filas, no
  pide nada, o sin responder.
- **Se descartó:** un arreglo en `aviso`, sin clave foránea ni historia, y un
  requisito «nada» en el catálogo, que habría que saltar en cada consulta.
- **Se rompe si:** otra puerta escribe el aviso sin pasar por `guardar_aviso`.

### Lo que aceptó la persona se lee de su versión

- **Se decidió:** la versión del aviso guarda lo marcado y la puerta
  `lo_que_pedia` lo entrega solo a quien es dueña de esa postulación.
- **Se descartó:** copiarlo en la postulación (obliga a redefinir `postular`) y
  redefinir `mi_postulacion`.
- **Se rompe si:** se borra del catálogo de textos la clave de un requisito
  retirado. Esas claves no se borran nunca.

### La puerta de guardar no rompe la web ya publicada

- **Se decidió:** un `guardar_aviso` nuevo con los requisitos; la firma de hoy
  queda y lo llama con «no tocar las marcas». En los contratos los campos son
  optativos.
- **Se descartó:** cambiar la firma, que rompe el servidor publicado, y una
  puerta aparte para marcar, que no se repite bien con el mismo número de
  operación.
- **Se rompe si:** la huella de la operación no incluye las marcas.

### Dos solicitudes de código

- **Se decidió:** las migraciones se aplican al unir y la web se publica a
  mano. La primera solicitud lleva todo menos la exigencia de responder en la
  base (la pantalla ya la pide). Se publica a mano. La segunda agrega CV180.
- **Se descartó:** una sola solicitud: entre unir y publicar, la web vieja no
  podría publicar ningún aviso.
- **Se rompe si:** la segunda se une antes de publicar la web.

## Pruebas

Cada prueba se llama con «RF-TAL-30».

| Casos | Archivo |
|---|---|
| Catálogo: códigos únicos, cada oficio tiene de 7 a 9 requisitos («Otro», los 4 comunes), cada clave de texto existe y ningún texto trae palabras prohibidas | `paquetes/paises/pe/pruebas/requisitos.test.ts` |
| Tope, fuera del catálogo, grupo no permitido, repetido, sin responder, «No pido», retirado, versión nueva, pausado vigente y vencido, publicado antes, firma vieja, mismo número de operación y aislamiento entre negocios | `paquetes/base/pruebas/requisitos-del-aviso.test.ts` |
| Catálogo por oficio, guardar, ficha, lo aceptado, equipo y pedido sin los campos nuevos | `aplicaciones/servidor/pruebas/requisitos.test.ts` |
| La lista de postulantes: las mismas claves y el mismo orden con y sin requisitos (RF-TAL-21) | `aplicaciones/servidor/pruebas/nada-automatico.test.ts` |
| Marcar, tope, «No pido», cambio de oficio, a quién deja fuera, ficha y postular | `aplicaciones/talento/pruebas-e2e/requisitos.e2e.ts` |
| Segunda solicitud: publicar sin responder se rechaza en la base | `paquetes/base/pruebas/requisitos-del-aviso.test.ts` |

Las pruebas que hoy publican un aviso tendrán que responder los requisitos: se
amplían, no se debilitan.

## Riesgos

- **Otra ronda redefine las mismas puertas.** R9, R17 o R19 pueden tocar
  `publicar_aviso`, `guardar_aviso`, `exponer_aviso` o `leer_caso`; la última
  migración gana sin avisar. Antes de unir se parte de la definición vigente
  en `main`, y la fecha de la migración va después de la última.
- **Base con avisos.** Las columnas nacen nulas o con valor fijo, sin
  reescribir la tabla, con `lock_timeout` corto.
- **Dos personas a la vez** sobre el mismo aviso: la fila trabada y CV057, como
  hoy.
- **Sin red:** el editor conserva lo marcado y usa su mensaje de hoy; repetir
  con el mismo número de operación no duplica.
- **Pestaña vieja** tras la segunda solicitud: verá un error que se arregla
  recargando.
- **Alguien que nunca usó un programa:** cada requisito es una frase corta con
  «No lo pido» ya elegido, y el error dice qué falta.
- **La lista no le sirve a un negocio:** lo escribe en las tareas; se junta lo
  que falte para la siguiente versión del catálogo.

## Qué no cambia

Postular, el perfil, la lista de postulantes, lo que el negocio ve de cada
persona, los motivos de respuesta, «pide experiencia», la lista pública de
avisos, la app, los cupos y el consentimiento.

## Skills y revisores

`base-de-datos`, `ruta-de-api`, `pantalla`, `sistema-de-diseno` con
`design-taste-frontend`, `textos`, `personalizacion`, `implementar` y
`validar`. Pide `/revision-adversaria` (tablas, migraciones y puertas), con los
revisores de base, privacidad, concurrencia y reglas. Aparte, el abogado
revisa la lista antes de abrir Talento.
