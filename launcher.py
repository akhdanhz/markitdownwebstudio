import os
import sys
import json
import time
import socket
import threading
import webbrowser
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

# Prevent crash in --noconsole mode when stdout/stderr are None
if sys.stdout is None:
    sys.stdout = open(os.devnull, "w", encoding="utf-8")
if sys.stderr is None:
    sys.stderr = open(os.devnull, "w", encoding="utf-8")

HOST = "127.0.0.1"
DEFAULT_PORT = 8765

SKELETON_HTML = """<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MarkItDown</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #F4F5F7;
      color: #111318;
      font-family: system-ui, -apple-system, sans-serif;
      overflow-x: clip;
    }
    .shell {
      max-width: 1240px;
      margin: 0 auto;
      padding: 20px 24px 32px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .row { display: flex; align-items: center; gap: 12px; }
    .sk {
      background: linear-gradient(90deg, #EAECEF 25%, #F2F4F7 50%, #EAECEF 75%);
      background-size: 200% 100%;
      animation: shimmer 1.2s ease-in-out infinite;
      border-radius: 12px;
    }
    @keyframes shimmer {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
    .card {
      background: #FFFFFF;
      border-radius: 24px;
      padding: 20px;
      box-shadow: 0 2px 16px rgba(17, 19, 24, 0.04);
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .tiles {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }
    .tile-sk { height: 64px; border-radius: 20px; }
    .drop-sk { height: 132px; border-radius: 20px; }
    .workspace-card {
      background: #FFFFFF;
      border-radius: 24px;
      overflow: hidden;
      box-shadow: 0 2px 16px rgba(17, 19, 24, 0.04);
    }
    .wbar {
      padding: 14px 20px;
      border-bottom: 1px solid #EAECEF;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .panes {
      display: grid;
      grid-template-columns: 1fr 1fr;
      height: 520px;
    }
    .pane {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .pane + .pane { border-left: 1px solid #EAECEF; }
    .status {
      text-align: center;
      font-size: 13px;
      color: #7C8292;
      margin-top: 4px;
    }
    @media (max-width: 820px) {
      .tiles, .panes { grid-template-columns: 1fr; }
      .pane + .pane { border-left: none; border-top: 1px solid #EAECEF; }
    }
  </style>
</head>
<body>
  <div class="shell">
    <div class="topbar">
      <div class="row">
        <div class="sk" style="width:38px;height:38px;border-radius:14px;"></div>
        <div class="sk" style="width:120px;height:20px;"></div>
      </div>
      <div class="row">
        <div class="sk" style="width:104px;height:40px;border-radius:999px;"></div>
        <div class="sk" style="width:104px;height:40px;border-radius:999px;"></div>
      </div>
    </div>

    <div class="card">
      <div class="tiles">
        <div class="sk tile-sk"></div>
        <div class="sk tile-sk"></div>
        <div class="sk tile-sk"></div>
      </div>
      <div class="sk drop-sk"></div>
    </div>

    <div class="workspace-card">
      <div class="wbar">
        <div class="sk" style="width:180px;height:32px;border-radius:999px;"></div>
        <div class="row">
          <div class="sk" style="width:150px;height:34px;"></div>
          <div class="sk" style="width:96px;height:34px;"></div>
        </div>
      </div>
      <div class="panes">
        <div class="pane">
          <div class="sk" style="width:45%;height:18px;"></div>
          <div class="sk" style="width:88%;height:14px;"></div>
          <div class="sk" style="width:76%;height:14px;"></div>
          <div class="sk" style="width:62%;height:14px;"></div>
        </div>
        <div class="pane">
          <div class="sk" style="width:50%;height:22px;"></div>
          <div class="sk" style="width:92%;height:14px;"></div>
          <div class="sk" style="width:84%;height:14px;"></div>
          <div class="sk" style="width:70%;height:14px;"></div>
        </div>
      </div>
    </div>

    <div class="status">Menyiapkan MarkItDown…</div>
  </div>

  <script>
    async function pollReady() {
      try {
        const res = await fetch('/api/health', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ready === true) {
            window.location.reload();
            return;
          }
        }
      } catch (e) {}
      setTimeout(pollReady, 350);
    }
    setTimeout(pollReady, 300);
  </script>
</body>
</html>
"""


def is_port_in_use(port: int, host: str = HOST) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.3)
        return s.connect_ex((host, port)) == 0


def is_our_server_running(port: int, host: str = HOST) -> bool:
    try:
        with urllib.request.urlopen(f"http://{host}:{port}/api/health", timeout=0.6) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return isinstance(data, dict) and "ready" in data
    except Exception:
        return False


def find_available_port(start_port: int = DEFAULT_PORT, host: str = HOST) -> int:
    port = start_port
    while is_port_in_use(port, host):
        port += 1
        if port > 65535:
            raise RuntimeError("No available TCP port")
    return port


class SplashHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith("/api/health"):
            payload = b'{"ready": false}'
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return

        body = SKELETON_HTML.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format, *args):
        return


def main():
    # If already running on default port, just open browser and exit
    if is_port_in_use(DEFAULT_PORT) and is_our_server_running(DEFAULT_PORT):
        webbrowser.open(f"http://{HOST}:{DEFAULT_PORT}")
        return

    port = find_available_port(DEFAULT_PORT)
    url = f"http://{HOST}:{port}"

    # Start lightweight skeleton server immediately
    ThreadingHTTPServer.allow_reuse_address = True
    splash_server = ThreadingHTTPServer((HOST, port), SplashHandler)
    splash_thread = threading.Thread(target=splash_server.serve_forever, daemon=True)
    splash_thread.start()

    # Open browser right away so user sees skeleton loading immediately
    threading.Timer(0.15, lambda: webbrowser.open(url)).start()

    # Heavy imports happen while skeleton loading is shown in browser
    import uvicorn
    from backend.app import app

    # Seamless handoff from splash server to FastAPI/Uvicorn
    splash_server.shutdown()
    splash_server.server_close()

    uvicorn.run(
        app,
        host=HOST,
        port=port,
        log_config=None,
        access_log=False,
    )


if __name__ == "__main__":
    main()
