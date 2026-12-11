# Medios de cobro y las cuentas del negocio

Autor: DN
Fecha: 2026-12-11
Cumple: RF-CAJ-01, RF-REG-01, RF-REG-02, RNF-CFG-01, RNF-CFG-02, RNF-USA-01
Aprobó: DN, 2026-12-11

## Para qué

Es la primera pieza de la caja: todo lo demás la necesita. Vender pregunta
con qué se cobró (RF-VEN-05), la caja suma lo que cae en ella (RF-CAJ-02 a
RF-CAJ-04), y un gasto o una compra dicen con qué se pagaron (RF-CAJ-08 y
RF-CAJ-10). Sin medios de cobro como datos, cada una de esas piezas tendría
que escribir «efectivo», «Yape» y «Plin» en el programa, y eso es justo lo
que las bases prohíben (RNF-CFG-01).

La referencia de cómo se ve y cómo se usa es la maqueta del Básico sin RUC,
pantalla de Ajustes (`../../../prototipos/basico/PLAN.md`, punto 6). La
maqueta es un ejemplo: mandan los requerimientos.

Suma algo que la maqueta no tenía y que pidió DN el 11-dic-2026: **las
cuentas del negocio**. Un negocio pequeño tiene pocas cuentas, una o dos, y no
quiere dar su número. Al registrarse anota solo su nombre («BCP de Rosa»,
«Interbank»), y cada medio de cobro dice en cuál de ellas cae su dinero. Así
el dueño sabe dónde está su plata sin entregar datos que no quiere dar.

## Quién lo usa

- **El dueño**, que anota sus cuentas al registrarse y, en Ajustes, agrega,
  renombra, apaga, prende y ordena sus medios de cobro y sus cuentas.
- **El encargado y el vendedor**, que ven los medios de cobro y las cuentas,
  pero no los cambian (RF-NEG-05).
- **Las otras piezas del sistema** (vender, la caja, gastos, compras,
  reportes), que leen los medios prendidos, su orden y dónde cae su dinero.

## Lo que hace

Ningún medio de cobro está escrito en el programa. Todos son configurables:
el dueño activa los que quiera, desactiva los que no usa y agrega los
suyos, siempre desde Ajustes. Los de fábrica son solo el punto de partida, un
dato que se puede cambiar como cualquier otro.

1. **El negocio nace con sus medios.** Al abrir el negocio, nace con los
   medios de fábrica de su país, prendidos y en orden. En el Perú: efectivo,
   que cae en la caja; Yape y Plin, que caen en una cuenta del negocio. Los
   medios de fábrica son un dato del país, no del programa: un segundo país
   trae los suyos sin cambiar el código. Una plantilla de rubro puede sumar
   los suyos.
2. **Las cuentas del negocio, solo con su nombre.** Al registrarse, el dueño
   anota las cuentas que tiene, una por línea, solo con un nombre que él
   reconozca. No se pide número de cuenta, banco ni titular. Ejemplo: una
   bodega anota «BCP de Rosa» y «Yape del negocio». Después agrega, renombra
   o desactiva cuentas en Ajustes. Dos cuentas no se llaman igual, sin contar
   mayúsculas, tildes ni espacios.
3. **Dónde cae el dinero de cada medio.** Cada medio cae en la caja o en una
   de las cuentas del negocio. Yape puede caer en «BCP de Rosa» y Plin en
   «Interbank». Lo que cae en una cuenta no suma al efectivo de la caja.
4. **El dueño maneja sus medios en Ajustes**, en el panel de reglas
   (RF-REG-01): agrega uno con su nombre y dónde cae su dinero, lo renombra,
   lo prende o lo apaga, y ordena cómo salen al cobrar. Al cobrar salen solo
   los prendidos, en ese orden.
5. **El efectivo siempre está.** No se apaga, no se elimina, cae siempre en
   la caja y es el único que da vuelto. Lo decide su dato, no su nombre: si el
   dueño lo renombra «Contado», sigue igual.
6. **Nada se pierde ni se reescribe.** Un medio o una cuenta que ya se usó no
   se elimina: se apaga. Cada cobro guarda el nombre del medio y dónde cayó
   su dinero en ese momento, así que renombrar, apagar o cambiar dónde cae
   rige desde ese momento (RNF-CFG-02): las ventas, las cajas y los reportes
   de antes no cambian. Lo ya cobrado se sigue contando y devolviendo por un
   medio que hoy está apagado.
7. **Sin conexión, igual.** Si el dueño apaga Plin mientras otra caja, sin
   red, cobra con Plin, esa venta sube cobrada con Plin, tal cual.
