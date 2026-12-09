# La prueba «cm»: un lugar, un camino y un nombre (regla EX-22, 8-dic-2026). Con varios planes y varias
# personas recorre el menú, el buscador y la ayuda (las revisiones están en caminos.js). Genera escenas.json.
# Uso, desde prototipos/erp/pruebas: python3 cm/generar.py
import json, os

AQUI = os.path.dirname(os.path.abspath(__file__))
CM = open(os.path.join(AQUI, 'caminos.js'), encoding='utf-8').read()
# Quién mira: la dueña, el encargado, la vendedora y el contador (Diego con el rol de contador, como en rol-ct)
QUIEN = {
    'rq': "await como('rq');",
    'dr': "await como('dr');",
    'lc': "await como('lc');",
    'ct': "C.miembro('dr').rol = 'contador'; await como('dr');",
}

def antes(plan, quien, todo=False):
    # «todo»: todos los módulos prendidos, para ver cada pantalla que el plan trae
    return ("C.E.negocioDatos.plan='%s'; C.E.prueba=null;%s C.guardar(); C.resolver(); await pausa(300); %s\n%s"
            % (plan, ' C.E.modulosApagados={};' if todo else '', QUIEN[quien], CM))

esc = []
# Los cuatro planes con la dueña, y el plan Pro con el encargado, la vendedora y el contador
MENU = (('p4', 'rq', True), ('p1', 'rq', False), ('p2', 'rq', False), ('p3', 'rq', False),
        ('p2', 'dr', False), ('p2', 'lc', False), ('p1', 'lc', False), ('p3', 'ct', False))
for plan, quien, todo in MENU:
    esc.append({'nombre': 'cm-menu-%s-%s' % (plan, quien), 'ruta': 'inicio', 'antes': antes(plan, quien, todo),
                'revisar': 'return await CM.menu();'})
for plan, quien, todo in (('p4', 'rq', True), ('p2', 'lc', False)):
    esc.append({'nombre': 'cm-buscador-%s-%s' % (plan, quien), 'ruta': 'inicio', 'antes': antes(plan, quien, todo),
                'revisar': 'return await CM.buscador();'})
for plan, quien, todo in (('p4', 'rq', True), ('p1', 'lc', False)):
    esc.append({'nombre': 'cm-ayuda-%s-%s' % (plan, quien), 'ruta': 'inicio', 'antes': antes(plan, quien, todo),
                'revisar': 'return await CM.ayuda();'})
# EX-25 (9-dic-2026): ningún grupo del menú pasa de nueve filas, con los mismos planes y personas
for plan, quien, todo in MENU:
    esc.append({'nombre': 'cm-grupos-%s-%s' % (plan, quien), 'ruta': 'inicio', 'antes': antes(plan, quien, todo),
                'revisar': 'return CM.grupos();'})
# El control de la revisión: con Inventario otra vez dentro de Productos, como estaba, tiene que avisar
esc.append({'nombre': 'cm-grupos-control', 'ruta': 'inicio', 'antes': antes('p4', 'rq', True),
            'revisar': ("const p = C.NAV.find(x => x.g === 'productos'), i = C.NAV.find(x => x.g === 'inventario'), antes = p.sub; "
                        "p.sub = p.sub.concat(i.sub); const r = CM.grupos(); p.sub = antes; "
                        "return { ok: !r.ok && r.malas.some(m => m.indexOf('«Productos» tiene 10 filas') === 0), revision: r };")})
# EX-26 (9-dic-2026): en el celular, la barra de abajo marca dónde está usted, como el menú de la computadora. Con la
# dueña y todo prendido, también lo que se abre desde «Más» y la ficha de algo de cada grupo
EXTRA = ['ajustes', 'ayuda', 'importar', 'venta-B001-00000522', 'vale-V-1043', 'orden-OC-0009', 'producto-zapatilla-urbana',
         'traslado-T-0015', 'conteo-K-0002', 'guia-T001-00000001', 'cliente-carmen']
for plan, quien, todo in MENU:
    esc.append({'nombre': 'cm-barra-%s-%s' % (plan, quien), 'ruta': 'inicio', 'antes': antes(plan, quien, todo),
                'revisar': 'return await CM.barra(%s);' % (json.dumps(EXTRA) if todo else '[]')})
