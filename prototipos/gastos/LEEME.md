# Prototipo de Gastos y compras

Prototipo navegable de la pantalla Gastos y compras del plan Básico sin RUC,
para el primer rubro, ropa y calzado (la Tienda Mery, con datos de ejemplo),
hecho con el mismo método que el de Productos: los tokens de
`paquetes/tokens`, las piezas de la maqueta del Básico
(https://claude.ai/artifact/NHjbSFvSf84rQR4mbxE8RC#gastos) y un `app.js`
propio. No es el sistema: guarda todo en el navegador y no toca ninguna base.
Lo que se construye lo dicen la especificación y el plan de
`arquitectura/funciones/2026-12-11-gastos-y-compras/`.

## Para qué sirve

Para decidir mirándolas, con la franja de arriba:

| Control | Opciones |
|---|---|
| Estructura | A. Dos acciones: «Registrar gasto» y «Registrar compra», cada una con la línea que explica la diferencia, y una sola lista. Es la elegida (FE, 11-dic-2026). B. Pestañas: Todo, Gastos, Compras y Se repiten. C. Un solo botón: «Registrar gasto o compra», y adentro «¿Qué pagó?» con las categorías en dos grupos, Gasto del negocio y Mercadería para vender, cada uno con su línea: la categoría que toca dice si es gasto o compra, sin un paso más |
| Anotar | 1. Categoría primero: cuadros con ícono, el monto y «Más datos» plegado. 2. Monto primero: un teclado grande y después la categoría. 3. Todo a la vista: los cuadros de categorías y todos los campos abiertos. Es la elegida (FE, 11-dic-2026) |
| Quién | La dueña o la ayudante, que anota gastos, no anota compras, no anula y ve solo lo suyo |
| Ver como | Computadora o celular, en claro o en oscuro |

En las tres estructuras, gastos y compras van juntos, en una sola pantalla. El
formulario tiene dos pestañas, «Gasto» y «Compra», cada una con sus categorías y
su línea que explica: mezclar las dos listas confunde (FE, 11-dic-2026). Con
«Otros» u «Otros productos», el cursor va directo a escribir: la dueña crea ahí una
categoría nueva («Guardarla para los próximos pagos»), y la ayudante especifica
cuál. La dueña también tiene el cuadro «Añadir categoría», al final de las
categorías. Los textos
van en registro formal, de usted, con «(opcional)».
Al guardar un gasto, el consejero dice lo que le queda del mes (brújula,
7.1). Lo que se repite cada mes sale arriba como un pendiente de un toque:
«Registrar pago», «Registrar otro monto» u «Omitir este mes» (RF-CAJ-09).

## Verlo en su computadora

Dentro de la carpeta del repositorio:

```bash
python3 -m http.server 8472 --bind 127.0.0.1 --directory prototipos/gastos
```

Y abra http://127.0.0.1:8472 en el navegador. «Datos de ejemplo» trae 60
días de la Tienda Mery; «Empezar de cero» lo vacía.
