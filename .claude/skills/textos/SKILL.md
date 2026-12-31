---
name: textos
description: Escribe y revisa lo que lee la persona en Coddvisor (botones, menús, errores, pendientes, pantallas vacías, correos) con el trato de usted, en palabras del dueño de un negocio y desde el catálogo de textos con claves. Se usa al agregar o cambiar cualquier texto visible, al formatear importes y fechas, o al permitir que un negocio cambie un término. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Textos

El sistema habla como el dueño del negocio, no como un contador ni como un
programador. Las reglas de fondo están en `arquitectura/bases/04-experiencia.md`
(EX-01 a EX-04 y EX-19; para el nombre de cada pantalla, EX-22).

## Cómo habla

- Trata de **usted**.
- Primero la palabra común; después, si hace falta, la del contador:
  «Lo que le deben», no «Cuentas por cobrar».
- Frases cortas, una idea por frase, ninguna de más de 25 palabras. Las reglas
  de frases cortas no se aplican en `paquetes/textos/documentos/`, y solo en
  esa carpeta: es el texto legal que entrega el abogado y no se reescribe
  (EX-02, cambio del 25-dic-2026).
- El menú usa la palabra del negocio («Ventas», «Le deben»); los botones, un
  verbo («Cobrar», «Guardar»). (Cambio del 9-dic-2026: el ejemplo decía
  «Cobros y pagos», una fila que se quitó por EX-22.)
- Una pantalla, un nombre: su fila del menú, su título, la pestaña del
  navegador, el buscador y la ayuda la llaman igual. El buscador encuentra por
  otras palabras («cobrar», «caja»), pero muestra el nombre de la fila. Si la
  persona solo ve lo suyo, el nombre lo dice: «Mi contrato», «Su turno»
  (EX-22).
- Un grupo del menú nombra un solo trabajo, con una palabra del negocio. Cada
  fila se entiende con el nombre de su grupo delante: «Inventario, Traslados»
  (EX-25).
- Un error dice qué pasó y qué hacer, sin culpa y sin código:
  «No hay internet. La venta quedó guardada y se enviará sola.»
- Ningún texto promete lo que no va a pasar. Si la tienda no prendió una
  traba, la pantalla no dice «pide autorización» ni nombra el PIN (EX-27).
- Sin el punto medio «·» como separador.
- No nombra, no compara ni pone de ejemplo a otra empresa. Sí se puede nombrar
  una plataforma o un medio de pago para explicar cómo usarlo (Yape, WhatsApp).

## Una idea, una palabra, en tres capas

Decidido por la fundadora el 6-dic-2026 (EX-01 y EX-15; el detalle, en
`arquitectura/talento/propuestas/talento-su-proximo-paso.md`):

- **Buscar** (títulos, buscador, lo que se comparte): la palabra que la gente
  escribe, «trabajo», «puesto».
- **Animar** (encabezados, mensajes): la cálida, «Su próximo paso».
- **Firmar** (contrato, boleta, planilla, términos): la de la ley,
  «trabajador», «empleador», «remuneración». Nunca se cambia.
- Lo que ofende está en la construcción: la persona hace la acción, lo que se
  nombra es suyo y el dato va al lado.
- Un «no» dice el hecho, un motivo de lista cerrada, un paso que la persona
  puede tocar y la puerta abierta. Nunca un rasgo de la persona.

Palabras que no van en pantalla:

| No | Sí |
|---|---|
| empleado | integrante (de fábrica), colaborador, su gente |
| empleo | trabajo: «Avisos nuevos para usted», «su primer trabajo» |
| vacante | personas que busca el aviso: «Buscan {n} personas para el equipo» |
| Postular gratis | Postular no le cuesta nada |
| oportunidad (como nombre general) | solo «oportunidad de crecer», con un ascenso comprobado |
| Ganar más | Un mejor sueldo |
| salario, la empresa | sueldo, el negocio |
| Le falta, No califica, Rechazado, Descartado, Esfuércese, No pasó la prueba | lo que ya tiene y el paso que sigue: «Ya completó {n} de {m}. Lo que sigue: {campo}.» |
| aviso, como alerta | pendiente; en Talento, «novedades». «Aviso» es la publicación de un puesto |

Se libran los términos legales (contrato, boleta, planilla), los sinónimos
ocultos del buscador, el nombre interno de un módulo y los datos para los
buscadores.

## Dónde vive

- Todo texto vive en el catálogo `paquetes/textos/<idioma-país>/<modulo>.json`,
  con su clave. La pantalla usa la clave, nunca la frase.
- Una frase con datos lleva huecos con nombre («Le deben {monto}»); nunca se
  arma pegando pedazos.
- Importes, fechas y horas los escribe el formateador del idioma y el país:
  «S/ 1,234.50» y «19/11/2026» en el Perú. Nunca a mano (EX-19).
- En una tabla o junto a un registro, hoy y ayer se escriben «Hoy» y «Ayer»,
  contados con el día del local, en su zona horaria. Lo que se exporta, se
  imprime o se envía, el campo de una fecha y una frase con fecha llevan
  siempre día, mes y año. Una frase con fecha tiene una clave para hoy y otra
  para los demás días («Se anuló hoy», «Se anuló el {fecha}»). Nunca «mar
  8-dic», «8 de diciembre» ni «08/12/26». En las pantallas de Talento sí va en
  palabras, con `fechaEnPalabras`: «Lunes 25 de enero» (EX-19, 30-dic-2026).

## Términos del negocio

Un negocio puede cambiar términos de una lista cerrada («cliente» por
«paciente»). El catálogo se carga por capas: país, rubro y negocio, con el del
negocio encima. Cada término guarda sus formas (singular, plural, género) y la
frase usa `context` para elegirla. Nunca se reemplazan frases libres.

## Antes de darlo por terminado

- Toda clave usada existe en el catálogo, y el catálogo no tiene claves huérfanas.
- Ninguna frase pasa de 25 palabras ni lleva «·».
- Ningún texto visible lleva una palabra de la lista de arriba.
- Lo lee alguien que nunca usó un programa de gestión y lo entiende.

Las tres primeras se revisan con una prueba; la última, en 06. La de las
palabras hoy corre en `sistema/` sobre los textos de Talento.
