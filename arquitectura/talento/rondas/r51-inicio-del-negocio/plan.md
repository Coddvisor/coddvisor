# R51 Inicio del negocio: el plan

Autor: FA
Fecha: 2026-12-28
Aprobó: FA, 2026-12-29

Va en tres solicitudes de código: la base y la ruta (S1), las piezas del
catálogo con la maqueta (S2) y la pantalla (S3). S1 y S2 pueden ir a la vez. S3
necesita las dos. (Cambio del 29-dic-2026: antes, S3 esperaba además la cuenta de
publicaciones de R43. FA decidió que la pantalla salga sin esa frase.)

## Lo que se construye

El dueño es `empleo`. No hay tablas nuevas, dinero ni nada que baje al teléfono.

| Qué | Dónde | Cumple | Solicitud |
|---|---|---|---|
| `empleo.cuentas_de_avisos`, interna: quiénes esperan, quiénes escribieron y cuántas postularon, por aviso. Es lo que hoy cuenta `empleo.lo_que_espera_al_negocio`, que pasa a llamarla con la misma firma, tope y permisos | Una migración en `paquetes/base/migraciones-talento-comunidad/`, desde 20270129 | RF-TAL-39 | S1 |
| `empleo.pendientes_del_negocio()`: esos números de cada aviso de los locales donde la cuenta revisa, con la fecha de la primera que espera y cuándo termina el aviso | La misma | RF-TAL-58, RF-TAL-39, RF-TAL-18 | S1 |
| `empleo.proxima_entrevista_del_negocio()`: cuántas, y de la más cercana el día, la hora, la zona y el primer nombre | Otra migración | RF-TAL-58, RF-TAL-10, RF-TAL-18 | S1 |
| La política `talento.dias_de_entrevistas_en_inicio`, de fábrica 7, y un índice de las entrevistas aceptadas por negocio y hora | La misma | RF-TAL-58 | S1 |
| `GET /api/talento/negocio/inicio` y su contrato | `modulos/empleo/contratos/inicio.ts`, `modulos/empleo/servidor/rutas-del-inicio.ts` | RF-TAL-58, RF-TAL-18, EX-15 | S1 |
| Tres piezas: los accesos (uno principal), la banda de cifras y la fila con ícono y botón | `paquetes/ui-web`, `paquetes/ui-recetas` | EX-07, EX-10, EX-18 | S2 |
| Las horas del saludo, como dato del país. Un país puede no decirlas: ahí el saludo va sin la hora | `paquetes/paises/pe/formato.json`, `paquetes/textos/formato-de-pais.ts` y su archivo generado | RF-TAL-58 | S2 |
| La maqueta: Inicio queda como esta ronda, sin portada oscura | `prototipos/talento-rediseno/` | EX-07, EX-31 | S2 |
| La página `/negocio/inicio` y su pantalla, que baja aparte | `aplicaciones/talento/src/rutas/inicio-del-negocio.tsx` y `lo-del-inicio.tsx`, nuevos | RF-TAL-58, EX-04, EX-14, EX-19, EX-31 | S3 |
| La fila «Inicio» en el menú, el botón de Mi cuenta y la invitación. Si R52 ya está en `main`, también a dónde llevan el logo y «Ir a mi negocio» | `menu.ts`, `rutas/raiz.tsx`, `enrutador.ts`, `rutas/pantalla-de-cuenta.tsx`, `rutas/invitacion.tsx` | RF-TAL-58, EX-22, EX-26 | S3 |
| Los textos | `paquetes/textos/catalogo/es-PE/talento.json`, con claves `talento.inicio_del_negocio.*` | todos | S3 |
| «Lo que se decidió en R51» y el inventario de datos personales | `arquitectura/modulos/empleo.md`, `arquitectura/consultas/datos-personales.json` | RF-TAL-10 | S1 y S3 |

La ruta responde así:

| Campo | Qué dice |
|---|---|
| `hayAvisos`, `abiertos`, `zonaHoraria` | Lo de todo integrante |
| `revisa` | Vacío si no revisa en ningún local. Si no: cuántas esperan, cuántas postularon, a qué aviso lleva «Revisar postulantes» y las entrevistas |
| `porResolver` | Hasta cinco filas, ya en orden, y cuántas hay en total |

