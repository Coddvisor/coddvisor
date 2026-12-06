// Prueba la guardia de valores fijos: qué atrapa y qué deja pasar.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { LINEAS_POR_DECLARACION, revisarCarpeta, revisarTexto } from './valores-fijos.mjs';

const atrapa = (linea, ruta = 'ventas/calculo.ts') => revisarTexto(ruta, linea).map((h) => h.id);

describe('guardia de valores fijos', () => {
  test('el código del sistema no tiene valores fijos', async () => {
    assert.deepEqual((await revisarCarpeta()).hallazgos, []);
  });

  for (const [caso, linea, regla] of [
    ['decidir por país', "if (empresa.pais === 'PE') {", 'VF-01'],
    ['decidir por nombre de plan', 'if (plan.nombre == "pro") activar();', 'VF-01'],
    ['decidir por un cliente concreto', "const especial = tenantId === 'bodega-rosita';", 'VF-01'],
    ['decidir por rubro, con el texto primero', "if ('ferreteria' === empresa.rubro) {", 'VF-01'],
    ['la tasa de un impuesto', 'const IGV = 0.18;', 'VF-02'],
    ['un monto de referencia legal', 'const config = { uit: 5000 };', 'VF-02'],
    ['un color en un componente', "const estilo = { color: '#FF8F1F' };", 'VF-03'],
    ['un color en una hoja de estilos', '.boton { background: #0B1841; }', 'VF-03'],
    ['un color con rgb', 'border-color: rgb(11, 24, 65);', 'VF-03'],
    ['el id de una fila', "const cajaPrincipal = '01938a7e-5b1c-7c3a-9f2e-3d4b5a6c7d8e';", 'VF-04'],
    ['el símbolo de la moneda', "const precio = 'S/ ' + total;", 'VF-05'],
    ['el símbolo de la moneda en una plantilla', 'const precio = `S/ ${total}`;', 'VF-05'],
    ['un tiempo de transición en una hoja de estilos', '.boton { transition: transform 90ms ease; }', 'VF-06'],
    ['un tiempo de animación en segundos', '  animation: entra .5s;', 'VF-06'],
    ['solo la duración de una transición', '  transition-duration: 0.2s;', 'VF-06'],
    ['una curva escrita a mano', '  transition-timing-function: cubic-bezier(.2, .8, .2, 1);', 'VF-06'],
    ['una curva por su nombre', '  transition: opacity var(--duracion-puntero) ease-out;', 'VF-06'],
    ['un tiempo de transición desde un programa', 'boton.style.transition = "opacity 150ms";', 'VF-06'],
    ['un tiempo en el estilo de una etiqueta', '<p style="transition: opacity 150ms">', 'VF-06'],
    ['un tiempo pegado a los dos puntos', '  transition:150ms;', 'VF-06'],
    ['una duración pegada a los dos puntos', '  transition-duration:.2s;', 'VF-06'],
    ['una duración pegada en el estilo de una etiqueta', '<div style="transition-duration:.2s">', 'VF-06'],
    ['una curva pegada a los dos puntos', '  transition:ease-out;', 'VF-06'],
    ['un tiempo en una propiedad propia', '  --rapido: 150ms;', 'VF-06'],
    ['un tiempo en segundos en una propiedad propia', '  --t: .2s;', 'VF-06'],
    ['una curva en una propiedad propia', '  --curva: ease-out;', 'VF-06'],
    ['otra curva en una propiedad propia', '  --curva-propia: ease-in;', 'VF-06'],
    ['un tiempo largo en una propiedad propia de la raíz', ':root { --duracion-lenta: 400ms; }', 'VF-06'],
    ['un tiempo en una propiedad propia del estilo de una etiqueta', '<div style="--t:.2s">', 'VF-06'],
    ['una curva a saltos', '  transition-timing-function: steps(4, end);', 'VF-06'],
    ['una curva lineal por tramos', '  animation-timing-function: linear(0, 0.25 75%, 1);', 'VF-06'],
    ['una animación con una curva lineal por tramos', '  animation: x 1s linear(0, 0.25 75%, 1);', 'VF-06'],
    ['una curva dibujada a mano en un programa', "const curva = 'cubic-bezier(.2,0,0,1)';", 'VF-06'],
  ]) {
    test(`atrapa ${caso}`, () => {
      assert.deepEqual(atrapa(linea), [regla]);
    });
  }

  // Una declaración partida en varias líneas: el aviso va en la línea del tiempo o de la curva.
  const lineasAtrapadas = (texto, ruta = 'oficina/oficina.css') =>
    revisarTexto(ruta, texto).map((h) => [h.id, h.linea]);

  for (const [caso, texto, esperado, ruta] of [
    ['atrapa un tiempo en una transición partida en varias líneas', '  transition:\n    transform 150ms,\n    opacity 150ms;', [['VF-06', 2]]],
    ['atrapa un tiempo en la segunda parte de una transición partida', '  transition:\n    transform var(--duracion-presion) var(--curva-salida),\n    box-shadow 150ms;', [['VF-06', 3]]],
    ['atrapa una curva por su nombre en una transición partida', '  transition:\n    opacity var(--duracion-puntero)\n    ease-out;', [['VF-06', 3]]],
    ['atrapa un tiempo en una animación partida en un programa', "const estilo = {\n  animation:\n    'entra 300ms',\n};", [['VF-06', 3]]],
    ['deja pasar una transición partida con las medidas', '  transition:\n    transform var(--duracion-presion) var(--curva-salida),\n    opacity var(--duracion-presion) var(--curva-salida);', []],
    ['deja de unir líneas donde cierra la declaración', '  transition:\n    opacity var(--duracion-presion);\n  content: "espera 2s";', []],
    ['avisa una sola vez si el tiempo ya está en la primera línea', '  transition: transform 150ms,\n    opacity 150ms;', [['VF-06', 1]]],
    ['atrapa una declaración partida que empieza en la línea donde cierra otra', '  transition:\n    opacity var(--duracion-presion); animation:\n    entra 300ms;', [['VF-06', 3]]],
    ['respeta la excepción declarada en la línea del tiempo', '  transition:\n    opacity 150ms; /* valor-fijo-permitido: prueba */', []],
    ['la excepción de una línea del medio no tapa el tiempo de las líneas que siguen', '  transition:\n    opacity 150ms, /* valor-fijo-permitido: prueba */\n    transform 200ms;', [['VF-06', 3]]],
    ['deja de unir donde empieza otra propiedad del objeto, con un tiempo', "const grafico = {\n  animation: false,\n  tiempoMaximo: '30s',\n};", [], 'x.ts'],
    ['deja de unir donde empieza otra propiedad del objeto, con una curva', "const grafico = {\n  animation: false,\n  escala: 'linear',\n};", [], 'x.ts'],
    ['deja de unir donde empieza otra propiedad entre comillas', "const grafico = {\n  'animation': false,\n  'escala': 'linear',\n};", [], 'x.ts'],
    ['no abre una declaración en un comentario de una línea', "// Para la animation: se usa la medida\nconst espera = '2s';", [], 'x.ts'],
    ['no abre una declaración en un bloque de comentario', '/*\n * transition: ver medidas\n * se espera 2s antes del aviso\n */', []],
    ['sigue atrapando la segunda parte después de cortar en otra propiedad', '  transition:\n    transform var(--duracion-presion),\n    box-shadow 150ms;\n  color: red;', [['VF-06', 3]]],
  ]) {
    test(caso, () => {
      assert.deepEqual(lineasAtrapadas(texto, ruta), esperado);
    });
  }

  test('une a lo sumo las líneas del tope y revisa rápido un archivo sin cierres', () => {
    const relleno = Array.from({ length: LINEAS_POR_DECLARACION }, () => '    opacity');
    assert.deepEqual(lineasAtrapadas(['  transition:', ...relleno, '    150ms;'].join('\n')), []);
    const largo = Array.from({ length: 20000 }, () => '  transition:').join('\n');
    const inicio = performance.now();
    assert.deepEqual(lineasAtrapadas(largo), []);
    assert.ok(performance.now() - inicio < 2000);
  });

  for (const [caso, linea, ruta] of [
    ['preguntar por un derecho del plan', "if (await puede(empresa, 'planilla.habilitado')) {"],
    ['comparar un estado del documento', "if (venta.estado === 'confirmada') {"],
    ['leer un parámetro legal con su fecha', "const tasa = await parametro(pais, 'ventas.igv.tasa', venta.fecha);"],
    ['empezar un acumulador de retenciones en cero', 'let retencion = 0;'],
    ['usar un papel de color', '.boton { background: var(--boton); }'],
    ['moverse con las medidas de movimiento', '  transition: transform var(--duracion-presion) var(--curva-salida);'],
    ['pegar una medida de movimiento a los dos puntos', '  transition:transform var(--duracion-presion) var(--curva-salida);'],
    ['un número dentro del nombre de una medida', '  transition: opacity var(--d-150ms);'],
    ['una propiedad propia que lee una medida de movimiento', '  --espera: var(--duracion-presion);'],
    ['un degradado lineal en una propiedad propia', '  --fondo: linear-gradient(var(--borde), var(--fondo));'],
    ['un ancho en una propiedad propia', '  --ancho: 12px;'],
    ['un tiempo en una propiedad propia de las medidas', '  --duracion-lenta: 400ms;', 'diseno/medidas.css'],
    ['una curva en una propiedad propia de los tokens', '  --curva: ease-out;', 'tokens/movimiento.css'],
    ['los pasos de un asistente', 'const pasos = asistente.steps(lista);'],
    ['una función de programa que se llama steps', 'const pasos = steps(lista);'],
    ['una función de programa que se llama linear', 'const recta = linear(a, b);'],
    ['quitar el movimiento', '  transition: none;'],
    ['definir los tiempos en su único archivo', '  --duracion-presion: 90ms;', 'diseno/medidas.css'],
    ['definir la curva en su único archivo', '  --curva-salida: cubic-bezier(0.2, 0.8, 0.2, 1);', 'diseno/medidas.css'],
    ['esperar en un programa, que no es un movimiento', 'setTimeout(reintentar, 150);'],
    ['un degradado lineal', '  background: linear-gradient(var(--borde), var(--fondo));'],
    ['un enlace a una sección de la página', "const destino = '#vender';"],
    ['definir los colores en su único archivo', '--cobalto: #0B1841;', 'marca/colores.css'],
    ['un ejemplo dentro de una prueba', "const IGV = 0.18;", 'ventas/calculo.test.ts'],
    ['una excepción declarada con su motivo', "const marca = '#FF8F1F'; // valor-fijo-permitido: color del logo en el PDF"],
  ]) {
    test(`deja pasar ${caso}`, () => {
      assert.deepEqual(atrapa(linea, ruta), []);
    });
  }
});
