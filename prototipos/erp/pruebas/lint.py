# Revisión mecánica de la maqueta: íconos que no existen, acciones sin registrar, clases sin estilo,
# enlaces a rutas que no existen y el punto medio. Uso: python3 lint.py [archivo.js ...]
import re, sys, glob, os
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))  # la raíz del repositorio
E = R + "/prototipos/erp"
archivos = sorted(glob.glob(E + "/*.js"))
solo = [a for a in sys.argv[1:]]
src = {os.path.basename(a): open(a, encoding="utf-8").read() for a in archivos}
todo = "\n".join(src.values())
css = open(E + "/estilo.css", encoding="utf-8").read() + open(R + "/marca/colores.css", encoding="utf-8").read()
html = open(E + "/index.html", encoding="utf-8").read()

iconos = set(re.findall(r"^\s*'([a-z0-9-]+)':\s*'<", src["iconos.js"], re.M))
acciones = set(re.findall(r"C\.acciones\['([^']+)'\]\s*=", todo)) | set(re.findall(r"C\.acciones\.([A-Za-z_]+)\s*=", todo))
# claves de objetos literales: 'nombre': function
acciones |= set(re.findall(r"^\s*'([a-z0-9-]+)':\s*function", todo, re.M))
acciones |= set(re.findall(r"[{,]\s*'([a-z0-9-]+)':\s*function", todo))
entradas = acciones
rutas = set(re.findall(r"C\.ruta\('([^']+)'", todo))
patrones = [re.compile(p) for p in re.findall(r"C\.ruta\(/(\^[^/]+\$)/", todo)]
clases_css = set(re.findall(r"\.([A-Za-z_][A-Za-z0-9_-]*)", css))

def ruta_ok(h):
    h = h.split("?")[0]
    return h in rutas or any(p.match(h) for p in patrones)

for nombre, s in src.items():
    if solo and nombre not in solo: continue
    out = []
    for m in re.finditer(r"C\.ic\('([a-z0-9-]+)'", s):
        if m.group(1) not in iconos and m.group(1) not in ("whatsapp", "google", "yape", "plin", "instagram"):
            out.append(("ícono", m.group(1)))
    for m in re.finditer(r"icono:\s*'([a-z0-9-]+)'", s):
        if m.group(1) not in iconos and m.group(1) not in ("whatsapp", "google", "yape", "plin", "instagram"):
            out.append(("ícono", m.group(1)))
    for m in re.finditer(r"data-(?:accion|cambio|entrada)=\\?\"?([a-z0-9-]+)", s):
        if m.group(1) not in acciones: out.append(("acción", m.group(1)))
    for m in re.finditer(r"class=\"([^\"']+)\"", s):
        for c in m.group(1).split():
            if re.fullmatch(r"[A-Za-z_][A-Za-z0-9_-]*", c) and c not in clases_css:
                out.append(("clase", c))
    for m in re.finditer(r"href=\"#([a-z0-9-]+)\"", s):
        if not ruta_ok(m.group(1)): out.append(("enlace", m.group(1)))
    for m in re.finditer(r"C\.ir\('([a-z0-9-]+)'\)", s):
        if not ruta_ok(m.group(1)): out.append(("ir", m.group(1)))
    if "·" in s: out.append(("punto medio", str(s.count("·"))))
    if out:
        from collections import Counter
        c = Counter(out)
        print("== " + nombre)
        for (tipo, v), n in sorted(c.items()):
            print("   %-11s %-34s x%d" % (tipo, v, n))
print("íconos:", len(iconos), "acciones:", len(acciones), "rutas:", len(rutas), "+", len(patrones), "patrones")