# El control de la revisión: en Traslados, con «Más» sin marcar, como estaba, tiene que avisar
esc.append({'nombre': 'cm-barra-control', 'ruta': 'inicio', 'antes': antes('p4', 'rq', True),
            'revisar': ("location.hash = 'traslados'; await pausa(450); "
                        "document.querySelectorAll('.pestanas-celular [aria-current]').forEach(b => b.removeAttribute('aria-current')); "
                        "const m = CM.barraAqui('traslados'); "
                        "return { ok: m.length === 1 && m[0].indexOf('traslados: la barra marca 0 pestañas') === 0, malas: m };")})
# Lo que se ve: Traslados, en Inventario, en la computadora, el celular y oscuro. Queda marcada su fila y su grupo,
# y en la barra del celular, «Más»
for w, h, osc in ((1440, 900, False), (390, 844, False), (1440, 900, True), (390, 844, True)):
    esc.append({'nombre': 'cm-ver-p2-traslados%s%s' % ('-cel' if w < 500 else '', '-osc' if osc else ''),
                'ruta': 'inicio', 'w': w, 'h': h, 'oscuro': osc,
                'antes': "C.E.negocioDatos.plan='p2'; C.E.prueba=null; C.guardar(); C.ir('traslados'); await pausa(500);",
                'revisar': ("const a = document.querySelector('.nav a[aria-current=\"page\"]'), m = a ? a.getAttribute('href') : null, "
                            "g = document.querySelector('.nav-grupo.dentro'), gt = g ? g.textContent.trim() : null, "
                            "b = document.querySelectorAll('.pestanas-celular [aria-current]'), bt = [].map.call(b, x => x.textContent.trim()).join(', '), "
                            "t = (txt('#contenido h1') || '').trim(); "
                            "return { ok: t === 'Traslados' && location.hash === '#traslados' && m === '#traslados' && gt === 'Inventario' && bt === 'Más', "
                            "h1: t, hash: location.hash, marcada: m, grupo: gt, barra: bt };")})
# Lo que se ve: Dinero en la computadora, el celular y oscuro, con el plan Básico y el Pro. Cada fila abre la pantalla
# con su nombre y queda marcada. «Usted debe» del plan Pro es la completa: la sencilla le cede el lugar
ESPERA = {
    ('p1', 'cobros'): ('Le deben', '#cobros'), ('p1', 'cobros-debe'): ('Usted debe', '#cobros-debe'),
    ('p1', 'cobros-dinero'): ('Cajas y su dinero', '#cobros-dinero'),
    ('p2', 'cobros'): ('Le deben', '#cobros'), ('p2', 'cobros-debe'): ('Usted debe', '#pagos-proveedores'),
    ('p2', 'cobros-dinero'): ('Cajas y su dinero', '#cobros-dinero'),
}
for plan in ('p1', 'p2'):
    for ruta, w, h, osc in (('cobros', 1440, 900, False), ('cobros-debe', 1440, 900, False), ('cobros-dinero', 1440, 900, False),
                            ('cobros-dinero', 390, 844, False), ('cobros-dinero', 1440, 900, True)):
        esc.append({'nombre': 'cm-ver-%s-%s%s%s' % (plan, ruta, '-cel' if w < 500 else '', '-osc' if osc else ''),
                    'ruta': 'inicio', 'w': w, 'h': h, 'oscuro': osc,
                    'antes': "C.E.negocioDatos.plan='%s'; C.E.prueba=null; C.guardar(); C.ir('%s'); await pausa(500);" % (plan, ruta),
                    'revisar': ("const a = document.querySelector('.nav a[aria-current=\"page\"]'), m = a ? a.getAttribute('href') : null, "
                                "t = (txt('#contenido h1') || '').trim(); "
                                "return { ok: t === %s && location.hash === %s && m === %s, "
                                "h1: t, hash: location.hash, marcada: m, titulo: document.title };"
                                % (json.dumps(ESPERA[(plan, ruta)][0], ensure_ascii=False), json.dumps(ESPERA[(plan, ruta)][1]), json.dumps(ESPERA[(plan, ruta)][1])))})
json.dump(esc, open(os.path.join(AQUI, 'escenas.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok', len(esc))
