# Comprobante electrónico: cómo emitir, cuánto cuesta y el QR sin red (T1)

Estado al 2-dic-2026. **Fase: investigación.** No se construye nada.
**Decidido el 3-dic-2026:** el camino está en la sección 8.

Responde el tema T1 del índice
(`investigacion-del-stack-indice.md`): PSE u OSE, costo por documento, firma
y código QR sin red. Alimentó la decisión P1.

Cada dato lleva su nivel, como pide el índice: **medido**, **probado**,
**leído**, **extracto**, **estimado** o **sin confirmar**.

## Siglas

- **SUNAT:** Superintendencia Nacional de Aduanas y de Administración Tributaria.
- **R.S.:** resolución de superintendencia.
- **SEE:** Sistema de Emisión Electrónica de SUNAT. Tiene varias formas.
- **SEE-Del contribuyente:** el negocio emite desde su propio sistema y envía
  directo a SUNAT (R.S. 097-2012).
- **SEE-OSE:** el negocio emite desde su sistema y envía a un OSE (R.S. 117-2017).
- **OSE:** operador de servicios electrónicos. Revisa cada comprobante en nombre
  de SUNAT y da la constancia.
- **PSE:** proveedor de servicios electrónicos. Hace por el negocio la emisión,
  el envío o ambos (R.S. 199-2015).
- **CDR:** constancia de recepción. La respuesta de SUNAT o del OSE: aceptado o
  rechazado.
- **CDT:** Certificado Digital Tributario. El certificado gratuito de SUNAT para
  firmar comprobantes.
- **SOL:** SUNAT Operaciones en Línea. El usuario y la clave del negocio en SUNAT.
- **XML:** formato de documento con etiquetas. El comprobante electrónico es un XML.
- **UBL 2.1:** el formato de XML que pide SUNAT para facturas y boletas.
- **XMLDSig:** la firma digital dentro de un XML.
- **C14N:** forma canónica de un XML. Una sola manera de escribirlo para que el
  resumen salga siempre igual.
- **SHA-1:** una función de resumen (hash). Convierte un texto en una huella corta.
- **RSA:** el algoritmo de firma con una llave privada y una pública.
- **UTF-8:** la forma estándar de guardar letras con tildes y «ñ» en un archivo.
- **QR:** código de barras bidimensional.
- **IGV:** impuesto general a las ventas.
- **PDF y HTML:** el formato de documento para imprimir y el de las páginas web.
- **RUC:** Registro Único de Contribuyentes.
- **UIT:** unidad impositiva tributaria. En 2026 vale S/ 5,500 (dato de
  `Arquitectura fundacional de Coddvisor/verificacion_peru_tributario.md`).

## 1. Veredicto en corto

1. **El QR sin red sí se puede.** El «valor resumen» del QR no depende de la
   llave. La caja lo calcula sola, sin red, si arma el XML exacto que se va a
   firmar. Medido en 100 de 100 boletas.
2. **Pero solo si Coddvisor arma el XML.** Un PSE que recibe JSON (formato de
   datos en texto) y arma su propio XML cambia el resumen. Con ese PSE, la
   boleta sin red no puede llevar el QR correcto.
3. **Firmar y enviar desde Coddvisor cuesta S/ 0 por documento** en SUNAT. Lo
   que se paga es otra cosa: guardar con cuidado el certificado y el usuario SOL
   de cada negocio, y mantener al día las reglas de SUNAT.
4. **Ser PSE u OSE no es para empezar.** Piden capital de 150 UIT o más,
   ISO 27001 (una norma de seguridad de la información) y, para OSE, carta
   fianza y 99.96 % de disponibilidad.
5. **Queda una pregunta legal:** si la boleta puede entregarse impresa y
   firmarse en el servidor unas horas después, el mismo día. La norma pide las
   condiciones «el día» de la fecha de emisión, no al instante. Lo confirma un
   contador. Si dice que no, la firma va en el teléfono.

## 2. Los caminos que da la norma

| Camino | Quién arma y firma el XML | Quién lo revisa | Costo por documento | Sirve para Coddvisor | Nivel |
|---|---|---|---|---|---|
| SEE-SOL (portal y app de SUNAT) | SUNAT, a mano | SUNAT | S/ 0 | No: no se conecta a otro sistema | extracto |
| SEE-SFS (programa gratuito de SUNAT) | El programa de SUNAT en una PC | SUNAT | S/ 0 | No: corre en una PC, no en la nube | leído (R.S. 114-2019 lo describe) |
| SEE-Del contribuyente | El sistema del negocio (aquí, Coddvisor) con el certificado del negocio | SUNAT | S/ 0 | Sí | leído |
| SEE-OSE | El sistema del negocio | Un OSE contratado | Lo que cobre el OSE | Sí | leído |
| Con un PSE | El PSE, en nombre del negocio | SUNAT o un OSE | Lo que cobre el PSE | Sí, pero ver el punto 4 | leído |

