# Tres webs de trabajo medidas con las mismas condiciones

> **Correcciones.** Una verificación independiente revisó esta nota. Donde no coincidan, vale [verificacion.md](verificacion.md), parte 4. Lo que más cambia: la espera en blanco no se debe solo a `/api/cuenta`, y no se puede decir que Talento sea más lento.

*Nota del 23-dic-2026. Evidencia: recorrido y medición propios [Obs]; datos de visitas reales de Chrome, 28 días [Obs]; prueba automática de carga [Obs]; normas y guías [Guía]; código y requisitos de Talento, leídos ese día [Guía]. Lo que es inferencia o meta propia lo dice.*

**Lo más importante, en seis líneas**

1. La web de Talento, con red lenta de prueba, está en blanco 3,1 s. La causa está probada: no pinta nada hasta saber quién mira.
2. Las bolsas grandes no son lentas. En visitas reales de celular, su portada muestra lo principal entre 0,8 y 2,0 s. La rapidez no se puede dar por ganada.
3. Donde sí pierden es en la calma: en el celular ponen ventanas que tapan del 29 al 42 % de la pantalla. Talento tapa 0 %.
4. Talento todavía no tiene avisos, buscador ni filtros. Las otras dos llegan a una lista por oficio y lugar en 2 campos y 3 toques.
5. «Sueldo a la vista» ya no distingue por sí solo: en una de las dos lo mostraban 19 de los primeros 20 avisos.
6. En una de las dos, 9 de los primeros 20 avisos tenían más de 30 días y la pantalla no lo decía. Mostrar la fecha es una ventaja real.

**Qué se comparó.** Talento (talento.coddvisor.com) y dos bolsas de trabajo grandes. Aquí no se nombran: sus cifras van como rango, y se dice «una» y «la otra» solo cuando hace falta. La versión con nombres y capturas queda fuera del repositorio.

## Cómo se midió

