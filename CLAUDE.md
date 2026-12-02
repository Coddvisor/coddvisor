# Coddvisor: instrucciones para toda sesión de trabajo

Coddvisor es un sistema de gestión para micro y pequeñas empresas del Perú.
Este archivo lo lee cualquier asistente o persona antes de tocar el
repositorio. Lo que dice aquí manda sobre la costumbre.

El sitio público (www.coddvisor.com) vive en su propio repositorio,
`Coddvisor/web`, con su propio `CLAUDE.md`, desde el 2-dic-2026. Aquí solo se
lee una copia suya en `web/` (`npm run traer-sitio` dentro de `sistema/`) para
las pruebas de los acuerdos con el sitio
(`arquitectura/propuestas/sitio-en-su-repositorio.md`).

## Antes de escribir código

Lea `arquitectura/bases/`. Son siete páginas cortas y son obligatorias:

1. `01-principios.md`: los diez principios.
2. `02-base-de-datos.md`: las dieciocho reglas de la base.
3. `03-nada-fijo-en-el-codigo.md`: dónde vive cada valor que puede variar.
4. `04-experiencia.md`: cómo se ve y cómo habla el sistema.
5. `05-modulos.md`: qué es un módulo y dónde va cada cosa.
6. `06-antes-de-unir.md`: la lista de revisión de cada cambio.
7. `07-primer-alcance.md`: qué se construye primero.

El porqué largo de cada decisión está en
`arquitectura/reports/Arquitectura fundacional de Coddvisor.md` (decisiones D1
a D34) y en `arquitectura/reports/Referencia de diseño y primer alcance.md`.

## Las reglas que no se negocian

1. **Todo se piensa para crecer.** Antes de escribir algo, pregúntese qué pasa
   con cien mil clientes, un segundo país y un millón de filas.
2. **Nada fijo en el código.** Lo que puede variar por cliente, país, rubro,
   plan, fecha o marca es un dato. Nunca `si el país es Perú`, nunca
   `si el plan es Pro`, nunca una tasa, un color, un texto o un id escrito a mano.
3. **Toda tabla nueva** se crea en el esquema de su módulo y se registra con
   `nucleo.preparar_tabla`. Lleva `tenant_id`, clave `(tenant_id, id)`,
   comentarios en cada columna, dominios del núcleo para los números y su
   columna `estado`, que le pone `nucleo.preparar_tabla` (BD-18). Si se edita,
   lleva además quién y cuándo creó y modificó cada fila, y eso lo llena la
   base, no el programa (BD-09).
4. **Nada se borra.** Cada fila dice su `estado`: `activo` se muestra y cuenta
   en los reportes; `inactivo` se desactivó, se sigue mostrando y no cuenta en
   los reportes; `eliminado` ya no se muestra. Eliminar es cambiar el estado,
   nunca borrar la fila. Los libros (stock, caja, contabilidad) solo se anexan
   y su estado es siempre `activo`. El ciclo de vida de algo (una membresía,
   una cuenta, un documento) no va en `estado`: va en `situacion`. (Cambio del
   2-dic-2026.)
5. **Las migraciones solo agregan** y no se editan después de aceptadas. Nadie
   ejecuta SQL a mano en una base real. La única excepción está en BD-15: una
   migración que nunca llegó a una base real y no se puede aplicar se corrige,
   se anota en `migraciones.correcciones.json` y la aprueba un administrador
   del repositorio. (Cambio del 27-nov-2026.)
6. **Antes de dar un cambio por terminado**, corra `npm run verificar` dentro
   de `sistema/` y muestre el resultado. Si falla, no está terminado.
7. **Una regla no se salta en silencio.** Si estorba, se propone cambiarla
   como dice `06-antes-de-unir.md`.

## Idioma y trato

- Todo en español: documentos, nombres de tablas y columnas, mensajes de
  cambio. En el código TypeScript, inglés para lo técnico y los términos del
  glosario para el negocio.
- El sistema trata a la persona de **usted** y habla como el dueño de un
  negocio, sin jerga contable ni técnica.
- No se usa el punto medio «·» como separador.
- Coddvisor es una empresa independiente: ni el sitio ni el sistema hablan
  en nombre de otro negocio, lo ponen de ejemplo, lo comparan ni usan sus
  cifras, logos o testimonios. Única excepción: se puede nombrar una
  plataforma o un medio de pago cuando hace falta para explicar cómo usarlo
  (por ejemplo, Yape, WhatsApp o Google Maps), sin opinar de él ni
  compararlo. Las ideas de otras empresas pueden inspirar un texto, pero
  no se nombran. (Cambio aprobado por la fundadora el 22-nov-2026.)

## El repositorio es público

- Nunca suba llaves, contraseñas ni documentos privados. Van en `.env` o en
  archivos `*.local.md`, que el repositorio ignora.
- No contrate ni compre nada (planes, dominios, servicios, proyectos de base
  de datos) sin que lo pida un administrador del repositorio.
- `main` es lo que el público ve. Cada cambio va en su rama y se une por
  solicitud de revisión que aprueba cualquier administrador del repositorio,
  también quien la abrió. Quién es administrador y qué más aprueba está en
  `06-antes-de-unir.md`, «Quién aprueba». (Cambio del 2-dic-2026: antes
  aprobaba solo el fundador.)
