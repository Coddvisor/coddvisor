# Plan de R54 Contratados y las cifras del aviso

Autor: FA
Fecha: 2026-12-29
Aprobó: FA, 2026-12-29

«Contratada» es una situación más de la postulación, dada por la puerta que ya
responde. Las vistas son una fila por aviso, sin historia. Van cuatro solicitudes de
código: contar las vistas (S1), contratar en la base y el servidor (S2), la cuenta y
las cifras (S3) y la web (S4). S1 va primero porque lo que no se cuenta hoy no se
recupera.

## Lo que se construye

El dueño es `empleo`. No hay dinero, dependencias nuevas ni nada que baje al teléfono.

| Qué | Dónde | Cumple | Solicitud |
|---|---|---|---|
| `control.vistas_del_aviso`: por aviso, las vistas hasta el día anterior, el último día contado, las de ese día y desde qué día se cuenta. Con un sello propio que guarda el día, nunca la hora | Una migración en `paquetes/base/migraciones-talento-comunidad/`; se registra en `verificador.ts`, `destinos.ts` y la lista de control de `02-base-de-datos.md` | RF-TAL-61, RF-TAL-24 | S1 |
| `empleo.anotar_vista_del_aviso` y `empleo.vistas_de_avisos` (hasta 200 por vez, para quien publica o revisa en su local) | La misma | RF-TAL-61, RF-TAL-18 | S1 |
| El derecho `talento.cifras_del_aviso` (1 en los tres planes) y la política `talento.vistas_de_a` (10: el mínimo y el paso) | La misma; `modulos/empleo/registro.ts` | RF-TAL-61 | S1 |
| `POST /api/talento/publico/avisos/{referencia}/vista`: sin cuerpo, siempre 204, con su propio freno | `modulos/empleo/servidor/rutas.ts` | RF-TAL-61, RF-TAL-24 | S1 |
| El contador manda la vista al abrir un aviso, si quien mira no está del lado de un negocio | `aplicaciones/talento/src/contador.ts`, `rutas/raiz.tsx` | RF-TAL-61 | S1 |
| La situación `contratada`, sus cuatro pasos en `empleo.transicion` y el índice de lo que sigue en proceso | Otra migración | RF-TAL-61, RF-TAL-12 | S2 |
| `empleo.responder` contrata y corrige | La misma | RF-TAL-61, RF-TAL-12 | S2 |
| Las que hoy preguntan solo por Me interesa y ahora también por contratada (lista abajo) | Otra migración | RF-TAL-11, RF-TAL-13, RF-TAL-49 | S2 |
| Los contratos, y los nombres y textos que la web necesita para leer lo nuevo | `modulos/empleo/contratos/`, `aplicaciones/talento/src/postulaciones.ts`, `etapas.ts`, `talento.json` | RF-TAL-49, RF-TAL-61 | S2 |
| `empleo.aviso.contratadas_desde` y su disparador; `empleo.cifras_del_aviso` | Otra migración | RF-TAL-61, RF-TAL-21, RF-TAL-10 | S3 |
| `GET /api/talento/negocio/avisos/{id}/cifras`, y `vistas` en Mis avisos | `rutas-de-postulaciones.ts`, `rutas.ts` y sus contratos | RF-TAL-61, RF-TAL-51, RF-TAL-18 | S3 |
| Contratar y corregir, desde la ficha y la tarjeta, cada uno con su confirmación | `respuestas.tsx`, `responder-desde-la-tarjeta.tsx`, la pantalla de Postulantes | RF-TAL-61, EX-04, EX-08 | S4 |
| Lo que lee la persona | La pantalla de una postulación y Mis postulaciones | RF-TAL-61 | S4 |
| «Contrató a 1 de 3», «Cerrar y avisar» y las cuatro cifras | La pantalla de Postulantes | RF-TAL-61, RF-TAL-23, EX-18 | S4 |
| La columna «Vistas» | `lista-de-mis-avisos.tsx` | RF-TAL-51, EX-22 | S4 |
| La página del módulo y el inventario | `arquitectura/modulos/empleo.md`, `arquitectura/consultas/datos-personales.json` si algo cambia | todos | cada una |

Las funciones que hoy nombran Me interesa, una por una:

| Cambian | Por qué |
|---|---|
| `etapa_de_postulacion`, `postulaciones_del_aviso` | La etapa «contratados» |
| `escribir_mensaje_del_negocio`, `escribir_mi_mensaje`, `mis_postulaciones`, y la cuenta de quién le escribió (`lo_que_espera_al_negocio`, o `cuentas_de_avisos` si R51 ya entró) | La conversación sigue |
| `celular_de_postulacion`, `trabajo_negocios_por_revisar` | El celular sigue, y con él la revisión del RUC |
| `aceptar_entrevista` | Para decir que la entrevista cambió, y no que falta «Me interesa» |

No cambian `proponer_entrevista` (a quien ya contrató no se la cita), `uso_del_local`,
`postulaciones_con_etapa`, `postulantes_por_etapa`, `leer_postulaciones`,
`seguimiento_de_postulacion` ni las de cerrar. Retirar, bloquear, olvidar, vaciar y
volver a olvidar tampoco, pero fallarían sin sus pasos en el catálogo: tienen prueba.

