// Cómo lee la pared una orden de la terminal (.claude/hooks/leer-orden.mjs).
// La pared niega según lo que lee: si lee mal, deja pasar lo que no debe o
// frena lo normal. Estas pruebas fijan la lectura con los casos de todos los
// días (un commit con su mensaje, una cadena con &&) y con las formas de
// esconder una orden (comillas, $(...), una tubería a bash).

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { OrdenIlegible, leerOrden } from '../../.claude/hooks/leer-orden.mjs';

// Solo el texto de las palabras de cada orden simple, en el orden en que salen.
const palabras = (texto) => leerOrden(texto).map((o) => o.palabras.map((p) => p.texto));
const contiene = (texto, buscada) => palabras(texto).some((o) => o.join(' ') === buscada);

describe('parte el texto en las órdenes que la terminal corre por separado', () => {
  test('con ;, &&, ||, |, & y saltos de línea', () => {
    assert.deepEqual(palabras('a 1; b 2 && c || d | e & f\ng'), [['a', '1'], ['b', '2'], ['c'], ['d'], ['e'], ['f'], ['g']]);
  });

  test('con paréntesis y llaves, que agrupan órdenes', () => {
    assert.ok(contiene('( cd sistema && gh pr merge 1 )', 'gh pr merge 1'));
    assert.ok(contiene('{ gh pr merge 1; }', '{ gh pr merge 1'));
  });

  test('una línea que sigue abajo con «\\» es la misma orden', () => {
    assert.deepEqual(palabras('gh pr \\\n  merge 1'), [['gh', 'pr', 'merge', '1']]);
  });

  test('un comentario no es una orden', () => {
    assert.deepEqual(palabras('ls -la # gh pr merge 1'), [['ls', '-la']]);
  });

  test('las redirecciones y sus archivos no son palabras de la orden', () => {
    assert.deepEqual(palabras('echo hola > /tmp/x 2>&1'), [['echo', 'hola']]);
    assert.deepEqual(palabras('cat < entrada.txt &> /dev/null'), [['cat']]);
    assert.deepEqual(palabras('npm test >> registro.log'), [['npm', 'test']]);
  });

  test('guarda los archivos a los que la orden escribe, no los que lee ni la salida que copia (2>&1)', () => {
    const salidas = (texto) => leerOrden(texto).map((o) => o.salidas.map((s) => s.texto));
    assert.deepEqual(salidas('echo hola > /tmp/x 2>&1'), [['/tmp/x']]);
    assert.deepEqual(salidas('npm test >> registro.log 2> errores.log'), [['registro.log', 'errores.log']]);
    assert.deepEqual(salidas('cat < entrada.txt &> /dev/null'), [['/dev/null']]);
    assert.deepEqual(salidas('a >| forzado.txt; b >&2; exec 3<> doble.txt'), [['forzado.txt'], [], ['doble.txt']]);
    assert.deepEqual(salidas('a >& todo.log'), [['todo.log']]);
    assert.deepEqual(salidas("cat > nota.md <<'EOF'\nhola\nEOF"), [['nota.md']]);
  });

  test('las redirecciones de zsh que escriben aunque el archivo exista (>! >>! &>! >>|)', () => {
    const salidas = (texto) => leerOrden(texto).map((o) => o.salidas.map((s) => s.texto));
    assert.deepEqual(salidas('echo a >! uno; echo b >>! dos; echo c &>! tres; echo d >>| cuatro; echo e >!cinco'), [['uno'], ['dos'], ['tres'], ['cuatro'], ['cinco']]);
    assert.deepEqual(palabras('echo a >! uno'), [['echo', 'a']]);
  });

  test('una redirección sola, sin programa, también es una orden: vacía el archivo', () => {
    const [orden, ...otras] = leerOrden('> /tmp/vacio.txt');
    assert.deepEqual(otras, []);
    assert.deepEqual(orden.palabras, []);
    assert.deepEqual(orden.salidas.map((s) => s.texto), ['/tmp/vacio.txt']);
  });

  test('el archivo de salida que sale de una variable dice que cambia', () => {
    const [orden] = leerOrden('echo x > "$HOME/notas.txt"');
    assert.equal(orden.salidas[0].texto, '$HOME/notas.txt');
    assert.equal(orden.salidas[0].cambia, true);
  });
});

describe('quita las comillas como la terminal', () => {
  test('simples, dobles, escapes y pegadas a otra palabra', () => {
    assert.deepEqual(palabras(`"gh" p'r' m\\erge "uno dos"`), [['gh', 'pr', 'merge', 'uno dos']]);
  });

  test("el texto $'...' con sus escapes", () => {
    assert.deepEqual(palabras(String.raw`$'\x67h' pr $'\155erge'`), [['gh', 'pr', 'merge']]);
  });

  test('dentro de comillas dobles, «\\» solo escapa $ ` " y \\', () => {
    assert.deepEqual(palabras(String.raw`echo "a\$b \"c\" \n"`), [['echo', 'a$b "c" \\n']]);
  });
});

