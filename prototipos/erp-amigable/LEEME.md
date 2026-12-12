# Coddvisor: la maqueta madre, versión amigable

Todas las pantallas de la maqueta madre (`prototipos/erp/`) con el aspecto
amigable de la maqueta del Básico sin RUC (`prototipos/basico-amigable/`).
Propuesta del 11-dic-2026, a pedido de la persona.

**Las pantallas, los datos y las reglas son los de la maqueta madre**, que se
cargan de `../erp/`. Esta carpeta solo cambia cómo se ve. Así, lo que cambie
allá (una pantalla nueva, las vistas del menú, los planes) sale igual aquí,
sin copiar nada. Las dos maquetas guardan los datos de ejemplo en el mismo
lugar del navegador: lo que haga en una lo ve en la otra.

**No es el sistema.** No toca la base y vive fuera de `sistema/` y del
monorepo nuevo. Los datos son de ejemplo.

## Lo que suma

- **El color de cada sección,** como acento: el ícono de cada fila del menú va
  sobre el color suave de su sección, y lo elegido lleva ese color. Ventas e
  Inicio, ámbar; Compras, rojo; Productos e Inventario, celeste; Canales y
  Dinero, verde; Clientes y Personal, azul; Reportes, amarillo; Control y
  Ajustes, cobalto. Los íconos del menú y de los avisos son de dos tonos.
- **Una ilustración plana por sección,** junto al título de cada pantalla del
  menú y en grande en las pantallas vacías. En una ficha o un formulario va la
  baldosa chica con el ícono. Las ilustraciones están en
  `../basico-amigable/ilustraciones.js`, compartidas con la maqueta amigable
  del Básico. Se sumaron seis para las secciones que solo tiene la madre:
  Inicio, Inventario, Canales, Clientes, Personal y Control.
- **El equipo guía cada sección** (`../basico-amigable/equipo.js`, con la
  biblioteca de personajes V1). Felipe guía Inicio, Ventas, Canales y
  Clientes. Diego guía Compras y Dinero. Fernanda guía Productos, Inventario,
  Control y Ajustes. Daniel guía Reportes y Personal.
- **La nota de cada pantalla:** la arma la ayuda de la maqueta madre
  (`D.ayudaPantallas`). La primera frase dice para qué sirve la pantalla y las
  demás van en «Cómo se usa». «Ver el video» abre la ayuda completa.
  «Entendido» la guarda, y «Cómo se usa», arriba a la derecha, la trae de
  vuelta. Sale en Inicio y en las pantallas del menú; en las fichas queda solo
  «Cómo se usa».
- **Primeros pasos, en Inicio:** cinco pasos para aprender lo esencial
  (agregar un producto, vender, registrar una compra, anotar un gasto y cerrar
  una caja). Cuentan solo lo que la persona hace en la maqueta, no los datos
  de ejemplo, y nunca premian la cantidad (G1 y G5 de
  `arquitectura/propuestas/fase-0.md`). Cada paso cumplido se celebra con
  texto, un sonido y la persona feliz (G4). Se ocultan con la «x».
- **Sonidos cortos y suaves,** generados en el navegador, que se silencian
  con el botón de la franja de arriba.
- **Los cuatro diseños** de la franja de arriba, «Diseño»: Claro, Hielo,
  Cálido y Sección suave, como en la maqueta amigable del Básico.
- **La franja de la marca** arriba del menú, como en la web, y una entrada
  suave de cada pantalla. Con «reducir movimiento» no se mueve nada.

## Cómo abrirla

Desde la raíz del repositorio:

```bash
python3 -m http.server 8080
```

Y en el navegador: <http://localhost:8080/prototipos/erp-amigable/>

## Sus archivos

Son propios `index.html` (el de la madre, con sus scripts tomados de
`../erp/`), `amigable.css` (lo que se suma a `../erp/estilo.css`) y `tema.js`
(el color, las ilustraciones, la guía, la nota, los primeros pasos, los
sonidos y los diseños). Ninguno cambia un dato ni una regla.

## Pruebas

Las pruebas de la maqueta madre (`../erp/pruebas/`) corren igual sobre esta
maqueta cambiando su dirección (`BASE` en `capturar.mjs`) por
`/prototipos/erp-amigable/`.
