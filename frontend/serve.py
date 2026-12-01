import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
from urllib.parse import urlsplit


FRONTEND_DIR = Path(__file__).resolve().parent
DATA_DIR = FRONTEND_DIR.parent / "banco"
MONTH_PATTERN = re.compile(r"\d{4}-\d{2}\Z")


class AtalaiaHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(FRONTEND_DIR), **kwargs)

    def send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        request = urlsplit(self.path)
        if request.path == "/banco/index.json":
            months = sorted(
                path.stem
                for path in DATA_DIR.glob("*.json")
                if MONTH_PATTERN.fullmatch(path.stem)
            )
            self.send_json({"months": months})
            return

        match = re.fullmatch(r"/banco/(\d{4}-\d{2})\.json", request.path)
        if match:
            month = match.group(1)
            month_file = DATA_DIR / f"{month}.json"
            if not month_file.is_file():
                self.send_json({"error": "Mês não encontrado."}, status=404)
                return

            with month_file.open(encoding="utf-8") as file:
                data = json.load(file)
            self.send_json(data)
            return

        super().do_GET()


def main():
    parser = argparse.ArgumentParser(description="Servidor do frontend Atalaia.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()

    with ThreadingHTTPServer((args.host, args.port), AtalaiaHandler) as server:
        print(f"Atalaia disponível em http://{args.host}:{args.port}")
        server.serve_forever()


if __name__ == "__main__":
    main()
