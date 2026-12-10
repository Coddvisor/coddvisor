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
