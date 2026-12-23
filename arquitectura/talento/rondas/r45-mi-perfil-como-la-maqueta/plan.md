# Plan de R45 Mi perfil como la maqueta

Autor: FA
Fecha: 2026-12-23
Aprobó: FA, 2026-12-23

Todo es del módulo `empleo`, con las listas del Perú en `paquetes/paises/pe`. No
hay módulo nuevo ni cambia quién usa a quién. Nada baja al teléfono. Lo revisó el
subagente `arquitecto` contra el código, la foto de la base y las ramas abiertas.

## El orden de la ronda

1. **Antes va la lista de distritos** (R20, T19), con su propia solicitud y su
   propio plan. FA autorizó bajarla el 23-dic-2026.
2. **Solicitud 1, la base y el servidor.** No se ve nada. Deja lista la lista de
   requisitos que también usa R18.
3. **Solicitud 2, la maqueta y las piezas.** No cambia lo que hace la web, salvo que
   Mi perfil baja aparte y las demás páginas pesan menos.
4. **Solicitud 3, la pantalla y la ficha.** Es la que nota la gente. Espera a que la
   1 esté publicada en verde: en ella empieza a regir la versión 2 del
   consentimiento.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| `empleo.opcion_de_perfil` (clase `catalogo`): país, lista, código, nombre, orden y estado. Las listas: estudios, años de experiencia, tiempo, tipo de negocio, horario y jornada | Migración de Talento | RF-TAL-53 |
| Cuatro políticas con fecha, para todo país: 5 oficios, 3 trabajos anteriores, 5 distritos y 14 días de «Puedo empezar ya» | La misma | RF-TAL-53 |
| `empleo.requisito` y `empleo.requisito_de_oficio` (clase `catalogo`), con el nombre, a quién deja fuera, en qué grupos va, si va en un perfil, orden y estado. Nada de lo que marca cada aviso | Migración de Talento | RF-TAL-30, RF-TAL-53 |
| Las listas y los requisitos del Perú, con su siembra. Los estudios, tiempos y horarios llevan los códigos del CV. Cada archivo se nombra en el flujo de migraciones, sin comodín, que alcanzaría al ERP | `paquetes/paises/pe`, `.github/workflows/migraciones-talento.yml` | RF-TAL-53, RF-TAL-30 |
| Diez columnas en `empleo.perfil_postulante`: país, distrito por código, estudios, años de experiencia, trabajos anteriores, horarios, jornadas, distritos donde puede, lo que sabe hacer y desde cuándo puede empezar. Todas `[personal]`, sin estadísticas, con su olvido y su fila en el inventario | Migración de Talento, `arquitectura/consultas/datos-personales.json` | RF-TAL-53, RF-TAL-16 |
| `empleo.guardar_perfil` y `empleo.mi_perfil`, con la misma firma, y el permiso de leer los distritos | Migración de Talento | RF-TAL-53, RF-TAL-32, EX-12 |
| `empleo.copia_del_perfil`, que `empleo.postular` llama, y la columna que dice si una versión del consentimiento incluye lo nuevo | Migración de Talento | RF-TAL-10, RF-TAL-08 |
| La versión 2 del consentimiento: su texto y su huella en la solicitud 1, su fila en la 3 | `paquetes/textos`, migración de Talento | RF-TAL-08 |
| `GET /api/talento/publico/paises/{pais}/perfil` y `…/requisitos`: las listas y los topes, sin sesión y con caché | `modulos/empleo/servidor` y `contratos` | RF-TAL-53, RF-TAL-30 |
| `GET` y `PUT /api/talento/perfil` y la copia: campos nuevos, todos optativos | Los mismos | RF-TAL-53, RF-TAL-10 |
| Mi perfil baja aparte, como el editor del aviso | `aplicaciones/talento/src` | EX-20 |
| Un campo con prefijo, los campos de dos en dos, un tope en las fichas, las etiquetas y las filas que se suman y se quitan | `paquetes/ui-web` | EX-08, EX-18 |
| El campo que sugiere mientras se escribe, para los distritos. Es `CampoConSugerencias`, de R40 (T7 y T8); si no llegó, lo trae esta ronda y su solicitud nombra los dos planes | `paquetes/ui-web` | RF-TAL-32, EX-18 |
| La ficha de la persona, una sola para la vista previa, el negocio y «Lo que envió», y el avance | `aplicaciones/talento/src/piezas` | RF-TAL-53, RF-TAL-10, RF-TAL-21 |
| La pantalla | `aplicaciones/talento/src/rutas/perfil.tsx` | RF-TAL-53, EX-08, EX-12, EX-18 |
| La maqueta, igual que producción | `prototipos/talento-rediseno/` | RF-TAL-53 |
| La página del módulo | `arquitectura/modulos/empleo.md` | RF-TAL-53 |

