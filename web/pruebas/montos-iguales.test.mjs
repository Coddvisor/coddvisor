// Los tres lectores de montos de las herramientas gratis leen igual: L.centimos (laboral.js, las
// laborales), I.centimos (igv-cuenta.js) y C.centimos (cuenta-del-dia.js, el cierre de caja).
//
// Por qué: la falla de «S/. 1,500.50», que se leía como S/ 0.10, nació de una diferencia entre copias.
// El cierre de caja ya aceptaba el «S/.» y las otras dos no. Desde montos.js, L.centimos e I.centimos
// son la misma pieza (M.centimos), y C.centimos lee con las mismas reglas más el signo y el vacío del
// cierre. Esta prueba sigue exigiendo que los lectores digan lo mismo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargar } from './pagina-falsa.mjs';

const w = {};
for (const archivo of ['montos.js', 'laboral.js', 'igv-cuenta.js', 'cuenta-del-dia.js']) cargar(archivo, w);
const L = w.CoddvisorLaboral, I = w.CoddvisorIgv, C = w.CoddvisorCuentaDelDia;

// [lo que escribe la persona, los céntimos que son]
const MONTOS = [
  ['1500', 150000], ['1500.00', 150000], ['1500,50', 150050], ['1,500.50', 150050], ['1,500', 150000],
  ['15,000.00', 1500000], ['12,50', 1250], ['12.5', 1250], ['150,00', 15000], ['0.10', 10],
  ['S/ 12.50', 1250], ['S/12.50', 1250], ['s/ 12,50', 1250], ['S/. 1,500.50', 150050], ['S/.1500.50', 150050],
  ['s/. 12,50', 1250], ['S /. 1500', 150000], ['S/ .50', 50], ['S/. .50', 50], ['  S/ 12,50 ', 1250],
  [' 25.90 ', 2590], ['1.15', 115],
];

test('los tres lectores leen cada monto igual, y bien', () => {
  for (const [texto, centimos] of MONTOS) {
    assert.equal(L.centimos(texto), centimos, `laborales: «${texto}»`);
    assert.equal(I.centimos(texto), centimos, `IGV: «${texto}»`);
    assert.equal(C.centimos(texto), centimos, `cierre de caja: «${texto}»`);
  }
});

test('lo que no es un monto: 0 en las laborales y el IGV; en el cierre, vacío es null', () => {
  for (const texto of ['', '   ', 'abc', 'S/', 'S/.']) {
    assert.equal(L.centimos(texto), 0, `laborales: «${texto}»`);
    assert.equal(I.centimos(texto), 0, `IGV: «${texto}»`);
  }
  // En el cierre de caja, un casillero vacío no es lo mismo que uno con 0 (cuenta-del-dia.js).
  assert.equal(C.centimos(''), null);
  assert.equal(C.centimos('S/'), null);
});

// Pendiente, para la sesión que junta los lectores en montos.js: leer estricto o permisivo. Hoy los tres
// leen con parseFloat, que toma el comienzo del texto y descarta el resto, y dan una cifra equivocada
// que parece posible en vez de pedir que se corrija. Cuando se decida, test.todo pasa a ser test.
test.todo('un monto con punto de miles o con texto después no da una cifra equivocada: se lee bien o se pide corregir', () => {
  for (const texto of ['1.500', '1.500,50', '1,500 soles', '1,500.', "1'500.00", 'S/.. 1500']) {
    for (const [nombre, leer] of [['laborales', L.centimos], ['IGV', I.centimos]]) {
      const c = leer(texto);
      assert.ok(c === 0 || c >= 150000, `${nombre}: «${texto}» da ${c} céntimos`);
    }
  }
});
