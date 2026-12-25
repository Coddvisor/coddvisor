# `paquetes/correo/`: mandar un correo

Lo usa quien manda uno, por una sola puerta: `@coddvisor/correo` (`publico.ts`).
No sabe de Talento, de quién es la persona ni qué dice el correo. No guarda nada
y no tiene bandeja: si hace falta reintentar más tarde, eso es de quien lo usa.

```ts
const correo = crearCorreo({ llave: entorno.LLAVE, remitente: entorno.REMITENTE });
const envio = await correo.enviar({ para, asunto, html, texto, llave: id });
```

## Lo que promete

- **Sin la llave o sin el remitente está apagado.** No se cae y no manda nada:
  `encendido` es falso y `enviar` responde `apagado`. Se puede publicar antes de
  contratar.
- **Repetir no manda dos, durante 24 horas.** Cada correo lleva su `llave` y
  Resend la recuerda ese tiempo (`VIGENCIA_DE_LA_LLAVE_MS`). Quien reintenta por
  más de un día no repite un `sin_respuesta` vencido: llegarían dos. La llave
  nunca lleva un dato de la persona.
- **Nunca lanza.** Lo que sale mal vuelve con su motivo y con `sePuedeRepetir`.
  `sin_respuesta` quiere decir que no se sabe: puede haber salido. `llave_usada`,
  que con esa llave ya salió uno con otro contenido.
- **Una llave de Resend mal pegada es `sin_permiso`,** no culpa del correo: se
  repite al corregirla. Un remitente mal escrito no se distingue de una dirección
  mala, y vuelve como `rechazado`: revíselo antes de encender.
- **Espera 5 segundos** (`ESPERA_MAXIMA_MS`), porque del otro lado alguien mira
  la pantalla.
- **Lo que falla no trae la dirección de la persona ni la llave,** tampoco el
  mensaje del proveedor. Solo el nombre de su error.
- **Corre igual en Deno y en Node** (05, PO-01): solo usa `fetch`.

## La plantilla

`armarCarta` devuelve la misma carta en HTML y en texto: la banda con el logo, la
franja, un rótulo, un título, las partes del cuerpo (`parrafo`, `codigo` o
`boton`), las notas en letra chica y el pie.

- **Los textos llegan armados** del catálogo de quien la usa. Lo que se escribe
  con marcas HTML sale como texto.
- **Los colores son los del sistema,** ya resueltos en `@coddvisor/tokens`
  (`coloresDelCorreo`), porque un correo no lee variables CSS. Va siempre en claro.
- **Sin `boton` no lleva ningún enlace.** Con él, la dirección tiene que ser https.
- **Una sola imagen, el logo,** igual para todos: no cuenta quién abre el correo.
  Sin imágenes se lee el nombre.

Está probada en Chromium a 320, 375 y 1280 px. Falta verla en Gmail y en el correo
del iPhone, que es la T44 de R47.

## En las pruebas

`correoFalso()`, de `@coddvisor/correo/pruebas`, guarda lo que se mandó en vez de
mandarlo, se porta como Resend con la llave y falla como se le pida con
`fallaCon`. Con `sin_respuesta` el correo sale igual, que es el peor caso. Solo lo
importan las pruebas: lo frena `nadie-importa-el-correo-falso`, en
`.dependency-cruiser.cjs`.

El seguimiento de aperturas y de clics no se elige aquí: es del dominio, en
Resend, y va apagado.
