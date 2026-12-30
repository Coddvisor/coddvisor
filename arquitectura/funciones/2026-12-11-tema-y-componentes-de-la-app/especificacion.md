# El tema y los primeros componentes de la app

Autor: DR
Fecha: 2026-12-11
Cumple: EX-17, EX-18, EX-26, EX-29
Aprobó: DR, 2026-12-30

## Para qué

En Coddvisor, un componente tiene un solo diseño. Un botón de la app y uno de
la web son el mismo botón, con los mismos colores, las mismas medidas y el
mismo nombre. Si la app arma sus propios controles, en pocas semanas el
sistema se ve de dos maneras, y la dueña que vende en su celular y revisa en
la computadora siente dos sistemas.

Esta función da a la app su tema y los primeros componentes que necesita
cualquier pantalla de la ola 1. Los construye a la vez para la web y para la
app. Es la segunda función de los cimientos de la app
(`../../propuestas/la-app-del-telefono.md`, piezas 2 y 3), un «Habilitador de
la ola 1» (HAB-07 en `07-primer-alcance.md`) aprobado por DR el 11-dic-2026.

T4, T6 y T9, en esta página, son temas de la investigación del stack
(`../../research_notes/investigacion-del-stack-indice.md`, sección 8), no
tareas. WCAG 2.2 AA es la norma de contraste y lectura que pide EX-18.

## Quién lo usa

- **Quien construye las pantallas:** arma cada pantalla de la app y de la web
  con los mismos componentes, sin dibujar ningún control.
- **La dueña de la tienda, más adelante:** reconoce el mismo sistema en su
  celular y en la computadora, en claro y en oscuro, y lo usa con el dedo, a
  pleno sol y con la letra grande.

## Lo que hace

Ejemplo: alguien arma la pantalla de Gastos, que lleva una tabla, un botón y
un aviso de «sin internet».

1. **El tema de la app.** Los colores, las medidas, las letras y los
   movimientos salen de la misma fuente que los de la web (EX-17).
   - **Claro de fábrica.** La persona elige oscuro o «como el teléfono», y su
     elección es un dato suyo (EX-18). La pantalla para elegirlo llega con
     Ajustes, en la ola 1; aquí el tema sabe mostrarse de las tres formas.
   - **Las esquinas las elige el negocio**, entre suave (la de fábrica), recta
     y redonda, nunca un número (EX-17). La app las cambia sin cerrarse.
   - **La letra va dentro de la app**, así que se ve igual sin internet.
   - Nada lleva sombra en reposo (EX-17).
2. **Las recetas, de verdad compartidas.** Hoy la descripción común de cada
   componente trae cosas que solo sirven en la web, como lo que pasa al pasar
   el mouse. La parte común queda solo con lo que vale en los dos, y cada lado
   suma lo suyo: la web, el mouse y el teclado; la app, el toque. Talento usa
   esas recetas, y se sigue viendo igual.
3. **Los primeros componentes, a la vez en la web y en la app:**
   - el botón, con 48 por 48 como mínimo en lo principal (EX-18);
   - el campo de texto, con su etiqueta y su error;
   - el título y el párrafo con que se escribe: en el teléfono, una pantalla
     no puede mostrar un texto sin un componente, y el catálogo es el único
     que lo dibuja;
   - el Marco, con la barra de abajo que siempre marca una pestaña, «Más» o
     la cuenta, y solo una; lo que ocupa toda la pantalla, como la caja del
     punto de venta, va sin la barra (EX-26);
   - los cuatro estados de una pantalla: vacía, cargando, con un error y sin
     internet;
   - la tabla (EX-29). En el celular es la misma tabla que en la computadora,
     con las mismas columnas. La primera columna queda fija, mide a lo más el
     40 % del ancho y su texto baja a un segundo renglón; la del importe
     principal queda fija a la derecha, y las demás corren hacia el lado. Los
     importes van a la derecha, el total al pie, y tocar una fila abre su
     registro. Las filas se muestran redondeadas de modo que sumen el total
     que se ve: un lote de S/ 100.00 en tres prendas se ve 33.34 + 33.33 +
     33.33, nunca 99.99. Lo guardado no cambia. Trae las filas por partes y
     dibuja solo las que se ven.
4. **La misma lista en los dos lados.** Todo componente de la app existe en
   la web, con el mismo nombre y las mismas opciones. Si alguien agrega uno en
   un solo lado, una prueba lo dice, con la lista de lo que falta.
