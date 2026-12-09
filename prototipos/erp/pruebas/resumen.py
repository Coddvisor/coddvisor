#!/usr/bin/env python3
# Resume una o varias carpetas de capturas: cuántas escenas corrieron y cuáles tienen problemas.
# Uso: python3 resumen.py <carpeta> [<carpeta> ...]
# Es problema: un error, algo que se sale de la pantalla, una pantalla vacía, «No encontramos esa
# página» en una escena que no la espera (las que la esperan llevan «no-existe» o «noexiste» en el nombre),
# o una escena cuya revisión devolvió «ok: false».
import json, os, sys


def revision_mala(i):
    """La revisión de la escena devolvió un objeto con «ok: false»."""
    r = i.get('revision')
    if isinstance(r, str):
        try:
            r = json.loads(r)
        except Exception:
            return False
    return isinstance(r, dict) and r.get('ok') is False


if len(sys.argv) < 2:
    sys.exit('Uso: python3 resumen.py <carpeta> [<carpeta> ...]')
for carpeta in sys.argv[1:]:
    nombre = os.path.basename(carpeta.rstrip('/'))
    try:
        with open(os.path.join(carpeta, 'informe.json'), encoding='utf-8') as f:
            escenas = json.load(f)
    except Exception as ex:
        print(nombre, 'SIN INFORME', ex)
        continue
    mal = [i for i in escenas if i.get('errores') or i.get('fuera') or i.get('vacia') or
           (i.get('sinPagina') and 'no-existe' not in i['escena'] and 'noexiste' not in i['escena']) or
           revision_mala(i)]
    print('%-18s %3d escenas, %d con problemas' % (nombre, len(escenas), len(mal)))
    for i in mal[:20]:
        errores = ' || '.join(sorted(set(x.split('\n')[0][:140] for x in i.get('errores') or [])))[:300]
        print('    ', i['escena'], '|', errores, '| fuera:', i.get('fuera'),
              '| SIN PÁGINA' if i.get('sinPagina') else '', '| VACÍA' if i.get('vacia') else '',
              ('| REVISIÓN: ' + json.dumps(i.get('revision'), ensure_ascii=False)[:200]) if revision_mala(i) else '')
