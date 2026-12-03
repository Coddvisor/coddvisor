---
name: textos
description: Escribe y revisa lo que lee la persona en Coddvisor (botones, menús, errores, avisos, pantallas vacías, correos) con el trato de usted, en palabras del dueño de un negocio y desde el catálogo de textos con claves. Se usa al agregar o cambiar cualquier texto visible, al formatear importes y fechas, o al permitir que un negocio cambie un término. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Textos

El sistema habla como el dueño del negocio, no como un contador ni como un
programador. Las reglas de fondo están en `arquitectura/bases/04-experiencia.md`
(EX-01 a EX-04 y EX-19).

## Cómo habla

- Trata de **usted**.
- Primero la palabra común; después, si hace falta, la del contador:
  «Lo que le deben», no «Cuentas por cobrar».
- Frases cortas, una idea por frase, ninguna de más de 25 palabras.
- El menú usa la palabra del negocio («Ventas», «Cobros y pagos»); los botones,
  un verbo («Cobrar», «Guardar»).
- Un error dice qué pasó y qué hacer, sin culpa y sin código:
  «No hay internet. La venta quedó guardada y se enviará sola.»
- Sin el punto medio «·» como separador.
- No nombra, no compara ni pone de ejemplo a otra empresa. Sí se puede nombrar
  una plataforma o un medio de pago para explicar cómo usarlo (Yape, WhatsApp).

## Dónde vive

- Todo texto vive en el catálogo `paquetes/textos/<idioma-país>/<modulo>.json`,
  con su clave. La pantalla usa la clave, nunca la frase.
- Una frase con datos lleva huecos con nombre («Le deben {monto}»); nunca se
  arma pegando pedazos.
- Importes, fechas y horas los escribe el formateador del idioma y el país:
  «S/ 1,234.50» y «19/11/26» en el Perú. Nunca a mano.

## Términos del negocio

Un negocio puede cambiar términos de una lista cerrada («cliente» por
«paciente»). El catálogo se carga por capas: país, rubro y negocio, con el del
negocio encima. Cada término guarda sus formas (singular, plural, género) y la
frase usa `context` para elegirla. Nunca se reemplazan frases libres.

## Antes de darlo por terminado

- Toda clave usada existe en el catálogo, y el catálogo no tiene claves huérfanas.
- Ninguna frase pasa de 25 palabras ni lleva «·».
- Lo lee alguien que nunca usó un programa de gestión y lo entiende.

Las tres primeras se revisan con una prueba; la última, en 06.
