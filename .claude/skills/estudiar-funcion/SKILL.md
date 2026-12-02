---
name: estudiar-funcion
description: Estudiar cómo otro sistema, app o empresa resuelve una función a nivel de ingeniería (funcionar sin internet, sincronizar, numerar, deshacer, buscar, importar, permisos, rendimiento, flujos de pantallas) para escribir su comportamiento y diseñar la versión de Coddvisor, mejorada. Úsela siempre que la persona quiera entender cómo lo hace otro producto, hacer ingeniería inversa, mirar el código de una app más avanzada, inspirarse en algo que vio o «darle un twist», aunque no diga «ingeniería inversa». Ordena las fuentes (código abierto, lo publicado, el producto con la cuenta propia y REA para lo que corre en el navegador o en una app instalada) y cuida lo legal y lo que no debe entrar al repositorio público. Para estética, tipografía, colores o animaciones, use estudiar-estetica.
---

# Estudiar cómo otro sistema resuelve una función

La meta es entender el **mecanismo** de una función ajena, escribir su
**comportamiento** con evidencia y diseñar desde ahí la versión de Coddvisor,
mejor y propia. Nunca se copia el código, los textos, las imágenes ni la marca
de otro: además del riesgo legal, el `CLAUDE.md` del proyecto permite que las
ideas ajenas inspiren, pero no usar lo de otros. Entender y reescribir sí;
pegar no.

## 1. La pregunta concreta

Antes de buscar nada, deje escrito en una línea:

- **Qué función** y en qué producto (por ejemplo, «la caja que sigue vendiendo
  sin internet»).
- **Qué pregunta** se quiere responder («cómo evita repetir un número de
  comprobante entre dos cajas sin red»).
- **Qué decisión de Coddvisor** depende de la respuesta.

Si la persona no lo dijo, pregúntele lo que falte. Una pregunta vaga lleva a
leer miles de líneas sin conclusión.

## 2. Dónde se guarda lo que se encuentre

Todo lo que salga de la investigación vive **fuera del repositorio**, que es
público: `~/Documents/Coddvisor/investigaciones/AAAA-MM-DD-<tema>/` (créela si
no existe). Ahí van las notas, las capturas, los archivos HAR, las exportaciones
de REA y la especificación. Nunca los agregue a git. Un HAR o una exportación
del navegador puede traer cookies y llaves de la sesión: no se comparten ni se
pegan en la conversación.

Las copias de trabajo de la app se borran al archivar la sesión, por eso la
carpeta no va dentro del proyecto.

## 3. Las fuentes, en este orden

Empiece por lo más barato y lo más seguro. Pase a la siguiente fuente solo si
la anterior no respondió la pregunta.

1. **Código abierto que resuelve lo mismo.** Se lee entero y con permiso,
   incluido el servidor, que REA no puede ver. Busque proyectos maduros del
   mismo problema (ERP, puntos de venta, motores de sincronización, editores).
   Revise la licencia: con GPL, AGPL o LGPL se puede leer para entender, pero
   pegar ese código en Coddvisor trae obligaciones. Entender sí, copiar no.
2. **Lo que la empresa publica:** su blog de ingeniería, charlas, la
   documentación de su API, su centro de ayuda, sus notas de versión y sus
   patentes. Suele explicar el porqué, que el código no dice.
3. **El producto, usado con la cuenta propia y mirado desde fuera:** qué pide,
   qué responde, en qué estados queda y cómo falla (sin red, con datos
   repetidos, con dos dispositivos). El navegador de la sesión y sus
   herramientas de red bastan para esto.
4. **REA, para lo que corre del lado de la persona:** el JavaScript de una
   página o de una app de escritorio, una app Android, una base local, el
   tráfico grabado. Lea `references/rea.md` antes de usarlo: dice qué
   herramienta va con cada caso, cómo abrir el navegador para REA y qué
   pregunta la pared.

## 4. Permiso, antes de las fuentes 3 y 4

Antes de observar o desarmar el producto de otro:

- Revise sus **términos de uso**. Si prohíben la ingeniería inversa, quédese
  con las fuentes 1 y 2 y dígaselo a la persona. Si hay duda legal, lo decide
  un abogado, no la sesión.
- Trabaje solo con la cuenta y los datos propios. No se saltan inicios de
  sesión, protecciones, licencias ni muros de pago, no se descargan datos
  masivos y no se tocan datos de otras personas. El aviso de REA dice lo mismo:
  es para software propio o con autorización.
- Lo que corre en el servidor del otro **no se ve**. Se puede deducir de lo que
  entra y sale, pero se marca como deducción, nunca como hecho.

## 5. La especificación de comportamiento

Escriba lo aprendido con la plantilla `assets/especificacion.md`, en la carpeta
de la investigación. Separa tres cosas que no se mezclan:

- **Hechos**, cada uno con su evidencia (archivo y línea, captura, respuesta de
  REA con su identificador).
- **Deducciones**, con el razonamiento.
- **Lo que no se sabe**, dicho en voz alta. REA devuelve sus propios
  «unknowns» y limitaciones: cópielos, no los convierta en hechos.

La especificación describe qué hace la función y cómo se comporta en los casos
difíciles, no el código del otro. Así, quien construya la versión de Coddvisor
parte del comportamiento y no del código ajeno.

## 6. La versión de Coddvisor

Con la especificación en la mano, diseñe la versión propia:

- Lea las bases que toque la función en `arquitectura/bases/`: casi siempre
  `01-principios.md`, `02-base-de-datos.md` (libros que solo se anexan, nada se
  borra), `03-nada-fijo-en-el-codigo.md` y `04-experiencia.md` (200
  milisegundos por toque en un Android de unos US$ 250, la caja sin red).
- Diga qué se toma, qué se cambia y por qué la versión de Coddvisor es mejor
  para una mype peruana: más simple, más rápida en un celular barato, sin red,
  con el impuesto peruano bien resuelto.
- Si después se construye, es un cambio normal del proyecto: su rama, sus
  pruebas y `npm run verificar` en `sistema/`.

## 7. Al nombrar

En la conversación y en la carpeta privada se puede nombrar al otro producto.
En todo lo que entre al repositorio (código, comentarios, documentos, mensajes
de cambio, solicitudes) no se nombra a otra empresa ni a su producto, no se la
compara ni se usan sus cifras: se describe la idea en general. Lo dice el
`CLAUDE.md`.

## 8. Qué se le entrega a la persona

Un resumen corto: la respuesta a la pregunta, la evidencia que la sostiene, lo
que no se pudo saber y la propuesta para Coddvisor, con la ruta de la
especificación. Si una fuente quedó sin revisar por permiso o por falta de
herramienta, dígalo.
