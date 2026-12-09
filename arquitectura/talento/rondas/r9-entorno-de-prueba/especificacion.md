# R9 El entorno de prueba de Talento

Autor: FE
Fecha: 2026-12-08
Cumple: RF-TAL-04, RF-TAL-20, RNF-SEG-01, RNF-SEG-05, RNF-PRO-05, RNF-PRI-04
Aprobó: FE, 2026-12-08

## Para qué

Antes de abrir Talento, cinco dueños y cinco personas que buscan trabajo lo
usan solos, en el ensayo de salida
(`../../propuestas/talento-ensayo-de-salida.md`). El ensayo pide un entorno
que se comporte como producción, con otra base y otras llaves. Hoy no existe:
talento.coddvisor.com muestra el prototipo, que guarda todo en el navegador,
y lo que funciona de verdad solo corre en la computadora de quien construye.

Tampoco se puede probar en una computadora lo que más importa antes de abrir:
que dos negocios no se vean por el camino real, que la revisión del RUC y el
vaciado de lo vencido corran solos de noche, y que la copia de la base se
pueda restaurar.

Ejemplo: Rosa, dueña de la Panadería Trigo Dorado, entra con su cuenta de
Google a la dirección de prueba, escribe el RUC de su panadería y publica
«Se busca ayudante de panadería». El entorno coteja ese RUC con el padrón de
SUNAT del día. A la mañana siguiente, sin que nadie haga nada, el entorno
vuelve a revisarlo. Nada de lo que Rosa escribe llega a la base real de
Coddvisor.

La decisión y su porqué: `../../propuestas/talento.md`, «Lo que se decidió el
8 de diciembre de 2026: dónde corre Talento (R9)».

## Quién lo usa

- **Los diez participantes del ensayo**: los dueños que publican y las
  personas que postulan, desde el celular o la computadora.
- **La persona del equipo de Coddvisor en la cola** (RF-TAL-06), que aprueba
  el primer aviso de cada negocio. La nombra un administrador del
  repositorio.
- **Quien construye**, que prueba ahí, antes que en producción, lo que una
  computadora no puede probar. Al sistema también le sirve: sus pruebas
  pendientes en un proyecto real (`../../../../sistema/supabase/LEEME.md`,
  «Lo que falta probar en el proyecto real») pueden correr en el mismo
  entorno.

## Lo que hace

1. **Un entorno aparte, por el mismo camino que producción.** La misma web,
   el mismo servidor, la misma base con sus migraciones, el mismo portero y
   la misma entrada con Google, en una dirección de prueba, con otra base y
   otras llaves. Nada de lo que pasa ahí llega a la base real, ni al revés.
2. **Correr Talento no suma un pago al mes**: ni el entorno de prueba ni,
   cuando Talento abra, su servidor y sus trabajos de fondo en producción.
   Corren en lo que Coddvisor ya tiene, como el sistema de hoy
   (app.coddvisor.com), y no piden registrar una tarjeta. Así queda una sola
   forma de correr un servidor en Coddvisor. Lo ya decidido para producción
   no cambia: la recuperación al minuto llega con la primera venta real.
3. **Solo entran las cuentas del ensayo.** Una cuenta que no fue autorizada
   no puede crearse ni publicar. Qué cuentas son lo dice la forma del ensayo
   (cuentas propias o de prueba) y las autoriza un administrador.
4. **El RUC se coteja con el padrón real de SUNAT** (RF-TAL-04). El padrón
   se trae solo, una vez al día. Un RUC activo y habido publica al momento;
   uno de baja o no habido no publica, y la pantalla dice qué hacer. Si el
   padrón de un día no llega, se usa el último que llegó, hasta 3 días: así
   un fin de semana con SUNAT caída no frena a ningún dueño. Pasado ese
   plazo, la consulta cuenta como «no responde»: publicar dice que no está
   disponible y la revisión no pausa nada.
5. **Del padrón se guarda solo lo que la consulta responde**: si el RUC
   existe, si está activo y si está habido. Ni nombres ni direcciones. Un RUC
   que empieza con 10 lleva el DNI de su dueño, así que lo guardado entra al
   inventario de datos personales.
6. **Los trabajos de fondo corren solos**, aunque nadie use el entorno: la
   revisión del RUC de cada negocio con avisos a la vista (RF-TAL-04) y el
   vaciado de lo vencido (RF-TAL-20). Si una corrida se corta a mitad, la
   siguiente sigue desde donde quedó, y repetirla no anota nada dos veces.