| Qué | Cómo |
|---|---|
| Fecha y equipo | 23-dic-2026. Computadora con chip M4 y 16 GB. Red de casa: 8,55 Mbps y 100 ms, según el navegador |
| Anchos | 1440 × 900 px (computadora) y 375 × 812 px (celular emulado) |
| Pantallas | Portada, resultados de un oficio de cocina en Lima, un aviso abierto y lo que sale al postular sin cuenta |
| Sistema visual | Un programa propio lee los estilos ya calculados: letra, color, radio, contraste y tamaño de lo que se toca |
| Visitas reales | Chrome UX Report: percentil 75 de los últimos 28 días. Solo de las dos bolsas ([cómo se arma](https://developer.chrome.com/docs/crux/methodology) [Guía]) |
| Prueba automática | Lighthouse 13.9.0: teléfono medio emulado y 4G lenta simulada. Solo de las dos bolsas |
| Talento con red lenta | Chrome propio, sin ventana y con perfil vacío. 562,5 ms por pedido, 1 474,56 kbps y procesador 4 veces más lento, las cifras de un modo de Lighthouse ([documentación](https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md) [Guía]) |

**Lo que limita estas cifras**

- Es un día, una ciudad y una búsqueda. Los conteos de avisos son una foto.
- El navegador del recorrido estaba oculto, y una página oculta no pinta seguido. Sus horas de pintado se descartaron. Las que se dan aquí vienen de visitas reales, de Lighthouse o del Chrome propio.
- La prueba de Talento y la de las otras dos no frenan la red del mismo modo. Sirven para el orden de magnitud, no para restar décimas.
- Talento no se mandó a ningún servicio externo. No hay visitas reales suyas en esta nota.
- **Talento no tiene avisos publicados: todavía no abrió.** Para ver su lista, su aviso y su vuelta se usó la web real con 20 avisos simulados dentro del navegador. No se publicó ni se guardó nada. Esas cifras dicen «(simulado)».
- Solo páginas públicas. No se entró, no se postuló, no se aceptaron cookies y no se pasó de ningún muro.

---

## 1. ¿Qué tan rápidas son, y qué ve primero la persona?

**Conclusión.** Talento es la más liviana y, aun así, la que más tardó en mostrar algo con red lenta, aunque las pruebas no frenan igual. No es un problema de peso: es de orden. Espera a bajar el programa y después a que conteste el servidor. Si la página llegara escrita, el peso bajo sí se notaría.

**Hallazgos con su fuente**

| Medida | Las otras dos | Talento |
|---|---|---|
| Celular, visitas reales, portada: lo principal a la vista (LCP) | 0,8 a 2,0 s | Sin dato |
| Celular, visitas reales, resultados: LCP | 0,9 a 1,4 s | Sin dato |
| Celular, visitas reales: respuesta al toque (INP) | De menos de 100 a cerca de 200 ms | Sin dato |
| Celular, visitas reales: saltos de la página (CLS) | 0 a 0,01 | Sin dato |
| Computadora, visitas reales, portada: LCP / INP / CLS | 0,9 a 1,9 s / menos de 100 ms / 0,01 a 0,04 | Sin dato |
| Celular con red lenta de prueba, portada: primer pintado | 0,9 a 2,5 s | **3,1 s** (3,12, 3,13 y 3,24) |
| Celular con red lenta de prueba, resultados: primer pintado | 1,2 a 3,1 s | Es la misma página |
| Peso total, portada en celular | De unos 500 a 1 700 KiB | **223 KiB** |
| Peso total, resultados en celular | De unos 800 a 1 800 KiB | Unos 223 KiB más los avisos |
| Peso total en computadora, portada / resultados | De unos 1 500 a 1 700 / de unos 900 a 2 800 KiB | 219 KiB |
| Pedidos en celular | De 30 a más de 130 | 13 a 14 |
| JavaScript que viaja por la red, celular | De unos 400 KiB, como mínimo, a unos 1 100 | **169 KiB** |

- **De qué están hechos los 3,1 s** [Obs]. El primer byte llega a los 0,65 s. El programa termina de bajar a los 2,34 s. De ahí a los 3,1 s la pantalla sigue en blanco, a la espera de tres respuestas del servidor.
- **La causa se reprodujo** [Obs]. Se frenó 3 s un pedido por vez, en 6 cargas:

| Pedido frenado | Qué se ve mientras tanto |
|---|---|
| Quién mira (`/api/cuenta`) | Blanco hasta 1,7 a 1,9 s. Después, solo «Un momento, por favor.», sin cabecera ni titular, hasta que llega |
| La lista o el catálogo de oficios | Blanco hasta 1,5 a 1,9 s. Después, la portada completa con «Un momento, por favor.» |

- **Dónde está en el código** [Guía]. La raíz de la web pide la cuenta antes de pintar (`aplicaciones/talento/src/rutas/raiz.tsx`). Y el enrutador espera 1 s, su valor de fábrica, antes de mostrar una espera ([TanStack Router](https://tanstack.com/router/latest/docs/framework/react/api/router/RouterOptionsType) [Guía]). La portada ya tiene escrita su propia espera, pero no llega a tiempo.
- **Volver a entrar tampoco es instantáneo** [Obs]. Con todo guardado en el navegador y la red de esta casa, las respuestas del servidor terminaron a los 0,78 s, y recién entonces hubo algo que ver.
- **El programa está al borde de su techo** [Obs]. Son 559 KiB sin comprimir y la prueba corta en 570 (`aplicaciones/talento/pruebas-e2e/peso.e2e.ts`). Quedan unos 11 KiB para el buscador.
- **Las metas públicas** son 2,5 s para lo principal, 200 ms para responder y 0,1 de saltos, en el percentil 75 ([web.dev](https://web.dev/articles/vitals) [Guía]). En el celular, una queda justo en el límite de la respuesta al toque.

**En contra**

- La nota hermana de velocidad midió 1,64 s para la misma portada (`velocidad-que-se-siente.md`, parte 4). No se contradicen. Aquella usó 150 ms de demora y un servidor local, sin la conexión inicial. Esta usa el servidor real y un freno más duro. Las dos señalan la misma causa.
- Una silueta gris no es la salida. En una prueba con 136 personas, la espera con silueta se sintió más larga que en blanco: ya está en el informe móvil, tema 1.

**Inferencias**

- Si la portada llegara escrita, con esta misma prueba el titular podría verse cerca de los 1,5 s, cuando terminan de bajar los estilos.
- Ser liviana hoy es, en parte, no tener buscador, fotos ni avisos. Hay que cuidarlo cuando lleguen.

**Vacíos**

- Falta la medición en un Galaxy A16 o A07 con red de datos.
- Faltan visitas reales de Talento. El contador propio (RF-TAL-24) no mide rapidez.

---

## 2. ¿Cuánto estorba lo que se pone encima?

**Conclusión.** Es la ventaja más clara de Talento, y ya la tiene. Entrar, ver trabajos y no cerrar nada es algo que ninguna de las otras dos ofrece en el celular.

**Hallazgos con su fuente**

| Medida, visita nueva | Las otras dos | Talento |
|---|---|---|
| Celular: parte de la pantalla que tapa cada ventana o aviso | 29 a 42 %, con velo oscuro en 3 de 4 casos | 0 % |
| Celular: toques para llegar a leer la primera lista | 1 a 2 de más | 0 |
| Computadora: pantalla tapada | 0 a 17 % | 0 % |
| Invitación a instalar la app | Las dos, en el celular | No hay |
| Cookies con un botón para rechazar | Una pide aceptar y no da cómo rechazar ahí. La otra no pregunta | No hace falta: no hay aviso |

- **Una de las dos vuelve a tapar al abrir el aviso** [Obs]. La persona ya eligió, y le sale una segunda invitación a la app.
- **Google recomienda franjas pequeñas en vez de ventanas**, y nombra las que invitan a instalar una app. Dice que interrumpir puede frustrar y quitar confianza ([guía para sitios](https://developers.google.com/search/docs/appearance/avoid-intrusive-interstitials) [Guía]).

**En contra**

- Se midió la primera visita. Quien vuelve ya no ve el aviso de cookies.
- Esas ventanas existen porque a la empresa le sirven: traen instalaciones. Talento renuncia a eso a cambio de calma, y conviene saberlo.

**Inferencias**

- Cuando exista la app de Talento, la invitación tiene que caber en una franja al pie de la lista, no encima.

**Vacíos**

- No hay medida de cuánta gente se va por esas ventanas en estos sitios.

---

## 3. ¿Cuántos pasos toma encontrar, postular y volver?

**Conclusión.** En encontrar, Talento pierde del todo: no hay con qué buscar. En postular empata en toques y gana en contexto, porque el muro recuerda el puesto. En volver, empata: deja a la persona en el mismo punto, pero no le marca lo que ya vio.

**Hallazgos con su fuente**

| Medida | Las otras dos | Talento |
|---|---|---|
| Hallar un aviso de un oficio en un distrito | 2 campos y 3 toques; hasta 3 más para afinar el distrito y hasta 2 más para cerrar ventanas | No se puede: hay que leer la lista entera |
| Filtro por distrito | Una sí. La otra filtra por cercanía, sin distrito | No |
| Filtro por sueldo | Una de las dos | No |
| Avisos que se ven sin cuenta | En una, solo la primera página | Todos |
| Del aviso al muro | 1 toque | 1 toque |
| El muro dice a qué puesto postula | Ninguna | **Sí** (simulado) |
| Formas de entrar | 2 a 3 | 1: Google |
| Volver a la lista en celular | Mismo punto, a 0 px | Mismo punto, a 0 px (simulado) |
| Marca lo ya visto | Las dos | No |
| En computadora, al llegar a resultados | Las dos abren el primer aviso al lado | El panel de al lado, con dos tercios del ancho, nace vacío |

- **El filtro ya está decidido y sin construir** [Guía]. RF-TAL-40 pide oficio y distrito. La ronda R31 se aprobó el 22-dic-2026 y sus 11 tareas están sin marcar (`arquitectura/talento/rondas/r31-buscar-y-ver-todo/tareas.md`).
- **El titular promete lo que falta** [Obs]. Dice «Trabajo cerca de su casa». RF-TAL-07 pide que los textos no prometan trabajos cercanos mientras la lista no filtre por lugar. Ese caso espera la aprobación de la fundadora.
- **Quien llega desde Facebook o Instagram se queda a medio camino** [Guía, leído en el catálogo de textos]. Ahí no se puede entrar con Google. El texto pide buscar el trabajo «en la lista después de entrar», y la lista no tiene buscador. No se probó dentro de esas aplicaciones.
- **«Para negocios» es solo la caja de entrar** [Obs]. No dice cuánto cuesta, cuánto tarda la revisión ni cómo se ve un aviso.
- **El muro de las otras dos pierde el hilo** [Obs]. Las dos llevan a otra dirección, ninguna nombra el puesto, y una suma mensajes de publicidad al aceptar.

**En contra**

- Contar toques no mide facilidad. La regla de los tres clics no tiene respaldo: ya está en el informe móvil, tema 1. Aquí sirve como piso, porque es lo que la gente ya recibe en otro lado.
- Una sola forma de entrar también es una virtud: no hay contraseña que olvidar. El costo aparece con quien no usa Google en ese teléfono.
- El camino de Talento después de Google (perfil, opción, consentimiento y envío) se leyó en el código y no se recorrió. No se puede decir que sea más corto.

**Inferencias**

- Con 20 avisos por tanda y 2 por pantalla, llegar al aviso n.º 40 pide unas 13 pantallas de dedo y un «Ver más». Con 100 avisos publicados, la falta de filtro ya duele.

**Vacíos**

- Qué pasa después del muro en las otras dos: el encargo pedía parar ahí.

---

## 4. ¿Qué dicen los avisos?

**Conclusión.** El sueldo a la vista ya no alcanza como única bandera. Lo que nadie junta es sueldo claro, fecha a la vista, avisos vivos y nada disfrazado. Talento lo tiene por regla y lo tiene que mostrar en la tarjeta.

**Hallazgos con su fuente**

| Primeros 20 avisos en celular | Las otras dos | Talento |
|---|---|---|
| Con sueldo en su campo | 9 y 19 de 20 | Todos, por requisito. Hoy hay 0 avisos |
| Sin nombre de la empresa | 2 y 0 de 20 | La tarjeta nunca lo dice; el aviso sí |
| Con más de 30 días | 0 y 9 de 20. El más viejo pasaba de 3 meses | No pasa: la lista no recorre lo vencido |
| Fecha a la vista | Una sí. La otra no, ni en la tarjeta ni en el aviso | En las dos (simulado) |
| Rótulo de urgencia | En una, la mayoría | No hay |
| Avisos pagados | 0 y 5 de 20 | No hay |

- **El sueldo suele venir como rango ancho** [Obs]. En uno, el tope era el doble del piso. Dice poco a quien decide si le alcanza.
- **Uno pagado no lo decía** [Obs, un caso]. Los datos de la página lo marcaban y la pantalla no.
- **En la tarjeta de Talento el sueldo manda** [Obs]. Va primero y a 20 px. En las otras dos va debajo de la empresa y en letra más chica.
- **El negocio solo aparece al abrir** [Guía]. RF-TAL-07 lo pide así. En las otras dos, 38 de 40 tarjetas lo nombran.

**En contra**

- Mostrar el nombre del negocio en la tarjeta tiene un costo: facilita copiar la lista completa de quién contrata. La regla actual tiene su razón y cambiarla es una decisión, no un arreglo.
- Publicar el sueldo no trae más postulantes en total: lo cuenta `buscar-y-elegir-un-aviso.md`.
- La antigüedad de una de las dos sale de datos que la página trae al navegador. Puede ser la fecha de la primera publicación de un aviso renovado.

**Inferencias**

- Un rótulo que llevan casi todos los avisos no distingue a ninguno y cansa.

**Vacíos**

- Cuántos avisos estaban repetidos o ya cubiertos: no se puede saber desde fuera.

---

## 5. ¿Qué tan ordenado y amable se ve?

**Conclusión.** Las tres usan tarjetas redondeadas, fondo claro y un color principal. Ninguna es filuda. Talento gana en contraste y en pocas medidas. Pierde en la primera pantalla: gasta 310 px en decir y no deja hacer.

**Hallazgos con su fuente**

| Lista de resultados en celular | Las otras dos | Talento (simulado) |
|---|---|---|
| Tamaños de letra | 5 a 7 (11 a 20 px) | 6 (13 a 30 px) |
| Tamaño con más texto | 12 a 16 px | 14 px |
| Radios distintos | 7 a 11 | 2 (8 y 20 px) |
| Sombras a la vista | 1 a 2 | 0 |
| Contraste del texto principal | 11,7 a 13,8:1 | 17,2:1 |
| Texto por debajo de 4,5:1 | De menos de 1 a cerca de 4 % | 0 % |
| Alto de página por aviso | 286 a 296 px | 263 px |
| Dónde empieza el primer aviso | 260 a 304 px, con 2 campos y filtros arriba | 334 px, sin nada para buscar |
| Avisos enteros en la primera pantalla | 0 a 2 | 2 |

- **La franja de bienvenida ocupa 38 % del celular** y 34 % de la computadora [Obs]. Cuando entren los dos campos de RF-TAL-40, si la franja no se achica, el primer aviso queda bajo la mitad de la pantalla (inferencia).
- **El vacío no invita a nada** [Obs]. Dice que no hay avisos y que vuelva pronto, sin botón. En computadora, al lado pide elegir un aviso de una lista que no tiene ninguno.
- **Tres detalles desafinan** [Obs]. «Qué le piden» se contesta «No, le enseñamos». En «Este aviso ya no está», el título va al centro y la frase a la izquierda. En el aviso de la computadora, un enlace va centrado entre textos alineados a la izquierda.
- **Primera impresión escrita antes de medir** [Obs]. De las otras dos: ordenadas y más suaves de lo esperado, pero con algo encima. De Talento: buen tono y buena letra, y nada que hacer.

**En contra**

- Contar radios y colores mide orden, no gusto. Ninguna cifra de esta tabla prueba que una web guste más. Para eso están `armonia-y-sofisticacion-visual.md` y `formas-suaves-y-calidez.md`.
- Un contraste de 17:1 no es mejor que uno de 12:1 para todos. La norma pide 4,5:1 ([criterio 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) [Guía]). Si se busca suavidad, hay margen para bajar.

**Inferencias**

- La amabilidad que falta en Talento no está en las formas. Está en que haya algo que hacer apenas se entra.

**Vacíos**

- Nadie del público vio las tres webs lado a lado. Ocho personas bastarían para una primera señal.

---

## 6. ¿Se puede usar con teclado, zoom y menos movimiento?

**Conclusión.** Talento es la única de las tres sin fallas en lo que se midió. Es una ventaja que casi no se ve, y por eso es fácil de perder al agregar el buscador.

**Hallazgos con su fuente**

| Medida | Las otras dos | Talento |
|---|---|---|
| Foco del teclado | Una lo muestra. La otra lo quita y no pone nada | Anillo de 2 px, separado 2 px |
| Tocables de menos de 24 px, lista en celular | 6 a 7 (6 a 12 %) | 0 de 26 (simulado) |
| Tocables de menos de 44 px, lista en celular | 31 a 48 (cerca de la mitad) | 0 de 26 (simulado) |
| Zoom con los dedos | Una lo limita | Permitido |
| Al 200 %: desborde a lo ancho | No | No |
| Al 200 %: pantalla tapada | 44 a 64 % | 30 %, por dos barras fijas en el aviso |
| Título principal en la lista del celular | Una no lo tiene | 1, sin saltos de nivel |
| Duración de los movimientos | 100 a 500 ms | 90 y 120 ms, con una sola curva |
| Reglas para quien pide menos movimiento | De 1 a decenas | 3 |

- **La norma** pide foco visible ([2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) [Guía]), 24 × 24 px para lo que se toca ([2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) [Guía]) y texto que crezca al 200 % sin perder contenido ([1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) [Guía]).
- **Una nota perfecta no basta** [Obs]. Una nota perfecta en la revisión automática de accesibilidad convive con textos de poco contraste en la misma lista.

**En contra**

- El criterio de 24 px tiene excepciones por espacio que aquí no se descontaron. Parte de esos 6 a 7 puede cumplir.
- El 200 % se imitó con una ventana de 720 × 450 px, y a ese ancho las bolsas sirven su versión de celular. Un zoom real en computadora puede verse distinto.

**Inferencias**

- En un celular echado o con zoom, dos barras fijas dejan poco para leer. Con poca altura conviene una sola.

**Vacíos**

- No se probó con lector de pantalla en ninguna de las tres.
- No se midió la fluidez al desplazar: el navegador oculto no lo permite.

---

## Las diez cosas que Talento debe superar o arreglar primero

El orden es por daño a quien busca trabajo, no por facilidad.

| N.º | Qué | Evidencia de esta nota | Listo cuando |
|---|---|---|---|
| 1 | Que haya avisos, y que el vacío tenga salida | 0 avisos y 0 botones en la portada | 20 avisos reales o más de un oficio en Lima antes de invitar (meta propia). Vacío con 1 botón útil. Con 0 avisos, el panel de al lado no se pinta |
| 2 | Buscar por oficio y distrito | Las otras dos: 2 campos y 3 toques. Talento no puede. R31, 0 de 11 tareas marcadas | 2 campos a la vista a 375 px, 3 toques o menos, filtro en la dirección |
| 3 | Que la página llegue escrita | 3,1 s en blanco, por esperar al servidor | Titular en 1,5 s o menos con la misma prueba. 0 pedidos de cuenta antes de pintar |
| 4 | Cumplir o cambiar «cerca de su casa» | El titular lo promete y no hay filtro de lugar | El titular cambia ya, o el filtro sale con él |
| 5 | No perder a quien llega de Facebook, de Instagram o sin Google | 1 forma de entrar; las otras dos, 2 a 3 | Una segunda vía sin contraseña. El enlace copiado vuelve al mismo aviso |
| 6 | Un sueldo mejor contado | Ya hay quien lo muestra en 19 de 20, en rangos de hasta el doble | 100 % con cifra, unidad y jornada. Rango de 1,3 veces como tope (propio). Filtro «desde S/» en la ronda siguiente |
| 7 | Que la tarjeta diga algo del negocio | 38 de 40 tarjetas ajenas lo nombran; las de Talento, 0 por regla | Sin nombre, al menos el rubro y «RUC verificado». Lo decide la fundadora |
| 8 | Usar mejor la primera pantalla | Primer aviso a 334 px sin buscador; las otras, a 260 a 304 con él. Panel vacío en computadora | Primer aviso a 300 px o menos con los 2 campos incluidos. En computadora, el primer aviso abierto |
| 9 | «Para negocios», la privacidad y los términos | Esa página es solo la entrada. El pie enlaza solo al libro de reclamaciones. RF-TAL-34 los pide en cada página y espera los textos del abogado | Precio, revisión y un aviso de ejemplo. 2 enlaces legales en cada página |
| 10 | Recordar lo visto y afinar detalles | Las otras dos marcan lo visto. Tres detalles desafinan. 30 % de barras con zoom | «Visto» con palabra e ícono. 0 rótulos que no calcen con su respuesta. Con 450 px de alto o menos, una sola barra fija |

**Lo que ya gana y no se debe perder:** 0 % de pantalla tapada, 223 KiB, 0 tocables de menos de 48 px, 0 % de texto bajo 4,5:1, foco visible, fecha en la tarjeta y en el aviso, muro que nombra el puesto, vuelta al mismo punto y toda la lista sin cuenta.

---

## Reglas que salen de aquí

| Regla | Medida exacta | Por qué, con su fuente | Firmeza |
|---|---|---|---|
| Pintar no espera a saber quién mira | 0 pedidos entre que baja el programa y el primer pintado. Titular en 1,5 s o menos: 562,5 ms por pedido, 1 474,56 kbps, procesador 4 veces más lento | 3,1 s hoy. La causa se reprodujo frenando ese pedido [Obs] | Alta la causa; media el 1,5 s, meta propia |
| Nada encima del contenido | 0 ventanas y 0 velos en portada, lista y aviso. Si hace falta una franja, 10 % del alto o menos (propio) | Las otras dos tapan del 29 al 42 % [Obs]. Se recomiendan franjas ([Google](https://developers.google.com/search/docs/appearance/avoid-intrusive-interstitials) [Guía]) | Alta |
| Buscar por oficio y lugar es el piso | 2 campos y 3 toques desde la portada, a 375 px | Es lo que ya dan las otras dos [Obs] | Alta como piso; no prueba facilidad |
| Toda tarjeta dice su fecha | 100 % de las tarjetas y de los avisos | 9 de 20 avisos de más de 30 días, sin decirlo [Obs] | Alta |
| Lo pagado se dice con una palabra | 100 % de los avisos pagados, si un día los hay | Un caso sin rótulo [Obs] | Media |
| Un rótulo que llevan casi todos se quita | Ningún rótulo en más de 20 % de los avisos de una página | En una lista, la mayoría decía «urgente» [Obs]. El 20 % es propio | Media |
| El muro recuerda para qué | Nombre del puesto a la vista y regreso al mismo paso | Ninguna de las otras dos lo hace [Obs] | Media: falta medir cuánto ayuda |
| Lo ya visto se marca | Palabra e ícono, 4,5:1 o más | Las otras dos lo marcan [Obs] | Media |
| Las barras fijas tienen tope | 20 % del alto o menos, también al 200 % de zoom | 30 % hoy en el aviso [Obs]. El 20 % es propio | Media |
| Pocas medidas por pantalla | 6 tamaños de letra o menos, 3 radios o menos, 0 sombras en reposo | Talento ya cumple [Obs]. Las otras usan de 7 a 11 radios | Baja: ordena, no prueba gusto |

## Qué confirma, matiza o contradice de las reglas EX

| Regla de hoy | Qué dice esta medición |
|---|---|
| EX-14 Una pantalla vacía enseña | **Hoy se incumple.** El vacío de la portada no ofrece ningún paso |
| EX-20 Lo que pasa de un segundo muestra avance | **Hoy se incumple en la primera carga.** Con red lenta hay 3,1 s sin nada a la vista |
| EX-20 Unos 300 KiB de JavaScript | **Matiza.** Falta decir si se cuentan en la red o sin comprimir. Talento son 169 y 559. La prueba cuenta sin comprimir, con techo de 570 |
| EX-09 Lo frecuente, en tres toques | **Matiza.** Para hallar un aviso, tres toques son el piso, porque es lo que la gente ya tiene |
| EX-10 Un solo botón ámbar | **Confirma.** En el aviso no hay duda de qué tocar |
| EX-13 Preguntar lo mínimo | **Confirma.** 0 campos para entrar. El costo es depender de una sola cuenta |
| EX-17 Medidas con nombre, sin sombra en reposo | **Confirma.** Con 2 radios y 0 sombras se ve amable |
| EX-18 48 px, foco y contraste | **Confirma.** Talento es la única de las tres sin fallas en esto |
| EX-19 Hoy, ayer o la fecha | **Confirma, y suma peso.** Hay quien esconde la fecha |

**Requisitos de Talento que toca.** RF-TAL-07: la promesa de cercanía y lo que la tarjeta dice del negocio. RF-TAL-34: la privacidad y los términos a la vista. RF-TAL-40: se confirma como lo más urgente después de tener avisos.

## Cómo supera a las bolsas grandes

Patrones, sin nombres.

1. **Se entra y se ven trabajos**, sin cerrar nada antes.
2. **El sueldo es una cifra con su jornada**, no un rango en el que cabe cualquier cosa.
3. **Cada aviso dice cuándo salió**, y al vencer deja la lista.
4. **Toda la lista se ve sin cuenta**, no solo la primera página.
5. **La entrada recuerda a qué puesto iba** y devuelve ahí.
6. **Nada grita.** No hay rótulos de urgencia en serie ni pagados disfrazados.
7. **Funciona con teclado, con zoom y con dedos grandes.**

**En lo que hoy no las supera:** cantidad de avisos, búsqueda, filtros, formas de entrar y, frente a la más rápida, el tiempo hasta ver algo.

## Las diez cifras de más peso, para verificar

| N.º | Cifra | Fuente | Población |
|---|---|---|---|
| 1 | Talento, primer pintado: 3,12, 3,13 y 3,24 s con red lenta | Chrome propio, red y procesador frenados | 3 cargas, 1 equipo |
| 2 | Al frenar `/api/cuenta`, no se ve ni la cabecera | La misma prueba, sin freno de red | 2 cargas |
| 3 | Las otras dos: 0,8 a 2,0 s para lo principal en la portada | Chrome UX Report, leído el 23-dic-2026 | Visitas de Chrome en celular, 28 días, percentil 75 |
| 4 | Respuesta al toque de menos de 100 a cerca de 200 ms en sus portadas | Igual | Igual |
| 5 | Peso en celular: 223 KiB, frente a unos 500 a 1 700 | Chrome propio y Lighthouse 13.9.0 | 1 carga de cada portada; 3 de Talento |
| 6 | Ventanas que tapan del 29 al 42 % del celular | Alto de cada una sobre 812 px | 1 visita nueva por sitio |
| 7 | Sueldo en 9 y 19 de los primeros 20 avisos | Conteo propio | Un oficio de cocina, Lima, celular |
| 8 | 9 de 20 avisos de más de 30 días, sin decirlo | Fecha en los datos de la página | Una de las dos bolsas |
| 9 | 559 KiB sin comprimir, con techo de 570 | Navegador y `peso.e2e.ts` | Portada de Talento |
| 10 | 0 de 11 tareas de R31 marcadas | `r31-buscar-y-ver-todo/tareas.md` | El repositorio, 23-dic-2026 |
