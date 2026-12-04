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