**Cómo entra un negocio al SEE-Del contribuyente** (leído en Orientación
SUNAT): lo indica en SUNAT Operaciones en Línea, carga un certificado digital y
un correo, o elige un PSE. Además: no estar «no habido», no estar suspendido ni
de baja, y estar afecto a renta de tercera si la genera. La página no pide
homologación (una prueba previa con SUNAT).

**Cómo se conecta un sistema** (leído, manual del programador v2.1 de mayo de
2021):
- Servicio web SOAP (un protocolo de mensajes en XML) en `e-factura.sunat.gob.pe`.
- Se entra con el RUC, un **usuario secundario** SOL y su clave. Ese usuario
  necesita el perfil «Envío de documentos electrónicos - Grandes emisores».
- `sendBill` recibe una factura o nota y responde con la CDR al instante.
- `sendSummary` recibe el resumen diario de boletas y responde con un ticket;
  la CDR se pide después con `getStatus`.
- Hay un servicio beta de pruebas. No pide certificado registrado. Usa el
  usuario público de pruebas que trae el manual.

**Plazos de envío** (leído):

| Documento | Plazo | Norma |
|---|---|---|
| Factura y su nota | El día de emisión o hasta 3 días calendario después | R.S. 000003-2023 |
| Boleta enviada una por una | Hasta 5 días calendario; después, solo por resumen | R.S. 114-2019 (no se revisó si cambió después) |
| Resumen diario de boletas | Hasta 7 días calendario | Nota previa de verificación tributaria |
| Cambios desde el 1-ene-2027 | Bajas a 7 días desde la generación; una nota por comprobante | R.S. 000048-2026, aplazada por la 000143-2026 |

## 3. Ser PSE u OSE: lo que exige

**Qué hace un PSE.** La R.S. 199-2015, artículo 3 (leído), dice que el PSE
emite, envía, arma los resúmenes y recibe las CDR **en nombre del negocio**,
«utilizando su propio certificado digital y/o código de usuario y clave SOL».
Quien presta ese servicio sin estar inscrito no puede hacerlo (artículo 1).

**Lo que se lee de ahí** (interpretación, sin confirmar): si Coddvisor firma con
el certificado **del negocio** y envía con el usuario SOL **del negocio**, el
negocio emite desde su propio sistema (SEE-Del contribuyente) y Coddvisor es su
programa, no un PSE. Si Coddvisor firmara con su propio certificado, tendría que
ser PSE. Esto lo confirma un contador o un abogado tributario.

| Requisito | PSE (R.S. 199-2015) | OSE (R.S. 117-2017) | Nivel |
|---|---|---|---|
| Régimen | General de renta | General de renta, persona jurídica | leído |
| Capital o activos netos | 150 UIT o más (S/ 825,000 con la UIT de 2026) | Según su artículo 6 y anexo D | leído; la cifra en soles es estimado |
| Trabajadores | 5 o más en planilla | No revisado | leído |
| ISO 27001 | Exigida desde el 1-ene-2020 | Desde el segundo año, con auditoría anual | leído (R.S. 309-2018 y 117-2017) |
| Garantía | No | Carta fianza | leído |
| Disponibilidad | No fija | 99.96 % al año | leído |
| Prueba previa | Homologación en 25 días | Pruebas en 25 días hábiles | leído |
| Rechazos permitidos | Hasta 10 % de CDR rechazadas por negocio el primer año, luego 5 % | No revisado | leído |

**Veredicto:** ni PSE ni OSE en esta etapa. Ser PSE puede tener sentido con
cientos de negocios, porque ahí el certificado propio simplifica la operación.
Se vuelve a mirar entonces.

**Padrón de OSE** (leído, actualizado al 25-nov-2026): 20 operadores. Lucode no
figura. El padrón de PSE no se pudo abrir: la dirección devolvió una página, no
el PDF.

## 4. El código QR y el valor resumen