## Decisiones

1. **Una sola definición de «esperar».**
   - Se decidió: la cuenta de Mis avisos pasa a una función interna que usan las
     dos pantallas. Inicio no tiene el tope de 200 avisos.
   - Se descartó: sumar en la web lo que trae Mis avisos, que solo conoce la
     página cargada; y pedir de 200 en 200, que da números de momentos distintos.
   - Se rompe si: un negocio junta decenas de miles de postulaciones, porque
     cuenta una por una. Se mide con 300 avisos y 20,000 antes de unir.
2. **La fecha la calcula la base.**
   - Se decidió: la primera en cumplir sus 10 días o el final del aviso (vence, o
     acaba su plazo para corregirlo), lo que llegue antes. El renglón dice los
     días con el número de la política, no con un 10 escrito.
   - Se descartó: calcularla en la web, que no conoce el plazo de cada postulación.
   - Se rompe si: cambia la política. Cada postulación guarda su fecha, así que lo
     ya enviado no se mueve, y la frase podría decir otro número por unos días.
3. **Una puerta propia entrega el primer nombre.**
   - Se decidió: la base recorta el nombre y entrega solo la primera palabra, con
     las condiciones de la lista: ya abierta por el negocio, no es de quien mira y
     el negocio todavía la ve.
   - Se descartó: mandar el nombre entero y recortarlo en la web.
   - Se rompe si: la prueba de fugas no reconoce un nombre recortado. Hoy busca el
     nombre entero y no lo vería: se corrige antes de escribir la puerta.
4. **Una ruta para Inicio, sin las publicaciones que quedan.** (Cambio del
   29-dic-2026.)
   - Se decidió: el acceso para publicar sale sin decir cuántas quedan. Cuando
     `GET /api/talento/publicaciones-del-mes`, la de R43, esté en `main`, se pide
     sola y solo si la persona publica; si falla, el acceso queda como hoy.
   - Se descartó: esperar a R43, que quedó detenida, y contarlas otra vez en la
     ruta de Inicio, que daría dos cuentas del mismo libro.
   - Se rompe si: alguien usó todas y toca «Publicar un aviso». Lo lee en la página
     de publicar, como hoy.
5. **La dirección es `/negocio/inicio`.**
   - Se decidió: `/` es la lista pública, `/negocio` la reserva R46 y las de Mis
     avisos no cambian.
   - Se descartó: que `/` muestre una cosa u otra según quién entra. La portada se
     ve sin esperar la cuenta (EX-20), y saltaría.
   - Se rompe si: alguien tiene Mis avisos guardado. No se rompe: sigue ahí.
6. **El título es «Inicio», pequeño, y el saludo va en grande.**
   - Se decidió: el encabezado que ya existe para los formularios por pasos hace
     esto. El título sigue siendo el nombre de su fila (EX-22).
   - Se descartó: el saludo como título, que cambia con la hora y con la persona,
     y la frase de marca de la captura, que ocuparía el lugar de «Inicio».
   - Se rompe si: la cuenta trae el apellido primero. Saludaría por el apellido.
7. **«Revisar postulantes» abre el aviso con más personas esperando.**
   - Se decidió: el mismo orden que ya usa `GET /api/talento/negocio/postulantes`.
     Cuando R41 traiga su página, su T16 cambia el enlace.
   - Se descartó: esperar a R41.
   - Se rompe si: nadie postuló nunca. Entonces lleva a Mis avisos.
8. **Cinco filas, sin ajuste por negocio.** El orden protege a quien espera
   (RF-TAL-15), así que ningún negocio lo cambia. Se descartó la lista entera: con
   treinta avisos, lo urgente se pierde. Se rompe si cinco pausados tapan a quien
   espera: la frase de cuántas más hay y la cifra de nuevos lo siguen diciendo.

## Pruebas

Cada una se escribe antes que su código, falla y nombra RF-TAL-58.