## Decisiones

1. **Contratada es una situación, no una tabla.**
   - Se decidió: pasa por `empleo.responder`, con sus reglas: solo lo ya abierto, la
     versión que se vio, un `op_id` y el catálogo de pasos.
   - Se descartó: una tabla de contrataciones. Habría que repetir en ella retirarse,
     bloquear y olvidar, y podría contradecir a la postulación.
   - Se rompe si: el primer día necesita guardar varias contrataciones de la misma
     persona en un aviso. Esa ronda agrega entonces su tabla.
2. **Al contratar, la entrevista aceptada no se toca y la propuesta se cancela.**
   - Se decidió: con el núcleo que ya cancela, que cuenta en contra del negocio solo
     las aceptadas. Una cuya hora pasó queda realizada.
   - Se descartó: cancelarlas todas. El celular dejaría de verse justo al contratar.
   - Se rompe si: la persona lee «canceló la entrevista» junto a «la eligió». Su línea
     de tiempo lleva una frase propia para ese caso.
3. **Las vistas son una fila por aviso, en `control`.**
   - Se decidió: sin historia por día. La aplicación no lee la tabla: solo sus puertas.
     Quien mira un aviso no tiene ningún negocio abierto, así que la fila no es de la
     clase del negocio.
   - Se descartó: sumar el aviso a `control.visita_por_hora`. Juntaría en una fila el
     aviso, la hora, el equipo y el origen, y con pocos lectores eso señala a alguien.
   - Se rompe si: un aviso recibe muchas vistas en el mismo instante. Se espera la fila
     200 milésimas de segundo; si no, esa vista se pierde y la página sigue.
4. **La cifra se dice hasta ayer, desde 10 y de 10 en 10.**
   - Se decidió: «20 o más» con 25. Con el número exacto, un negocio con 25 vistas que
     le manda el aviso solo a Ana ve 26 al día siguiente y lo deduce. El resultado sale
     ya redondeado de la base: la web nunca recibe el exacto.
   - Se descartó: el número exacto desde 10, que protege solo a los avisos nuevos.
   - Se rompe si: el negocio abre su aviso varias veces sin entrar, hasta quedar a una
     vista de la decena. Es posible con mucho trabajo y solo diría que alguien más lo
     abrió, nunca quién. La página del módulo lo deja escrito.
5. **La cuenta empieza de cero con un disparador.**
   - Se decidió: al cambiar la fecha de publicación de un aviso que ya había salido, si
     estaba completo, la base anota desde cuándo contar. Se compara con lo que el aviso
     buscaba antes de editarlo.
   - Se descartó: escribirlo dentro de `publicar_aviso` o `exponer_aviso`, que R8 y R43
     están cambiando.
   - Se rompe si: R8 (T28) escribe las opciones públicas antes que el aviso. Una prueba
     lo cuida: buscaba 3, contrató 3, se edita a 5 y se publica.
   - Hasta que R8 traiga volver a publicar sin gastar (T29), corregir un aviso completo
     también empieza la cuenta de cero.
6. **Las cifras salen de las mismas filas que la lista.**
   - Se decidió: `cifras_del_aviso` cuenta sobre `postulaciones_con_etapa`. El tiempo en
     responder usa la primera respuesta de la línea de tiempo, no la última.
   - Se descartó: otra consulta, que un día diría otro número.
   - Se rompe si: un aviso con 10,000 pasa de 200 ms. Se mide antes de unir S3.
7. **Quién las ve es un dato del plan.**
   - Se decidió: un derecho 0 o 1. La base no entrega las cifras a quien no lo tiene. La
     frase «más adelante vendrán con el plan Contrata seguido» es un texto. R55 lee el
     mismo derecho para su tabla.
   - Se descartó: esconderlas en la web, que las recibiría igual.
   - Se rompe si: los planes se venden y nadie cambia el dato. Queda anotado en la
     propuesta de planes como parte de ese paso.
8. **Quién está del lado de un negocio lo decide la web.**
   - Se decidió: con la misma función del menú (R52). Si la cuenta no llega, no se cuenta.
   - Se descartó: mandar la sesión con la vista. El servidor sabría quién miró qué.
   - Se rompe si: la dueña abre su aviso en otro teléfono sin entrar. Cuenta como una más.
9. **«Cerrar y avisar» cierra porque terminó.**
   - Se decidió: muestra la vista previa que ya da el servidor y manda ese motivo. Se
     ofrece solo a quien puede publicar en el local, con el aviso a la vista.
   - Se descartó: esperar a R8 (T38). Hoy la web cierra siempre «para corregir», y quien
     esperaba no recibiría nada.
   - Se rompe si: R8 o el botón «Cerrar aviso» que R41 pone arriba traen otro diálogo.
     Queda uno solo: el que llegue primero es la pieza que usan los demás.
