# Arma una hoja de contactos con varias capturas y la fotografía con Chrome sin ventana.
# Uso: python3 hoja.py salida.png columnas ancho-celda archivo1.png archivo2.png ...
import sys, subprocess, os, html
sal, cols, ancho = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); fs = sys.argv[4:]
celdas = "".join('<figure><img src="file://%s"><figcaption>%s</figcaption></figure>' % (os.path.abspath(f), html.escape(os.path.basename(f))) for f in fs)
doc = '<!doctype html><meta charset="utf8"><style>body{margin:0;background:#888;font:12px sans-serif}div{display:grid;grid-template-columns:repeat(%d,%dpx);gap:6px;padding:6px}figure{margin:0;background:#fff}img{width:100%%;display:block}figcaption{padding:2px 4px}</style><div>%s</div>' % (cols, ancho, celdas)
h = sal + ".html"; open(h, "w").write(doc)
import math
filas = math.ceil(len(fs) / cols)
alto = int(os.environ.get("ALTO", filas * (ancho * 0.66 + 26) + 12))
subprocess.run(["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "--headless=new", "--hide-scrollbars", "--allow-file-access-from-files", "--window-size=%d,%d" % (cols * (ancho + 6) + 6, alto), "--screenshot=" + os.path.abspath(sal), "file://" + os.path.abspath(h)], stderr=subprocess.DEVNULL, stdout=subprocess.DEVNULL)
print(sal, os.path.getsize(sal))