Lo que cambia Coddvisor con un dato: las listas y los topes. Lo que nadie
configura: los cuatro datos para postular, el orden de quienes postulan, el texto
que se acepta y qué va en la copia.

## Decisiones

1. **Lo nuevo va en columnas del perfil, no en tablas aparte.** Se decidió: se lee y
   se guarda junto, con una sola versión. Se descartó: cuatro tablas de la persona,
   cada una con su aislamiento, sus sellos y su olvido. Se rompe si: alguien
   necesita buscar personas por horario u oficio, y RF-TAL-21 lo prohíbe.
2. **Una tabla para las seis listas.** Se decidió: tienen la misma forma y la misma
   regla para retirar una opción. Se descartó: seis tablas iguales. Se rompe si: una
   lista necesita un dato propio; esa sale a su tabla, como los requisitos.
3. **El nombre de cada opción viaja con ella, no en `talento.json`.** Se decidió:
   como los distritos y el CV. No pesa en cada página, y una opción nueva no tumba
   una página abierta. Se descartó: una clave por opción, lo que decía 03 y el plan
   de R18; por eso 03 cambia en esta solicitud. Se rompe si: Talento se ofrece en
   otro idioma; ahí el nombre va por idioma.
4. **La copia guarda el nombre de lo elegido, no solo su código.** Se decidió: el
   negocio lee lo que se envió aunque la lista cambie. Lo que no se llenó no entra.
   Los oficios siguen por código, como los lee la web de hoy. Se descartó: solo
   códigos, que con el tiempo dirían otra cosa. Se rompe si: la vista previa toma
   los nombres de otro lado; las dos los leen de la misma tabla.
5. **Qué entra en la copia lo dice la versión aceptada.** Se decidió: cada versión
   del consentimiento dice si incluye lo nuevo. Se descartó: confiar en el orden en
   que se publica cada cosa. Se rompe si: la versión del abogado se carga sin
   decirlo; entonces no se envía, que es el lado seguro.
6. **La versión 2 empieza a regir cuando la web ya sabe decirla.** Se decidió: el
   texto sale en la solicitud 1 y la fila, en la 3. Además, una ficha con una versión
   que no conoce abre igual y pide recargar, y al postular se manda solo la versión
   que la persona leyó. Se descartó: publicar las dos cosas juntas: la base cambia al
   unir y la web tarda unos 15 minutos o más, y en ese rato ninguna ficha abriría.
   Se rompe si: la 3 se une sin que la 1 esté publicada; T21 lo comprueba antes.
7. **Al guardar, lo que no llega no se toca.** Se decidió: un campo ausente queda como
   estaba y uno vacío se quita. Hoy, lo ausente se borra, y una página abierta desde
   antes se llevaría lo nuevo. Se descartó: otra ruta para el perfil nuevo. Se rompe
   si: el contrato le pone un valor por defecto a un campo optativo.
8. **Por encima de un tope solo se acepta lo que ya estaba.** Se decidió: así vale
   para los 5 oficios y para una opción retirada. Se descartó: rechazar todo el
   guardado, que dejaría sin corregir su celular a quien ya tenía 7. Se rompe si: se
   compara contra lo que manda la web y no contra lo guardado.
9. **«Puedo empezar ya» se apaga al leerlo.** Se decidió: se guarda desde cuándo, y
   guardar otra cosa no renueva el plazo. Se descartó: un trabajo de fondo. Se rompe
   si: alguien lee la columna sin aplicar el plazo; solo la leen dos puertas.
10. **Con un distrito de la lista, manda su código.** Se decidió: el nombre sale de la
    lista. Escrito a mano, se guarda como texto y sin código. Se descartó: adivinar el
    distrito de lo que ya estaba escrito: hay nombres repetidos. Se rompe si: la web
    manda un texto nuevo con el código de antes; la pantalla borra el código al
    escribir.
11. **El +51 solo se ve.** Se decidió: el celular se guarda como hoy, y el prefijo es un
    dato del país. Uno con otro prefijo se muestra entero. Se descartó: convertir los
    ya guardados. Se rompe si: hay negocios y personas de dos países; ahí se guarda
    completo.
12. **El peso se gana antes de gastarlo.** Se decidió: la pantalla sale del programa
    principal en la solicitud 2. Hoy quedan unos 4 KiB hasta el techo de 570. Se
    descartó: subir el techo. Se rompe si: otra página vuelve a importar la pantalla;
    lo frena la prueba del peso.

## Pruebas

Las marcadas con * son nuevas.

