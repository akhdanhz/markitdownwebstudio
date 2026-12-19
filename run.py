import sys
import argparse
import socket
import webbrowser
import threading
import time
import uvicorn

DEFAULT_HOST = "127.0.0.1"
PREFERRED_PORT = 8765  # Port khusus agar tidak bentrok dengan port standar (8000, 3000, 5000, 8080)

def is_port_in_use(port: int, host: str = DEFAULT_HOST) -> bool:
    """Memeriksa apakah port sedang digunakan oleh aplikasi lain."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.5)
        return s.connect_ex((host, port)) == 0

def find_available_port(start_port: int = PREFERRED_PORT, host: str = DEFAULT_HOST) -> int:
    """Mencari port yang kosong secara otomatis jika port default sedang dipakai."""
    port = start_port
    while is_port_in_use(port, host):
        print(f"[PERINGATAN] Port {port} sedang digunakan oleh aplikasi/proyek lain. Mencoba port {port + 1}...")
        port += 1
        if port > 65535:
            raise RuntimeError("Tidak ada port TCP yang tersedia!")
    return port

def open_browser(url: str):
    time.sleep(1.2)
    print(f"[INFO] Membuka peramban otomatis di: {url}\n")
    webbrowser.open(url)

def main():
    parser = argparse.ArgumentParser(description="MarkItDown Web Studio Launcher")
    parser.add_argument("--host", default=DEFAULT_HOST, help="Host binding (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=None, help=f"Port server (default: {PREFERRED_PORT} dengan deteksi otomatis)")
    args = parser.parse_args()

    host = args.host
    if args.port:
        port = args.port
        if is_port_in_use(port, host):
            print(f"[PERINGATAN] Port {port} yang diminta sedang digunakan! Memilih port kosong berikutnya...")
            port = find_available_port(port, host)
    else:
        port = find_available_port(PREFERRED_PORT, host)

    url = f"http://{host}:{port}"

    print("=" * 65)
    print("      MARKITDOWN WEB STUDIO — MICROSOFT MARKITDOWN")
    print("=" * 65)
    print(f"[OK] Status: Server siap dijalankan")
    print(f"[OK] Alamat URL: {url}")
    print(f"[OK] Port aman: {port} (terisolasi, tidak menimpa proyek lain)")
    print("[INFO] Tekan CTRL + C di terminal untuk menghentikan server.\n")

    # Buka peramban di thread terpisah
    threading.Thread(target=open_browser, args=(url,), daemon=True).start()

    # Jalankan server FastAPI
    uvicorn.run("backend.app:app", host=host, port=port, reload=False)

if __name__ == "__main__":
    main()