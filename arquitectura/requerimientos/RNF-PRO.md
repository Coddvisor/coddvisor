# RNF-PRO Forma de trabajo

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RNF-PRO-01 Nada se une sin la verificación

Ola: 0

**La regla.** Ningún cambio se une sin pasar la verificación automática del
repositorio. La revisión automática es obligatoria para unir.

**De fábrica.** Nada: no es una regla de la tienda.

**Qué acredita su constancia:**

- La protección de la rama principal exige la verificación automática para
  unir un cambio.

## RNF-PRO-02 Las pruebas de la base, en dos lugares

Ola: 0

**La regla.** Las pruebas de la base corren en dos lugares: una rápida en cada
cambio y el motor real antes de unir. Falta sumar el motor real.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- La revisión automática incluye el motor real de la base.

## RNF-PRO-03 Una aprobación basta

Ola: 0

**La regla.** Cualquier administrador del repositorio aprueba un cambio, incluso
quien lo escribió.

**De fábrica.** Nada: no es una regla de la tienda.

**Qué acredita su constancia:**

- La protección de la rama principal pide la aprobación de un administrador y
  la verificación obligatoria antes de unir un cambio.

## RNF-PRO-04 Cada zona tiene responsable y revisor

Ola: 0

**La regla.** Cada zona del sistema tiene una persona responsable y otra que
revisa. Quién es quién no se escribe en este repositorio público: está en el
documento de requerimientos. Era provisional hasta el 4-dic-2026, y hay que
renovarlo o cambiarlo.

**De fábrica.** Nada: no es una regla de la tienda.

**Qué acredita su constancia:**

- El documento de requerimientos nombra a la persona responsable y a la que
  revisa cada zona, con el día en que se renovó. La constancia dice dónde
  está, sin escribir los nombres aquí.

## RNF-PRO-05 Las migraciones solo agregan

Ola: 0

**La regla.** Los cambios de la base (migraciones) solo agregan, no se editan
después de aceptados y van sellados. Nadie ejecuta instrucciones a mano en una
base real.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Revisión automática de migraciones: frena la que edita una ya aceptada o no va
  sellada.

## RNF-PRO-07 Lo publicado no cambia

Ola: 0

**La regla.** Lo publicado no cambia. Un contrato hacia afuera lleva versión y
se publica en un cambio aparte, con fecha y motivo, que aprueba cualquier
administrador del repositorio. Después solo se agregan versiones.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Revisión automática de contratos publicados: frena el cambio que edita una
  versión ya publicada.

## RNF-PRO-08 Cuándo está terminado un requerimiento

Ola: 0

**La regla.** Un requerimiento está terminado cuando sus casos pasan como
pruebas automáticas, la verificación pasa y se probó en el aparato de
referencia.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Lista de comprobación en cada solicitud de revisión, y el informe por ola de
  `pnpm verificar` (LEEME de esta carpeta).

## RNF-PRO-09 Control de cambios después de cerrar el alcance

Ola: 0

**La regla.** Después de cerrar el alcance, algo nuevo entra solo si sale algo
del mismo tamaño, y queda escrito. Está propuesto: falta aprobarlo.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Cada cambio de alcance se anota con su fecha.
