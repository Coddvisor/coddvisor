# La prueba «sp»: lo que el plan no trae no aparece. Con cada plan, como dueña, recorre las pantallas,
# los menús y el celular (las revisiones están en sin-plan.js). Genera escenas.json.
# Uso, desde prototipos/erp/pruebas: python3 sp/generar.py
import json, os

AQUI = os.path.dirname(os.path.abspath(__file__))
SP = open(os.path.join(AQUI, 'sin-plan.js'), encoding='utf-8').read()
# «px» es un plan inventado con funciones sueltas: prueba que la regla vale para cualquier plan, también
# para uno que traiga separaciones sin cupones, promociones sin precios en lote o personal sin planilla
PX = ("if (!MAQUETA.planes.some(function (p) { return p.id === 'px'; })) MAQUETA.planes.push({ id: 'px', nombre: 'De prueba', para: 'Prueba sp', "
      "precio: { mes: 50, anio: 500 }, derechos: { cajas: 2, sedes: 3, comprobantes: 1500, equipo: 10 }, "
      "funciones: ['separar', 'promos', 'personal', 'gastos', 'informes', 'reposicion'], extras: false, prueba: null });\n")
esc = []
for p in ('p1', 'p2', 'p3', 'p4', 'px'):
    antes = (PX if p == 'px' else '') + "C.E.negocioDatos.plan='%s'; C.E.prueba=null; C.guardar(); C.resolver(); await pausa(300);\n%s" % (p, SP)
    esc.append({'nombre': 'sp-%s-pantallas' % p, 'ruta': 'inicio', 'antes': antes, 'revisar': "return await SP.pantallas('%s');" % p})
    esc.append({'nombre': 'sp-%s-menus' % p, 'ruta': 'inicio', 'antes': antes, 'revisar': "return await SP.menus('%s');" % p})
    esc.append({'nombre': 'sp-%s-celular' % p, 'ruta': 'inicio', 'w': 390, 'h': 844, 'antes': antes, 'revisar': "return await SP.celular('%s');" % p})
    esc.append({'nombre': 'sp-%s-caja' % p, 'ruta': 'inicio', 'antes': antes, 'revisar': "return await SP.caja('%s');" % p})
json.dump(esc, open(os.path.join(AQUI, 'escenas.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok', len(esc))