8. **Lo de la ola 6 queda guardado y apagado.** Cada medio guarda si pide
   número de operación y desde qué monto queda por confirmar (RF-VEN-06), pero
   en la ola 1 valen «no» y «nunca», y Ajustes no los muestra.

Ejemplos de tienda, que son los casos de RF-CAJ-01:

- Una tienda nueva tiene efectivo, Yape y Plin prendidos, en ese orden.
- La dueña agrega «Vales», que cae en la caja; se cobran S/ 30 con él y lo
  esperado en la caja sube S/ 30.
- La dueña apaga Plin; Plin deja de salir al cobrar, y las ventas de antes lo
  siguen nombrando.
- La dueña renombra Plin «Plin del negocio»; las ventas de antes siguen
  diciendo «Plin».
- La dueña intenta agregar «yape» teniendo Yape: no se guarda.
- La dueña intenta eliminar Plin, que ya se usó: el sistema le ofrece
  apagarlo.
- La dueña cambia Yape para que caiga en la caja; el cierre de un turno ya
  cerrado no cambia.

Todos los textos tratan de usted y hablan como el dueño de un negocio
(RNF-USA-01).

## Lo que cumple

- **RF-CAJ-01**, entero: los medios como datos (ola 0) y la pantalla del
  dueño, el orden al cobrar y el vuelto (ola 1). La pantalla va porque la
  referencia de DN es la maqueta, que la trae; su código espera a que se abra
  la ola 1, o a que un administrador apruebe adelantarla.
- **RF-REG-01**: los medios y las cuentas viven en el panel de reglas.
- **RF-REG-02**: al registrarse, el dueño anota sus cuentas.
- **RNF-CFG-01**: los medios de fábrica son un dato del país.
- **RNF-CFG-02**: cada cambio rige desde su fecha.
- **RNF-USA-01**: trato de usted, en palabras del dueño.

Cambia dos requerimientos que ya existen, con su nota de cambio del
11-dic-2026:

- **RF-CAJ-01**: el dinero cae en la caja o en una cuenta del negocio con su
  nombre, en vez de «una cuenta o un aplicativo» sin nombre; los medios nacen
  al abrir el negocio.
- **RF-REG-02**: al registrarse, el dueño anota sus cuentas, solo con su
  nombre.

Usa, sin cambiarlos: RF-NEG-05 (quién cambia qué), RF-VEN-05 (cobrar con uno
o varios medios), RF-VEN-06 (por confirmar, ola 6).

## Fuera de alcance

- **Cobrar**: la pantalla de vender y el vuelto al cobrar son de RF-VEN-05.
  Esta función deja listos los medios prendidos, su orden y cuál da vuelto.
- **Abrir y cerrar la caja**, entradas, salidas, gastos y compras
  (RF-CAJ-02 a RF-CAJ-10): son las funciones siguientes de la caja.
- **El número de operación y el cobro por confirmar** (RF-VEN-06): ola 6.
- **Datos bancarios**: número de cuenta, CCI, banco o titular. No se piden.
- **Conciliar** lo cobrado con el estado de cuenta del banco.
- **Saldos por cuenta**: cuánto hay hoy en cada cuenta lo dirán los
  reportes (RF-REP-07), no esta función.

## Terminado cuando

- Cada caso de RF-CAJ-01 y los nuevos de RF-REG-02 tienen su prueba, que
  nombra el código, y pasa.
- Un negocio nuevo del Perú nace con efectivo, Yape y Plin, sin que el
  programa nombre a ninguno.
- El dueño anota sus cuentas al registrarse y las ve en Ajustes.
- El efectivo no se puede apagar, eliminar ni mover de la caja, aunque se
  renombre.
- Un cambio de nombre, de destino o de prendido no cambia nada de lo de antes.
- El encargado y el vendedor ven, pero no cambian.
- `pnpm verificar` y `npm run verificar` pasan.

## Dudas

- [NECESITA ACLARACIÓN: ¿anotar las cuentas al registrarse se puede saltar,
  como las cuatro preguntas de RF-REG-02? Si se salta, ¿en qué cuenta caen
  Yape y Plin de fábrica?]
- [NECESITA ACLARACIÓN: ¿una cuenta lleva solo su nombre, o también si es un
  banco o un aplicativo? RF-CAJ-01 hoy distingue «una cuenta» de «un
  aplicativo».]
- [NECESITA ACLARACIÓN: el negocio que abre Talento para contratar, ¿también
  ve la pregunta de sus cuentas, o solo el que activa vender?]
- [NECESITA ACLARACIÓN: la pantalla de Ajustes es de la ola 1, que no abre
  hasta que cierren las olas 0 y 5. ¿Se construye ya, con aprobación de un
  administrador, o espera?]

## Aclaraciones