**Lo que dice la norma** (leído, anexo B de la R.S. 117-2017, texto de la R.S.
114-2019):
- QR Code 2005, nivel de corrección Q, módulo de 0.190 mm como mínimo, texto en
  UTF-8.
- Va en la parte de abajo, negro, de 6 x 6 cm como máximo, con 1 mm en blanco
  alrededor.
- Lleva, separados por `|`: RUC, tipo, serie, número, IGV, total, fecha, tipo y
  número de documento del cliente, y el **valor resumen**.
- El valor resumen «es el resultado de aplicar el algoritmo matemático
  (denominado función hash) al formato XML» del comprobante.
- El valor resumen puede ir en la representación impresa, fuera del QR.
- Desde el 1-ene-2020 solo se pone el QR (R.S. 309-2018). La R.S. 000048-2026 no
  cambia el anexo B.

**Cómo es la firma** (leído, manual del programador): XMLDSig «enveloped» dentro
de `ext:ExtensionContent`, forma canónica C14N 1.0, firma RSA con SHA-1 y
resumen SHA-1. El resumen se saca del XML **sin la firma**. Por eso no depende
de la llave.

**La prueba** (medido; `bench/comprobante/valor-resumen.mjs`, resultados en
`bench/resultados/valor-resumen.json`):
- La «caja» arma 100 boletas con una plantilla que ya sale en forma canónica y
  saca el SHA-1 del texto. Sin librería de XML.
- El «servidor» firma cada una con xml-crypto 6.4.0 y una llave de prueba.
- **El resumen de la caja fue igual al de la firma en 100 de 100.** Las 100
  firmas se verificaron.
- La caja tarda 0.014 ms por boleta en Node. Firmar con xml-crypto, 1.8 ms.

**Qué rompe el resumen** (medido, aplicando cada cambio antes de firmar):

| Cambio que haría un intermediario | ¿Mismo resumen? |
|---|---|
| Firmar con otra llave | Sí |
| Agregar la declaración XML | Sí |
| Comillas simples en los atributos | Sí |
| Escribir el elemento vacío como `<x/>` | Sí |
| Espacios de nombres en otro orden | Sí |
| Sangría entre elementos | **No** |
| Escribir `18.0` en vez de `18` | **No** |
| Otro prefijo de espacio de nombres | **No** |
| Quitar un campo | **No** |

La forma canónica perdona lo cosmético. Cualquier cambio de contenido, de
espacios o de prefijos cambia el resumen. Un PSE que arma su propio XML desde un
JSON cambia todo eso. Coincide con lo que el primer informe sospechaba.

**El QR medido:** con resumen, 85 caracteres, versión 7, 45 módulos, unos 10.6 mm
de lado como mínimo. Sin resumen, versión 5. Cabe de sobra en un ticket de 58 mm.

**En el teléfono** (leído): expo-crypto 58.0.9 calcula SHA-1 en base64. La
plantilla canónica no necesita librería de XML. Falta medirlo en Hermes, el
motor de JavaScript de la app.

**Lo que esto no prueba** (sin confirmar):
- Que SUNAT acepte esta boleta: la estructura se parece a UBL 2.1, pero no se
  envió al servicio beta.
- Que SUNAT siga pidiendo SHA-1: el manual es de 2021. Si aceptara SHA-256, el
  cálculo es el mismo con otra función.

## 5. ¿Se puede firmar después?

Lo que dice la norma (leído):
- La boleta del SEE-OSE obliga a «colocar la firma digital» (R.S. 117-2017,
  12.3 d ii).
- Las condiciones de emisión «se deben cumplir **el día** señalado como fecha
  de emisión» (R.S. 117-2017, 13.2). La factura se tiene por emitida en esa
  fecha cuando el OSE da la CDR, aunque el envío sea días después.
- La boleta se otorga al entregarla impresa, si el cliente y el negocio lo
  acuerdan (R.S. 097-2012, 15.2, texto de la R.S. 114-2019).
- La firma no lleva hora. El XML firmado más tarde es idéntico al que se habría
  firmado al momento (medido: el resumen no cambia).

Lo que **no** dice: si entregar la boleta impresa antes de firmar el XML, y
firmarlo horas después el mismo día, cumple. Es la pregunta 1 para el contador.

Si la respuesta es no, hay dos salidas:
- **Firmar en el teléfono** con el certificado del negocio guardado en el
  almacén seguro del aparato (Android Keystore o llavero del iPhone). La llave
  queda en cada caja. Es la opción que el primer informe ya nombraba.
