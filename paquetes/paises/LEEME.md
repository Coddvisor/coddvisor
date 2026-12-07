# Los países

Cada carpeta es lo propio de un país como datos y como puertos: su moneda,
sus parámetros legales con norma y fecha, su identificador tributario y la
consulta que lo revisa. Ningún módulo importa un país: lo conecta el
servidor. Agregar un país es agregar una carpeta, nunca un `si el país es`.

- `pe/`: el Perú. El RUC con su dígito, la consulta falsa de las pruebas
  (RUC de prueba), la moneda y el sueldo mínimo con su conversión por
  unidad. `sembrarPeru` lo siembra en la base y se puede repetir sin daño.
