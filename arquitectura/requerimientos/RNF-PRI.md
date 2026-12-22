# RNF-PRI Datos personales

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RNF-PRI-01 Los datos de una persona van aparte

Ola: 0

**La regla.** Ningún dato de una persona se escribe dentro de un registro que no
se edita: se guarda aparte y se referencia, para poder anonimizarlo. Está
propuesto: falta aprobarlo.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Revisión de cada tabla nueva: ningún registro que no se edita guarda un dato
  personal.

## RNF-PRI-02 Quién responde por los datos personales

Ola: 0

**La regla.** Una persona del equipo responde por los datos personales. Quién es
lo dice el documento de requerimientos, no este repositorio. Un incidente se
avisa en 48 horas, con un procedimiento escrito.

**De fábrica.** Nada: no es una regla de la tienda.

**Qué acredita su constancia:**

- El procedimiento para avisar un incidente en 48 horas está escrito y se
  ensayó una vez: cuándo, y qué se corrigió después del ensayo.

## RNF-PRI-03 La lista de quién recibe datos

Ola: 0

**La regla.** Existe una lista de toda empresa que recibe datos de las tiendas,
con su país. Está propuesto: falta aprobarlo.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- La lista está en el repositorio y se revisa con cada dependencia nueva.

## RNF-PRI-04 Los datos viven en São Paulo

Ola: 1

**La regla.** Los datos viven en São Paulo. Se avisa a los clientes y a las
tiendas, y se hace ante la autoridad el trámite por envío de datos fuera del
país.

**De fábrica.** Nada: no es una regla de la tienda.

**Qué acredita su constancia:**

- El aviso a los clientes y a las tiendas está publicado, y el trámite ante la
  autoridad, presentado, antes de que entre la primera tienda.

## RNF-PRI-05 Deudas, adelantos y comisiones son sensibles

Ola: 1

**La regla.** La deuda, el adelanto y la comisión de una persona se tratan como
datos sensibles hasta que el abogado diga otra cosa.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Dado un rol sin permiso, cuando intenta ver la deuda de un cliente, entonces
  no la ve.
- Dado alguien que mira una deuda, un adelanto o una comisión, entonces queda
  registrado quién la miró y cuándo.

## RNF-PRI-06 El inventario de datos personales al día

Ola: 0

**La regla.** Un inventario escrito dice dónde está cada dato de una persona.
De cada columna de la base que guarda un dato personal o sensible: en qué base
está, de quién es, para qué se guarda, cuánto tiempo y qué pasa al olvidarla.
De cada lugar fuera de la base (una copia, un registro, un servicio que lo
recibe): para qué, cuánto tiempo, en qué país, qué empresa lo recibe y si está
encendido. La verificación falla en el mismo cambio si el inventario dice de
menos o de más en lo que la máquina puede ver: una columna marcada como dato
personal o sensible que no nombra, o una que nombra y ya no existe o ya no
está marcada; una columna cuyo nombre sugiere un dato de una persona y no dice
si lo es; un flujo con conexión a una base real o el registro del servidor
que no nombra como lugar; y una empresa de un lugar que no está en la lista de
quién recibe datos (RNF-PRI-03), o una de la lista sin lugar. Lo que la
máquina no ve (una columna sin marca con un nombre que no sugiere nada, un
servicio que recibe datos sin flujo ni dependencia, como una integración que
se enciende en un panel) lo pregunta la lista de revisión de cada cambio
(`../bases/06-antes-de-unir.md`). Los países que dice son los que se avisan
por RNF-PRI-04. Lo aprobó FA, administrador del repositorio, el 22-dic-2026,
con el plan de R21; entra a la ola 0, que está abierta, y eso recalcula su
estimación. (Requerimiento nuevo del 21-dic-2026, con R21, la
apertura de Talento: RNF-PRI-04 se acredita con constancia, y la prueba del
inventario no tenía un requerimiento que nombrar.)

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Dado una columna nueva marcada como dato personal que el inventario no
  nombra, cuando corre la verificación, entonces falla y dice la columna y la
  base.
- Dado un inventario que nombra una columna que ya no existe o que ya no está
  marcada en esa base, entonces la verificación falla: el inventario no dice de
  más.
- Dado una columna que existe en las dos bases, entonces el inventario la
  nombra con las dos; a una que vive solo en la base de Talento no se la pide en
  la del sistema de gestión, ni al revés.
- Dado un lugar fuera de la base al que le falta para qué, cuánto tiempo, país,
  empresa o si está encendido, entonces la verificación falla; también si su
  plazo cita una regla de la política que no existe.
- Dado la región donde vive la base, entonces es la misma que dice el
  inventario, São Paulo; si una cambia sin la otra, la verificación falla.
- Dado un flujo de GitHub que se conecta a una base real y que el inventario no
  nombra como lugar, entonces la verificación falla; también si no nombra el
  registro del servidor.
- Dado una empresa de un lugar que no está en la lista de quién recibe datos,
  o una empresa de la lista que no tiene lugar, entonces la verificación
  falla; también si un lugar encendido nombra una empresa que la lista no
  tiene.
- Dado una columna nueva cuyo nombre sugiere un dato de una persona (un
  celular, un correo, una dirección) y que no dice si es personal, cuando corre
  la verificación, entonces la señala.