| Caso | Prueba |
|---|---|
| RF-TAL-53: con los cuatro datos se postula; topes; quien ya tenía más; fuera de lista y retirado; «Puedo empezar ya» vencido; distrito escrito a mano; otro país con otras listas y topes | `paquetes/base/pruebas/perfil-a-toques.test.ts`* |
| RF-TAL-53: guarda y al volver sigue; una web de antes guarda y no borra lo nuevo | `aplicaciones/servidor/pruebas/perfil-a-toques.test.ts`* |
| RF-TAL-53 y RF-TAL-10: la copia dice lo que la vista previa, sin correo, celular ni nacimiento; una copia vieja sale sin huecos; «Podía empezar ya cuando postuló» | `aplicaciones/talento/src/piezas/ficha-de-la-persona.test.tsx`* |
| RF-TAL-10: la copia no cambia después; con la versión 1 no viaja nada nuevo; lo escrito antes viaja hasta que se quita | `paquetes/base/pruebas/postular.test.ts` |
| RF-TAL-08: la versión 2 con su huella; las de antes conservan la suya | `modulos/empleo/pruebas/consentimiento-en-la-base.test.ts`, `paquetes/textos/pruebas/consentimiento-congelado.test.ts` |
| RF-TAL-08: una versión que la web no conoce no tumba la ficha, y se manda la que se leyó | `aplicaciones/talento/src/piezas/aviso.test.tsx`* |
| RF-TAL-53: el avance; «Sin experiencia»; lo que falta para postular va primero | `aplicaciones/talento/src/avance-del-perfil.test.ts`* |
| RF-TAL-53 y EX-12: al cambiar de oficios no se pierde lo marcado; dos pestañas no se pisan | `aplicaciones/talento/src/perfil-escrito.test.ts` |
| RF-TAL-21: tres postulaciones, sin marcas ni avance, en el mismo orden | `aplicaciones/servidor/pruebas/nada-automatico.test.ts` |
| RF-TAL-16: olvidada, no queda nada | `paquetes/base/pruebas/olvidar.test.ts`, `inventario-de-datos-personales.test.ts` |
| RF-TAL-30 y RF-TAL-53: las listas del Perú, y sus códigos iguales a los del CV; sembrar dos veces no duplica | `paquetes/paises/pe/pruebas/perfil.test.ts`*, `requisitos.test.ts`* |
| RF-TAL-32: «sjl» halla su distrito; si la lista no baja, se escribe | `aplicaciones/talento/pruebas-e2e/perfil-a-toques.e2e.ts`* |
| EX-08 y EX-18: cada pieza con teclado y lector de pantalla, a 375 y 1280, en claro y en oscuro | `paquetes/ui-web/pruebas-navegador/` |
| Todo «Terminado cuando», con Carlos y Rosa | `aplicaciones/talento/pruebas-e2e/perfil.e2e.ts`, `perfil-a-toques.e2e.ts`* |
| EX-20: el programa principal bajo su techo | `aplicaciones/talento/pruebas-e2e/peso.e2e.ts` |

## Riesgos

- **Dos pestañas o dos equipos a la vez:** vale la versión que se vio. Lo escrito queda
  sobre lo último y se pide guardar otra vez, como hoy, ahora también con las listas y
  los trabajos.
- **Sin internet:** lo escrito sigue en la página, nunca guardado en el navegador. Si
  las listas no llegan, se ven y se guardan los datos básicos, y lo demás no se toca.
- **Quien nunca usó un programa:** con cinco oficios salen unas 30 casillas. Van
  agrupadas por oficio, con las comunes primero.
- **La ley:** el abogado revisa, antes de abrir al público, el texto nuevo que se acepta
  y que la persona declare que tiene carné de sanidad (R18, T19). No frena construir.
- **Un millón de postulaciones:** cada copia crece alrededor de 1 KB, que es cerca de
  1 GB más. Se lee por su número y no pide un índice nuevo. Es una estimación.
- **Otras rondas en lo mismo:** R41 cambia la ficha del negocio, y por eso la ficha sale
  a su propia pieza; R21 también redefine el olvido y postular, y R47 cambia cómo se
  entra. La #724 y la #723, que tocaban lo mismo, ya están en `main`. Cada migración
  parte de lo que haya en `main`.

## Qué no cambia

Lo que se exige para postular, la lista de quienes postulan y su orden, las lecturas del
día, cuándo se entrega el celular, las postulaciones ya enviadas, los requisitos que
marca cada aviso y su editor, el CV sin cuenta, la app del teléfono y la base del ERP.

## Skills y revisores

`base-de-datos`, `ruta-de-api` y `personalizacion` en la solicitud 1;
`sistema-de-diseno` y `design-taste-frontend` en la 2; `pantalla` y `textos` en la 3.
`/revision-adversaria` en la 1 y en la 3, porque tocan datos personales, y
`revisor-de-pantallas` en la 2 y en la 3.
