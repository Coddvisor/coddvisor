# Talento: el primer día y la primera semana

Lo decidió la fundadora el 6-dic-2026. Es la opción «El acuerdo de los dos»: lo
que se acordó queda escrito, los dos lo confirman, el negocio marca la llegada
y la persona tiene voz. La Entrega 1 está en `prototipos/talento/` (pasos 31 a
37 de su `LEEME.md`).

## Por qué

Nivel de cada dato: **medido** (encuesta o dato con método), **leído** (fuente
secundaria o de un proveedor), **estimado** (inferencia propia).

- No hay cifra peruana de quién no llega el primer día. Fuera del país se
  midieron 7 % y 22 % en dos años distintos; para planificar se toma 7 % a
  25 %. Nivel: estimado para el Perú. Se mide en el piloto.
- La causa más medida de irse en la primera semana es que el trabajo no era
  como se habló: horario, tareas o sueldo. Nivel: medido (encuesta de un
  proveedor de software de personal).
- Recordar la víspera y la misma mañana, con hora, lugar y a quién buscar,
  baja las ausencias. Nivel: leído para el trabajo, medido en salud.
- Confirmar con un toque sirve sobre todo para reemplazar a tiempo. Nivel:
  leído.
- La prueba dura 3 meses, se paga y va en planilla desde el primer día; el alta
  en T-Registro se hace dentro del primer día. Nivel: leído en fuentes
  oficiales. Los plazos van en `datos.js`, `leyDelTrabajo`, con su norma.

## Lo decidido

1. **Quién ve el primer día.** Solo el negocio que contrató y la persona. La
   cifra «x de n» que ven otros negocios sigue siendo solo de entrevistas
   (`contarPrimerDiaFuera: false`) hasta la revisión legal.
2. **La llegada la decide el negocio.** Marca con un toque: «Sí, llegó»,
   «Llegó más tarde» o «No llegó». No hay código de llegada.
3. **La persona puede marcar «Ya llegué».** Eso le crea al negocio un
   pendiente de un toque: «{persona} marcó que llegó hoy a las {hora}. ¿Lo
   confirma?», con los mismos tres botones. La respuesta del negocio manda.
   - Si el negocio no responde en 48 horas (`horasParaDisputar`), vale lo que
     marcó la persona: llegó. Callar es estar de acuerdo. Esto reemplaza la
     regla de los 30 días cuando la persona marcó.
   - Si el negocio responde «No llegó», quedan las dos versiones. En la cifra
     propia de la persona sale «Usted y {negocio} lo anotaron distinto», y no
     cuenta como falta. Coddvisor no decide quién tiene razón.
   - Si el negocio marca primero, no se le pide nada a la persona. Solo si
     marcó «No llegó» ella puede responder «Yo sí fui» en 48 horas.
   - Si nadie marca nada, a los 30 días vale como llegó.
   - «Llegué y no me recibieron» cuenta del lado del negocio.
4. **Lo que no calza va con nombre.** «Algo no es como hablamos» (horario,
   sueldo, tareas, lugar u hora) llega al negocio con el nombre de la persona,
   para que lo corrija. Ella puede elegir «Sin mi nombre»: entonces solo cuenta
   en el sello del negocio cuando lo dicen 3 personas
   (`minimoPersonasSinNombre`).
5. **Protección tras un aviso.** Si el negocio cierra la prueba hasta 7 días
   después de un aviso con nombre (`diasProteccionTrasAviso`), su espejo dice:
   «Cerró {k} periodos de prueba poco después de que la persona avisara un
   cambio.»
6. **Canal.** Campana y correo sin detalles; nada que contratar. En el
   prototipo, todo va en la campana.

Los recordatorios se cuentan en horas antes del inicio y nunca salen de noche,
así un turno de las 04:00 no recibe un aviso a las 02:00. Avisar con tiempo no
resta; avisar tarde reusa las reglas de la cita de entrevista.

## Entrega 2, pendiente

- Las preguntas de los días 3 y 7 (la del día 1 ya está).
- «Dejó de venir»: primero «Escríbale» y después la guía del trámite.
- El cierre con los motivos propios de la persona y la carta de renuncia con
  exoneración pedida.
- En la planilla: «Dé de alta hoy» y «Pague sus {n} días, vence el {fecha}».
- Los sellos «Sueldo y horario cumplidos» y «Cumple sus citas» salen de los
  hechos.
- El aviso de los 3 meses, solo a la persona.
- Casos sembrados: se va el día 3 por otra oferta; el día 1 responde «Cambió
  el horario» sin su nombre. Pasan a q21 y q22, porque q20 ya es «la persona
  marcó y el negocio no responde».

## Lo legal pendiente

Por confirmar en El Peruano o con un abogado:

1. Si el preaviso de 30 días (DL 728, art. 18) aplica en la prueba. Hasta
   saberlo, solo se ofrece pedir la exoneración.
2. Si mostrar a otros negocios la llegada del primer día pide un
   consentimiento propio (Ley 29733, art. 14; DS 016-2024-JUS), y qué banco de
   datos inscribir. Por eso `contarPrimerDiaFuera` es `false`.
3. El texto exacto del abandono de trabajo (DL 728, art. 25).
4. El plazo de 48 horas de la liquidación cuando la persona se va en la
   primera semana. El pago de la CTS al cese parece estar en el art. 3 del
   DS 001-97-TR (el art. 45 trata del aviso al depositario); vacaciones y
   gratificación truncas tienen sus propias normas. Mientras tanto, el texto
   cita la norma como por confirmar y no promete fecha.
5. Si la inducción del día 1 cuenta como trabajo.
6. Si la llegada confirmada con un toque sirve de respaldo del alta en
   T-Registro.

## Lo que mide el piloto

Cuántos confirman lo acordado y la víspera; cuántos llegan, entre quienes
confirmaron y quienes no; cuánto tarda el negocio en cubrir el puesto; quién
sigue a los 7, 30 y 90 días; y cuántos «Cambió el sueldo» o «Cambió el
horario» hay por negocio.
