# Maqueta del plan Básico sin RUC

Cómo se arma entre dos personas: `PLAN.md`. Cómo se ponen de acuerdo:
`SINCRONIZACION.md`. **No es el sistema**: HTML suelto, datos de ejemplo de una
bodega inventada, guardados solo en el navegador.

## Cómo abrirla

Desde la raíz del repositorio:

```bash
python3 -m http.server 8144
```

Y en el navegador: <http://localhost:8144/prototipos/basico/>

## Cómo probarla

```bash
SERVIDOR=8144 PUERTO=9444 node prototipos/basico/pruebas/correr.mjs caja ajustes gastos productos
```

## Cómo publicarla en un solo archivo

```bash
node prototipos/basico/empaquetar.mjs maqueta.html
```

## La barra de abajo del celular

Debajo de 45 rem de ancho del marco (el contenedor, no la ventana), el menú
pasa del costado a la barra de abajo (EX-26). Con cuatro filas o menos van
todas abajo, también Ajustes, y no hay «Más». Con más de cuatro van las
marcadas para el celular (`celular: true` en `datos.js`), completadas con las
siguientes de trabajo hasta cuatro, y el resto va en «Más». La cuenta es el
último lugar de la barra; con «Más», va al final de «Más», porque con seis
lugares, a 375 px, «Historial de ventas» no cabe en dos renglones (medido el
22-dic-2026; plan, D10). Una pantalla sin fila marca la cuenta, o «Más» si la
cuenta está adentro. Las filas se reparten igual que en la web del sistema
(`C.repartirEnLaBarra`; plan de
`arquitectura/funciones/2026-12-11-la-web-arranca/`, fila 11). Dónde va la
cuenta en la web lo decide allá la medición de la fila 11, con sus propios
nombres de fábrica: esta medición es solo la de la maqueta. La maqueta no
tiene cuentas: su panel dice qué va ahí en el sistema. (Cambio del
22-dic-2026: antes, la barra llevaba «Más» siempre que Ajustes no cabía, y no
tenía cuenta.)
