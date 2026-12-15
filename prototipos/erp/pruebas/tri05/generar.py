# La prueba «tri05»: el aviso de que el negocio ya no cabe en el Nuevo RUS (RF-TRI-05, ola 1). Cuenta ventas y compras,
# del año y de cada mes, cada una frente a su tope; resta lo anulado o devuelto; mide cada mes con el tope vigente en
# ese mes; y nunca bloquea nada. Cada escena es un caso del requerimiento y su «revisar» devuelve «ok» con lo que vio.
# Genera escenas.json. Uso, desde prototipos/erp/pruebas: python3 tri05/generar.py
# Correrla: python3 servidor.py ../../.. 8766 (en otra terminal) y SERVIDOR=8766 node capturar.mjs tri05/escenas.json cap-tri05
import json, os

AQUI = os.path.dirname(os.path.abspath(__file__))
RUS = open(os.path.join(AQUI, 'rus.js'), encoding='utf-8').read()
esc = []


def escena(nombre, antes, revisar, ruta='inicio', **extra):
    if any(e['nombre'] == nombre for e in esc):
        raise SystemExit('escena repetida: ' + nombre)
    e = {'nombre': 'tri05-' + nombre, 'ruta': ruta, 'antes': RUS + '\n' + antes, 'revisar': revisar}
    e.update(extra)
    esc.append(e)


# El caso de la solicitud: ventas del año de S/ 40,000 y, en noviembre, mercadería por S/ 9,000. La compra entra por el
# formulario, con la fecha del comprobante en noviembre: se guarda y, al guardarla, la dueña ya ve el tope en el aviso
escena('compra-noviembre', '''
armar({ antes: diezMeses(4000, 3000) });
C.E.borradores.compra = { prov: 'norte', comp: 'Factura', serie: 'F002-9001', fecha: '2026-11-15', pago: 'credito', plazo: 30, medio: 'transferencia',
  desde: 'banco', lineas: [{ p: 'polo-basico', cant: { 'M|negro': 720 }, costo: 12.5 }], llego: 'si', llega: 1, sede: 'gam' };
C.guardar(); C.ir('compra-nueva'); await pausa(700);
await clic('[data-accion=guardar-compra]', 400);
window.toastTri = txt('.toast');
C.ir('inicio'); await pausa(600);
''', '''
const a = avisosTope(), c = a.find((x) => x.id.startsWith('compras-mes-'));
const guardada = C.E.compras.some((k) => k.serie === 'F002-9001' && !k.anulada);
const pagina = document.getElementById('app').textContent;
return { ok: guardada && a.length === 1 && !!c && /noviembre pasaron el tope del mes/.test(c.titulo) && /Compró S\\/\\s?9,000\\.00 en noviembre/.test(c.texto)
  && /Lo pasó por S\\/\\s?1,000\\.00/.test(c.texto) && /Noviembre ya no cabe en el Nuevo RUS\\. El régimen nuevo se elige en ese mismo mes/.test(c.texto)
  && /queda en el Régimen General/.test(c.texto) && pagina.includes(c.titulo) && /pasaron el tope del mes/.test(window.toastTri || '') && !/\\u00b7/.test(c.texto + c.titulo)
  && c.texto.split(/[.;] /).every((f) => f.split(/\\s+/).length <= 25),
  guardada, toast: window.toastTri, avisos: a };
''')

# Las ventas de este mes llegan a S/ 6,400, el 80 % del tope del mes, y las del año están lejos de su tope
escena('ventas-mes-80', '''armar({ antes: diezMeses(2000, 1000), ventas: [['v1', 11, 2, 6400]] });''', '''
const a = avisosTope();
return { ok: a.length === 1 && a[0].id.startsWith('ventas-mes-') && /de este mes llegan al 80 % del tope del mes/.test(a[0].titulo)
  && /Si lo pasa, este mes ya no cabe/.test(a[0].texto), avisos: a };
''')

# Las compras del año llegan al 80 % del tope del año y las ventas no; ningún mes pasa el suyo
escena('compras-anio-80', '''armar({ antes: diezMeses(3000, 7000), compras: [['c1', 10, 10, 7000]] });''', '''
const a = avisosTope();
return { ok: a.length === 1 && a[0].id.startsWith('compras-anio-') && /compras del año llegan al 80 % del tope del año/.test(a[0].titulo), avisos: a };
''')

# Un mes con S/ 8,200 en ventas pasa el tope; al anular una venta de S/ 500 baja a S/ 7,700 y queda cerca
escena('anular-baja', '''
armar({ antes: diezMeses(2000, 1000), ventas: [['v1', 11, 2, 7700], ['v2', 11, 3, 500]] });
window.antesTri = avisosTope();
C.E.ventas.find((v) => v.id === 'v2').anulada = true; C.guardar(); C.resolver(); await pausa(300);
''', '''
const antes = window.antesTri, a = avisosTope();
return { ok: antes.length === 1 && /de este mes pasaron el tope del mes/.test(antes[0].titulo) && /Este mes ya no cabe en el Nuevo RUS/.test(antes[0].texto)
  && a.length === 1 && /de este mes llegan al 96 % del tope del mes/.test(a[0].titulo) && /Vendió S\\/\\s?7,700\\.00 este mes/.test(a[0].texto), antes, despues: a };
''')

