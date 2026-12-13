# R15 La primera entrevista, por llamada

Autor: FE
Fecha: 2026-12-12
Cumple: RF-TAL-14, RF-TAL-25
Aprobó: FE, 2026-12-12

Regla decidida por FE el 2026-12-12.

## Para qué

Hasta hoy, el negocio elegía «En el local» para cualquier entrevista, también
la primera. Quien busca trabajo podía terminar en una dirección que nadie
revisó, o en una casa. La fundadora decidió el 12-dic-2026 que la primera
entrevista se propone por llamada o videollamada, y que en el local solo se
puede si el local es de una persona jurídica y el equipo de Coddvisor revisó
su dirección.

Ejemplo: una pollería que es persona jurídica, con RUC 20, publica su primer aviso.
El equipo lo aprueba y marca la dirección de su local como revisada. Desde ese
día puede invitar a la primera entrevista en su local. Un taller a nombre de
una persona, con RUC 10, hace la primera por llamada; la segunda, después de
una realizada, puede ser en su local.

La decisión y su porqué: `../../propuestas/talento.md`, «Lo que se decidió el
12 de diciembre de 2026: la primera entrevista».

## Quién lo usa

- El negocio, al invitar a una entrevista desde «Me interesa».
- El equipo de Coddvisor, al revisar el primer aviso de un negocio.
- Quien busca trabajo, que ve la modalidad antes de aceptar, como antes.

## Lo que hace

1. Al invitar, por llamada viene elegida y primero, con una línea que dice
   que conviene conocerse así antes de ir.
2. En la primera, «En el local» solo aparece si el negocio es persona
   jurídica y la dirección de ese local está revisada. Si no, la pantalla dice
   por qué.
3. La base rechaza una primera en el local que no cumple, aunque llegue sin
   pasar por la pantalla.
4. El equipo ve la dirección del local en el caso del primer aviso de una
   persona jurídica y la marca como revisada, o le quita la marca.
5. Si la dirección del local cambia, la marca deja de valer.
6. Desde la segunda entrevista (ya hubo una realizada), como antes. Una
   cancelada no cuenta.

## Lo que cumple

RF-TAL-14 (la regla de la primera entrevista) y RF-TAL-25 (lo que el equipo
anota, con quién y cuándo). Los casos están en `../../RF-TAL.md`.

## Fuera de alcance

- Pedir que se revise un local que no salió en el primer aviso.
- Revisar la dirección contra el domicilio fiscal de SUNAT.
- Cancelar entrevistas en el local ya propuestas cuando se quita la marca.

## Terminado cuando

- Las pruebas de RF-TAL-14 y RF-TAL-25 de la base, del servidor, del paquete
  del Perú y de punta a punta pasan.
- `pnpm verificar` y `npm run verificar` en `sistema/` pasan.

## Dudas

- Una primera por llamada aceptada y no hecha se ve «realizada» al pasar su
  hora, y abre la segunda en el local. ¿Se acepta así?
- Quitar la marca no cancela las entrevistas en el local ya propuestas.
  ¿Se acepta así?
- ¿Qué prefijos del RUC, además del 20, son de persona jurídica? Los 15, 16 y
  17 quedan como «otro» hasta que lo confirme el contador.
- ¿Cómo pide un negocio que se revise un local que no salió en su primer
  aviso?

## Aclaraciones

Ninguna todavía.