- **Sin red, vender con nota de venta** y entregar la boleta cuando vuelva la
  red. Es lo más simple y lo que más molesta en la caja.

## 6. Cuánto cuesta por documento

Supuesto del primer informe: una tienda con 200 ventas al día emite unos 6,000
comprobantes al mes (estimado). En soles al mes. Los precios del proveedor
incluyen IGV; los de blogs no lo dicen.

| Camino | Por tienda | 50 tiendas | 500 tiendas | Nivel |
|---|---|---|---|---|
| PSE como revendedor: S/ 40 por RUC con 500 documentos y cobro por el exceso | S/ 95 | S/ 4,750 | S/ 47,500, más S/ 1,000 una vez | Lo fijo, leído; el exceso viene en una tabla que es imagen, y la cifra sale de la factura de muestra del primer informe (extracto) |
| Plan de un OSE para un solo negocio: S/ 40 con 500 documentos | Más de S/ 40 | Sin confirmar | Sin confirmar | leído; el exceso «se cotiza» |
| OSE solo para validar, como revendedor: «precios por consumo», mínimo S/ 40 por cuenta, no por negocio | Se cotiza | Se cotiza | Se cotiza | leído |
| Otros OSE en blogs y comparadores: S/ 0.05 a 0.30 por documento | S/ 300 a 1,800 | | | extracto |
| SEE-Del contribuyente desde Coddvisor | S/ 0 en SUNAT | S/ 0 | S/ 0 | leído |

Lo que el camino propio sí cuesta (estimado, sin cifra todavía):
- **Certificado.** El CDT es gratis para quien tuvo ingresos de hasta
  S/ 1,260,000 en 2019 (R.S. 038-2020, leído). Dura 3 años. Si esa condición se
  actualizó para 2026, está sin confirmar. Quien no califique compra uno; el
  precio está sin confirmar.
- **Guardar llaves y claves.** El servidor guarda el certificado y el usuario
  secundario SOL de cada negocio. Hace falta cifrado con una llave maestra fuera
  de la base, rotación y registro de cada uso.
- **Mantener las reglas.** SUNAT cambia validaciones (por ejemplo, el código de
  producto desde 2027). Con un OSE, el OSE avisa el rechazo; sin OSE, lo avisa
  SUNAT con la CDR.
- **Caídas de SUNAT.** El resumen diario da 7 días de margen; la factura, 3.

El costo por documento deja de ser la línea que manda: pasa de S/ 47,500 a S/ 0
a 500 tiendas en el camino propio (estimado).

## 7. Opciones y recomendación

**A. Un PSE que arma el XML desde un JSON.**
- Se gana: es lo más rápido de conectar. El PSE carga con las reglas de SUNAT.
- Se paga: unos S/ 95 por tienda al mes (estimado). Sin red, la boleta no puede
  llevar el QR correcto: la caja daría nota de venta y la boleta después. Se
  depende del PSE para todo.

**B. Coddvisor arma y firma con el certificado del negocio y envía directo a
SUNAT (SEE-Del contribuyente).**
- Se gana: S/ 0 por documento. QR correcto sin red (medido). El XML es nuestro:
  se puede cambiar de salida sin rehacer nada.
- Se paga: guardar certificados y claves SOL de cada negocio; seguir las reglas
  de SUNAT; las caídas de SUNAT. Hay que confirmar que no exige ser PSE.

**C. Igual que B, pero se envía a un OSE que solo valida.**
- Se gana: el OSE responde la CDR al momento también para boletas y tiene
  99.96 % de disponibilidad. El XML no cambia, así que el QR sin red sigue
  sirviendo.
- Se paga: un precio por documento que hay que cotizar. Otro proveedor más.

**Recomendación: construir el motor propio (armar y firmar) desde el principio,
con la salida enchufable.** B como salida por omisión, por costo. C como
respaldo para quien prefiera un OSE o si SUNAT falla mucho. B y C comparten
casi todo: armar, firmar, guardar y reintentar; cambia solo a quién se envía. No usar A: rompe la venta sin red, que es lo que
distingue a Coddvisor.

**La falta de certeza no justifica esperar** para la parte técnica: armar el XML
en forma canónica sirve en B, en C y en la firma en el teléfono. Lo que sí espera
al contador es dónde se firma: en el servidor o en el teléfono.

El 3-dic-2026 se decidió un cuarto camino, que toma de A el proveedor y de B el
XML propio. Está en la sección 8.

## 8. Lo que se decidió

