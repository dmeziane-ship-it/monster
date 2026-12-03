"""Start the Monster Rehabilitation Center:  python run.py"""
import os
import threading
import webbrowser

import uvicorn

HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "8000"))

if __name__ == "__main__":
    url = f"http://{HOST}:{PORT}"
    print(f"\n  Interdimensional Monster Center is open at {url}\n  Press Ctrl+C to stop.\n")
    if os.environ.get("NO_BROWSER") != "1":
        threading.Timer(1.2, lambda: webbrowser.open(url)).start()
    uvicorn.run("app.api:app", host=HOST, port=PORT, log_level="warning")
