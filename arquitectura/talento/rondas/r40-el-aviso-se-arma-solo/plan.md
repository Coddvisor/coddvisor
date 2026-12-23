# Plan de R40 El aviso se arma solo

Autor: FA
Fecha: 2026-12-23
Aprobó: FA, 2026-12-23

Sin migraciones ni tablas nuevas. Se comprobó con las migraciones reales que
el servidor (`coddvisor_app`) ya puede leer el mínimo, los derechos del plan y
las publicaciones usadas.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| Los puestos del Perú: nombre, otros nombres, área, oficio, tareas y cuáles son frecuentes | `paquetes/paises/pe/puestos.json` | RF-TAL-48 |
| El generador que deja un archivo por país para la web, con su revisión | `herramientas/puestos-de-paises.ts` | RF-TAL-48, RF-TAL-27 |
| El buscador sin tildes ni mayúsculas, sacado del de distritos | `aplicaciones/talento/src/buscador.ts` | RF-TAL-48 |
| Un campo que sugiere mientras se escribe | `paquetes/ui-web/src/CampoConSugerencias.tsx` y su receta | RF-TAL-48, EX-10 |
| Multiplicar un `Dinero` por una fracción exacta | `paquetes/nucleo/dinero.ts` | RF-TAL-03 |
| El mínimo de una opción, como función pura | `modulos/empleo/dominio/minimo.ts` | RF-TAL-03 |
| La ruta `GET /api/talento/para-publicar`, solo de lectura | `modulos/empleo/servidor/rutas-para-publicar.ts` y su contrato | RF-TAL-03, RF-TAL-05 |
| El editor: buscador, frecuentes, mínimo, cuántas quedan y la muestra con tareas | `aplicaciones/talento/src/rutas/editor-de-aviso.tsx` y `src/puestos/` | RF-TAL-48, RF-TAL-03, RF-TAL-05, EX-10, EX-12 |
| La maqueta aprobada, igual que producción | `prototipos/talento-rediseno/negocio.js` y su prueba | RF-TAL-48 |

La ruta responde por grupos de locales con el mismo país y la misma fecha:
las publicaciones del mes (las del plan, las usadas y las que quedan), los días
que se ve un aviso y los parámetros del mínimo, o vacío si falta alguno. Los
importes y las fracciones viajan como texto exacto. Solo trae los locales donde
la persona puede publicar; sin ninguno, responde 403.

## Decisiones

1. **La web calcula el mínimo y el servidor decide.** Se decidió: el servidor
   entrega los parámetros y la pantalla aplica la misma regla. Se descartó:
   preguntar al servidor con cada tecla, que con mala señal llega tarde. Se
   rompe si: alguien cambia la regla en la base y no aquí. Lo frena la prueba
   que compara las dos.
2. **Un parámetro que falta no es un error.** Se decidió: el mínimo llega vacío
   y la pantalla no dice nada de él. Se descartó: dejar que falle la lectura,
   que también se llevaría la cuenta de publicaciones. Se rompe si: la pantalla
   lee ese vacío como «llega al mínimo».
3. **Lo que el negocio no tocó se deduce comparando.** Se decidió: unas tareas
   están sin tocar si están vacías o son iguales a las de un puesto de la lista.
   Se descartó: guardar qué puesto eligió, que pide una columna. Se rompe si:
   Coddvisor corrige las tareas de la lista; las de un borrador viejo cuentan
   como tocadas, que es el lado seguro.
4. **En un aviso nuevo, el oficio no viene marcado.** Se decidió: lo pone el
   puesto elegido o lo toca el negocio, y se pide igual que el nombre del
   puesto. Se descartó: dejar «Tienda o bodega» marcado, como hoy: un
   «Soldador» escrito a mano saldría como tienda. Se rompe si: alguien quiere
   guardar sin haberlo elegido; tendrá que tocar uno.
5. **El puesto se llama «Cajero», y ningún nombre dice un sexo.** Se decidió:
   en la maqueta «caj» encuentra «Caja»; aquí el puesto lleva el nombre de quien
   lo hace. «Secretaria», «Niñera», «Trabajadora del hogar», «Maquilladora»,
   «Depiladora» y «Azafata de eventos» pasan a una forma que sirve para
   cualquiera («Asistente de secretaría», «Cuidado de niños»); lo que se escribe
   de la otra forma también los encuentra. «Modelo» no entra hasta que lo vea el
   abogado: roza la apariencia. Se descartó: copiar la lista tal cual, contra
   RF-TAL-48. Se rompe si: alguien suma un nombre así; una prueba lo busca.
6. **Muchos puestos caen en «Otro oficio».** Se decidió: aceptarlo. Talento
   tiene 10 oficios y la lista llega a contadores y soldadores: unos 300 de los
   387 quedan en «Otro oficio», que el negocio puede cambiar. Se descartó: sumar
   oficios ahora, que pide una migración. Se rompe si: se abre el filtro por
   oficio (R31) sin más oficios: «Otro oficio» juntaría demasiado. Se anota para
   su propia ronda.
