# R33 La portada en Mis avisos

Autor: FA
Fecha: 2026-12-22
Aprobó: FA, 2026-12-22

**En pausa desde el 23-dic-2026.** Al ver «Mis avisos» en la maqueta, que la
dibuja sin portada, se decidió dejar la web como está. RF-TAL-42 se descartó y
salió de `../../RF-TAL.md`; su número no se vuelve a usar. Lo que sigue es lo
que se aprobó antes de la pausa, y no se construye así. Para retomarla se
vuelve a `/especificar` en modo cambio, con la portada dibujada antes en la
maqueta aprobada: lo que pida tendrá un código nuevo. Sus «Cumple» nombran
reglas de las bases y RF-TAL-19 para que el plan siga en regla.

## Lo que se construye

No hay módulos, tablas, migraciones ni rutas del servidor nuevas. Todo lo que
la portada muestra ya llega a la web: el nombre de quien entró, sus permisos y
sus avisos.

| Qué se toca | Dónde | Cubre |
|---|---|---|
| La maqueta: Mis avisos abre con la portada | `prototipos/talento-rediseno/negocio.js` | RF-TAL-42 |
| Las horas en que cambia el saludo, como dato del país | `paquetes/paises/pe/formato.json`, `paquetes/textos/formato-de-pais.ts` y el archivo que se genera de ellos | RF-TAL-42 |
| La regla del saludo y el primer nombre | `aplicaciones/talento/src/saludo.ts`, nuevo | RF-TAL-42 |
| Las frases | `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-42 |
| En la portada, las acciones van después de la bajada | `paquetes/ui-web/src/Encabezado.tsx`, su historia, y `paquetes/ui-recetas/recetas.ts` | RF-TAL-42, EX-10 |
| Una ruta puede pintar su propia portada | `aplicaciones/talento/src/menu.ts` y `rutas/raiz.tsx` | RF-TAL-42 |
| La pantalla Mis avisos | `aplicaciones/talento/src/rutas/avisos.tsx` | RF-TAL-42, RF-TAL-19, EX-10, EX-22 |

## Decisiones

### 1. La pantalla pinta su portada

**Se decidió:** una ruta puede decir que su portada es propia. Entonces el
marco no la envuelve, y Mis avisos pinta el encabezado en modo portada, a todo
el ancho, y debajo su página. Hay un solo título.

**Se descartó:** que el marco lea los avisos y los permisos para pintar el
saludo y «Publicar»: el marco pasaría a saber de una pantalla. También pintar
la portada dentro de la página: no llega a los bordes.

**Se rompe si:** la carga o el error de Mis avisos quedan sin su página y
salen pegados a los bordes. La ruta define los dos con su página.

### 2. En la portada, «Publicar» va después del saludo

**Se decidió:** en modo portada, el orden es título, bajada y acciones.

**Se descartó:** dejar las acciones en la fila del título, como hoy: en el
celular «Publicar» quedaría entre «Mis avisos» y el saludo. También meter el
saludo en el título: cambiaría el nombre de la página (EX-22).

**Se rompe si:** otra portada necesita sus acciones junto al título. Hoy
ninguna portada tiene acciones.

### 3. Las horas son del país, y las frases, del catálogo

**Se decidió:** las horas (5, 12 y 19) van con los datos del país. La zona es la
que la web ya usa para «hoy» y «ayer» (EX-19). Cada saludo tiene su frase
entera, con nombre y sin nombre.

**Se descartó:** escribir las horas en la pantalla (un segundo país obligaría a
tocar el código) y un ajuste por negocio (nadie lo pidió). Armar la frase por
pedazos («Buenos» más «días») no se puede traducir.

**Se rompe si:** un país tiene varias zonas: se saludaría con la primera. Es el
mismo límite que hoy tienen las fechas.

### 4. El primer nombre sale de la cuenta

**Se decidió:** la primera palabra del nombre de la cuenta.

**Se descartó:** pedir en el perfil «cómo quiere que lo llamemos»: es un dato y
una pantalla más para un saludo.

**Se rompe si:** la cuenta de Google trae el apellido primero: saludaría por el
apellido.

## Pruebas

Cada una empieza con «RF-TAL-42:».

| Prueba | Casos que cubre |
|---|---|
| `aplicaciones/talento/src/saludo.test.ts` | 4:59, 5:00, 12:00 y 19:00; la zona del país y no la del celular; sin nombre, sin coma suelta; solo el primer nombre |
| La del formato del país, en `paquetes/textos` | Un país sin horas, o con horas fuera de orden, se rechaza |
| La del `Encabezado`, en `paquetes/ui-web` | En la portada, la bajada va antes que las acciones (EX-10: una sola principal) |
| `menu.test.ts` | Una ruta con portada propia está completa |
| La de navegador de Mis avisos | Rosa a las 9:00 lee «Mis avisos» y «Buenos días, Rosa» (EX-22); un celular en otra zona; «Publicar» en la portada y una sola acción principal; negocio sin avisos; quien solo revisa; a 360 px con un nombre largo, sin mover la página de lado y sin faltas de accesibilidad (RF-TAL-19) |

## Riesgos

- **Dos personas a la vez:** la portada solo lee. No hay nada que pisar.
- **Sin internet o con el servidor caído:** la página muestra el mismo error de
  hoy. El saludo no pide nada nuevo.
- **Una persona que nunca usó un programa de gestión:** «Publicar» queda a la
  vista, sobre el azul. En el celular la lista empieza más abajo: la prueba a
  360 px mira que no se salga, y el revisor de pantallas, cuánto baja.
- **Choques con otras rondas:** R30 (lo que espera respuesta), R31 («Ver más»)
  y R12 (su cierre) tocan `avisos.tsx`, `menu.ts`, las recetas y los textos en
  partes distintas. Se trae `main` antes de cada tarea.
- **La ola:** RF-TAL-42 entra a la ola 5, que está abierta. Lo aprueba un
  administrador y la estimación se vuelve a calcular.

## Qué no cambia

- La tabla de avisos, sus estados, «Ver más» y lo que cada papel puede hacer.
- El «Publicar» pequeño de la cabecera.
- La portada de Avisos, la de quien busca trabajo.
- El Inicio completo de la maqueta, con «Por resolver» y las cifras.
- La app del teléfono y el sistema de gestión.

## Skills y revisores

- **Skills:** `pantalla`, `sistema-de-diseno`, `textos`, `design-taste-frontend`
  y `personalizacion` (las horas).
- **Revisores:** `revisor-de-pantallas` y `revisor-reglas-del-proyecto`.
- **Sin `/revision-adversaria`:** no hay dinero, tablas, migraciones, permisos
  nuevos ni sincronización. El único dato personal es el nombre, que ya está en
  el menú de la cuenta y solo lo ve su dueño.
