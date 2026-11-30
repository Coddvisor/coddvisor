# Textos propuestos para el sitio

**Estado:** propuesta del 30 de noviembre de 2026. **No está aplicada en el
sitio.** Cada texto espera la aprobación de los socios y, para los de la portada,
el resultado de las entrevistas.

Reglas que cumplen: trato de usted, frases de hasta veinticinco palabras, sin
punto medio, sin nombrar otras empresas, y solo anuncian lo que existe o llevan
la etiqueta «En desarrollo».

## Portada (`web/src/pages/index.astro`)

La portada hoy muestra tienda con sedes, tallas y planilla. El primer alcance
deja la planilla fuera. Hay dos versiones; se elige según el rubro validado.

**Versión A. Comercio en general (bodega, ferretería, tienda)**

- Rótulo: Software de gestión para negocios del Perú
- Título: Sepa cómo le va. Decida mejor.
- Subtítulo: Vea cuánto tiene, cuánto le deben y cuánto debe. Coddvisor ordena sus ventas y su caja para que usted decida con números, no de memoria.
- Botón: Quiero probarlo

**Versión B. Tienda con varias sedes (la actual)**

- Título: Sepa cómo le va. Decida mejor.
- Subtítulo: Venta, caja e inventario de cada sede en un solo lugar. Usted ve cómo va su negocio y decide qué hacer hoy.
- Botón: Quiero probarlo

**Regla:** si la planilla y la asistencia no están en el primer alcance, su bloque
lleva la etiqueta «En desarrollo» o sale de la portada.

## Nosotros (`web/src/pages/nosotros.astro`)

- Frase inicial actual: «Hacemos software para que un negocio pequeño sepa cada día cómo le va.»
- Propuesta: **«Hacemos software para que un negocio pequeño sepa cómo le va y aprenda a decidir mejor.»**
- Bloque nuevo, después de «El nombre»:

> **Una empresa con propósito escrito.** Coddvisor se constituirá como
> sociedad de beneficio e interés colectivo. Eso significa que nuestro propósito
> está en el estatuto y no se cambia en silencio.

*Este bloque solo se publica cuando la empresa esté inscrita.*

## Manifiesto (`web/src/pages/manifiesto.astro`)

Se añade una línea al propósito, sin tocar las líneas rojas:

> Queremos que cada dueño aprenda a gestionar su negocio. Un sistema que solo
> registra no alcanza: también tiene que enseñar.

Y se aclara en una frase la escalera:

> Primero el orden, después la claridad, después la decisión. Las oportunidades
> llegan con las tres.

## Precio (nueva sección en «Cómo funciona» o en una página propia)

*Solo se publica cuando los socios fijen la regla. Texto propuesto:*

> **Gratis para un local, con lo esencial.** Se paga cuando su negocio crece en
> sedes, en personas que lo usan o en funciones que nos piden más trabajo. Sin
> letra chica, sin aumentos sin aviso, sin trabas para irse.

Compromisos que quedan a la vista: el soporte lo atiende una persona en todos los
planes, y usted puede llevarse sus datos completos cuando quiera.

## Pie de página y descripción para buscadores

- Descripción: «Software de gestión para negocios del Perú. Venta, caja e inventario en un solo lugar, con palabras que se entienden.»
- Pie: «Coddvisor. Sepa cómo le va. Decida mejor.»

## Lo que no se cambia

- Las líneas rojas y el orden de prioridades de la Constitución.
- La regla «lo que no existe, no se anuncia».
- El logo, los colores y la voz de la guía de marca.

## Cómo pasa esto al sitio

1. Los socios aprueban el texto, en una solicitud de revisión.
2. Se ajustan las páginas en una rama propia y se corre la revisión del sitio.
3. Se une a `main` solo con la aprobación del fundador.