| Prueba | Cumple |
|---|---|
| Base, `pendientes-del-negocio.test.ts` (nueva): la suma es igual a la de Mis avisos, con más de 200 avisos | RF-TAL-58, RF-TAL-39 |
| La misma: la fecha por los 10 días, por el vencimiento y por el plazo para corregir; una con más de 10 días cuenta | RF-TAL-58 |
| Base, `proxima-entrevista.test.ts` (nueva): siete días sí, ocho no; propuesta, cancelada y pasada no; la zona del local | RF-TAL-58 |
| Las dos: retiro, bloqueo y olvido; la postulación propia, sin nombre; una que nadie abrió, sin nombre | RF-TAL-10, RF-TAL-58 |
| Las dos: el encargado no recibe nada de otro local; no gastan lecturas ni anotan vistas | RF-TAL-18, RF-TAL-10 |
| Base, se amplían: `salida.ts`, `salida-vista-anotada`, `todas-las-puertas-del-negocio`, `lo-que-espera-al-negocio` | RF-TAL-10, RF-TAL-39 |
| Servidor, `inicio-del-negocio.test.ts` (nueva): el orden, cinco y el total; responde a dos y bajan; solo publica; solo revisa; sin avisos | RF-TAL-58, RF-TAL-18, EX-15 |
| Servidor, se amplían: `integrantes-que-publican`, `aislamiento-en-talento`, `lo-del-negocio-al-entrar` | RF-TAL-18 |
| Componentes: teclado, lector, claro y oscuro, una sola principal | EX-07, EX-10, EX-18 |
| Web, `saludo.test.ts` (nueva): 4:59, 5:00, 12:00 y 19:00 con el celular en otra zona; sin nombre, sin coma suelta; un país sin horas, saludo sin la hora | RF-TAL-58 |
| Navegador, `inicio-del-negocio.e2e.ts` (nueva): el recorrido de Rosa; sin pendientes; sin avisos; un nombre largo; la fecha 01/01/2027; cada cosa una vez | RF-TAL-58, EX-14, EX-19, EX-31 |
| La misma: falla y deja reintentar | EX-04 |
| Navegador, se amplían: `menu.test.ts`, `marco`, `rutas-por-quien`, `registre-su-negocio`, `peso` | EX-22, EX-26 |

## Riesgos

- **Dos personas a la vez.** La pantalla solo lee. Si otra persona responde
  primero, el botón abre la lista como está ahora.
- **Sin internet.** Lo dice y deja reintentar. Nunca un cero inventado.
- **Una persona sin ayuda.** Un renglón por cosa y un botón con un verbo. Lo mira
  el revisor de pantallas a 375 px.
- **Un dato personal nuevo en pantalla.** Es el primer nombre. S1 pasa por la
  revisión adversaria, y la página no se guarda en memoria al cambiar de cuenta.
- **La barra del celular.** Con «Postulantes» de R41 tendría cinco lugares. Se
  prueba a 360 px con letra grande.
- **El peso.** La pantalla baja aparte; la fila del menú y los textos sí suman a
  la base. Se mide antes y después. El techo no sube.
- **Otras rondas.** R52, R41, R45, R46, R47 y R25 tocan el menú y las rutas; R43, los
  mismos sellos de la base. R48 cambia la entrevista: la que se una después repasa
  la puerta. Se trae `main` antes de cada solicitud.
- **La ola.** RF-TAL-58 entra a la ola 5, que está abierta: lo aprueba el
  administrador que una este plan, y la estimación se vuelve a calcular.

## Qué no cambia

- Mis avisos, sus filtros y sus números. La portada de R33 sigue en pausa.
- A dónde se vuelve después de entrar con Google (RF-TAL-44).
- Las lecturas del día, publicar, cerrar y responder.
- La lista pública y lo que ve quien busca trabajo.
- El menú de la cuenta: es de R52, que dejó el logo y «Ir a mi negocio» en Mis
  avisos hasta que exista `/negocio/inicio`. S3 cambia solo esos dos destinos.
- `sistema/` y la app del teléfono.

## Skills y revisores

`implementar`, `base-de-datos`, `ruta-de-api`, `personalizacion`,
`sistema-de-diseno`, `design-taste-frontend`, `pantalla` y `textos`. S1 pide
`/revision-adversaria` y `revisor-de-base`; S2 y S3, `revisor-de-pantallas` y
`revisor-reglas-del-proyecto`.
