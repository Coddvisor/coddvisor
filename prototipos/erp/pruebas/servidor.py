# Servidor de archivos para las pruebas, con cola larga: aguanta varios navegadores a la vez.
# Uso: python3 servidor.py <carpeta> [puerto]
import sys, os, http.server, socketserver, functools
carpeta, puerto = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 8766
class S(http.server.ThreadingHTTPServer):
    request_queue_size = 256
    daemon_threads = True
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.0'
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
S(('127.0.0.1', puerto), functools.partial(H, directory=carpeta)).serve_forever()
