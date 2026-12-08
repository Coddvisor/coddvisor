# Barrido de las pantallas nuevas: cada ruta, con cada rol, en computadora y celular, y con cada plan.
# Genera nv-<rol>.json, nv-<rol>-cel.json y nv-planes.json. «revisar» devuelve el título, si hay candado y cuántos botones.
import json
RUTAS = ['personal', 'trabajador-nuevo', 'trabajador-dr', 'trabajador-lc', 'trabajador-cs', 'trabajador-pv', 'asistencia', 'horarios', 'vacaciones',
         'planilla', 'planilla-2026-11', 'planilla-2026-12', 'boleta-pago-2026-11-lc', 'boleta-pago-2026-11-dr',
         'cotizaciones', 'cotizacion-nueva', 'ordenes-compra', 'oc-nueva', 'gastos', 'flujo-de-caja', 'reclamos', 'libro-reclamaciones', 'vencimientos',
         'ajustes-modulos', 'inicio',
         # segunda y tercera tanda
         'reportes-inventario', 'reportes-compras', 'reportes-clientes', 'metas', 'aprobaciones', 'bitacora',
         'ajustes-campos', 'ajustes-plantillas', 'automatizaciones', 'integraciones',
         'puntos', 'campanas', 'campana-nueva', 'bancos', 'adelantos', 'contratos',
         'equipo', 'roles', 'ajustes', 'ajustes-plan-cambiar',
         # cuarta tanda
         'movimientos', 'pedidos-internos', 'vehiculos', 'novedades',
         # las fichas de detalle
         'conciliacion-c5', 'reclamo-GAM-2026-0005', 'libro-reclamaciones-gam', 'campana-C-0001', 'cotizacion-COT-0007',
         'contrato-lc', 'contrato-yo', 'trabajador-yo', 'integracion-contador', 'integracion-hojas', 'integracion-otro-sistema',
         'ajustes-plantilla-cotizacion']
ROLES = {'rq': "", 'dr': "await como('dr');", 'lc': "await como('lc');", 'ct': "C.miembro('dr').rol = 'contador'; await como('dr');"}
P3 = "C.E.negocioDatos.plan='p3'; C.guardar(); C.resolver(); await pausa(300);"
REV = ("return { h1: txt('#contenido h1') || txt('#app h1'), candado: /no está en su rol|viene con el plan|está apagado/i.test(document.querySelector('#app').textContent) ? "
       "(txt('.vacio b, .vacio h2, .vacio h3, .sin-plan h2') || 'sí') : '', botones: document.querySelectorAll('#contenido .btn, #contenido .btn-ico').length, "
       "nan: /NaN|undefined|\\[object/.test(document.querySelector('#app').innerText) };")
for rol, como in ROLES.items():
    for cel in (False, True):
        esc = []
        for r in RUTAS:
            s = {'nombre': 'nv-%s%s-%s' % (rol, '-cel' if cel else '', r), 'ruta': r, 'antes': P3 + ' ' + como, 'revisar': REV, 'tomas': 2}
            if cel: s.update(w=390, h=844)
            esc.append(s)
        json.dump(esc, open('nv-%s%s.json' % (rol, '-cel' if cel else ''), 'w'), ensure_ascii=False, indent=1)
# Con cada plan, como dueña: qué se abre y qué lleva candado
esc = []
for p in ('p1', 'p2', 'p3', 'p4'):
    for r in RUTAS:
        esc.append({'nombre': 'nv-%s-%s' % (p, r), 'ruta': r, 'antes': "C.E.negocioDatos.plan='%s'; C.guardar(); C.resolver(); await pausa(300);" % p, 'revisar': REV})
json.dump(esc, open('nv-planes.json', 'w'), ensure_ascii=False, indent=1)
# En oscuro, como dueña
json.dump([{'nombre': 'nv-osc-' + r, 'ruta': r, 'antes': P3, 'oscuro': True, 'revisar': REV} for r in RUTAS], open('nv-osc.json', 'w'), ensure_ascii=False, indent=1)
print('ok', len(RUTAS))
