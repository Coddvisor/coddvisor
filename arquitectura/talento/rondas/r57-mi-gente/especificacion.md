# R57 Mi gente

Autor: FA
Fecha: 2026-12-30
Cumple: RF-TAL-64, RF-TAL-08, RF-TAL-09, RF-TAL-10, RF-TAL-13, RF-TAL-15, RF-TAL-16, RF-TAL-17, RF-TAL-18, RF-TAL-20, RF-TAL-21, RF-TAL-58, EX-04, EX-10, EX-14, EX-15, EX-19, EX-22
Aprobó: FA, 2026-12-30

## Para qué

Rosa busca panadero cada diciembre. El año pasado le gustó Jorge, pero ya
había cubierto el puesto y le respondió «Para la próxima». Hoy esa respuesta no
sirve de nada: cuando Rosa publica otra vez, Jorge no se entera y ella no
recuerda su nombre.

«Mi gente» es la lista de las personas que Rosa quiere volver a llamar, cada una
con su permiso. «Llamar a mi gente» las invita a un aviso que Rosa ya publicó.

FA comparó lo publicado con la maqueta `prototipos/talento/` y pidió hacer las
funciones que faltan. R51 dejó estas dos fuera del Inicio porque nada guardaba
esa lista. La maqueta del rediseño, `prototipos/talento-rediseno/`, la dibuja
además como página, con su fila en el menú: se hacen las dos cosas.

Las preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 3, la confianza: «para la próxima» deja de ser una frase amable |
| 2. Cuánto gana | No aplica: Talento no lleva cuentas |
| 3. Costo en Básico | Casi nada: una fila por persona guardada y una por invitación |
| 4. Sin que nadie explique | Sí: un botón para guardar, una lista y un botón para llamar |
| 5. Qué enseña | Que volver a llamar a quien ya conoce es más rápido que empezar de cero |
| 6. Anotar más o menos | Menos: ya no apunta nombres en un cuaderno |
| 7. Qué mide | Nada nuevo |
| 8. Qué ve otro negocio | Nada. Cada integrante ve la lista de los locales donde revisa postulantes |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno: los plazos y el máximo son datos con fecha |
| 11. Bonito y rápido | Componentes del catálogo. La página baja aparte: quien busca trabajo no la descarga |
| 12. Asusta o promete | No promete un puesto: dice que le pueden invitar |
| 13. Trae o retiene | Retiene a los dos: el negocio vuelve a publicar y la persona vuelve a postular |

## Quién lo usa

- **Quien revisa postulantes en un local:** la dueña en todos, el encargado en
  el suyo. Guarda, llama y quita.
- **Quien busca trabajo:** da o niega su permiso, responde, renueva y sale.

## Lo que hace

### Guardar, con permiso

1. **«Guardar en Mi gente»** sale en la ficha de quien Rosa respondió «Para la
   próxima» y, cuando R54 permita marcarlo, de quien contrató. Al tocarlo, no
   se guarda a nadie: se le pregunta a la persona.
2. **La persona lo ve arriba en Mis postulaciones:** «Panadería Trigo Dorado
   (Los Olivos) quiere tenerle en su lista para Panadero.» Lee qué se guarda (su nombre y el
   puesto), para qué (invitarla a postular), hasta cuándo (12 meses), que su
   celular no se muestra y que puede salir cuando quiera. Responde «Sí,
   guárdenme» o «No, gracias». Nada viene marcado.
3. **Mientras no responde,** Rosa lee «Le preguntamos. Espera su respuesta».
   A los 30 días sin respuesta, la pregunta se cierra sola.
4. **Se pregunta una vez por postulación.** Un «no» no se vuelve a preguntar,
   salvo que la persona postule a otro aviso de ese negocio.

### La lista

5. **«Mi gente» es una página del negocio, con su fila en el menú.** Cada fila
   dice el nombre, el puesto, de dónde viene («Le respondió para la próxima» o,
   con R54, «Trabajó con usted»), hasta cuándo está y, si la invitó, qué
   respondió. **En el Inicio, «Su gente»** muestra las cinco más recientes,
   debajo de «Por resolver», y lleva a la página.
