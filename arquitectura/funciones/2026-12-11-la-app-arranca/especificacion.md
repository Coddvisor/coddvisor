# La app arranca

Autor: DR
Fecha: 2026-12-11
Cumple: EX-19, PL-04, FR-01
Aprobó: DR, 2026-12-11

## Para qué

La app del teléfono no existe. Antes de construir la primera pantalla de la
ola 1 hace falta que la app abra en Android y en iPhone, que sus pruebas corran
solas en cada solicitud y que un importe o una fecha salgan iguales en el
teléfono y en la computadora. Si eso falla después, cuando ya hay pantallas,
cada arreglo cuesta en todas.

Es la primera de las tres funciones de los cimientos de la app
(`../../propuestas/la-app-del-telefono.md`, piezas 1, 4 y 5). Las otras dos son
`2026-12-11-tema-y-componentes-de-la-app` y
`2026-12-11-sincronizacion-en-la-app`.

## Quién lo usa

- **Quien construye la app:** abre la app en un teléfono o en un emulador, ve
  la pantalla de muestra y escribe pruebas que corren solas.
- **Quien revisa una solicitud:** ve en el informe por ola qué pruebas de la
  app corrieron y pasaron, igual que hoy las de la web.
- **La dueña de la tienda, más adelante:** cuando la app venda, «S/ 1,234.50»
  y «11/12/2026» le salen iguales en su celular y en la computadora del local.

## Lo que hace

Ejemplo: una persona del equipo cambia algo de la app y abre su solicitud.

1. **La app abre.** En un Android 10 o superior y en un iPhone se abre una
   pantalla de muestra, que existe solo en la versión de desarrollo y nunca
   llega a una tienda. La pantalla muestra un importe, una fecha, «Hoy»,
   «Ayer» y un dato que falta, para que cualquiera vea los formatos de un
   vistazo.
2. **Los formatos son uno solo.** El importe y la fecha salen de un solo
   lugar, compartido por la web y la app, con los decimales que dice la
   moneda: nunca escritos a mano (PL-04). «Hoy» y «Ayer» se cuentan con el día
   del local, no con la hora del teléfono, y un dato que falta es «—» (EX-19).
   Hoy ese lugar es de Talento y la app no lo puede usar; pasa a ser de todos,
   y Talento sigue viéndose igual.
3. **Nada queda fijo en el Perú.** Los mismos formatos se prueban con un
   segundo país, con otra moneda y otra forma de escribir los números.
4. **Lo del teléfono queda en su lugar.** Solo la app y los componentes del
   teléfono usan lo que es propio del teléfono. Si una pantalla lo usa
   directo, la revisión automática la rechaza (FR-01), y un caso de control
   demuestra que la regla atrapa el error.
5. **Las pruebas corren solas.** Las pruebas de la app y sus flujos en el
   teléfono corren en cada solicitud que cambia la app. Los flujos corren en
   GitHub en un emulador de Android, y una vez en un simulador de iPhone antes
   de cerrar cada ola. Sus resultados llegan al informe por ola como los de la
   web. Una solicitud que no toca la app no espera por ellas.
6. **Nadie más tiene que instalar nada.** Quien trabaja solo en la web o en
   Talento sigue trabajando sin instalar lo que pide la app.

## Lo que cumple

- EX-19: los números y las fechas no se arman a mano; «Hoy», «Ayer» y la raya
  de lo que falta, iguales en la web y en la app.
- PL-04: los decimales de una moneda son un dato.
- FR-01: cada capa usa solo lo que declara; lo propio del teléfono no sale de
  su lugar.

No cumple todavía ningún requerimiento de la ola 1: deja todo listo para que
cada uno se pruebe en la app (RNF-POR-03).

## Fuera de alcance

- Las pantallas de la ola 1. Esperan a que se abra la ola 1.
- El tema, los colores y los componentes: son de
  `2026-12-11-tema-y-componentes-de-la-app`. La pantalla de muestra usa lo
  mínimo para verse.
- La sincronización y vender sin internet: son de
  `2026-12-11-sincronizacion-en-la-app`.
- Entrar en la app con Google o con correo. Es su propia función, después de
  la sincronización.
- Medir la velocidad en el aparato de referencia (EX-20): llega cuando se
  compre (decisión 4 de la propuesta).
- Publicar en las tiendas de aplicaciones.

## Terminado cuando

- La pantalla de muestra abre en un emulador de Android y en un simulador de
  iPhone.
- Un flujo en el teléfono ve «S/ 1,234.50», «11/12/2026», «Hoy» en la zona de
  Lima, «Ayer» al cruzar la medianoche de Lima y «—» en el dato que falta. Lo
  ve en Android en cada solicitud que cambia la app, y una vez en iPhone.
- Un importe de cuatro decimales sale bien redondeado en la app, como en la
  web.
- El segundo país pasa las mismas pruebas sin cambiar ninguna línea de código.
- La revisión automática rechaza el caso de control: una pantalla que usa
  directo lo propio del teléfono.
- El informe por ola de `pnpm verificar` muestra los resultados de las pruebas
  de la app, también en GitHub.
- Talento pasa todas sus pruebas y se ve igual que antes.
- Una solicitud que no toca la app no corre sus flujos.

## Dudas

- [NECESITA ACLARACIÓN: ¿Un administrador aprueba los cimientos de la app como «Habilitadores de la ola 1» (decisión 1 de la propuesta)? Sin eso, esta función espera a que se abra la ola 1.]
- [NECESITA ACLARACIÓN: ¿Cuál es el segundo país de prueba: uno real con sus datos, o uno inventado que vive solo en las pruebas?]

## Aclaraciones
