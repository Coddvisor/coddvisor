---
name: personalizacion
description: Convierte en dato lo que puede variar por negocio, país, rubro, plan, sede, persona o fecha, para que cada negocio lo cambie desde el sistema sin tocar código. Se usa al ver un valor fijo, al agregar un ajuste, un campo propio, un término, una vista guardada, una regla, un rol o un derecho del plan, o cuando alguien pide «que cada negocio pueda elegir». Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Personalización

La pregunta de `arquitectura/bases/03-nada-fijo-en-el-codigo.md`: **¿podría
ser distinto para otro negocio, país, rubro, plan, sede, persona o fecha?** Si
la respuesta es sí, es un dato.

La regla de esta skill: **el código declara qué se puede cambiar; la base
guarda el valor.** Nada que cambie el negocio se ejecuta como código.

## Las capas

Elegir primero la capa. Cada una tiene su forma de guardar y de validar.

| Capa | Qué cambia el negocio | Dónde se guarda |
|---|---|---|
| Marca | Color, logo, radio, densidad, tipografía de una lista | Tema del negocio (skill `sistema-de-diseno`) |
| Términos | «Cliente» por «Paciente», con sus formas | Catálogo de textos por capas (skill `textos`) |
| Campos propios | Campos extra en fichas y documentos, de tipos que ya existen | Definición de campo y columna `campos_propios` (jsonb) |
| Vistas | Columnas, orden y filtros guardados con nombre | Vista guardada: plantilla, negocio o persona |
| Ajustes | Valores con defecto: series, plazos, topes | Libro de ajustes en cascada |
| Reglas | Umbrales de aprobación, precios por condición | Tabla de decisión con operadores de una lista cerrada |
| Roles | Qué permisos tiene cada rol | Roles como datos; los permisos los define el código |
| Módulos | Qué funciones tiene encendidas | Derechos del plan, con excepciones por negocio |
| Comprobantes y etiquetas | Logo, pie, orden y campos opcionales; qué lleva la etiqueta de una prenda, con qué letra y de qué tamaño (EX-28) | Plantilla declarativa en bloques |
| Banderas | Nada: son temporales, para liberar por anillos | Tabla de banderas, se retiran al terminar |

El detalle de cada capa está en `references/capas.md`.

## Declarar un ajuste

Cada módulo registra sus ajustes en su puerta pública:

```ts
export const ajustes = [
  definirAjuste({
    clave: 'ventas.dias_de_credito',
    esquema: z.number().int().min(0).max(365),
    porDefecto: 30,
    niveles: ['pais', 'rubro', 'negocio', 'sede'],
    bloqueable: true,        // un nivel de arriba puede fijarlo
    textoClave: 'ajustes.ventas.dias_de_credito',
  }),
]
```

- **Cascada:** sistema → país → rubro → plan → negocio → sede → persona. Cada
  ajuste dice en qué niveles se puede fijar; pocos niveles por ajuste.
- **Guardado:** un libro que solo se anexa (nivel, sujeto, clave, valor,
  vigente desde, versión, autor).
- **Resolución:** gana el valor más específico vigente **a la fecha del hecho**,
  no a hoy. El servidor precalcula la configuración efectiva de cada negocio y
  sede, con su versión. Esa copia es la que baja al teléfono.
- **Pantalla de ajustes:** cada valor muestra qué nivel lo fijó y desde cuándo,
  y ofrece «volver a lo de la plantilla».

## Lo que no se vuelve configurable

- Impuestos, estructura del comprobante electrónico y campos obligatorios: van
  en el paquete del país, con vigencia.
- Estados y transiciones de los documentos; tipos de movimiento de los libros.
- Cálculo y redondeo del dinero.
- Aislamiento, seguridad por fila, qué permiso es grave, el segundo paso.
- La lógica de la numeración legal (el negocio elige sus series, no la lógica).
- Código en cualquier forma: scripts, SQL, plantillas con lógica o expresiones
  escritas a mano.
- Tipos de campo o componentes nuevos, columnas por negocio y colores fuera de
  la paleta.
- Textos legales y de consentimiento.

Un pedido de un solo cliente entra como opción general o no entra. Nunca una
rama por cliente.

## Que no se vuelva un laberinto

- Cada rubro trae su plantilla con buenos valores por defecto: la mayoría de
  los negocios no debería configurar nada para empezar (EX-13).
- **Una traba viene apagada.** Lo que espera a otra persona (su autorización,
  su aprobación o su PIN) es una regla de la tienda, y su valor de fábrica es
  no pedirla: se hace y queda anotado, a nombre de quien lo hizo. El dueño
  prende las que quiere (EX-27). No son trabas, y no se apagan: lo de «Lo que
  no se vuelve configurable»; lo que cuida la cuenta y sus aparatos, como el
  código que llega al correo o el aparato que se marcó como perdido; la
  confirmación antes de enviar un mensaje, mover dinero o emitir un
  comprobante (EX-11); y el cierre de una caja que está a nombre de otra
  persona (EX-24). (Cambio del 9-dic-2026.)
- Lo avanzado queda plegado.
- Topes por plan: campos propios buscables, roles por negocio, vistas.
- Se mide qué ajustes se usan de verdad; los que nadie usa se retiran.

## Pruebas

- Un negocio de prueba por plantilla de rubro, y pruebas por pares de los
  ajustes que interactúan.
- La resolución de la cascada con fechas: un valor que cambió ayer no altera lo
  calculado antes.
- Los esquemas de campos propios: los mismos casos pasan por Zod y por la base.