6. **El orden es de la más reciente a la más antigua.** Nada la ordena por
   mérito ni sugiere a quién llamar.
7. **Rosa puede quitar a alguien.** Antes de confirmar lee que no se deshace: no
   se le vuelve a preguntar por esa postulación.
8. **Sin nadie en la lista,** dice cómo se llena.
9. **Tiene un máximo por local,** de fábrica 30, contando a quienes todavía no
   responden. No es un archivo de personas.

### Llamar

10. **«Llamar a mi gente»** está en la página y es un acceso del Inicio, con
    cuántas personas hay. Sale solo si hay al menos una.
11. **Rosa elige un aviso abierto** de ese local y ve los nombres, todos
    marcados. Desmarca a quien no quiera y toca «Invitar». No sale quien ya
    postuló a ese aviso, quien ya fue invitada a él ni quien ya es de su equipo.
    Si no queda nadie, dice que a este aviso ya no puede invitar a nadie de su
    lista y que uno nuevo sí sirve. Pasa al publicar otra vez el mismo aviso del
    año anterior: quien postuló a él no puede postular de nuevo.
12. **Sin un aviso abierto,** lo dice y ofrece publicar uno.
13. **La persona ve la invitación** arriba en Mis postulaciones: el negocio, el
    puesto, el pago y el distrito. Toca «Ver el aviso» y postula como siempre,
    con sus datos al día, o responde «Esta vez no». Se le dice que el negocio
    lee su respuesta y que no le cuenta en contra.
14. **Postular por invitación no gasta su cupo.**
15. **Rosa lee** «Todavía no responde», «Ya postuló» o «Esta vez no puede».
    Cuando el aviso termina, la invitación también.

### Salir

16. **Quien está en la lista la ve** en Mis postulaciones, en «Negocios que le
    guardan», con su fecha y «Salir de la lista». En los últimos 30 días también
    «Seguir 12 meses más». Si no lo toca, sale sola en la fecha.
17. **Sale de la lista en el acto** quien toca «Salir», retira la postulación
    por la que la guardaron, bloquea al negocio o pide que la olviden. También si
    el equipo de Coddvisor retira el aviso al que postuló. Mi gente nunca dice por
    qué ya no está. (Quien se retira o bloquea deja de verse además en
    Postulantes, como hoy; quien solo sale de la lista, no.)
18. **Al salir o vencer, su nombre se borra** de la lista. Al restaurar una
    copia, quien salió después de ella sigue fuera.

## Lo que cumple

- **RF-TAL-64 (nuevo):** todo lo de arriba.
- **RF-TAL-10 (cambia):** el nombre de quien dio su permiso sale en «Mi gente»,
  tomado de lo que envió, nunca de su perfil de hoy.
- **RF-TAL-15 (cambia):** la postulación por invitación no ocupa cupo.
- **RF-TAL-16 y RF-TAL-20 (cambian):** olvidar y vencer también vacían esta
  lista, y restaurar una copia no devuelve a quien salió.
- **RF-TAL-09 y RF-TAL-58 (cambian):** dónde se ve de cada lado.
- **RF-TAL-08:** se postula igual que siempre, con el consentimiento de siempre.
- **RF-TAL-13, RF-TAL-17, RF-TAL-18 y RF-TAL-21:** bloquear y retirar un aviso
  cortan también esto, cada integrante ve lo de sus locales, y nada automático
  ordena ni elige.
- **EX-04, EX-10, EX-14, EX-15, EX-19 y EX-22:** los errores, una acción
  principal, la lista vacía que enseña, un toque por pendiente, las fechas y un
  solo nombre para la página.

## Fuera de alcance

Lo que la maqueta dibuja y esta ronda no hace:

