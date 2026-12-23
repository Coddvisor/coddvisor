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
- **Repetir no manda dos.** Cada correo lleva su `llave`. Resend la recuerda 24
  horas: pasado ese tiempo, el mismo correo saldría otra vez. La llave nunca
  lleva un dato de la persona.
- **Nunca lanza.** Lo que sale mal vuelve con su motivo y con `sePuedeRepetir`.
  `sin_respuesta` quiere decir que no se sabe: puede haber salido.
- **Espera 5 segundos** (`ESPERA_MAXIMA_MS`), porque del otro lado alguien mira
  la pantalla.
- **Lo que falla no trae la dirección de la persona ni la llave,** tampoco el
  mensaje del proveedor. Solo el nombre de su error.
- **Corre igual en Deno y en Node** (05, PO-01): solo usa `fetch`.

## En las pruebas

`correoFalso()`, de `@coddvisor/correo/pruebas`, guarda lo que se mandó en vez de
mandarlo, se porta como Resend con la llave y falla como se le pida con
`fallaCon`. No está en la puerta de producción a propósito.

El seguimiento de aperturas y de clics no se elige aquí: es del dominio, en
Resend, y va apagado.