El 3-dic-2026 un administrador del repositorio decidió P1. Pidió la forma con
menos temas legales y tributarios para Coddvisor, y que funcione sola. (Antes,
esta sección listaba lo que faltaba decidir: el camino A, B o C, quién paga, la
consulta al contador y el permiso para el servicio beta.)

**El camino: Coddvisor arma, un PSE firma y envía.**
- La caja arma el XML exacto, en forma canónica, y calcula el valor resumen y el
  QR, con internet o sin él (sección 4, medido).
- Un PSE inscrito firma ese XML con su propio certificado, sin cambiarlo, y lo
  envía a SUNAT cuando hay red. Firmar con otra llave no cambia el resumen
  (sección 4, medido): el QR impreso sigue siendo el correcto.
- Todo es automático. La cola envía al volver la red, reintenta y solo avisa si
  SUNAT rechaza un comprobante o si se acerca un plazo: 3 días para la factura y
  7 para el resumen de boletas (sección 2).

**Por qué este camino:**
- Coddvisor no guarda certificados ni claves SOL de los negocios. La firma y el
  trato con SUNAT quedan en el PSE, que está inscrito para eso (R.S. 199-2015,
  leído).
- Coddvisor no firma con un certificado propio ni envía con la clave SOL del
  negocio, así que no tendría que inscribirse como PSE (interpretación de la
  sección 3, sin confirmar).
- La boleta sin internet lleva su QR correcto, que es lo que el camino A no
  permite.
- Se paga lo que cobre el PSE. Con el precio de revendedor de la sección 6, unos
  S/ 95 por tienda al mes (estimado), a negociar. Quién lo paga, dentro del plan
  o aparte, sigue abierto: es P7 en el índice.

**Lo que se le pregunta primero a Lucode:**
1. ¿Está inscrito en el padrón de PSE de SUNAT? No figura en el de OSE (leído);
   el de PSE no se pudo abrir.
2. ¿Su servicio acepta el XML que arma Coddvisor, y lo firma y lo envía sin
   cambiar nada?
3. ¿Qué datos de quien firma tiene que llevar el XML? Si SUNAT los pide, la caja
   los escribe antes de calcular el QR (sin confirmar).
4. ¿Cuánto cobra por RUC y por documento? La investigación del 30-nov menciona
   una cotización el 20-dic.
5. ¿Firma un acuerdo de protección de datos? Maneja datos de los clientes de
   cada tienda.

**Si Lucode no cumple**, porque no está inscrito o porque cambia el archivo,
Coddvisor firma con el certificado de cada negocio y envía directo a SUNAT: el
camino B de la sección 7.

**Si el contador dice que no se puede firmar después** (pregunta 1 de la
sección 9), este camino se vuelve a mirar con las salidas de la sección 5. El
talonario de contingencia queda como respaldo a mano para emergencias: SUNAT lo
permite cuando no se puede emitir por causas ajenas al negocio, y después se
informa en un resumen (`Arquitectura fundacional de Coddvisor/verificacion_peru_tributario.md`,
fila 12a).

**Aprobado antes de construir:**
1. Consultar al contador las preguntas de la sección 9.
2. Enviar las 100 boletas del bench al servicio beta de SUNAT, con datos
   inventados y el usuario de pruebas del manual (prueba 1 de la sección 10).
3. Cotizar con dos OSE el modo «solo validar», como respaldo (prueba 4 de la
   sección 10).

## 9. Preguntas para el contador

Con el camino decidido el 3-dic-2026 (sección 8), la que más pesa es la 1: ahí
el PSE firma cuando vuelve la red. La 2 y el CDT de la 4 pesan solo si se pasa
al camino B.

1. ¿Se puede entregar la boleta impresa con su QR y firmar el XML en el servidor
   unas horas después, el mismo día de emisión? ¿Y al día siguiente?
2. Si el sistema de Coddvisor firma con el certificado del negocio y envía con el
   usuario secundario SOL del negocio, ¿Coddvisor necesita inscribirse como PSE?
3. ¿El valor resumen es obligatorio en la representación impresa, dentro o fuera
   del QR?
4. ¿Siguen vigentes en 2026 las condiciones del CDT gratuito (ingresos de hasta
   S/ 1,260,000)? ¿Un negocio puede usar el SEE-Del contribuyente y el SEE-OSE a
   la vez?

## 10. Próximas pruebas

Las pruebas 1 y 4 las aprobó un administrador del repositorio el 3-dic-2026.

