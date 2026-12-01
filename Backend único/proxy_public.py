#!/usr/bin/env python3
"""Proxy simple: reenvía /api/public/* al backend NOVALAB (puerto 8083).
Permite que el frontend desplegado en Cloudflare (donde /api/public relativo
iría a Producción) consulte el backend correcto sin cambiar el .env."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import urllib.request
import urllib.error

BACKEND = "http://127.0.0.1:8083"

class Handler(BaseHTTPRequestHandler):
    def _proxy(self, method):
        path = self.path
        url = BACKEND + path
        body = None
        if method in ("POST", "PUT", "PATCH"):
            length = int(self.headers.get("Content-Length", 0) or 0)
            body = self.rfile.read(length) if length else None
        req = urllib.request.Request(url, data=body, method=method,
                                     headers={k: v for k, v in self.headers.items()
                                              if k.lower() not in ("host", "content-length")})
        try:
            resp = urllib.request.urlopen(req, timeout=20)
            data = resp.read()
            self.send_response(resp.status)
            for k, v in resp.headers.items():
                if k.lower() not in ("transfer-encoding", "connection"):
                    self.send_header(k, v)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        except urllib.error.HTTPError as e:
            data = e.read() if hasattr(e, "read") else b""
            self.send_response(e.code)
            for k, v in e.headers.items():
                if k.lower() not in ("transfer-encoding", "connection"):
                    self.send_header(k, v)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        except Exception as e:
            self.send_response(502)
            self.send_header("Content-Type", "text/plain")
            self.end_headers()
            self.wfile.write(str(e).encode())

    def do_GET(self):
        self._proxy("GET")

    def do_POST(self):
        self._proxy("POST")

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()

    def log_message(self, fmt, *args):
        pass  # silencioso

if __name__ == "__main__":
    srv = ThreadingHTTPServer(("127.0.0.1", 8099), Handler)
    print("Proxy escuchando en http://127.0.0.1:8099 -> backend 8083")
    srv.serve_forever()