10. **El diseño es el de `prototipos/talento/`**, sobre la pantalla que R41 está
    rehaciendo. S4 sale de `main` cuando R41 esté ahí, y no cambia su diseño.

## Pruebas

Cada una se escribe antes que su código y nombra su requerimiento.

| Prueba | Cumple |
|---|---|
| Base, `vistas-del-aviso.test.ts` (nueva): 25 ayer y 5 hoy, 9, el cambio de día, robot, un aviso que no está a la vista, desde qué día; ni hora ni cuenta guardadas | RF-TAL-61, RF-TAL-24 |
| Base, `contratar.test.ts` (nueva): desde cada situación, con el aviso cerrado y vencido, sin abrir, la propia, propuesta, aceptada, pasada, corregir, retirarse, bloquear, olvidar | RF-TAL-61, RF-TAL-11, RF-TAL-12, RF-TAL-13 |
| Base, `cuenta-de-contratadas.test.ts` (nueva): 1 de 3 con dos opciones, de más, completar y publicar, incompleto y publicar, editar de 3 a 5, aprobación del equipo | RF-TAL-61 |
| Base, `cifras-del-aviso.test.ts` (nueva): permisos, otro local, plan sin derecho, sin respuestas, la primera respuesta y no la última, 10,000 filas | RF-TAL-61, RF-TAL-18, RF-TAL-10 |
| Base de verdad, `contratar-a-la-vez` y `contratar-y-publicar-a-la-vez` (nuevas) | RF-TAL-61, RF-TAL-12 |
| Se amplían en la base: `postulantes-por-etapa-estados`, `postulaciones-repetir-y-catalogos`, `lo-que-espera-al-negocio`, `todas-las-puertas-del-negocio`, `salida.ts`, `trabajos`, `olvidar`, `volver-a-olvidar` | RF-TAL-49, RF-TAL-21, RF-TAL-13 |
| Servidor: `postulantes-por-etapa`, `nada-automatico`, y una nueva para las dos rutas: 204 siempre, sin caché, sin cuerpo; las cifras por permiso; cerrar porque terminó no le llega a la contratada | RF-TAL-61, RF-TAL-21, RF-TAL-23, RF-TAL-49 |
| Web: `contador.test.ts`, `contador-privado`, `etapas.test.ts`; quien está del lado de un negocio no manda nada | RF-TAL-61, RF-TAL-24 |
| Navegador, `contratar.e2e.ts` y `cifras-del-aviso.e2e.ts` (nuevas): el recorrido de Rosa y de Ana, con teclado, a 375 y a 1440 px, y con un servidor viejo | RF-TAL-61, RF-TAL-51, EX-04, EX-08, EX-18, EX-22 |

## Riesgos

- **Dos personas a la vez.** Una contrata y otra responde Esta vez no: vale la primera.
  Contratar toma antes el candado de publicaciones del negocio, para no quedar fuera de
  la cuenta si a la vez se publica otra vez.
- **La web vieja con el servidor nuevo.** Una pestaña abierta desde antes no conoce la
  etapa y fallaría. El servidor no manda «contratados» si está vacía, y la web aprende a
  leerla en S2, dos solicitudes antes de que haya un botón para contratar.
- **La web nueva con el servidor viejo.** Sin las cifras, la franja no sale y la lista
  sigue.
- **Sin internet.** Contratar no mueve la tarjeta hasta que el servidor responde, y lo
  dice. Una vista que no salió se pierde.
- **Una persona sin ayuda** contrata sin querer: hay una confirmación que dice qué lee la
  otra persona, y se puede corregir.
- **Con el tiempo la cuenta baja.** Al vaciar las postulaciones viejas (RF-TAL-20) o si
  alguien se olvida, deja de contar, como en toda la lista.
- **Otras rondas.** R43 y R51 cambian dos de las mismas funciones y los sellos; R8
  cambiará publicar; R57 y R58 leen lo que R54 guarda. Cada solicitud parte de `main` y
  pide su fecha de migración antes de subir.
- **La ola.** RF-TAL-61 entra a la ola 5, que está abierta: lo aprueba el administrador
  que una este plan, y la estimación se vuelve a calcular.

## Qué no cambia

- Me interesa, Para la próxima y Esta vez no, sus motivos y sus lecturas del día.
- El contador de visitas del equipo y sus cifras: siguen por tipo de página.
- Las horas que el negocio ve el celular.
- Lo que cualquiera lee de un aviso: no dice si ya eligieron a alguien.
- Cuántas postularon a cada opción: es de R41.
- Inicio: R51 decide cuándo muestra «contrató» y «vieron».

## Skills y revisores

`implementar`, `base-de-datos`, `ruta-de-api`, `personalizacion`, `sistema-de-diseno`,
`pantalla` y `textos`. S1, S2 y S3 piden `/revision-adversaria` y `revisor-de-base`: hay
tablas, permisos y datos de personas. S4 pide `revisor-de-pantallas` y
`revisor-reglas-del-proyecto`, y el visto bueno de FA con la maqueta y la pantalla lado
a lado a 1440 y a 375 px.