describe('marca lo que la terminal reemplaza al correr', () => {
  const cambia = (texto) => leerOrden(texto).find((o) => !o.anidada).palabras.map((p) => p.cambia);

  test('variables y sustituciones', () => {
    assert.deepEqual(cambia('a $X ${Y} $(z) `w` b'), [false, true, true, true, true, false]);
  });

  test('una cuenta $((...)) cambia, pero no es una orden', () => {
    assert.deepEqual(palabras('echo $((1 + 2))'), [['echo', '…']]);
  });
});

describe('saca las órdenes que van dentro de otra', () => {
  test('$(...) y `...`, también dentro de comillas dobles', () => {
    assert.ok(contiene('echo "hoy: $(gh pr merge 1)"', 'gh pr merge 1'));
    assert.ok(contiene('echo `gh pr merge 2`', 'gh pr merge 2'));
    assert.ok(contiene('x=$(a $(gh pr merge 3))', 'gh pr merge 3'));
  });

  test('una sustitución de proceso <(...)', () => {
    assert.ok(contiene('diff <(git show a) <(gh pr merge 4)', 'gh pr merge 4'));
  });

  test('marca como anidada la orden de adentro', () => {
    const [adentro, afuera] = leerOrden('echo "$(gh pr merge 1)"');
    assert.equal(adentro.anidada, true);
    assert.equal(afuera.anidada, false);
  });

  test('una orden dentro de ${...}', () => {
    assert.ok(contiene('echo ${PR:-$(gh pr merge 99999)}', 'gh pr merge 99999'));
    assert.ok(contiene('X="${X:-`git push origin main`}"', 'git push origin main'));
  });

  test('guarda el texto de cada sustitución de la palabra, para saber qué la reemplaza', () => {
    const afuera = leerOrden('git push origin "$(git branch --show-current)"').find((o) => !o.anidada);
    assert.deepEqual(afuera.palabras[3].sustituciones, ['git branch --show-current']);
    assert.deepEqual(afuera.palabras[0].sustituciones, []);
  });
});

describe('cómo termina cada orden', () => {
  test('dice qué la cerró: un «)» de un case, un ;, una tubería', () => {
    const [cabeza, cuerpo] = leerOrden('case $a in b) echo b;; esac');
    assert.equal(cabeza.cerradaPor, ')');
    assert.equal(cuerpo.cerradaPor, ';');
  });
});

describe('lo que recibe una orden por su entrada', () => {
  test('un mensaje de commit en <<\'EOF\' es texto, aunque diga órdenes o paréntesis sueltos', () => {
    const orden = [
      'git commit -m "$(cat <<\'EOF\'',
      'Pared: niega gh pr merge; no deja git push origin main',
      '1) lo que niega 2) lo que deja (y por qué',
      "Lo que no se pudo: l'apóstrofo",
      'EOF',
      ')"',
    ].join('\n');
    assert.deepEqual(palabras(orden), [['cat'], ['git', 'commit', '-m', '…']]);
  });

  test('un <<EOF sin comillas sí corre lo que lleva en $(...)', () => {
    assert.ok(contiene('cat <<EOF\nhoy $(gh pr merge 1)\nEOF', 'gh pr merge 1'));
  });

  test('guarda el texto de <<EOF y de <<< para la orden que lo recibe', () => {
    assert.equal(leerOrden('bash <<EOF\ngh pr merge 1\nEOF')[0].entrada, 'gh pr merge 1\n');
    assert.equal(leerOrden('bash <<-FIN\n\tgh pr merge 1\n\tFIN')[0].entrada, 'gh pr merge 1\n');
    assert.equal(leerOrden('bash <<< "gh pr merge 1"')[0].entrada, 'gh pr merge 1');
  });

  test('guarda qué sustituciones lleva el texto de <<<, porque su valor no se conoce', () => {
    assert.deepEqual(leerOrden('bash <<< "$(cat x.sh)"').find((o) => !o.anidada).entradaSustituciones, ['cat x.sh']);
    assert.deepEqual(leerOrden('bash <<EOF\nls\nEOF')[0].entradaSustituciones, []);
  });

  test('marca la orden que recibe lo que sale de otra por una tubería', () => {
    const [eco, shell] = leerOrden('echo "gh pr merge 1" | bash');
    assert.equal(eco.deTuberia, false);
    assert.equal(shell.deTuberia, true);
  });
});

describe('lo que no sabe leer, lo dice', () => {
  for (const texto of ['echo "sin cerrar', "echo 'sin cerrar", 'echo $(sin cerrar', 'echo `sin cerrar', 'echo ${sin cerrar']) {
    test(texto, () => {
      assert.throws(() => leerOrden(texto), OrdenIlegible);
    });
  }
});
