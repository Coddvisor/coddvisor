# El tema y los primeros componentes de la app

Autor: DR
Fecha: 2026-12-11
Cumple: EX-17, EX-18, EX-26, EX-29
Aprobó: DR, 2026-12-11

## Para qué

En Coddvisor, un componente tiene un solo diseño. Un botón de la app y uno de
la web son el mismo botón, con los mismos colores, las mismas medidas y el
mismo nombre. Si la app arma sus propios controles, en pocas semanas el
sistema se ve de dos maneras, y la dueña que vende en su celular y revisa en
la computadora siente dos sistemas.

Esta función da a la app su tema y los primeros componentes que necesita
cualquier pantalla de la ola 1. Los construye a la vez para la web y para la
app. Es la segunda función de los cimientos de la app
(`../../propuestas/la-app-del-telefono.md`, piezas 2 y 3).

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
   movimientos salen de la misma fuente que los de la web, en claro y en
   oscuro (EX-17). El modo oscuro sigue al teléfono. Los tres tamaños de las
   esquinas se pueden cambiar con la app abierta. La letra va dentro de la
   app, así que se ve igual sin internet.
2. **Las recetas, de verdad compartidas.** Hoy la descripción común de cada
   componente trae cosas que solo sirven en la web, como lo que pasa al pasar
   el mouse. La parte común queda solo con lo que vale en los dos, y cada lado
   suma lo suyo: la web, el mouse y el teclado; la app, el toque. Talento usa
   esas recetas, y se sigue viendo igual.
3. **Los primeros componentes, a la vez en la web y en la app:**
   - el botón, con 48 por 48 como mínimo en lo principal (EX-18);
   - el campo de texto, con su etiqueta y su error;
   - el Marco, con la barra de abajo que siempre marca dónde está la persona
     (EX-26);
   - los cuatro estados de una pantalla: vacía, cargando, con un error y sin
     internet;
   - la tabla: en el celular es la misma tabla que en la computadora, con la
     primera columna y la del importe fijas (EX-29).
4. **La misma lista en los dos lados.** Todo componente de la app existe en
   la web, con el mismo nombre y las mismas opciones. Si alguien agrega uno en
   un solo lado, una prueba lo dice, con la lista de lo que falta.
5. **Se lee y se toca sin esfuerzo.** Cada componente cumple el contraste de
   WCAG 2.2 AA en claro y en oscuro, responde al tamaño de letra máximo del
   teléfono y respeta «reducir movimiento» (EX-18).

## Lo que cumple

- EX-17: los colores, las letras, los espacios y los movimientos son medidas
  de una sola fuente.
- EX-18: se lee y se toca sin esfuerzo.
- EX-26: el menú siempre marca dónde está la persona, también en el celular.
- EX-29: una lista de registros es una tabla, también en el celular.

## Fuera de alcance

- La tarjeta con una cifra (EX-21) y las píldoras (RF-REP-04). Nacen con
  Inicio y Reportes, en la ola 1, a la vez en la web y en la app.
- El color propio de cada negocio. Es otra pieza, con su propia función.
- Cualquier pantalla de la ola 1.
- Medir la tabla en el aparato de referencia (EX-20): llega cuando se compre.

## Terminado cuando

- Cada medida del tema de la app existe en claro y en oscuro y es igual a la
  de la web. Una prueba lo comprueba.
- Talento pasa todas sus pruebas y se ve igual que antes de separar las
  recetas, con sus capturas comparadas.
- Los cinco componentes existen en la web y en la app, con el mismo nombre y
  las mismas opciones, y la prueba de la misma lista pasa.
- Cada componente se ve en claro y en oscuro a 375 píxeles en el teléfono,
  pasa el contraste AA y funciona con la letra al máximo.
- Una tabla de 200 filas baja sin trabarse en un emulador de Android.
- La pantalla de muestra de `2026-12-11-la-app-arranca` usa estos componentes
  y ninguno propio.

## Dudas

- [NECESITA ACLARACIÓN: ¿Con qué se arma el campo de texto? Lo decide la prueba de los formularios (T4): un componente por tipo de campo para la web y la app.]
- [NECESITA ACLARACIÓN: ¿La tabla rinde en un Android de gama baja? La prueba T6 lo mide en el aparato de referencia, que falta comprar.]
- [NECESITA ACLARACIÓN: ¿Cómo se ven los componentes de la app uno por uno, si la prueba del catálogo visual con la app (T9) falla? Según D4, el catálogo empieza solo con la web.]
- [NECESITA ACLARACIÓN: ¿Un administrador aprueba los cimientos de la app como «Habilitadores de la ola 1» (decisión 1 de la propuesta)?]

## Aclaraciones
