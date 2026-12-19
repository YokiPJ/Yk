import http.server
import os
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading

ROOT = r"G:\Games\Dowloadssssssssssssss\01_Projetos\Hinaria_RPG\Versoes_Extraidas\HINARIA_V12_VILARRUBRA_REAL"
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)
    def log_message(self, format, *args):
        pass
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def snap(rel_url, out_path, w=1280, h=720, budget=2500):
    out_path = os.path.abspath(out_path)
    host = "localhost"
    httpd = socketserver.TCPServer((host, 0), QuietHandler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    prof = tempfile.mkdtemp(prefix="hinaria_snap_")
    try:
        url = f"http://{host}:{port}/{rel_url.lstrip('/')}"
        subprocess.run(
            [
                CHROME,
                "--headless=new",
                "--enable-webgl",
                "--ignore-gpu-blocklist",
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader",
                f"--user-data-dir={prof}",
                f"--window-size={w},{h}",
                "--force-device-scale-factor=1",
                "--hide-scrollbars",
                f"--virtual-time-budget={budget}",
                f"--screenshot={out_path}",
                url,
            ],
            check=True,
            timeout=45,
        )
    finally:
        httpd.shutdown()
        httpd.server_close()
        shutil.rmtree(prof, ignore_errors=True)
    print(f"SNAP OK: {out_path} ({os.path.getsize(out_path)} bytes)")


if __name__ == "__main__":
    rel = sys.argv[1]
    out = sys.argv[2]
    w = int(sys.argv[3]) if len(sys.argv) > 3 else 1280
    h = int(sys.argv[4]) if len(sys.argv) > 4 else 720
    budget = int(sys.argv[5]) if len(sys.argv) > 5 else 2500
    snap(rel, out, w, h, budget)
