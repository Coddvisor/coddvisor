# Maqueta de Productos

Las pantallas para crear productos, cargarlos y saber cuánto le deja cada uno,
para probarlas con dueñas antes de construirlas. El negocio de ejemplo es
inventado. Su especificación está en
`../../arquitectura/funciones/2026-12-11-productos/`.

**No es el sistema.** Es HTML suelto: no toca la base ni el servidor, y lo que
se cambia se guarda solo en el navegador. Lo que se construye lo dicen los
requerimientos.

## Abrirla

Desde la raíz del repositorio:

```bash
python3 -m http.server 8471 --bind 127.0.0.1 --directory prototipos/productos
```

Y en el navegador, `http://127.0.0.1:8471`. Arriba se elige el ejemplo, el
tamaño (computadora o celular), el tema, ver el registro o empezar de cero.

## Qué es de verdad y qué se simula

- Subir una hoja (CSV) o pegar sus filas funciona de verdad. El lector de
  códigos y la lectura de una foto se simulan.
- Los rubros que no son ropa y calzado dicen «Llega más adelante».
- «Solo mis ventas y gastos» es una propuesta: no tiene requerimiento todavía.
- El ejemplo trae sus ventas de 30 días ya hechas, para ver «Lo que va ganando» y
  los consejos. Al anotar el primer costo, la maqueta completa esas ventas; si el
  sistema hará lo mismo está en las «Dudas» de la especificación.
- La maqueta guarda en cada producto el nombre de su categoría, color y talla. El
  sistema guardará su id: ahí cambiar un nombre es cambiar una sola fila.

## Antes de cambiarla

`variables.css` es copia de `paquetes/tokens/generado/variables.css`. Después de
cada cambio se corre `pruebas/casos.js`, que dice cómo en su primera línea.