7. **Sin publicaciones en el mes, «Publicar» sigue activo y lo dice al lado.**
   Se decidió: el mes o el plan pudieron cambiar con la página abierta. Se
   descartó: apagarlo con un dato viejo. Se rompe si: no se lee el mensaje; el
   servidor responde lo de hoy y no se pierde lo escrito.
8. **El último paso dice siempre «gasta una».** Se decidió: hoy todo envío desde
   esta pantalla gasta una, también el de un aviso cerrado para corregirlo. Se
   descartó: decir lo de la maqueta («es una corrección, no gasta»), que todavía
   no es cierto. Se rompe si: entra T29 de R8 sin cambiar esta frase; esa tarea
   cambia la frase y su prueba.
9. **Las tareas y la experiencia van debajo de la tarjeta de muestra.** Se
   decidió: la tarjeta es la misma de la lista pública y no cambia. Se descartó:
   sumárselas a la tarjeta, que R36 rehace. Se rompe si: alguien espera verlas
   en la lista pública.

## Pruebas

| Caso | Prueba |
|---|---|
| RF-TAL-48: cada puesto con un oficio del catálogo, al menos una tarea, dentro de lo que admite un aviso, sin repetidos y sin palabras de sexo, edad o apariencia | `herramientas/puestos-de-paises.test.ts` |
| RF-TAL-48: «caj» encuentra «Cajero», con tildes, sin ellas y en mayúsculas; otro nombre también | `aplicaciones/talento/src/buscador.test.ts` |
| RF-TAL-48: elegir llena los tres; elegir otro cambia lo no tocado y ofrece lo demás | `aplicaciones/talento/src/puestos/elegir.test.ts` |
| RF-TAL-48: teclado, lector de pantalla y accesibilidad, a 375 y 1280, en claro y en oscuro | `paquetes/ui-web/pruebas-navegador/campo-con-sugerencias.e2e.ts` |
| RF-TAL-48: escrito a mano se publica; un aviso guardado no cambia al abrirlo; país sin lista; la lista no baja | `aplicaciones/talento/pruebas-e2e/puesto-del-aviso.e2e.ts` |
| RF-TAL-03: los límites (S/ 5.97 y S/ 5.98 la hora, S/ 41 el día, 19 y 20 horas) | `modulos/empleo/pruebas/minimo.test.ts` |
| RF-TAL-03: la pantalla y la base dicen lo mismo, con el Perú y con un país inventado de otra fracción y sin decimales | `aplicaciones/servidor/pruebas/minimo-antes-de-publicar.test.ts` |
| RF-TAL-03: bajo el mínimo no avanza y sí guarda; si no se pudo leer, avanza | `aplicaciones/talento/pruebas-e2e/publicar.e2e.ts` |
| RF-TAL-05: usó 1 de 3 y quedan 2; usó las 3 y no queda ninguna; el mes es el del local; quien no publica recibe 403; un negocio no ve lo de otro | `aplicaciones/servidor/pruebas/para-publicar.test.ts` |
| RF-TAL-27: quien busca trabajo no baja los puestos y el programa principal sigue en su tope | `aplicaciones/talento/pruebas-e2e/peso.e2e.ts` |
| EX-10, EX-12: un solo botón principal; volver atrás no borra nada | `aplicaciones/talento/pruebas-e2e/publicar.e2e.ts` |

## Riesgos

- **Dos personas a la vez:** si otra publica con la página abierta, el número
  que quedaba está viejo. Decide el servidor, y nadie gasta la misma dos veces.
- **Sin internet o con la ruta caída:** el editor abre igual, sin esos avisos.
  Lo escrito sigue en la página.
- **Quien nunca usó un programa:** ve un campo y unos botones. Si no toca
  ninguno, escribe y sigue, como hoy.
- **El peso:** quedan unos 13 KiB en el programa principal, y los textos nuevos
  entran ahí. Se mide en cada solicitud. La lista, unos 9 KiB comprimida, baja
  aparte.
- **Un millón de avisos:** se cuentan solo los de un negocio en un mes, con el
  índice que ya existe.
- **La ley:** los nombres y las tareas los revisa un abogado antes de abrir,
  junto con los requisitos de R18.

## Qué no cambia

La base, cómo se guarda y se publica un aviso, los oficios, la lista pública y
la ficha, la vista de un aviso ya publicado, los planes, la app del teléfono y
RF-TAL-30.

## Skills y revisores

`dinero-y-leyes`, `ruta-de-api`, `sistema-de-diseno`, `design-taste-frontend`,
`pantalla`, `textos` y `modulo`. `/revision-adversaria` en la solicitud del
servidor y `revisor-de-pantallas` en la del editor.