5. **Se lee y se toca sin esfuerzo.** Cada componente cumple el contraste de
   WCAG 2.2 AA en claro y en oscuro, responde al tamaño de letra máximo del
   teléfono (EX-18) y respeta «reducir movimiento» (EX-17).
6. **Cada componente se puede ver solo**, en claro y en oscuro, sin armar una
   pantalla. Cómo se ve (el catálogo visual) lo decide el plan.

## Lo que cumple

- EX-17: los colores, las letras, los espacios y los movimientos son medidas
  de una sola fuente, y el negocio elige sus esquinas de una lista.
- EX-18: se lee y se toca sin esfuerzo, claro de fábrica y oscuro disponible.
- EX-26: el menú siempre marca dónde está la persona, también en el celular.
- EX-29: una lista de registros es una tabla, también en el celular.

## Fuera de alcance

- La tarjeta con una cifra (EX-21) y las píldoras (RF-REP-04). Nacen con
  Inicio y Reportes, en la ola 1, a la vez en la web y en la app.
- El color propio de cada negocio. Es otra pieza, con su propia función.
- La pantalla donde la persona elige claro u oscuro: llega con Ajustes.
- Cualquier pantalla de la ola 1.
- Medir la tabla en el aparato de referencia (EX-20): la prueba T6 lo hace
  cuando se compre.

## Terminado cuando

- Cada medida del tema de la app existe en claro y en oscuro y es igual a la
  de la web. Una prueba lo comprueba.
- La app abre en claro de fábrica, y se ve en oscuro cuando la persona lo
  elige o cuando eligió «como el teléfono» y el teléfono está en oscuro.
- Cambiar las esquinas del negocio a recta o a redonda cambia la app sin
  cerrarla.
- Talento pasa todas sus pruebas, y sus pantallas principales se ven igual que
  antes de separar las recetas, comparando sus capturas.
- Los cinco componentes, con el título y el párrafo, existen en la web y en
  la app, con el mismo nombre y las mismas opciones, y la prueba de la misma
  lista pasa.
- Cada componente se ve en claro y en oscuro a 375 píxeles en el teléfono,
  pasa el contraste AA y funciona con la letra al máximo.
- Una tabla con 5,000 filas trae solo una parte y dibuja solo las que se ven.
- Una tabla con total muestra filas que suman el total que se ve: 33.34 +
  33.33 + 33.33 = 100.00.
- El Marco sin barra existe, y con barra siempre hay una pestaña marcada.
- La pantalla de muestra de `2026-12-11-la-app-arranca` usa estos componentes
  y ninguno propio.

## Dudas

Ninguna.

## Aclaraciones

- ¿Un administrador aprueba los cimientos de la app como «Habilitadores de la ola 1»? Sí: DR la aprueba como administrador del repositorio. DR, 2026-12-11.
- ¿Con qué se arma el campo de texto (T4)? Es del cómo: el plan empieza por la prueba T4. DR, 2026-12-11.
- ¿Cómo se ven los componentes de la app uno por uno si T9 falla? Es del cómo: el plan empieza por T9 y, si falla, elige otra forma de ver cada componente solo. DR, 2026-12-11.
- ¿La tabla rinde en un Android de gama baja (T6)? Se mide en T6, fuera de esta función, cuando se compre el aparato de referencia. Aquí, la tabla trae por partes y dibuja solo lo que se ve. DR, 2026-12-11.
- ¿El modo oscuro sigue al teléfono? No: claro de fábrica, y la persona elige oscuro o «como el teléfono», como dice EX-18. DR, 2026-12-11.
- ¿Quién cambia las esquinas? El negocio, entre suave, recta y redonda (EX-17). DR, 2026-12-11.
- ¿Qué pasa con lo que ocupa toda la pantalla, como la caja? El Marco tiene una forma sin barra (EX-26). DR, 2026-12-11.
- ¿Cómo es la tabla en el celular? Como dice EX-29: las mismas columnas, la primera y la del importe fijas, los importes a la derecha, el total al pie y tocar una fila abre su registro. DR, 2026-12-11.
- Al revisar las tareas de «La app arranca»: ¿qué ve la dueña cuando las filas redondeadas de una tabla no suman su total? Las filas se muestran repartidas para que sumen el total que se ve; lo guardado no cambia. Lo hace esta tabla. DR, 2026-12-11.
- Al planear: ¿con qué escribe un texto una pantalla del teléfono, si la regla del teléfono le prohíbe el `Text` de React Native? Con el título y el párrafo del catálogo, que se suman a esta función en la web y en la app. Las piezas de la entrada de Talento que pide R16 (el botón de Google, el marco de la entrada, el aviso de error, la tarjeta y la lista de datos) no entran aquí: quedan en su tarea T27. DR, 2026-12-15.
- Por «La web arranca»: ¿qué marca la barra cuando la pantalla no tiene fila
  en el menú (la cuenta, elegir negocio)? La cuenta, si la barra la tiene,
  como en Talento; si no, «Más». Ajustes y Ayuda marcan «Más» solo cuando no
  tienen pestaña en la barra. EX-26 se pone al día en la solicitud de
  documentos de «La web arranca» (`../2026-12-11-la-web-arranca/`). FA,
  2026-12-20 (modo cambio; se le avisa a DR, que lo escribió).
