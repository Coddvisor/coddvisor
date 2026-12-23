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
robadas, y el dueño confirma con un código que llega a su correo cuando entra
desde un equipo nuevo, y otra vez cada 30 días (RF-NEG-02). (Cambio del
12-dic-2026: antes, en cada entrada.)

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
en la base de datos real. El bloqueo está puesto: el conector de Supabase del
repositorio (`.mcp.json`) arranca en solo lectura y atado al proyecto de
Talento, sin las herramientas que escriben, y una prueba lo exige. No cubre el
conector que cada persona conecta a su propia cuenta de Claude, que no vive en
el repositorio. (Cambio del 20-dic-2026, a aprobar por la fundadora: antes decía «Falta poner el bloqueo»;
lo puso R9, T45, el 16-dic-2026.)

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

## RNF-SEG-07 Talento no pide la clave del negocio ni el DNI para probar quién publica

Ola: 5

**La regla.** El RUC activo y habido (RF-TAL-04) prueba que los datos cuadran,
no que quien publica en Talento maneje el negocio: el RUC y sus representantes
son públicos. Talento nunca pide la clave del negocio (en el Perú, la Clave
SOL), una foto del DNI ni una selfie: es justo lo que piden los estafadores.
Si un día Talento pide probar que quien publica maneja el negocio, esa prueba
será un documento que firma el Estado y que el propio negocio baja con su
clave (en el Perú, la Ficha RUC de SUNAT). Su firma se revisará en el
servidor, contra los certificados que el país reconoce, y el documento tendrá
que ser del RUC del negocio y reciente. No se guardará: se anotará el
resultado, cuándo y quién lo subió. Esa prueba no cambiará el orden de la
lista ni los cupos, y llegará con su propio requerimiento de RF-TAL, que dirá
sus casos. Hoy Talento la pide solo a quien pide que le pasen un negocio que
otra persona registró con su RUC (RF-TAL-38), y no la pide para publicar, abrir
un negocio ni la insignia. Ahí no se sube ni se guarda: la envía al correo del
equipo, una persona del equipo la mira y se anota quién la vio, cuándo y el
resultado (en vez de quién la subió). Su firma la mira una persona, y no el
servidor, hasta que una Ficha real pruebe que un programa puede validarla.
(Cambio del 20-dic-2026, R27, a aprobar por la fundadora: antes decía «Hoy
Talento no la pide» y que la firma se revisaría en el servidor.) (Cambio del 11-dic-2026: antes era el
requerimiento funcional RF-TAL-26, que hacía obligatoria la Ficha RUC con un
mes de plazo y pausaba los avisos; se descartó hasta ver una Ficha real, y su
ronda, R14, queda en pausa.) Se le pide también a la dueña principal de un negocio
con RUC que pide quitar una app de códigos que ya vale (RF-NEG-15): el sistema solo
dice si ese RUC es de ella, y no se guarda. (Cambio del 23-dic-2026, aprobado por FA.)

**De fábrica.** Nada: no es una regla de la tienda. Cuando llegue la prueba,
cuál es en cada país y los certificados con que firma serán datos del país,
que siembra su paquete; las horas que puede tener el documento y el tamaño
máximo del archivo irán en la política de empleo, con fecha.

**Casos que cubre su prueba:**

- Dado cualquier texto que lee la persona en Talento, entonces ninguno le pide
  la clave del negocio, una foto del DNI ni una selfie. Lo comprueba una prueba
  sobre el catálogo de textos de Talento.
