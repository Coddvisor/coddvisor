# RNF-SEG Seguridad

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RNF-SEG-01 Un negocio nunca ve datos de otro

Ola: 0

**La regla.** Un negocio nunca ve datos de otro: ni en la base, ni en lo que
baja a la app, ni en la web.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Prueba con dos negocios en un proyecto real de prueba, por el mismo camino que
  producción (servidor y sincronización): ninguno ve una fila del otro.

## RNF-SEG-02 Ninguna llave en el repositorio

Ola: 0

**La regla.** Ninguna llave ni contraseña vive en el repositorio, que es
público.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Revisión automática de secretos en cada cambio: frena el que trae una llave o
  una contraseña.

## RNF-SEG-03 Contraseña de respaldo segura y código al correo

Ola: 0

**La regla.** La contraseña de respaldo se compara contra listas de contraseñas
robadas, y el dueño confirma con un código que llega a su correo.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Dado una contraseña que aparece en una lista de contraseñas robadas, entonces
  se rechaza.
- Dado un código vencido, entonces no abre la sesión.

## RNF-SEG-04 Recuperar la base al minuto

Ola: 0

**La regla.** Desde la primera tienda real, la base se puede recuperar al
minuto, con la restauración ensayada.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Ensayo de restauración antes de que entre la primera tienda, y después cada
  mes.

## RNF-SEG-05 Ningún asistente de IA cambia la base real

Ola: 0

**La regla.** Un asistente de inteligencia artificial no puede ejecutar cambios
en la base de datos real. Falta poner el bloqueo.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- El conector de inteligencia artificial de la base queda en solo lectura antes
  de la primera migración a la base real.

## RNF-SEG-06 La base del sistema no es la del sitio

Ola: 0

**La regla.** La base de datos del sistema es distinta de la del sitio web, y la
contrata un administrador del repositorio.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Revisión de la configuración: el sistema y el sitio apuntan a proyectos
  distintos.

## RNF-SEG-07 Probar que quien publica maneja el negocio, sin pedir su clave

Ola: 5

**La regla.** El RUC activo y habido (RF-TAL-04) prueba que los datos cuadran,
no que quien publica en Talento maneje el negocio: el RUC y sus representantes
son públicos. Cuando Talento pida esa prueba, será un documento que firma el
Estado y que el propio negocio baja con su clave; en el Perú, la Ficha RUC de
SUNAT. La firma se revisa en el servidor, contra los certificados que el país
reconoce, y el documento tiene que ser del RUC del negocio y reciente. El
documento no se guarda: se anota el resultado, cuándo y quién lo subió.
Coddvisor nunca pide la clave del negocio (en el Perú, la Clave SOL), una foto
del DNI ni una selfie. Hoy ninguna prueba es obligatoria, y una prueba no
cambia el orden de la lista ni los cupos. (Cambio del 11-dic-2026: antes era el
requerimiento funcional RF-TAL-26, que la hacía obligatoria con un mes de plazo
y pausaba los avisos; se descartó hasta ver una Ficha real, y su ronda, R14,
queda en pausa.)

**De fábrica.** Nada: no es una regla de la tienda. Cuál es la prueba de cada
país y los certificados con que firma son datos del país, que siembra su
paquete.

**Casos que cubre su prueba:**

- Dado un documento con la firma del Estado, del RUC del negocio y reciente,
  cuando se sube, entonces se anota el resultado, cuándo y quién lo subió, y el
  documento no queda guardado.
- Dado un documento alterado en un byte, de otro RUC, firmado con un
  certificado vencido o más viejo que lo que permite la política, cuando se
  sube, entonces no vale y no cambia nada.
- Dado un archivo que no es un PDF firmado, o uno más grande que el tope,
  cuando se sube, entonces se rechaza sin leerlo.
- Dado cualquier pantalla o mensaje de Talento, entonces ninguno pide la clave
  del negocio, una foto del DNI ni una selfie.