7. **Dos negocios no se ven**: la prueba de RNF-SEG-01 corre contra el
   entorno, por el mismo camino que producción.
8. **La base de prueba cuenta como real.** Nadie escribe en ella a mano: la
   marca de prueba y las altas de las cuentas van por un flujo revisado,
   como una migración. Un asistente de IA solo puede leerla (RNF-PRO-05,
   RNF-SEG-05). Así los datos de los participantes se cuidan como los de
   producción, y producción se monta con un flujo ya ensayado.
9. **Los datos viven en São Paulo** (RNF-PRI-04), como los de producción.
10. **Una copia cifrada cada noche**, guardada fuera del repositorio
    público, que se restaura en una base aparte para comprobar que sirve.
11. **Los dueños de la forma 2 del ensayo**, la de datos inventados,
    publican con un RUC que empieza con 99. Ningún RUC del Perú empieza así,
    y solo vale en una base marcada de prueba: la base real lo rechaza
    siempre.

## Lo que cumple

- **RF-TAL-04**: la consulta del RUC deja de faltar. Hoy publicar le
  responde «no disponible» a todo dueño. Cambia: «De fábrica» suma los días
  que puede tener el padrón (3), y sus casos suman el padrón viejo y el RUC
  que empieza con 99 fuera de una base de prueba.
- **RF-TAL-20**: el vaciado de lo vencido corre solo, sin una máquina
  encendida todo el día.
- **RNF-SEG-01**: su prueba con dos negocios, en un proyecto real de prueba,
  por el mismo camino que producción.
- **RNF-SEG-05** y **RNF-PRO-05**: la base de prueba cuenta como real.
- **RNF-PRI-04**: los datos del entorno viven en São Paulo.

## Fuera de alcance

- **Abrir Talento al público.** talento.coddvisor.com sigue mostrando el
  prototipo hasta que se cumpla toda «La lista para abrir» de
  `../../propuestas/talento.md`, también lo legal.
- **Recuperar la base al minuto** (RNF-SEG-04). Ya se decidió el 3-dic-2026
  que llega con la primera venta real, con su costo
  (`../../../research_notes/investigacion-del-stack-indice.md`). La copia de
  la noche no la reemplaza.
- **Confirmar el celular por WhatsApp o SMS.** No hay un proveedor.
- **Mover el sistema de hoy** (app.coddvisor.com). No se toca.
- **Las pruebas pendientes del sistema** en un proyecto real. El entorno les
  sirve, pero se planean aparte.
- **Los nombres de quien atiende la cola y de las cuentas del ensayo.** Los
  decide un administrador y no entran al repositorio.

## Terminado cuando

- La prueba de RNF-SEG-01, con dos negocios, pasa contra el entorno.
- Un RUC activo y habido del padrón real publica; uno de baja no publica, y
  la pantalla dice qué hacer.
- La revisión del RUC y el vaciado de lo vencido corrieron solos al menos
  una noche, y una corrida repetida no anota nada dos veces.
- La copia de una noche se restauró en una base aparte.
- El cobro del mes siguiente a montarlo no trae nada nuevo.
- Una persona sin ayuda entra con Google en la dirección de prueba y postula
  a un aviso.

## Dudas

Ninguna: se aclararon el 8-dic-2026.

## Aclaraciones

- ¿Dónde corre el entorno, y cuánto cuesta? En lo que Coddvisor ya tiene,
  por el mismo camino que el sistema de hoy, sin un pago nuevo ni una
  tarjeta nueva, en prueba y en producción. Se descartó un proyecto pagado
  aparte con un servidor alquilado: cobra desde el primer mes y deja dos
  formas de correr un servidor. FE, 2026-12-08.
- ¿Cómo se revisa el RUC en el entorno? Con la consulta real, contra el
  padrón de SUNAT, y no con una consulta de ensayo. FE, 2026-12-08.
- ¿Cuántos días puede tener el padrón antes de que la consulta cuente como
  «no responde»? 3: un fin de semana con SUNAT caída no frena a nadie. Se
  paga con que un RUC dado de baja el viernes pueda publicar hasta el lunes.
  FE, 2026-12-08.
- ¿La base de prueba cuenta como base real? Sí: nadie escribe en ella a mano
  y un asistente de IA solo la lee. FE, 2026-12-08.
- ¿Cómo publican los dueños de la forma 2 del ensayo? Con un RUC que empieza
  con 99, que vale solo en una base marcada de prueba; los demás RUC se
  cotejan con el padrón real. FE, 2026-12-08.
