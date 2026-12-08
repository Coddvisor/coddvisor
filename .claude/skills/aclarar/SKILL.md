---
name: aclarar
description: Revisa la especificación de una función de Coddvisor como alguien de control de calidad (ambigüedades, contradicciones, casos límite que faltan, choques con la constitución o las bases) y resuelve cada punto con la persona. Es la fase 3 de las siete fases antes del código, después de /especificar. Úsela cuando haya una especificación nueva o cambiada en arquitectura/funciones/, o cuando la persona pida revisarla o aclararla. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Aclarar

Fase 3 de las siete (`arquitectura/funciones/LEEME.md`). No escriba código ni
el plan: aquí solo se aclara la especificación.

## 1. Cuál, y quién la hace

Si hay más de una especificación en camino en la rama, pregunte cuál. Después,
con AskUserQuestion, «¿Quién hace esta aclaración?», con las iniciales activas
de `arquitectura/funciones/equipo.json`.

## 2. Primero detecte, sin resolver

Lea la especificación, la constitución (o las bases, si no existe), los
requerimientos que nombra en «Cumple» y las páginas de sus módulos. Muestre
una lista numerada en cuatro bloques:

1. **Ambigüedades:** lo que dos personas leerían distinto («la venta se
   anula»: ¿el mismo día o cualquier día?).
2. **Contradicciones** entre partes de la especificación, o con los casos de
   los requerimientos que cumple.
3. **Casos límite que faltan:** dos personas o dos cajas a la vez sobre lo
   mismo, sin internet, una operación que se repite, una devolución, un dato
   vacío o enorme, un negocio de otro rubro o de otro país.
4. **Choques con la constitución o las bases:** algo fijo en el código, algo
   que se borra en vez de cambiar de estado, una operación que puede quedar a
   medias.

Sume las dudas marcadas `[NECESITA ACLARACIÓN]`.

## 3. Resuelva cada punto con la persona

Con AskUserQuestion, en rondas de hasta tres, el más importante primero. Cada
pregunta con 2 a 4 opciones, la recomendada primero, lo que se gana y lo que
se paga, con un ejemplo de tienda. Lo que ya responden las bases o los
requerimientos no se pregunta: dígalo como lo que va a escribir.

## 4. Escriba lo aclarado

- Corrija la especificación con cada respuesta.
- En la sección **Aclaraciones**, una línea por punto: la pregunta, la
  respuesta, las iniciales de quien respondió y la fecha.
- Borre cada `[NECESITA ACLARACIÓN]` resuelto. Si queda alguno, la fase no
  terminó: `pnpm funciones` no deja que haya plan mientras quede uno.

Corra `pnpm funciones` y corrija lo que diga.

## 5. Siga

Cuando no quede ninguna duda, la fase siguiente es `/planear`, en la misma
rama.