| En la maqueta | Por qué no |
|---|---|
| Llamar sin publicar un aviso, escribiendo «¿Cuándo?» y un mensaje | El sueldo a la vista, el mínimo de ley y la revisión contra la discriminación viven en el aviso. Decidió FA |
| «Trabajó con usted» | Talento no sabe a quién se contrató. Se enciende con R54 (RF-TAL-61) |
| El corazón: guardar a alguien que no le postuló, con su distrito y sus oficios | Talento no muestra personas a quien no le postularon (RF-TAL-10) |
| La reserva aparte, que invita sola al publicar | Es la misma lista. Quién recibe la invitación lo elige el negocio |
| Un correo cuando la guardan o la invitan | Talento no manda correos: es R37, sin aprobar, y RF-TAL-46 no incluye este. Decidió FA |
| «Escribir» y «Por valorar» en la página | El chat se abre con una postulación (RF-TAL-13). Las valoraciones son de R58 |
| La página «Mi camino» | No existe en Talento. Su parte va en Mis postulaciones |
| Ofrecer el puesto a su gente cuando alguien no llega el primer día | El primer día no está construido |

Tampoco se guarda a quien quedó sin respuesta al cerrarse el aviso: lo cerrado ya
no se responde. Rosa toca «Para la próxima» antes de cerrar.

La campana es de R56, que puede sumar estas dos novedades. Compartir la lista
entre locales queda para después.

## Terminado cuando

Rosa responde «Para la próxima» a Jorge y toca «Guardar en Mi gente». Jorge
entra a Talento, lee qué se guarda y toca «Sí, guárdenme». Rosa abre «Mi gente» y
ve a Jorge, hasta el 30/12/2027; también en su Inicio. Publica un aviso de panadero,
toca «Llamar a mi gente» y lo invita. Jorge, con su cupo lleno, ve el sueldo y
postula. Rosa lee «Ya postuló». Después Jorge toca «Salir de la lista»: Rosa deja
de verlo en «Mi gente», y su nombre ya no está guardado ahí. El encargado del
otro local nunca lo vio. Todo se ve como la maqueta a 375 px y en computadora,
en claro y en oscuro.

Antes de abrir al público, el abogado revisa el texto del permiso y los plazos.

## Dudas

Ninguna que frene el plan. El texto definitivo del permiso lo da el abogado
antes de abrir; hasta entonces va uno provisional, con su versión.

## Aclaraciones

- ¿A quién se puede guardar? A quien contrató y a quien respondió «Para la
  próxima». Se descartaron solo a quien contrató, que esperaba a R54, y a
  cualquiera que postuló, que confunde a quien todavía espera respuesta. FA,
  2026-12-30.
- ¿Llamar es invitar a un aviso o escribir un llamado suelto? Invitar a un aviso
  abierto: la persona ve el sueldo y el horario antes de responder. Usa una
  publicación del plan. FA, 2026-12-30.
- ¿Cómo se entera la persona? Dentro de Talento. Quien no entra, no se entera
  hasta que vuelva. FA, 2026-12-30.
- ¿Cuánto dura? 12 meses, y la persona lo renueva: ya estaba decidido en
  `talento-postular-con-criterio-y-sellos.md`, «Mi gente de temporada».
- ¿De quién es la lista? Del local, como dice esa propuesta. El máximo de 30 sale
  de su lista de reserva.
- ¿Y que la invitación no gaste cupo? También está decidido ahí.
- ¿El negocio sabe que dijo que no? No: la fila deja de salir. La ficha dice solo
  qué día se le preguntó.
- ¿Página propia o solo en el Inicio? Las dos. La maqueta del rediseño la dibuja
  como página, el Inicio no puede llevar treinta nombres, y así la lista no espera
  a que R51 termine.
- ¿Y si el negocio es de una persona natural? Dice «Negocio de una persona con
  RUC», como en Mis postulaciones (RF-TAL-09), con el puesto y el distrito.
- ¿Dos integrantes preguntan o invitan a la vez? Queda una sola pregunta y una
  sola invitación.
- ¿Y si la persona sale mientras Rosa la invita? Vale salir: no le llega nada.
