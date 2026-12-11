# Básico sin RUC: cómo se sincronizan las dos sesiones

Complementa `PLAN.md` (el reparto, el contrato, el calendario). Aquí se dice
cómo se avisan y se aprueban las decisiones la persona A (la venta: Punto de
venta, Historial y Reportes) y la persona B (el dinero y lo que vende: Caja con
Ajustes, Gastos y compras, y Productos), cada una con su sesión de Claude Code.

**Propuesta de la persona B, 10-dic-2026.** Rige cuando la persona A la aprueba.

## Qué se manda a la otra sesión antes de hacerlo

Se pide **aprobación** (no se une nada hasta que la otra diga que sí o corrija)
cuando el cambio toca algo que la otra persona usa:

- Los archivos comunes: `index.html`, `estilo.css`, `nucleo.js`, `datos.js`,
  `pruebas/correr.mjs`, `pruebas/ayudas.js`, `pruebas/recorridos.prueba.js`.
- Una colección: un campo nuevo, uno que cambia de nombre, de tipo o de
  significado, un valor nuevo de `situacion` o de `tipo`.
- Una regla del negocio (`reglas`), un medio de cobro, una categoría o
  cualquier dato de `datos.js` que lea el otro módulo.
- Una ruta (`#...`) que el otro enlaza, o el menú.
- Un texto o un término que sale en las pantallas de los dos (EX-22).
- Un requerimiento de `arquitectura/requerimientos/` o una base.
- Mover trabajo de una persona a la otra (por ejemplo, «Lo más vendido»).

Solo se **avisa** (no espera respuesta) lo que queda dentro del propio módulo:
cómo se ve su pantalla, sus textos propios, sus pruebas, una «Propuesta»
local. El aviso sirve para que la otra persona no se sorprenda en la revisión.

En duda, se pide aprobación.

## Cómo se manda

Las sesiones no se escriben solas: la pared del repositorio
(`.claude/hooks/pared-reglas.mjs`) cierra `send_message`. Cada sesión deja
el mensaje listo en su respuesta y la persona lo copia y lo pega en la otra
sesión. La respuesta vuelve por el mismo camino.

Cada mensaje entre sesiones lleva un código y este formato:

```text
[B-03] APROBACIÓN | AVISO | RESPUESTA a A-02
Qué: una línea.
Por qué: una o dos líneas, por mérito.
Toca: archivos, colecciones, rutas o requerimientos.
Propuesta: lo que se haría. Alternativa, si la hay.
Necesito respuesta: antes de qué paso.
```

- A numera `A-01`, `A-02`...; B numera `B-01`, `B-02`...
- La respuesta es `SÍ`, `NO, porque...` o `SÍ, CON CAMBIO: ...`.
- Mientras espera, la sesión sigue con otra parte de su trabajo; no hace el
  cambio pedido por su cuenta.
- Si las dos sesiones no se ponen de acuerdo, o la decisión es de producto
  (qué ve el dueño, qué trae el plan), se le pregunta a la persona, no se
  decide entre sesiones.

## Dónde queda escrito

Cada decisión aprobada se anota en la tabla de abajo, en la misma solicitud que
la aplica. Lo que quedó como «Propuesta» en una pantalla va además en «Lo que
queda por decidir» de `PLAN.md`.

| Código | Fecha | Qué se decidió | Pidió | Aprobó | Solicitud |
|---|---|---|---|---|---|

### Esperan la aprobación de la persona A (Paso 0, armado por B)

La persona B armó el Paso 0 (10-dic-2026) para no detener el trabajo. Esto
cambia o agrega al contrato de `PLAN.md` y espera el SÍ de la persona A:

- **B-04.** `turnos` suma `explicacion`: qué pasó cuando la diferencia del
  cierre pasa la tolerancia (RF-CAJ-04).
- **B-05.** `gastos` suma `anulado` (`fecha`, `motivo`), como `ventas`.
- **B-06.** `reglas` suma `tolerancia-caja` (de fábrica, S/ 0.50; RF-CAJ-04).
  Ajustes solo la muestra; no se cambia todavía.
- **B-07.** `nucleo.js` suma `C.movimientosDelTurno(id)`, `C.medio(id)`,
  `C.inicioDelDia(ms)`, `C.repintar()` y `C.propuesta(texto)`. `C.lista` deja
  fuera lo eliminado, salvo con `{ todas: true }`.
- **B-08.** `datos.js` suma `D.menu`, `D.reglasDeFabrica`,
  `D.categoriasProducto`, `D.categoriasGasto` y `D.motivosCaja`. Los ids de los
  datos de ejemplo son `pro-1`, `ven-1`, `tur-1`, `mov-1`, `gas-1`, `reg-1`.
- **B-09.** `empaquetar.mjs` arma la maqueta en un solo HTML, para publicarla
  y verla sin servidor.
- **B-10.** El relleno de `pdv.js` hace una venta de ejemplo en efectivo o por
  Yape, para probar la caja. La persona A lo reemplaza.
- **B-11 (decisión de la persona, 11-dic-2026).** El sistema habla más
  amigable. «Reportes» se llama **«Informes»** en el menú, el título y los
  textos (la ruta `#reportes` y los nombres internos no cambian). La persona A
  usa «Informes» en su pantalla. Otros cambios que tocan lo común: «fondo» se
  dice «sencillo»; las entradas y salidas son «Poner dinero» y «Sacar dinero»;
  un producto se pone «En pausa» o se quita «de la lista»; los motivos de
  salida de fábrica son «Para la casa», «Movilidad», «Lo llevé al banco» y
  «Otro».
- **B-12 (pedido de la persona, 11-dic-2026; toca la maqueta madre,
  `prototipos/erp/`).** La maqueta madre pasa a ser el referente completo para
  todos los tipos de negocio:
  - **Planes:** los cuatro de la brújula (sección 13.2): Básico, Emprende,
    Negocio y Empresa. Todos traen todas las funciones y solo cambian los
    topes: cajas, sedes, integrantes, comprobantes, preguntas a la IA y
    WhatsApp del sistema. Antes, Básico, Pro, Premium y Personalizado
    escondían pantallas.
  - **Vistas del menú:** tres, como dato del negocio. «Sencilla» trae las
    pantallas del Básico sin RUC: Vender, Ventas hechas, Caja, Gastos,
    Compras, Productos y Reportes. «Agrupada» trae lo de todos los días en
    seis grupos. «Completa» es el menú de siempre.
  - **La vista que sale de fábrica:** sin RUC, sencilla; Nuevo RUS, RER y
    RMT, agrupada; Régimen General, completa. Quien administra la cambia en
    Ajustes, «Módulos», y al pie del menú está «Ver todas las opciones».
  - **Lo que se cambió en las pruebas:** las pruebas `plan` y `gate`
    cambiaron donde probaban lo quitado (extras, plan a la medida, pantallas
    escondidas por el plan), y suman cuatro escenas de los topes y las
    vistas.
  - **Para la persona A:** la vista sencilla del menú de la maqueta madre
    usa las mismas siete pantallas del Básico sin RUC. Si el Punto de venta,
    el Historial o los Informes cambian de nombre o de lugar, hay que
    avisarlo para que las dos maquetas sigan iguales.

## Ramas

Cada sesión trabaja en la rama que le asigna su entorno (la de la persona B
puede no llamarse `claude/basico-dinero`): cada una dice su rama en su primer
mensaje. Las solicitudes siguen siendo una por módulo y las revisa la otra
persona.
