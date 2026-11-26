"""Función de Vercel para la API del laboratorio."""

import json
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlsplit

from pendulo import resultados, simular


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        query = parse_qs(urlsplit(self.path).query, keep_blank_values=True)
        accion = query.get("accion", ["simulacion"])[0]

        if accion == "resultados":
            self.responder(200, resultados())
            return

        try:
            angulo = float(query.get("angulo", ["90"])[0])
        except ValueError:
            angulo = float("nan")

        if accion != "simulacion" or not 1 <= angulo <= 170:
            self.responder(400, {"error": "El ángulo debe estar entre 1° y 170°."})
            return

        self.responder(200, simular(angulo))

    def responder(self, estado, datos):
        cuerpo = json.dumps(datos, allow_nan=False, ensure_ascii=False).encode("utf-8")
        self.send_response(estado)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)
