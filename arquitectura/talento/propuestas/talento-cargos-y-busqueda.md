# Talento: cargos, búsqueda que predice y cuenta de la persona

Estado: **propuesta para decisión del fundador**. Fecha: 1-dic-2026.
Completa [talento.md](talento.md). El prototipo lo muestra
([`prototipos/talento/`](../../../prototipos/talento/LEEME.md), paso 20). No es
código del sistema.

## Qué se construyó

1. **Un catálogo de cargos** de unos 390 puestos en 22 áreas (ventas, atención,
   administración, contabilidad, logística, transporte, producción, construcción,
   mantenimiento, gastronomía, hotelería, seguridad, limpieza, tecnología,
   marketing, salud, educación, belleza, legal, agro y minería, otros).
2. **Búsqueda que predice** al escribir, con los 10 más pedidos cuando no hay
   texto. La usa quien busca, quien arma su perfil y el negocio que publica.
3. **Puesto nuevo**: si el cargo no está, el negocio lo suma con lo mismo que se
   pide en cualquier aviso. Queda para ese negocio y entra a la cola de
   sugerencias ([talento.md](talento.md)); si muchos piden lo mismo, el equipo lo
   suma a la lista de todos.
4. **Lugar por provincia y distrito**: elegir la provincia abarca todos sus
   distritos; un distrito se muestra con su provincia («Miraflores, Lima»).
5. **Filtros**: fecha, categoría, lugar de trabajo, experiencia, cercanía,
   salario, horario, contrato y RUC.
6. **Cuenta de la persona**: guardar avisos, compartir, últimas búsquedas,
   cifras de «Mis postulaciones», y «Configuración» (correo, contraseña, país,
   apariencia, contacto, aviso legal, eliminar cuenta).

## Las tres recomendaciones, hechas en el prototipo (1-dic-2026)

1. **Plantilla propia para lo que más se publica.** El prototipo cuenta cuántos
   avisos tiene cada puesto que usa la plantilla general de su área y lo lista
   para el equipo («Mi negocio», nota de prototipo). Escribir esas plantillas
   queda para cuando haya avisos reales: no se adivina cuáles.
2. **«Los más pedidos» salen de los avisos.** Se cuentan los avisos de los
   últimos 90 días (un dato) y entra el puesto con al menos 2. Mientras haya
   pocos, se completa con la lista de arranque de `cargos.js`, que sigue siendo
   una hipótesis.
3. **El catálogo de lugares de todo el país.** `ubigeo.js` trae 25 departamentos,
   196 provincias y 1 874 distritos con su código. La búsqueda predice y
   guarda el código, no el nombre (hay cuatro Miraflores). Límites: la lista es
   la de 2016 (hoy hay unos 1 890 distritos) y salió de una copia abierta, no de
   la página del INEI, que no se pudo leer: hay que reemplazarla por la vigente y
   con su fecha. El perfil, el negocio y el aviso siguen con 16 distritos de
   ejemplo hasta que se guarden con código; la cercanía solo se mide entre esos
   16, porque no hay coordenadas del resto.

## Lo que no es cierto todavía

- **«Todos los cargos de todas las bolsas» no se pudo comprobar.** El sitio de
  las bolsas no se puede leer desde donde se trabaja. La lista sale de las
  categorías y puestos que se repiten, y se completa con el uso. Los diez «más
  pedidos» son una hipótesis: en el sistema real salen de los avisos de Talento.
- **Cada cargo usa la plantilla de su área** (tareas, requisitos, una pregunta).
  Sirve para arrancar; los puestos más frecuentes merecen su plantilla propia,
  y eso se decide con los avisos reales.
- **Contraseña**: Talento no la usa: al abrir se entra solo con Google, como se
  decidió el 1-dic-2026 ([talento.md](talento.md), «Una sola versión»). Por eso no hay «cambiar contraseña», y se dice así en la pantalla.
- **País**: el selector está deshabilitado a propósito. Cambiar de país afecta
  el sueldo mínimo, las prácticas y los trámites; es de largo plazo.
- **Contrato**: el aviso no lo traía. Ahora el negocio puede indicarlo; si no,
  sale del tipo de persona. Qué contrato corresponde a cada caso lo confirma el
  abogado antes de abrir al público.
- **Cercanía**: se mide entre centros de distrito con coordenadas
  aproximadas. En el sistema real, con la dirección del aviso.
- **Eliminar cuenta**: deja la postulación sin ningún dato de la persona, para
  que la empresa conserve su historial (N-18). Qué se conserva y por cuánto
  tiempo lo decide el abogado ([talento-terminos-privacidad-y-libro.md](talento-terminos-privacidad-y-libro.md)).

## Lo que le pido decidir

1. **¿Se confirma el catálogo por áreas con plantilla de área?** Recomendación:
   sí, y medir qué puestos se publican más para darles plantilla propia.
2. **¿Los «más pedidos» pasan a calcularse de los avisos reales** cuando haya?
   Recomendación: sí.
3. **¿Se reemplaza el catálogo de lugares por la lista vigente del INEI?**
   Recomendación: sí, con su fecha, y guardar siempre el código.