| # | Prueba | Pasa si | Si falla |
|---|---|---|---|
| 1 | Enviar las 100 boletas del bench al servicio beta de SUNAT, en un resumen diario | CDR aceptada para todas | Se corrige la plantilla hasta que pase |
| 2 | La misma plantilla y SHA-1 con expo-crypto en Hermes, en un Android de gama baja | Mismo resumen que en Node, en menos de 5 ms por boleta | Se mueve el cálculo a un módulo nativo |
| 3 | Firmar en el teléfono con un certificado de prueba en el almacén seguro | Firma válida y la llave no se puede exportar | Se descarta firmar en el teléfono |
| 4 | Cotizar con dos OSE el modo «solo validar» por volumen | Precio por documento y tope por cuenta | Se queda B sin respaldo hasta tener precio |

## 11. Fuentes

| Fuente | Fecha | Nivel |
|---|---|---|
| [R.S. 199-2015/SUNAT: registro de PSE](https://www.sunat.gob.pe/legislacion/superin/2015/199-2015.pdf) | 23-jul-2015 | leído |
| [R.S. 117-2017/SUNAT: SEE-OSE](https://www.sunat.gob.pe/legislacion/superin/2017/117-2017.pdf) | 2017 | leído |
| [R.S. 309-2018/SUNAT: QR desde el 1-ene-2020 e ISO 27001](https://www.sunat.gob.pe/legislacion/superin/2018/309-2018.pdf) | 28-dic-2018 | leído |
| [R.S. 114-2019/SUNAT: boleta, resumen y baja](https://www.sunat.gob.pe/legislacion/superin/2019/114-2019.pdf) | 27-may-2019 | leído |
| [Anexo B de la R.S. 114-2019: contenido del QR](https://www.sunat.gob.pe/legislacion/superin/2019/anexoXIII-1-B-114-2019.pdf) | 2019 | leído |
| [R.S. 038-2020/SUNAT: CDT](https://www.sunat.gob.pe/legislacion/superin/2020/038-2020.pdf) | 10-feb-2020 | leído |
| [Términos y condiciones del CDT](https://ww1.sunat.gob.pe/cdt/terminos/terminos.pdf) | sin fecha | leído |
| [R.S. 000003-2023/SUNAT: factura a 3 días](https://www.sunat.gob.pe/legislacion/superin/2023/000003-2023.pdf) | ene-2023 | leído |
| [R.S. 000048-2026/SUNAT](https://www.sunat.gob.pe/legislacion/superin/2026/000048-2026.pdf) | 26-mar-2026 | leído |
| [R.S. 000143-2026/SUNAT](https://www.sunat.gob.pe/legislacion/superin/2026/000143-2026.pdf) | 29-jul-2026 | leído |
| [Manual del programador, SEE-Del contribuyente, v2.1](https://cpe.sunat.gob.pe/sites/default/files/inline-files/manual_programador%20%281%29.pdf) | may-2021 | leído |
| [Orientación SUNAT: condiciones para ser emisor](https://orientacion.sunat.gob.pe/01condiciones-para-ser-emisor-electronico-y-para-emitir-comprobantes-electronicos) | sin fecha | leído |
| [Orientación SUNAT: concepto del SEE-Del contribuyente](https://orientacion.sunat.gob.pe/01concepto-y-caracteristicas-emision-electronica-desde-los-sistemas-del-contribuyentes) | sin fecha | leído |
| [Padrón de OSE](https://www.sunat.gob.pe/padronesnotificaciones/ose/ose-281217.pdf) | act. 25-nov-2026 | leído |
| [SUNAT: aviso del certificado de los servicios web](https://www.sunat.gob.pe/mensajes/noviembre/2026/aviso-ti-041126.html) | 4-nov-2026 | leído |
| [Nubefact: precios](https://www.nubefact.com/precios) y [revendedor](https://www.nubefact.com/reseller) | sin fecha | leído |
| Blogs y comparadores de precios de OSE (salaris.pe, invyperu.com, impulsasoft.com, ozofy.pe) | 2026 | extracto |
| [expo-crypto 58.0.9: tipos](https://unpkg.com/expo-crypto@58.0.9/build/Crypto.types.d.ts) | 2026 | leído |
| `bench/comprobante/valor-resumen.mjs` | 2-dic-2026 | medido |

**Lo que no se pudo abrir:** las páginas HTML de `cpe.sunat.gob.pe` muestran
un control de robots. Sus PDF sí se abren. No se intentó saltar ese control.
