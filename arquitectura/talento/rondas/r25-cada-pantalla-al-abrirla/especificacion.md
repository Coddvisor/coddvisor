# R25 Cada pantalla, al abrirla

Autor: FE
Fecha: 2026-12-17
Cumple: RF-TAL-27, RF-TAL-19, EX-20
Aprobó: FE, 2026-12-17

## Para qué

Quien busca trabajo abre Talento en un celular barato con una red lenta. Hoy,
para ver los avisos, su celular baja también las pantallas del negocio y del
equipo, que nunca va a abrir: editar un aviso, revisar a quienes postulan, su
equipo. Medido en `main` el 17-dic-2026: la web pesa 899 KiB, y unos 85 son
pantallas.

El techo de peso es de 902 KiB (RF-TAL-27) y R12 todavía suma pantallas: la
siguiente lo pasa. La fundadora eligió el 17-dic-2026 que cada pantalla se
descargue solo al abrirla, antes que subir el techo, y también sacar Zod de la
web (R23), que va primero.

Ejemplo: Luis abre el aviso que le pasó Rosa. Hoy su celular lee las
pantallas de Mis avisos y de Su equipo antes de poder tocar «Postular».
Después de esta ronda lee solo lo que necesita el aviso.

Las trece preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 3, la confianza: una página que carga rápido |
| 2. Cuánto gana | No aplica |
| 3. Costo en Básico | Ninguno |
| 4. Sin que nadie explique | Si una pantalla no baja, la página lo dice y deja intentar otra vez |
| 5. Qué enseña | No aplica |
| 6. Anotar más o menos | No aplica |
| 7. Qué mide | El peso de cada página, con cada cambio |
| 8. Qué ve otro negocio | Nada |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno nuevo |
| 11. Bonito y rápido | Es una ronda de rápido |
| 12. Asusta o promete | No |
| 13. Trae o retiene | Quien no espera a que cargue se va |

## Quién lo usa

- Quien abre Talento sin cuenta, sobre todo desde un celular: baja menos.
- Quien entra con su cuenta, de persona o de negocio, y el equipo de
  Coddvisor: su pantalla baja cuando la abre.

## Lo que hace

1. Lo que se abre sin cuenta (los avisos, un aviso, entrar y la página que no
   existe) llega con la primera bajada, como hoy.
2. Las demás pantallas bajan la primera vez que se abren. Mientras bajan, se
   ve lo mismo que hoy mientras una página trae sus datos: el Marco y «Un
   momento, por favor».
3. Si una pantalla no baja (se fue la señal), el Marco sigue en su lugar, la
   página dice que no se pudo abrir y ofrece intentar otra vez. Con señal, se
   abre donde estaba, sin volver al inicio. Nunca queda una página en blanco.
4. Si mientras tenía Talento abierto se publicó una versión nueva y la
   pantalla vieja ya no existe, intentar otra vez trae la versión nueva.
5. Toda pantalla nueva sigue la misma regla, y la verificación lo vigila.

## Lo que cumple

- **RF-TAL-27**: la página de los avisos baja menos. El techo no cambia:
  esta ronda no lo cambia.
- **RF-TAL-19**: también cuando una pantalla no baja, la página es de Coddvisor
  Talento, dentro del Marco.
- **EX-20**: el peso de cada pantalla.

## Fuera de alcance

- Sacar Zod de la web: es R23.
- Bajar o subir el techo de peso, o cambiar su prueba.
- Partir lo que todas las pantallas comparten (React, el enrutador, los
  componentes).
- La app del teléfono.

## Terminado cuando

- La página de los avisos baja menos JavaScript que en `main` el 17-dic-2026, y
  la solicitud dice cuánto: la base y cada pantalla, en KiB.
- Abrir la página de los avisos no baja ninguna pantalla del negocio, de la
  cuenta ni del equipo, y lo dice una prueba.
- Una prueba corta la señal al abrir una pantalla: se ve el Marco con el
  aviso y «Intentar otra vez», y con señal la pantalla se abre.
- Una prueba simula una versión nueva publicada: intentar otra vez abre la
  pantalla.
- Una pantalla nueva que no sigue la regla hace fallar la verificación.

## Dudas

Ninguna.

## Aclaraciones

- ¿Subir el techo de R12 o bajar cada pantalla al abrirla? Bajar cada pantalla
  al abrirla: «Que cada pantalla se descargue solo al abrirla». Fundadora,
  2026-12-17.
- Con la medida en la mano (las pantallas son unos 85 KiB; Zod, 356), ¿esto,
  R23 o las dos? «Hacer las dos». Fundadora, 2026-12-17.
- ¿En qué orden? «R23 primero»: un ensayo sin Zod en la web bajó la página de
  901 a 511 KiB. Esta ronda va después de R23, y antes de escribir su código se
  vuelve a medir la base y cada pantalla. Fundadora, 2026-12-17.