- Al empezar S0: ¿con qué versión de Storybook se hace la prueba T9? Con la
  del catálogo de versiones (`pnpm-workspace.yaml`), que es la que usa la web,
  y su informe dice cuál fue. El plan y T2 decían 10.6.9, la del día en que se
  planeó; el catálogo subió a la 11 el 16-dic-2026. react-native-web sigue en
  la 0.21, que es la que pide el SDK 58. DR, 2026-12-23 (modo cambio).
- Al llegar a separar las recetas: ¿qué cuenta como «solo de la web», y cómo
  se corrige el borde del botón principal? La prueba T9 midió que 137 de las
  564 clases de las recetas no llegan al teléfono, y Uniwind no avisa: 58 son
  de las ocho familias que el plan ya nombraba y 79, de otras seis. La lista
  lleva las catorce, para que la parte común tenga solo lo que el teléfono
  entiende y las recetas se partan una sola vez. El borde del botón principal,
  que en el teléfono sale de 40 píxeles en vez de 4, va en cada lado con su
  clase: la web conserva la suya, y Talento no cambia. Cambian la decisión 3
  del plan y las tareas T10, T12 y T28. Las capturas de Talento, antes y
  después (T9 y T13), se toman juntas, cuando las recetas ya estén separadas:
  las de antes salen del commit 628eac5d. DR, 2026-12-29 (modo cambio).
- Al separar las recetas (T10 a T12): ¿qué pasa con lo que se midió ese día
  y el plan no decía? Cuatro cosas. La lista de lo que solo sirve en la web
  es un dato y crece con lo que se mide: con las recetas del 29-dic-2026
  entraron tres familias más (los colores forzados, lo que mira el ancho de
  su caja o a quien lo contiene, y las clases propias de la hoja de la web),
  y una prueba de `ui-movil` mide que cada clase que usa el teléfono llegue a
  su hoja con su condición. Cada lado importa sus recetas ya armadas, de
  `./web` o de `./toque`, y `.` no trae recetas. El orden de las clases no se
  cuida: dos pruebas de unidad de `ui-web` que lo miraban comprueban ahora lo
  mismo sin exigir su lugar. Y las capturas de Talento de «antes» salen del
  commit anterior a T10 en la rama de las tareas, no del 628eac5d: desde ese
  día `main` sumó recetas, y las dos tomas tienen que traer las mismas
  pantallas. Cambia la decisión 3 del plan. DR, 2026-12-29 (modo cambio).
- Al traer las letras (T7): ¿en qué pesos? En tres: 400, 500 y 700. El plan
  pedía 400 y 500, y los tokens sumaron el 700 el 17-dic-2026, para la cifra
  grande y el rótulo, así que la app lleva los tres. Cambian la decisión 8
  del plan y el texto de T7, que ya estaba hecha así. DR, 2026-12-29 (modo
  cambio).
- Al priorizar Talento: ¿se espera a las 41 tareas para unir? No. El ERP y su
  app quedan en pausa, y la app que se construye ahora es la de Talento. Se
  une primero lo que ella usa: el tema, el título, el párrafo, el botón y el
  campo de texto. El menú, los cuatro estados, la tabla, la muestra y el
  catálogo dentro del teléfono esperan a que el ERP se retome. Lo que hace
  esta función y su «Terminado cuando» no cambian: se cumplen en dos entregas.
  Cambian las decisiones 1, 4, 10, 11 y 15 del plan; las tareas T30 a T34, T37,
  T38 y T40; y se suma T42. DR, 2026-12-30 (modo cambio).
