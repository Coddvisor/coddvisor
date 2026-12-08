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
for plan, quien, todo in (('p4', 'rq', True), ('p1', 'rq', False), ('p2', 'rq', False), ('p3', 'rq', False),
                          ('p2', 'dr', False), ('p2', 'lc', False), ('p1', 'lc', False), ('p3', 'ct', False)):
    esc.append({'nombre': 'cm-menu-%s-%s' % (plan, quien), 'ruta': 'inicio', 'antes': antes(plan, quien, todo),
                'revisar': 'return await CM.menu();'})
for plan, quien, todo in (('p4', 'rq', True), ('p2', 'lc', False)):
    esc.append({'nombre': 'cm-buscador-%s-%s' % (plan, quien), 'ruta': 'inicio', 'antes': antes(plan, quien, todo),
                'revisar': 'return await CM.buscador();'})
for plan, quien, todo in (('p4', 'rq', True), ('p1', 'lc', False)):
    esc.append({'nombre': 'cm-ayuda-%s-%s' % (plan, quien), 'ruta': 'inicio', 'antes': antes(plan, quien, todo),
                'revisar': 'return await CM.ayuda();'})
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