# Justo en el tope todavía cabe: la ley dice «no supere». S/ 8,000 en compras de noviembre no lo pasan; un céntimo más, sí
escena('justo-en-el-tope', '''
armar({ antes: diezMeses(2000, 1000), compras: [['c1', 10, 10, 8000]] });
window.antesTri = avisosTope();
C.E.compras.push(Object.assign(C.copia(C.E.compras[0]), { id: 'c2', lineas: [{ p: 'polo-basico', cant: { 'M|negro': 1 }, costo: 0.01 }] })); C.guardar(); C.resolver();
''', '''
const antes = window.antesTri, a = avisosTope();
return { ok: antes.length === 0 && a.length === 1 && /noviembre pasaron el tope del mes/.test(a[0].titulo) && /Lo pasó por S\\/\\s?0\\.01/.test(a[0].texto), antes, despues: a };
''')

# Lo devuelto también se resta
escena('devolucion-resta', '''
armar({ antes: diezMeses(2000, 1000), ventas: [['v1', 11, 2, 8200]] });
C.E.ventas[0].devoluciones = [{ monto: 500, fecha: new Date(2026, 11, 3).getTime(), tipo: 'nota' }]; C.guardar(); C.resolver();
''', '''
const a = avisosTope();
return { ok: a.length === 1 && /llegan al 96 %/.test(a[0].titulo), avisos: a };
''')

# El tope cambia desde el 1 de diciembre: noviembre se mide con el de noviembre y diciembre con el suyo; el año, con el de hoy
escena('tope-cambia', '''
const nuevo = { regimen: 'Nuevo RUS', desde: [2026, 11, 1], sedes: 1, avisarAl: 0.8, siPasa: 'Régimen General', norma: 'artículo de prueba',
  topes: [{ cifra: 'ventas', periodo: 'anio', monto: 120000 }, { cifra: 'ventas', periodo: 'mes', monto: 10000 },
          { cifra: 'compras', periodo: 'anio', monto: 120000 }, { cifra: 'compras', periodo: 'mes', monto: 10000 }] };
armar({ antes: diezMeses(7500, 1000), ventas: [['v1', 11, 2, 9000]], compras: [['c1', 10, 20, 9000]], limites: [nuevo] });
''', '''
const a = avisosTope(), v = a.find((x) => x.id.startsWith('ventas-mes-')), c = a.find((x) => x.id.startsWith('compras-mes-'));
return { ok: a.length === 2 && !!v && /de este mes llegan al 90 %/.test(v.titulo) && !!c && /noviembre pasaron el tope del mes/.test(c.titulo)
  && /S\\/\\s?8,000\\.00/.test(c.texto) && !a.some((x) => x.id.startsWith('ventas-anio-')), avisos: a };
''')

# La vendedora no ve el aviso; la venta y la compra se registran igual
escena('vendedora-no-ve', '''armar({ antes: diezMeses(4000, 3000), compras: [['c1', 10, 15, 9000]], persona: 'lc' });''', '''
const pagina = document.getElementById('app').textContent;
return { ok: !C.meLlegaRegimen() && !/Nuevo RUS/.test(pagina) && avisosTope().length === 1, meLlega: C.meLlegaRegimen() };
''')

# En Ajustes, «Su negocio», la dueña ve el mismo aviso
escena('ajustes-negocio', '''armar({ antes: diezMeses(4000, 3000), compras: [['c1', 10, 15, 9000]] });''', '''
const t = document.getElementById('app').textContent;
return { ok: /Noviembre ya no cabe en el Nuevo RUS/.test(t), visto: t.includes('compras de noviembre') };
''', ruta='ajustes-negocio')

# Al elegir un régimen, la tarjeta dice sus cuatro topes
escena('cambiar-regimen-topes', '''armar({ antes: diezMeses(4000, 3000) }); C.E.negocioDatos.regimen = 'Régimen MYPE Tributario'; C.E.situaciones = null; C.guardar();
C.ir('ajustes-negocio'); await pausa(600); await clic(porTexto('#app button', 'Cambiar de régimen'), 700);''', '''
const t = txt('#capas');
return { ok: /Un solo local\\. Hasta S\\/\\s?96,000\\.00 al año y S\\/\\s?8,000\\.00 al mes en ventas, y hasta S\\/\\s?96,000\\.00 al año y S\\/\\s?8,000\\.00 al mes en compras\\./.test(t || ''), texto: (t || '').slice(0, 400) };
''', ruta='ajustes-negocio')

open(os.path.join(AQUI, 'escenas.json'), 'w', encoding='utf-8').write(json.dumps(esc, ensure_ascii=False, indent=1) + '\n')
print(len(esc), 'escenas')
