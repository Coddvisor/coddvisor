# RF-CAJ Caja

Cada sol que entra o sale de una caja tiene motivo, responsable y turno.

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-CAJ-01 Medios de cobro y dónde cae el dinero

Ola: 0

**La regla.** La tienda registra los medios de cobro que usa y dónde cae el
dinero de cada uno: la caja, una cuenta o un aplicativo.

**De fábrica.** El documento no dice con qué medios nace la tienda. Un medio
nuevo se agrega como dato desde el panel (RF-REG-01).

**Casos que cubre su prueba:**

- Dado Yape configurado para caer en la cuenta del dueño, cuando se cobra por
  Yape, entonces ese dinero no suma al efectivo de la caja.
- Dado un medio nuevo, por ejemplo otra billetera, entonces se agrega como dato
  desde el panel (RNF-CFG-01).

## RF-CAJ-02 Abrir la caja con su fondo

Ola: 1

**La regla.** Cada caja se abre con su fondo y con un responsable. Nunca hay dos
turnos abiertos en la misma caja.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado la caja 1 de una sede, cuando el cajero la abre con S/ 100, entonces el
  turno queda a su nombre con ese fondo.
- Dado un turno abierto en la caja 1, cuando alguien intenta abrir otro,
  entonces la base de datos lo impide.

## RF-CAJ-03 Entradas y salidas de dinero con motivo

Ola: 1

**La regla.** Toda entrada o salida de efectivo que no sea una venta lleva su
motivo.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado que se pagan S/ 15 de movilidad con dinero de la caja, cuando se
  registra, entonces el sistema exige el motivo y resta los S/ 15 de lo
  esperado.
- Dado una salida sin motivo, entonces no se guarda.

## RF-CAJ-04 Cerrar la caja viendo lo esperado

Ola: 1

**La regla.** La caja se cierra mostrando lo esperado, y la diferencia queda
registrada. Un turno cerrado no se reabre: una corrección cae en el turno
siguiente. Contar sin ver lo esperado evita ajustar la cuenta a lo esperado.

**De fábrica.** La tolerancia de diferencia es S/ 0.50 en efectivo. El cajero
cuenta sin ver lo esperado, y el encargado sí lo ve. El dueño cambia las dos en
el panel de reglas (RF-REG-01); la segunda, por rol.

**Casos que cubre su prueba:**

- Dado S/ 540 esperados y S/ 539.70 contados con tolerancia de S/ 0.50, entonces
  la caja cierra sin pedir explicación y la diferencia queda registrada.
- Dado S/ 520 contados, entonces el sistema pide una explicación y avisa al
  dueño.
- Dado la regla de fábrica, cuando el cajero cuenta, entonces no ve lo esperado;
  el encargado sí lo ve.
- Dado un turno cerrado, entonces nadie puede reabrirlo. Una corrección cae en
  el turno siguiente.

## RF-CAJ-05 Revisar el día con varias cajas

Ola: 1

**La regla.** El día de una sede se ve con todas sus cajas: lo esperado, lo
contado y las diferencias.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado dos cajas en una sede, cuando el encargado revisa el día, entonces ve las
  dos cajas con sus diferencias y el total.
- Dado una caja sin cerrar, entonces el día aparece como incompleto.
