// Prueba la guardia de valores fijos: qué atrapa y qué deja pasar.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { revisarCarpeta, revisarTexto } from './valores-fijos.mjs';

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
  ]) {
    test(`atrapa ${caso}`, () => {
      assert.deepEqual(atrapa(linea), [regla]);
    });
  }

  for (const [caso, linea, ruta] of [
    ['preguntar por un derecho del plan', "if (await puede(empresa, 'planilla.habilitado')) {"],
    ['comparar un estado del documento', "if (venta.estado === 'confirmada') {"],
    ['leer un parámetro legal con su fecha', "const tasa = await parametro(pais, 'ventas.igv.tasa', venta.fecha);"],
    ['empezar un acumulador de retenciones en cero', 'let retencion = 0;'],
    ['usar un papel de color', '.boton { background: var(--boton); }'],
    ['moverse con las medidas de movimiento', '  transition: transform var(--duracion-presion) var(--curva-salida);'],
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
